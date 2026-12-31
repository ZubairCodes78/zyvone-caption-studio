/* Progressive, compositor-friendly site motion. No scroll hijacking. */
(()=>{
 'use strict';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const compact=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||navigator.connection?.saveData===true;
 if(compact)document.documentElement.classList.add('motion-lite');
 if(reduce.matches)return;
 const progress=document.createElement('div');progress.className='site-scroll-line';progress.setAttribute('aria-hidden','true');document.body.append(progress);
 // Native scroll timeline where available, one passive event/rAF fallback otherwise.
 if(!CSS.supports('animation-timeline: scroll()')){
  let scheduled=false,max=1;
  const measure=()=>{max=Math.max(1,document.documentElement.scrollHeight-innerHeight);scroll()};
  const scroll=()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;progress.style.setProperty('--scroll-fraction',String(Math.max(0,Math.min(1,scrollY/max))))})};
  addEventListener('scroll',scroll,{passive:true});addEventListener('resize',measure,{passive:true});
  if('ResizeObserver'in window)new ResizeObserver(measure).observe(document.body);measure();
 }
 if(!('IntersectionObserver'in window))return;
 const observed=new WeakSet();
 const selector='.launch-demo,.explore-card,.special-card,.guide-tile,.workflow-heading,.workflow-step,.gallery-heading,.gallery-toolbar,.gallery-item,.section-heading,.feature-card,.privacy-band,.faq-list details,.seo-resources>div,.seo-resources nav a,.founder-card,.launch-bottom,.landing-footer,#editorView .panel,#editorView .headline,.guide-page .guide-content section,.guide-page .related,.guide-page .founder-links,.guide-page footer';
 const reveal=new IntersectionObserver(items=>{
  let i=0;
  for(const {target,isIntersecting} of items){
   if(!isIntersecting)continue;
   reveal.unobserve(target);
   if(reduce.matches)continue;
   target.style.setProperty('--glass-delay',String(Math.min(i++,2)*(compact?22:38))+'ms');
   target.classList.add('glass-reveal');
   target.addEventListener('animationend',()=>target.classList.remove('glass-reveal'),{once:true});
  }
 },{threshold:.05});
 function observe(root){if(root.nodeType!==1)return;const nodes=root.matches(selector)?[root,...root.querySelectorAll(selector)]:root.querySelectorAll(selector);for(const el of nodes){if(!observed.has(el)){observed.add(el);reveal.observe(el)}}}
 observe(document.body);
 const gallery=document.getElementById('galleryGrid');
 if(gallery)new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)observe(node)}).observe(gallery,{childList:true});
})();
