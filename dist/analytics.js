/* Optional public-page GTM container. Never load third-party analytics into a media editing document. */
(()=>{
 'use strict';
 const ID='GTM-MJLKVCQC',KEY='zyvone-analytics-v1';
 let editorDocument=location.hash==='#editor',loaded=false,banner=null;
 const get=()=>{try{return localStorage.getItem(KEY)}catch{return null}};
 const set=value=>{try{localStorage.setItem(KEY,value)}catch{}};
 const api={get loaded(){return loaded},enterEditor(){editorDocument=true;banner?.remove();banner=null;return loaded}};
 window.ZyvoneAnalytics=api;
 if(editorDocument||!['captions-zyvone.site','www.captions-zyvone.site'].includes(location.hostname))return;
 window.dataLayer=window.dataLayer||[];
 window.gtag=function(){window.dataLayer.push(arguments)};
 window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
 function load(){
  if(loaded||editorDocument||location.hash==='#editor')return;
  loaded=true;window.gtag('consent','update',{analytics_storage:'granted'});window.gtag('js',new Date());
  window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
  const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtm.js?id='+ID;document.head.append(script);
 }
 function choose(allow){
  set(allow?'allow':'decline');banner?.remove();banner=null;
  if(allow)load();else if(loaded){window.gtag('consent','update',{analytics_storage:'denied'});location.reload()}
 }
 function show(){
  if(editorDocument||location.hash==='#editor'||banner)return;
  banner=document.createElement('aside');banner.className='analytics-consent';banner.setAttribute('aria-label','Analytics preferences');
  const copy=document.createElement('div'),heading=document.createElement('strong'),p=document.createElement('p'),link=document.createElement('a');
  heading.textContent='Help us improve Caption Studio';p.textContent='Optional website analytics. Your videos and captions are not part of this tracking. ';link.href='/privacy/';link.textContent='Privacy';p.append(link);copy.append(heading,p);
  const actions=document.createElement('div');actions.className='analytics-actions';
  for(const [label,allow] of [['Decline',false],['Allow analytics',true]]){const b=document.createElement('button');b.type='button';b.textContent=label;if(allow)b.className='primary';b.onclick=()=>choose(allow);actions.append(b)}
  banner.append(copy,actions);document.body.append(banner);
 }
 const preference=document.createElement('button');preference.type='button';preference.className='analytics-settings';preference.textContent='Analytics preferences';preference.onclick=show;
 if(location.pathname==='/privacy/'||location.pathname==='/privacy/index.html'){document.querySelector('.guide-main')?.append(preference)}
 if(get()==='allow')load();else if(get()!=='decline')show();
 addEventListener('hashchange',()=>{if(location.hash==='#editor')api.enterEditor()});
})();
