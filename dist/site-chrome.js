/* Native, progressively enhanced mobile navigation shared by all public pages. */
(()=>{
 'use strict';
 const head=document.querySelector('.premium-header'),menu=head?.querySelector('.chrome-menu'),nav=head?.querySelector('.chrome-nav');
 if(!head||!nav||!menu)return;
 head.classList.add('has-chrome-menu');
 const desktop=matchMedia('(min-width: 881px)');
 const opened=()=>menu.getAttribute('aria-expanded')==='true';
 const setOpen=(open,focus=false)=>{
  if(open&&(desktop.matches||document.body.classList.contains('editing')))return;
  menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  nav.classList.toggle('is-open',open);
  if(focus)menu.focus();
 };
 menu.addEventListener('click',()=>setOpen(!opened()));
 nav.addEventListener('click',e=>{if(e.target.closest('a'))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened()){e.preventDefault();setOpen(false,true)}});
 document.addEventListener('pointerdown',e=>{if(opened()&&!head.contains(e.target))setOpen(false)},{passive:true});
 window.addEventListener('hashchange',()=>setOpen(false));
 desktop.addEventListener?.('change',()=>setOpen(false));
})();
