/* Render metrics: observed video position, reserved container-finalization phase. */
(function(root){
'use strict';
const bounded=(v,lo,hi)=>Math.min(hi,Math.max(lo,Number.isFinite(v)?v:lo));
function calculate({phase='prepare',current=0,duration=0,elapsed=0,previous=0}={}){
 const total=Math.max(0,Number.isFinite(duration)?duration:0),processed=bounded(current,0,total);
 const progress=phase==='complete'?100:phase==='convert'?98:phase==='finalize'?96:phase==='render'?(total?1+Math.floor(processed/total*94):1):0;
 return {percent:phase==='complete'?100:Math.min(99,Math.max(bounded(previous,0,99),progress)),processed,total,elapsed:Math.max(0,Number.isFinite(elapsed)?elapsed:0),remaining:phase==='render'&&total?Math.max(0,Math.ceil(total-processed)):null};
}
function clock(seconds){let s=Math.max(0,Math.floor(Number.isFinite(seconds)?seconds:0));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
const profiles=Object.freeze({high:{video:9000000,audio:160000,label:'High quality'},balanced:{video:6000000,audio:128000,label:'Balanced'},compact:{video:3500000,audio:96000,label:'Smaller file'}});
function filename(input,extension){const stem=String(input||'').replace(/\.(mp4|webm)$/i,'').replace(/[^\p{L}\p{N} _.-]/gu,'-').replace(/^[.\s-]+|[.\s-]+$/g,'').slice(0,85)||'ZYVONE-captioned';return stem+'.'+(extension==='webm'?'webm':'mp4')}
const api={calculate,clock,profiles,filename};root.ZyvoneRender=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
