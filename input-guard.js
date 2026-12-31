/* Bounded, typed input validation for browser-local files and project data. */
(function(root){
'use strict';
const LIMITS=Object.freeze({videoBytes:512*1024*1024,subtitleBytes:2*1024*1024,projectBytes:4*1024*1024,cues:2500,cueText:600,words:150,scriptChars:30000,maxSeconds:24*60*60});
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const rec=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const finite=(x)=>typeof x==='number'&&Number.isFinite(x);
const time=x=>finite(x)&&x>=0&&x<=LIMITS.maxSeconds;
const bounded=(v,max)=>typeof v==='string'&&v.length<=max;
function checkFile(file,kind){
 if(!file||typeof file.size!=='number'||!Number.isFinite(file.size)||file.size<=0)throw Error('Choose a non-empty file.');
 const rules={video:[LIMITS.videoBytes,/\.(mp4|m4v|mov|webm|ogv|ogg|mkv|avi|3gp|mpeg|mpg)$/i],subtitle:[LIMITS.subtitleBytes,/\.(srt|vtt|json)$/i],project:[LIMITS.projectBytes,/\.json$/i]};
 const [max,ext]=rules[kind]||[];if(!max)throw Error('Unsupported file type.');
 if(file.size>max)throw Error(kind==='video'?'Choose a video under 512 MB.':'This file is too large. Choose a smaller subtitle or project file.');
 if(!ext.test(String(file.name||'')))throw Error(kind==='video'?'Choose a supported video file, preferably MP4.':'Choose a supported subtitle or project file.');
 if(kind==='video'&&file.type&&!/^video\//i.test(file.type)&&!['application/octet-stream','application/mp4','application/ogg','application/x-matroska'].includes(file.type))throw Error('Choose a supported video file.');
}
function cues(input){
 if(!Array.isArray(input)||!input.length||input.length>LIMITS.cues)throw Error('Choose a subtitle or project with 1–2,500 valid captions.');
 return input.map(c=>{
 if(!rec(c)||!bounded(c.text,LIMITS.cueText)||!c.text.trim()||!time(c.start)||!time(c.end)||c.end<=c.start)throw Error('A caption has invalid text or timing.');
 const out={text:c.text,start:c.start,end:c.end,words:null,emphasis:null};
 if(Array.isArray(c.words)&&c.words.length<=LIMITS.words&&c.words.every(w=>rec(w)&&bounded(w.text,LIMITS.cueText)&&w.text.trim()&&time(w.start)&&time(w.end)&&w.end>w.start&&w.start>=c.start-.02&&w.end<=c.end+.02))out.words=c.words.map(w=>({text:w.text,start:w.start,end:w.end}));
 if(Number.isInteger(c.emphasis)&&c.emphasis>=0&&c.emphasis<c.text.trim().split(/\s+/).length)out.emphasis=c.emphasis;
 return out;
 });
}
function style(input,defaults,allowed){
 if(!rec(input)||typeof input.style!=='string'||!allowed.style.includes(input.style))throw Error('Unknown caption style.');
 const out={...defaults};const range={x:[0,100],y:[0,100],scale:[50,170],width:[32,100],wordLimit:[0,8],lineSpacing:[70,160],tracking:[-5,12],wordSpacing:[50,150],speed:[100,800],intensity:[0,100]};
 for(const [key,[min,max]] of Object.entries(range)){if(own(input,key)&&finite(input[key])&&input[key]>=min&&input[key]<=max)out[key]=input[key];}
 for(const [key,values] of Object.entries(allowed)){if(own(input,key)&&typeof input[key]==='string'&&values.includes(input[key]))out[key]=input[key];}
 for(const k of ['shadow','exitMotion','smartHighlight'])if(typeof input[k]==='boolean')out[k]=input[k];
 for(const k of ['ink','accent'])if(typeof input[k]==='string'&&/^#[0-9a-f]{6}$/i.test(input[k]))out[k]=input[k];
 return out;
}
function project(value,defaults,allowed){
 if(!rec(value)||value.version!==1||!Array.isArray(value.cues))throw Error('Invalid caption project.');
 return {style:style(value.style,defaults,allowed),cues:value.cues.length?cues(value.cues):[]};
}
function script(value){if(!bounded(value,LIMITS.scriptChars))throw Error('Use a script of 30,000 characters or fewer.');return value;}
const api={LIMITS,checkFile,cues,project,style,script};root.ZyvoneInputGuard=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
