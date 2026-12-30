/* Motion is progressive enhancement: the content is always readable without JS. */
(()=>{
 'use strict';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduce.matches)return;
 const progress=document.createElement('div');progress.className='site-scroll-line';progress.setAttribute('aria-hidden','true');document.body.append(progress);
 let scheduled=false;
 const scroll=()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;const max=document.documentElement.scrollHeight-innerHeight;const f=max>0?Math.max(0,Math.min(1,scrollY/max)):0;progress.style.setProperty('--scroll-fraction',String(f));})};
 addEventListener('scroll',scroll,{passive:true});addEventListener('resize',scroll,{passive:true});scroll();
 if(!('IntersectionObserver'in window))return;
 const done=new WeakSet(),observed=new WeakSet();
 const reveal=new IntersectionObserver(items=>{for(const item of items){if(!item.isIntersecting||done.has(item.target))continue;done.add(item.target);reveal.unobserve(item.target);item.target.classList.add('glass-reveal');item.target.addEventListener('animationend',()=>item.target.classList.remove('glass-reveal'),{once:true});}},{threshold:.08,rootMargin:'0px 0px -15px 0px'});
 const selector='.launch-copy,.launch-demo,.explore-card,.special-card,.guide-tile,.workflow-heading,.workflow-step,.gallery-heading,.gallery-toolbar,.gallery-item,.section-heading,.feature-card,.privacy-band,.faq-list details,.seo-resources>div,.seo-resources nav a,.founder-card,.launch-bottom,.landing-footer,#editorView .panel,#editorView .headline,.guide-page article>h1,.guide-page .lead,.guide-page .guide-content section,.guide-page .related,.guide-page .founder-links,.guide-page footer';
 const observe=()=>{document.querySelectorAll(selector).forEach((el,i)=>{if(observed.has(el))return;observed.add(el);el.style.setProperty('--glass-delay',String((i%3)*42)+'ms');reveal.observe(el)});scroll()};
 observe();
 const gallery=document.getElementById('galleryGrid');if(gallery)new MutationObserver(observe).observe(gallery,{childList:true});
})();
