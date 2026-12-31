/* Browser speech capture, local inference worker and real word timestamp normalization. */
(function(root){
'use strict';
const RATE=16000;
function abortError(){return new DOMException('Caption generation cancelled.','AbortError')}
function check(signal){if(signal?.aborted)throw abortError()}
function mono(buffer,rate=RATE){
 const len=buffer.length,channels=buffer.numberOfChannels,mix=new Float32Array(len);if(!channels)return mix;
 for(let c=0;c<channels;c++){const data=buffer.getChannelData(c);for(let i=0;i<len;i++)mix[i]+=data[i]/channels;}
 if(buffer.sampleRate===rate)return mix;
 const out=new Float32Array(Math.max(1,Math.round(len*rate/buffer.sampleRate))),ratio=buffer.sampleRate/rate;
 for(let i=0;i<out.length;i++){const t=i*ratio,j=Math.floor(t),w=t-j;out[i]=(mix[j]||0)*(1-w)+(mix[Math.min(len-1,j+1)]||0)*w;}
 return out;
}
function hasAudio(pcm){let energy=0;for(let i=0;i<pcm.length;i++)energy+=pcm[i]*pcm[i];return pcm.length>160&&Math.sqrt(energy/pcm.length)>0.00015}
async function decode(file,signal,progress){
 check(signal);progress('Reading audio from your video…');
 const AudioCtx=root.AudioContext||root.webkitAudioContext,Offline=root.OfflineAudioContext||root.webkitOfflineAudioContext;
 if(!AudioCtx||!Offline)throw Error('This browser cannot decode audio. Use recent Chrome or Edge.');
 // Resume while the original click is active, enabling the silent playback fallback.
 const live=new AudioCtx();const ready=live.resume().catch(()=>{});let pcm;
 try{
  try{const bytes=await file.arrayBuffer();check(signal);const offline=new Offline(1,1,RATE);const decoded=await offline.decodeAudioData(bytes);pcm=mono(decoded);}
  catch(e){if(signal.aborted)throw abortError();await ready;progress('Extracting the audio track in real time. Keep this tab open…');pcm=await captureAudio(file,live,signal,progress);}
  check(signal);if(!hasAudio(pcm))throw Error('No audible audio track was detected. Upload a video with clear speech.');return pcm;
 }finally{if(live.state!=='closed')await live.close().catch(()=>{});}
}
async function captureAudio(file,ctx,signal,progress){
 check(signal);if(!root.MediaRecorder)throw Error('Audio extraction is not supported by this browser. Try H.264 MP4 with AAC audio in Chrome or Edge.');
 const media=document.createElement('video'),url=URL.createObjectURL(file);media.playsInline=true;media.preload='auto';media.src=url;let recorder=null,source=null,dest=null,timer=null,interval=null;
 try{
  await new Promise((resolve,reject)=>{const handler=()=>{clearTimeout(timer);signal.removeEventListener('abort',cancel);media.onloadedmetadata=null;media.onerror=null;};const cancel=()=>{handler();reject(abortError())};signal.addEventListener('abort',cancel,{once:true});media.onloadedmetadata=()=>{handler();resolve()};media.onerror=()=>{handler();reject(Error('Could not read the video audio track. Try H.264 MP4 with AAC audio.'))};timer=setTimeout(()=>{handler();reject(Error('Timed out opening the video.'))},12000);if(media.readyState>=1){handler();resolve()}});
  check(signal);source=ctx.createMediaElementSource(media);dest=ctx.createMediaStreamDestination();source.connect(dest);const options=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));recorder=new MediaRecorder(dest.stream,options?{mimeType:options}:undefined);
  const chunks=[];const result=new Promise((resolve,reject)=>{const cancel=()=>{if(recorder.state!=='inactive')recorder.stop();reject(abortError());};signal.addEventListener('abort',cancel,{once:true});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onerror=e=>{signal.removeEventListener('abort',cancel);reject(e.error||Error('Audio recording failed'))};recorder.onstop=()=>{signal.removeEventListener('abort',cancel);resolve(new Blob(chunks,{type:recorder.mimeType}))};media.onended=()=>{if(recorder.state!=='inactive')recorder.stop()};});result.catch(()=>{});
  await ctx.resume();recorder.start(250);await media.play();interval=setInterval(()=>progress('Extracting audio… '+Math.floor(media.currentTime)+' / '+Math.ceil(media.duration)+' sec'),750);timer=setTimeout(()=>{if(recorder.state!=='inactive')recorder.stop()},(Math.max(1,media.duration)+15)*1000);const blob=await result;check(signal);const offline=new (root.OfflineAudioContext||root.webkitOfflineAudioContext)(1,1,RATE);return mono(await offline.decodeAudioData(await blob.arrayBuffer()));
 }finally{clearTimeout(timer);clearInterval(interval);if(recorder?.state&&recorder.state!=='inactive')recorder.stop();media.pause();media.removeAttribute('src');media.load();source?.disconnect();dest?.stream.getTracks().forEach(t=>t.stop());URL.revokeObjectURL(url)}
}
// Normalize the ASR-produced word times, never synthesize whole-video timing. A multiword chunk is split and explicitly marked estimated.
function normalize(result,duration){
 const chunks=Array.isArray(result?.chunks)?result.chunks:[];const words=[];let estimated=!!result?.estimatedWordTiming;
 for(let i=0;i<chunks.length;i++){
 const c=chunks[i],t=c.timestamp||[],text=String(c.text||'').trim();if(!text||!Number.isFinite(t[0]))continue;
 let start=Math.max(0,Math.min(duration,t[0])),end=Number.isFinite(t[1])?Math.min(duration,t[1]):null;
 if(end===null){const next=chunks.slice(i+1).find(n=>Number.isFinite(n.timestamp?.[0]));end=Math.min(duration,next?.timestamp[0]??duration);estimated=true;}
 if(end<=start)continue;const parts=text.split(/\s+/).filter(Boolean);if(parts.length>1)estimated=true;
 for(let j=0;j<parts.length;j++){const a=start+(end-start)*j/parts.length,b=start+(end-start)*(j+1)/parts.length;if(b>a)words.push({text:parts[j],start:a,end:b});}
 }
 return {words,estimated};
}
function group(words){const cues=[],part=[];function flush(){if(!part.length)return;const ws=part.splice(0);cues.push({text:ws.map(w=>w.text).join(' '),start:ws[0].start,end:Math.max(...ws.map(w=>w.end)),words:ws})}
 for(const w of words){if(!w.text||!Number.isFinite(w.start)||!Number.isFinite(w.end)||w.end<=w.start)continue;const prev=part.at(-1);if(prev&&(w.start-prev.end>.6||part.length>=5||w.end-part[0].start>3.3||part.map(x=>x.text).join(' ').length+w.text.length>42))flush();part.push(w);if(/[.!?۔؟]$/.test(w.text)&&part.length>=2)flush();}flush();return cues;}
