/* Studio enhancements. No network requests, telemetry, or persistent media. */
(()=>{
'use strict';
const el=id=>document.getElementById(id), C=ZyvoneCore, G=ZyvoneInputGuard;
const busy=()=>recording||transcribing;
const storage={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}},del(k){try{localStorage.removeItem(k)}catch{}}};
const DRAFT='zyvone-local-draft-v1',ENABLE='zyvone-local-draft-enabled',KIT='zyvone-brand-kit-v1';
const allowed=()=>({style:STYLES.map(s=>s.id),font:[...el('font').options].map(o=>o.value),motion:MOTIONS.map(m=>m.id),language:['en','hinglish','hi','ur'],aspect:['9:16','4:5','1:1','16:9'],align:['center','left','right'],letterCase:['original','upper','lower']});
let undo=[],redo=[],previous='',currentSource=undefined,currentDemo=null,historyTimer=0,restoring=false,ready=false,qualityOpen=false,qualityDirty=true,saveTimer=0,customFace=null;
function snapshot(){return JSON.stringify({version:1,style:conf,cues})}
function historyButtons(){el('undoEdit').disabled=!undo.length||busy();el('redoEdit').disabled=!redo.length||busy()}
function trimHistory(){let total=undo.reduce((n,x)=>n+x.length,0);while(undo.length>30||total>6*1024*1024){total-=undo.shift().length}}
function fingerprint(){return sourceFile&&mediaReady&&!demo?{name:sourceFile.name,size:sourceFile.size,modified:sourceFile.lastModified,duration:Math.round(duration*1000)}:null}
function readDraft(){try{const raw=storage.get(DRAFT);if(!raw||raw.length>4*1024*1024)return null;const v=JSON.parse(raw);if(!v.file||!v.project)return null;return v}catch{return null}}
function matches(v){const f=fingerprint();return !!f&&v?.file?.name===f.name&&v.file.size===f.size&&v.file.modified===f.modified&&Math.abs(v.file.duration-f.duration)<100}
let pendingRecovery=false;
function recoveryUI(){
 const draft=readDraft(),enabled=el('autosaveLocal').checked;
 el('draftBadge').textContent=enabled?'On':'Off';el('restoreDraft').disabled=!draft||!matches(draft)||busy();
 el('clearDraft').disabled=!draft;
 if(draft&&matches(draft)&&pendingRecovery)el('draftStatus').textContent='Matching draft found. Restore it or create new captions to replace it.';
 else if(draft&&!matches(draft))el('draftStatus').textContent='A draft is stored. Upload its original video to restore.';
 else if(!draft)el('draftStatus').textContent=enabled?'Drafts save after you make captions.':'Nothing saved on this device.';
}
function persist(){
 if(!el('autosaveLocal').checked||busy()||restoring||pendingRecovery||!fingerprint()||!cues.length)return;
 const raw=JSON.stringify({file:fingerprint(),project:JSON.parse(snapshot()),savedAt:Date.now()});
 if(raw.length>4*1024*1024||!storage.set(DRAFT,raw)){el('draftStatus').textContent='Draft is too large or storage is unavailable. Save a project file instead.';return}
 el('draftStatus').textContent='Saved locally at '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});recoveryUI();
}
function scheduleSave(){clearTimeout(saveTimer);saveTimer=setTimeout(persist,650)}
function commit(){
 clearTimeout(historyTimer);
 if(restoring)return;
 const snap=snapshot();
 if(sourceFile!==currentSource||demo!==currentDemo){currentSource=sourceFile;currentDemo=demo;previous=snap;undo=[];redo=[];pendingRecovery=!!readDraft();resetWave();qualityDirty=true;historyButtons();recoveryUI();return}
 if(snap!==previous){
  if(previous){undo.push(previous);trimHistory()}redo=[];previous=snap;
  if(cues.length){pendingRecovery=false;scheduleSave()}
  else if(matches(readDraft())&&!pendingRecovery&&el('autosaveLocal').checked){storage.del(DRAFT);recoveryUI()}
 }
 historyButtons();
}
function restore(snapshotText){
 if(busy())return;
 const p=G.project(JSON.parse(snapshotText),defaults(),allowed());restoring=true;
 try{conf=p.style;cues=p.cues.map(c=>makeCue(c.text,c.start,c.end,c.words,c.emphasis));samplePristine=false;propertyUI();styleCards();listCues();lastFrame='';previous=snapshot();pendingRecovery=false;qualityDirty=true;filterCues();renderWave()}
 finally{restoring=false;historyButtons();scheduleSave()}
}
function stepHistory(direction){if(busy())return;commit();const from=direction==='undo'?undo:redo,to=direction==='undo'?redo:undo;if(!from.length)return;const target=from.pop();to.push(previous);try{restore(target)}catch(e){notice(e.message)}historyButtons()}
el('undoEdit').onclick=()=>stepHistory('undo');el('redoEdit').onclick=()=>stepHistory('redo');
document.addEventListener('keydown',e=>{
 if(!document.body.classList.contains('editing')||busy()||e.target.closest('input,textarea,select,[contenteditable],dialog')||!(e.ctrlKey||e.metaKey)||e.altKey)return;
 if(e.key.toLowerCase()==='z'){e.preventDefault();stepHistory(e.shiftKey?'redo':'undo')}else if(e.key.toLowerCase()==='y'){e.preventDefault();stepHistory('redo')}
});
function filterCues(){
 const query=el('captionSearch').value.trim().toLocaleLowerCase(),list=el('cueList').querySelectorAll('.cue');let n=0;
 list.forEach((row,i)=>{const match=!query||cues[i]?.text.toLocaleLowerCase().includes(query);row.hidden=!match;if(match)n++});
 el('matchCount').textContent=query?n+' / '+cues.length+' captions':cues.length?cues.length+' captions':'';
}
el('captionSearch').oninput=filterCues;
el('replaceToggle').onclick=()=>{const open=el('replaceBox').hidden;el('replaceBox').hidden=!open;el('replaceToggle').setAttribute('aria-expanded',String(open));if(open)el('replaceValue').focus()};
el('replaceAll').onclick=()=>{
 if(busy())return notice('Wait for the current operation.');
 try{const r=C.replaceText(cues,el('captionSearch').value,el('replaceValue').value);if(!r.count)return notice('No matches found.');commit();cues=r.cues;samplePristine=false;el('captionSearch').value='';el('replaceBox').hidden=true;el('replaceToggle').setAttribute('aria-expanded','false');listCues();commit();notice(r.count+' matches replaced in '+r.changed+' captions.')}
 catch(e){notice(e.message)}
};
function showQuality(){
 const panel=el('qualityPanel');panel.replaceChildren();if(!cues.length){panel.textContent='Generate or import captions first.';return}
 const flags=C.issues(cues),p=document.createElement('p');p.className='quality-summary';p.textContent=flags.length?flags.length+' potential readability or timing issues':'No issues found by these basic checks.';panel.append(p);
 for(const issue of flags.slice(0,40)){const b=document.createElement('button');b.type='button';b.className='quality-issue';const t=document.createElement('strong'),m=document.createElement('span');t.textContent='Caption '+(issue.index+1)+' · '+issue.kind;m.textContent=issue.message;b.append(t,m);b.onclick=()=>{if(busy())return;video.currentTime=cues[issue.index].start+.001;el('captionSearch').value='';filterCues();el('cueList').querySelector('[data-index="'+issue.index+'"]')?.scrollIntoView({block:'nearest'});};panel.append(b)}
 if(flags.length>40){const msg=document.createElement('p');msg.textContent='Showing the first 40 issues.';panel.append(msg)}
 qualityDirty=false;
}
el('checkCaptions').onclick=()=>{qualityOpen=!qualityOpen||qualityDirty;el('qualityPanel').hidden=!qualityOpen;el('checkCaptions').textContent=qualityOpen?'Hide checks':'Check readability';if(qualityOpen)showQuality()};
function exportCaptions(format){if(!cues.length)return notice('No captions to export.');download(C.toSubtitles(cues,format),'captions.'+format,format==='vtt'?'text/vtt':'text/plain')}
el('downloadVtt').onclick=()=>exportCaptions('vtt');el('downloadText').onclick=()=>exportCaptions('txt');
el('frameRatio').onchange=()=>{if(busy()){syncFrame();return}conf.aspect=el('frameRatio').value;propertyUI();lastFrame='';scheduleEditor()};
el('smartHighlight').onchange=()=>{if(busy()){el('smartHighlight').checked=conf.smartHighlight;return}conf.smartHighlight=el('smartHighlight').checked;lastFrame='';changed()};
el('customFont').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f||busy())return;
 if(f.size<12||f.size>8*1024*1024||!(/\.(ttf|otf|woff2?)$/i.test(f.name)))return notice('Choose a font file under 8 MB.');
 try{const bytes=await f.arrayBuffer(),head=new Uint8Array(bytes,0,4),magic=String.fromCharCode(...head);
  if(!['OTTO','wOFF','wOF2','true'].includes(magic)&&!(head[0]===0&&head[1]===1&&head[2]===0&&head[3]===0))throw Error('Invalid font header.');
  const face=await new FontFace('ZYVONE Custom',bytes).load();if(busy())return;
  if(customFace)document.fonts.delete(customFace);customFace=face;document.fonts.add(face);
  if(![...el('font').options].some(o=>o.value==='ZYVONE Custom')){const option=document.createElement('option');option.value='ZYVONE Custom';option.textContent='Custom font';el('font').append(option)}
  conf.font='ZYVONE Custom';styleFontPromises.clear();fontPromises.clear();editorFontKey='';el('fontInfo').textContent=f.name+' · loaded for this session. Reload this font after reopening a project.';propertyUI();lastFrame='';ensureEditorFonts();notice('Custom font loaded.');
 }catch(e){notice('Could not read this font. Use a valid TTF, OTF, WOFF or WOFF2 file.')}
};
el('applyKit').disabled=!storage.get(KIT);
el('saveKit').onclick=()=>{
 if(busy())return;if(conf.font==='ZYVONE Custom')return notice('Choose a built-in font for a persistent brand kit.');
 if(!storage.set(KIT,JSON.stringify(conf)))return notice('Local storage is unavailable.');
 el('applyKit').disabled=false;el('kitStatus').textContent='Brand style saved on this device.';
};
el('applyKit').onclick=()=>{
 if(busy())return;try{const p=G.style(JSON.parse(storage.get(KIT)),defaults(),allowed());const keep={language:conf.language,aspect:conf.aspect};conf={...p,...keep};propertyUI();styleCards();lastFrame='';notice('Brand style applied.')}catch(e){notice('No valid saved brand style.')}
};
el('autosaveLocal').checked=storage.get(ENABLE)==='1';
el('autosaveLocal').onchange=()=>{
 if(el('autosaveLocal').checked){storage.set(ENABLE,'1');persist()}
 else{storage.del(ENABLE);clearTimeout(saveTimer)}
 recoveryUI();
};
el('clearDraft').onclick=()=>{clearTimeout(saveTimer);storage.del(DRAFT);pendingRecovery=false;recoveryUI();el('draftStatus').textContent='Local draft cleared. Autosave remains '+(el('autosaveLocal').checked?'enabled.':'off.')};
el('restoreDraft').onclick=()=>{
 const d=readDraft();if(!matches(d)||busy())return;
 try{commit();undo.push(previous);trimHistory();restore(JSON.stringify(d.project));notice('Local draft restored.');recoveryUI()}catch(e){notice('Draft could not be restored: '+e.message)}
};
let wavePeaks=null,waveController=null,waveFile=null,waveVersion=0;
function renderWave(){
 if(el('wavePanel').hidden)return;const cv=el('waveCanvas'),context=cv.getContext('2d'),width=Math.max(240,Math.min(1000,Math.round(cv.getBoundingClientRect().width||600)));
 if(cv.width!==width)cv.width=width;const h=cv.height;context.clearRect(0,0,width,h);
 context.fillStyle='#f0e6e7';context.fillRect(0,0,width,h);const dur=Math.max(.001,duration);
 context.fillStyle='#c6a1ad';for(const c of cues){context.fillRect(c.start/dur*width,5,Math.max(1,(c.end-c.start)/dur*width),8)}
 if(wavePeaks){context.fillStyle='#793b51';const step=width/wavePeaks.length;for(let i=0;i<wavePeaks.length;i++){const size=Math.max(1,wavePeaks[i]*39);context.fillRect(i*step,37-size/2,Math.max(1,step*.73),size)}}
 else{context.fillStyle='#bba9ac';context.fillRect(0,37,width,1)}
 updatePlayhead();
}
function updatePlayhead(){if(!el('wavePanel').hidden)el('wavePlayhead').style.left=(duration>0?Math.min(100,Math.max(0,video.currentTime/duration*100)):0)+'%'}
function resetWave(){waveVersion++;waveController?.abort();waveController=null;wavePeaks=null;waveFile=sourceFile;el('wavePanel').hidden=true;el('waveEnable').textContent='Show waveform';el('waveCancel').hidden=true}
function setPCM(pcm,file){if(file!==sourceFile||!pcm?.length)return;wavePeaks=C.peaks(pcm);waveFile=file;if(!el('wavePanel').hidden){el('waveStatus').textContent='Audio waveform · click to seek';renderWave()}}
el('waveEnable').onclick=async()=>{
 if(!el('wavePanel').hidden){el('wavePanel').hidden=true;el('waveEnable').textContent='Show waveform';return}
 el('wavePanel').hidden=false;el('waveEnable').textContent='Hide waveform';el('waveStatus').textContent='Caption timing · click to seek';renderWave();
 if(!sourceFile||demo)return;
 if(wavePeaks&&waveFile===sourceFile){el('waveStatus').textContent='Audio waveform · click to seek';return}
 if(busy()||waveController||!mediaReady||duration>600){el('waveStatus').textContent='Caption timing only · waveform available for loaded clips up to 10 minutes.';return}
 const f=sourceFile,version=++waveVersion,controller=new AbortController();waveController=controller;el('waveCancel').hidden=false;
 try{el('waveStatus').textContent='Reading audio locally…';const pcm=await BrowserASR.decode(f,controller.signal,msg=>{if(version===waveVersion)el('waveStatus').textContent=msg});if(version!==waveVersion)return;setPCM(pcm,f)}
 catch(e){if(version===waveVersion)el('waveStatus').textContent=controller.signal.aborted?'Waveform cancelled · caption timing available':'Audio unavailable · caption timing available'}
 finally{if(version===waveVersion){waveController=null;el('waveCancel').hidden=true}}
};
el('waveCancel').onclick=()=>waveController?.abort();el('generate').addEventListener('click',()=>waveController?.abort(),{capture:true});
el('waveTrack').onclick=e=>{if(busy()||!duration)return;const r=el('waveTrack').getBoundingClientRect();video.currentTime=Math.min(duration,Math.max(0,(e.clientX-r.left)/r.width*duration))};
video.addEventListener('timeupdate',updatePlayhead);video.addEventListener('seeked',updatePlayhead);
video.addEventListener('loadedmetadata',()=>{pendingRecovery=!!readDraft();recoveryUI();renderWave()});
if('ResizeObserver'in window)new ResizeObserver(renderWave).observe(el('waveTrack'));
let lastCueElement=null;
function changed(){
 if(!ready)return;
 const first=el('cueList').firstElementChild;if(first!==lastCueElement){lastCueElement=first;filterCues();qualityDirty=true;if(qualityOpen){qualityOpen=false;el('qualityPanel').hidden=true;el('checkCaptions').textContent='Check readability'}renderWave()}
 clearTimeout(historyTimer);historyTimer=setTimeout(commit,250);
}
window.ZyvoneEditor={changed,setPCM};ready=true;commit();filterCues();recoveryUI();
window.addEventListener('pagehide',()=>{if(!el('autosaveLocal').checked)return;commit();persist()});
})();
