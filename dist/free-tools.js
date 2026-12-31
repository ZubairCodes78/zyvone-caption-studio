/* Functional free utilities. Private tools do not initialize third-party analytics. */
(()=>{
'use strict';
const host=document.querySelector('[data-tool]');if(!host)return;
const type=host.dataset.tool,el=id=>document.getElementById(id), C=ZyvoneCore;
let file=null,result=[],format='txt',output='',controller=null,runId=0;
const status=t=>{el('toolStatus').textContent=t};
function download(text,extension){const u=URL.createObjectURL(new Blob([text],{type:extension==='vtt'?'text/vtt;charset=utf-8':'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download='zyvone-'+(extension==='txt'?'transcript':'subtitles')+'.'+extension;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)}
async function copy(){if(!output)return;try{await navigator.clipboard.writeText(output);status('Copied to clipboard.')}catch{el('toolOutput').focus();el('toolOutput').select();status('Select Copy in your browser to copy the result.')} }
el('toolCopy')?.addEventListener('click',copy);
function clearResult(){result=[];output='';el('toolResult').hidden=true;if(el('toolOutput'))el('toolOutput').value=''}
function issueReport(parsed){
 const target=el('toolIssues');target.replaceChildren();
 const flags=C.issues(parsed.cues),heading=document.createElement('h3');heading.textContent=parsed.cues.length+' valid cues · '+(flags.length+parsed.errors.length)+' potential issues';target.append(heading);
 if(!flags.length&&!parsed.errors.length){const p=document.createElement('p');p.textContent='No issues found by the basic checks. Review against your audio.';target.append(p)}
 for(const message of parsed.errors.slice(0,40)){const p=document.createElement('p');p.className='tool-issue';p.textContent=message;target.append(p)}
 for(const issue of flags.slice(0,100)){const p=document.createElement('p');p.className='tool-issue';const strong=document.createElement('strong');strong.textContent='Cue '+(issue.index+1)+' · '+issue.kind;const span=document.createElement('span');span.textContent=issue.message;p.append(strong,span);target.append(p)}
 if(flags.length>100||parsed.errors.length>40){const p=document.createElement('p');p.textContent='Showing the first 100 readability flags and 40 invalid blocks.';target.append(p)}
}
if(type!=='media'){
 el('toolFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';clearResult();if(!f)return;if(f.size>2*1024*1024||!(/\.(srt|vtt)$/i.test(f.name)))return status('Choose an SRT or VTT file under 2 MB.');try{el('toolInput').value=await f.text();el('toolFileName').textContent=f.name;status('Ready to process.')}catch{status('Could not read the file.')}};
 el('toolInput').oninput=()=>{clearResult();status('')};
 el('toolExample').onclick=()=>{clearResult();el('toolFileName').textContent='Example subtitles';el('toolInput').value='1\n00:00:00,000 --> 00:00:02,000\nMake every word count.\n\n2\n00:00:02,100 --> 00:00:04,500\nYour voice. Your style.';status('Example loaded.')};
 el('toolRun').onclick=()=>{clearResult();try{const parsed=C.parseSubtitles(el('toolInput').value);if(type==='check'){issueReport(parsed);el('toolResult').hidden=false;status('Review the report below.');return}
  if(parsed.errors.length)throw Error(parsed.errors[0]+' Correct invalid blocks before converting.');if(!parsed.cues.length)throw Error('No valid cues found. Paste or select timed subtitles.');
  format=type==='text'?'txt':el('toolFormat').value;result=parsed.cues;output=C.toSubtitles(result,format);el('toolOutput').value=output;el('toolResult').hidden=false;status(result.length+' cues processed locally.');
 }catch(e){status(e.message)}};
 el('toolFormat')?.addEventListener('change',clearResult);
 el('toolDownload')?.addEventListener('click',()=>{if(output)download(output,format)});
 return;
}
el('toolFile').onchange=e=>{controller?.abort();clearResult();file=e.target.files[0]||null;if(file)el('toolFileName').textContent=file.name;status(file?'Ready to transcribe.':'Select a file.')};
function metadata(f,signal){
 return new Promise((resolve,reject)=>{
  let settled=false;const media=document.createElement('video'),url=URL.createObjectURL(f),timer=setTimeout(()=>done(Error('Timed out reading media. Try another supported format.')),12000);
  function done(err){if(settled)return;settled=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);media.onloadedmetadata=media.onerror=null;const d=media.duration;media.removeAttribute('src');media.load();URL.revokeObjectURL(url);if(err)reject(err);else resolve(d)}
  function cancel(){done(new DOMException('Cancelled','AbortError'))}
  media.preload='metadata';media.onloadedmetadata=()=>{media.onloadedmetadata=media.onerror=null;done()};media.onerror=()=>{media.onloadedmetadata=media.onerror=null;done(Error('This browser cannot read the audio or video format.'))};signal.addEventListener('abort',cancel,{once:true});media.src=url;
 });
}
el('toolCancel').onclick=()=>controller?.abort();
el('toolRun').onclick=async()=>{
 if(controller)return;if(!file)return status('Choose an audio or video file first.');
 const f=file;if(f.size<=0||f.size>512*1024*1024||!(/\.(wav|mp3|m4a|aac|flac|ogg|opus|mp4|m4v|mov|webm|ogv|mkv|mpeg|mpg|avi)$/i.test(f.name)))return status('Choose a supported audio/video file under 512 MB.');
 clearResult();const id=++runId,ctrl=new AbortController();controller=ctrl;const signal=ctrl.signal,progress=el('toolProgress');progress.hidden=false;progress.removeAttribute('value');el('toolRun').disabled=true;el('toolCancel').hidden=false;el('toolFile').disabled=true;el('toolLanguage').disabled=true;el('toolModel').disabled=true;
 try{
  status('Reading file locally…');const d=await metadata(f,signal);if(!Number.isFinite(d)||d<=0||d>600)throw Error('Use a playable file up to 10 minutes.');
  const pcm=await BrowserASR.decode(f,signal,txt=>{if(id===runId)status(txt)});status('Preparing recognition resources…');
  const recognized=await BrowserASR.recognize(pcm,el('toolModel').value,el('toolLanguage').value,signal,data=>{
   if(id!==runId)return;
   if(data.type==='download'){status('Preparing recognition resources…');if(data.total>0){progress.value=Math.max(0,Math.min(100,data.bytes/data.total*100))}}
   else{status(/recognizing|speech segments/i.test(data.message||'')?'Recognizing speech locally…':'Preparing recognition resources…');progress.removeAttribute('value')}
  });
  const normalized=BrowserASR.normalize(recognized,d);result=BrowserASR.group(normalized.words);if(!result.length)throw Error('No timed speech found. Try a clearer recording or Precision mode.');
  output=C.toSubtitles(result,'txt');el('toolOutput').value=output;el('toolResult').hidden=false;progress.value=100;status(result.length+' captions ready. '+(normalized.estimated?'Some word timing is estimated. ':'')+'Review the transcript before use.');
 }catch(e){status(e.name==='AbortError'?'Transcription cancelled.':/fetch|download|network|model|whisper|onnx|transformers|wasm/i.test(e.message)?'Could not prepare recognition. Check internet access or try Fast mode.':e.message)}
 finally{controller=null;el('toolRun').disabled=false;el('toolCancel').hidden=true;el('toolFile').disabled=false;el('toolLanguage').disabled=false;el('toolModel').disabled=false;progress.hidden=true}
};
host.querySelectorAll('[data-download]').forEach(b=>b.onclick=()=>{if(result.length)download(C.toSubtitles(result,b.dataset.download),b.dataset.download)});
})();
