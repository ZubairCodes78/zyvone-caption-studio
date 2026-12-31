// Public profiles confirmed by the founder and existing creator plan.
export const creator={name:'Muhammad Zubair',role:'Founder & full-stack SaaS developer',website:'https://www.zyvone.site/',profiles:[
 ['LinkedIn','https://www.linkedin.com/in/zubair-zyvone/'],
 ['Instagram','https://www.instagram.com/zubair_zyvone1/'],
 ['YouTube','https://www.youtube.com/@zubair_zyvone'],
 ['X','https://x.com/ZubairAttari37'],
 ['GitHub','https://github.com/ZubairCodes78'],
]};
const glyphs={
 LinkedIn:'<path d="M5 3.5h14A1.5 1.5 0 0 1 20.5 5v14a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5Z" fill="currentColor"/><path d="M7 10v7m0-10v.1M11 17v-7m0 3c0-4 6-4 6 0v4" fill="none" stroke="#f2e5e7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
 Instagram:'<rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.7" r="1.2"/>',
 YouTube:'<path d="M21 7.2c-.3-1.3-1.3-2.1-2.5-2.3C16.6 4.6 12 4.6 12 4.6s-4.6 0-6.5.3C4.3 5.1 3.3 5.9 3 7.2c-.3 1.8-.3 4.8-.3 4.8s0 3 .3 4.8c.3 1.3 1.3 2.1 2.5 2.3 1.9.3 6.5.3 6.5.3s4.6 0 6.5-.3c1.2-.2 2.2-1 2.5-2.3.3-1.8.3-4.8.3-4.8s0-3-.3-4.8Z"/><path d="M10 8.5 16 12l-6 3.5Z" fill="#f2e5e7"/>',
 X:'<path d="M4 3h4.6l4.6 6.1L18.5 3H21l-6.7 7.9L21 21h-4.6l-5-6.9L5.6 21H3l7.3-8.6L4 3Zm2.2 1.6 11 14.8h1.6L7.8 4.6Z"/>',
 GitHub:'<path d="M12 2.3a9.7 9.7 0 0 0-3 18.9c.5.1.7-.2.7-.5v-1.9c-2.8.6-3.4-1.2-3.4-1.2-.5-1.1-1.2-1.4-1.2-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 1 1.6 2.4 1.1 3 .8.1-.7.4-1.1.6-1.4-2.2-.3-4.5-1.1-4.5-4.8 0-1.1.4-1.9 1-2.6-.1-.2-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.2 9.2 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.5.1 2.7.6.7 1 1.5 1 2.6 0 3.7-2.3 4.5-4.5 4.8.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A9.7 9.7 0 0 0 12 2.3Z"/>'
};
export const socialIcon=name=>'<svg class="social-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24">'+glyphs[name]+'</svg>';
export const socialLinks=()=>creator.profiles.map(([name,url])=>'<a href="'+url+'" rel="me noopener noreferrer" target="_blank">'+socialIcon(name)+'<span class="social-name">'+name+'</span><span class="social-arrow" aria-hidden="true">↗</span></a>').join('');
