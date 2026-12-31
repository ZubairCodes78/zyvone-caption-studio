/* ZYVONE: lightweight, local-only editing and subtitle utilities. */
(function(root){
'use strict';
const MAX_CUES=2500, MAX_TEXT=600, MAX_SECONDS=86400;
const ASPECTS=Object.freeze({'9:16':[1080,1920],'4:5':[1080,1350],'1:1':[1080,1080],'16:9':[1920,1080]});
const STOP=new Set('a an the and or in to of is it you i my we this that with for on are was be been have has had do does did so if but as at by from just very really some your our not can will would should could there here what when how ki ka ke ko se hai hain ho mein me ye yeh aur apna ek bhi tha thi pe par hum tum aap main mujhe mera meri kar kya woh wo nahi ni toh to hi jo us un is ka k'.split(' '));
const PRIORITY=new Set('stop start never always free save money time risk warning avoid mistake best better important why how build create generate caption captions automation zapier n8n ai api revenue cost profit results learn system simple fast faster secure privacy free pricing pakistani pakistan client clients'.split(' '));
function keyword(tokens,cue={}){
 if(Number.isInteger(cue.emphasis)&&cue.emphasis>=0&&cue.emphasis<tokens.length)return cue.emphasis;
 let best=0,score=-Infinity;
 tokens.forEach((t,i)=>{const raw=String(t.text??t),w=raw.toLowerCase().replace(/[^\p{L}\p{N}$%]/gu,'');
 const n=STOP.has(w)||!w?-4:Math.min(w.length,10)*.55+(PRIORITY.has(w)?6:0)+(/[\d$%]/.test(w)?7:0)+(/^[A-Z]{2,5}$/.test(raw)?2:0)+(/[!?]$/.test(raw)?1:0);
 if(n>score){score=n;best=i}});
 return best;
}
function geometry(value){return ASPECTS[value]||ASPECTS['9:16']}
function formatTime(time,separator=','){const ms=Math.round(time*1000),s=Math.floor(ms/1000);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')+separator+String(ms%1000).padStart(3,'0')}
function parseTime(text){
 const m=String(text).match(/^(?:(\d{1,3}):)?(\d{1,2}):(\d{2})[,.](\d{1,3})$/);
 if(!m||Number(m[2])>=60||Number(m[3])>=60)return NaN;
 return Number(m[1]||0)*3600+Number(m[2])*60+Number(m[3])+Number(m[4].padEnd(3,'0'))/1000;
}
function parseSubtitles(raw){
 if(typeof raw!=='string'||raw.length>2*1024*1024)throw Error('Choose subtitles smaller than 2 MB.');
 const blocks=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim().split(/\n\s*\n/),cues=[],errors=[];
 for(const [i,block] of blocks.entries()){
  const lines=block.split('\n');if(/^(NOTE(?:\s|$)|STYLE\s*$|REGION\s*$)/.test(lines[0]))continue;
  const at=lines.findIndex(line=>line.includes('-->'));if(at<0){if(!/^WEBVTT(?:\s|$)/.test(lines[0])&&block.trim())errors.push('Block '+(i+1)+': missing timing.');continue}
  const m=lines[at].trim().match(/^(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/),start=parseTime(m?.[1]),end=parseTime(m?.[2]);
  const text=lines.slice(at+1).join('\n').replace(/<[^>]*>/g,'').replace(/&(amp|lt|gt|nbsp);/g,(_,k)=>({amp:'&',lt:'<',gt:'>',nbsp:' '})[k]).trim();
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||end>MAX_SECONDS||!text||text.length>MAX_TEXT){errors.push('Block '+(i+1)+': invalid time or caption text.');continue}
  cues.push({text,start,end});
  if(cues.length>MAX_CUES)throw Error('Use at most 2,500 captions.');
 }
 return {cues,errors};
}
function toSubtitles(cues,format='srt'){
 if(format==='txt')return cues.map(c=>c.text.replace(/\n/g,' ')).join('\n');
 const vtt=format==='vtt',sep=vtt?'.':',';
 const out=cues.map((c,i)=>(vtt?'':(i+1)+'\n')+formatTime(c.start,sep)+' --> '+formatTime(c.end,sep)+'\n'+(vtt?c.text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'):c.text)).join('\n\n');
 return (vtt?'WEBVTT\n\n':'')+out+'\n';
}
function issues(cues){
 const out=[];let prevEnd=0;
 cues.forEach((c,i)=>{
  const d=c.end-c.start,chars=c.text.replace(/\s+/g,' ').length;
  if(c.start<prevEnd-.025)out.push({index:i,kind:'Overlap',message:'Starts before an earlier caption ends.'});
  if(d<.45)out.push({index:i,kind:'Short cue',message:'Visible for under 0.45 seconds.'});
  if(d>0&&chars/d>22)out.push({index:i,kind:'Reading speed',message:Math.round(chars/d)+' characters/sec; consider shorter text or more time.'});
  if(chars>84)out.push({index:i,kind:'Long cue',message:'More than 84 characters; consider splitting.'});
  prevEnd=Math.max(prevEnd,c.end);
 });
 return out;
}
function replaceText(cues,find,replacement){
 if(!find||find.length>MAX_TEXT||replacement.length>MAX_TEXT)throw Error('Enter a short search term and replacement.');
 const rx=new RegExp(find.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&'),'giu');let count=0,changed=0;
 const result=cues.map(c=>{
  const text=c.text.replace(rx,()=>{count++;return replacement});
  if(text===c.text)return c;
  if(!text.trim()||text.length>MAX_TEXT)throw Error('Replacement would create an empty or overlong caption.');
  changed++;const words=text.trim().split(/\s+/),old=c.words;
  return {...c,text,emphasis:null,words:old?.length===words.length?old.map((w,i)=>({...w,text:words[i]})):null};
 });
 return {cues:result,count,changed};
}
function peaks(pcm,n=360){
 n=Math.min(Math.max(1,Math.floor(n)),Math.max(1,pcm.length),1500);const out=new Float32Array(n);
 for(let i=0;i<n;i++){let max=0;const a=Math.floor(i*pcm.length/n),b=Math.floor((i+1)*pcm.length/n);for(let j=a;j<b;j++)max=Math.max(max,Math.abs(pcm[j]));out[i]=Math.min(1,max)}
 return out;
}
const api={keyword,geometry,formatTime,parseTime,parseSubtitles,toSubtitles,issues,replaceText,peaks};root.ZyvoneCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
