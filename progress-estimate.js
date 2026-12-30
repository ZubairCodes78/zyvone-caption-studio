/* Overall caption progress is an estimate, anchored to observed processing stages. */
(function(root){
'use strict';
const ranges={read:[1,9],prepare:[10,63],recognize:[64,92],roman:[93,98],complete:[100,100]};
function estimate({phase='read',elapsed=0,duration=0,engine='base',bytes=0,total=0,previous=0}={}){
 const [floor,cap]=ranges[phase]||[0,0];let value=floor;
 const sec=Math.max(0,Number(elapsed)||0);
 if(phase==='read') value=floor+(cap-floor)*(1-Math.exp(-sec/2));
 if(phase==='prepare'){
  // The expected model payload is a conservative reference, not a reported transfer total.
  const expected=engine==='tiny'?44*1024*1024:80*1024*1024;
  const observed=Math.max(0,Math.min(.985,(Number(bytes)||0)/Math.max(expected,Number(total)||0)));
  value=Math.max(10+48*observed,10+15*(1-Math.exp(-sec/9)));
 }
 if(phase==='recognize'){
  const time=Math.max(5,(Number(duration)||0)*(engine==='tiny'?.28:.5));
  value=floor+(cap-floor)*(1-Math.exp(-sec/time));
 }
 if(phase==='roman') value=floor+(cap-floor)*(1-Math.exp(-sec/1.5));
 if(phase==='complete') return 100;
 return Math.max(previous,Math.min(cap,Math.floor(value)));
}
const api={estimate};root.CaptionProgress=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