let worker=null,seq=0;function terminate(){worker?.terminate();worker=null;}
function recognize(audio,key,language,signal,onProgress){
 check(signal);if(!root.Worker||!root.WebAssembly)throw Error('Browser AI is not supported. Use recent Chrome or Edge.');
 if(!worker)worker=new Worker('/asr-worker.js?v=2.2',{type:'module'});const id=++seq;
 return new Promise((resolve,reject)=>{const active=worker;let timer;const cleanup=()=>{clearTimeout(timer);signal.removeEventListener('abort',cancel);active.removeEventListener('message',message);active.removeEventListener('error',fail);};const cancel=()=>{cleanup();terminate();reject(abortError())};const fail=e=>{cleanup();terminate();reject(Error(e.message||'The browser could not load the speech engine. Check your internet connection and try again.'))};const timeout=()=>{cleanup();terminate();reject(Error('Speech recognition timed out. Try the fast model or a shorter clip.'));};const arm=()=>{clearTimeout(timer);timer=setTimeout(timeout,12*60*1000)};const message=e=>{const d=e.data;if(d.id!==id)return;arm();if(d.type==='status'||d.type==='download'){onProgress(d);return}cleanup();if(d.type==='complete')resolve(d.result);else{terminate();reject(Error(d.message||'Speech recognition failed.'));}};active.addEventListener('message',message);active.addEventListener('error',fail);signal.addEventListener('abort',cancel,{once:true});arm();active.postMessage({type:'transcribe',id,key,language,audio},[audio.buffer]);});
}
const api={decode,normalize,group,recognize,hasAudio,mono};root.BrowserASR=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
