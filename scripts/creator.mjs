// Public profiles confirmed by the founder and existing creator plan.
export const creator={name:'Muhammad Zubair',role:'Founder & full-stack SaaS developer',website:'https://zyvone.site/',profiles:[
 ['LinkedIn','https://www.linkedin.com/in/zubair-zyvone/'],
 ['Instagram','https://www.instagram.com/zubair_zyvone1/'],
 ['YouTube','https://www.youtube.com/@zubair_zyvone'],
 ['X','https://x.com/ZubairAttari37'],
 ['GitHub','https://github.com/ZubairCodes78'],
]};
export const socialLinks=()=>creator.profiles.map(([name,url])=>'<a href="'+url+'" rel="me noopener noreferrer" target="_blank">'+name+'</a>').join('');
