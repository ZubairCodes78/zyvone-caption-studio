import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {creator,socialIcon} from './creator.mjs';

const glyphs={
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 menu:'<path d="M5 9h14M5 15h14"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
 lock:'<rect x="5.5" y="10" width="13" height="10" rx="2.5"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3"/>',
 save:'<path d="M5 3.5h12l3 3V20H4V3.5h1Zm3 0v6h8v-6M8 20v-6h8v6"/>',
 folder:'<path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M3 10h18"/>',
};
const icon=(name,cls='')=>'<svg class="chrome-icon '+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+glyphs[name]+'</svg>';
const brand=(href,footer=false)=>'<a class="'+(footer?'chrome-footer-brand':'brand chrome-brand')+'" href="'+href+'" aria-label="ZYVONE Caption Studio home"><img class="brand-mark" src="/brand-mark.png?v=2.6" width="42" height="42" alt="ZYVONE Caption Studio logo"><span class="chrome-brand-text"><strong>ZYVONE<span class="chrome-brand-dot">.</span></strong><small>Caption Studio</small></span></a>';
const navLinks=[
 ['Home','/',''],['Templates','/#templates','templates'],['How it works','/how-it-works/','how-it-works'],['Features','/features/','features'],['Tools','/free-tools/','free-tools'],['Guides','/caption-guides/','caption-guides']
];
export function siteHeader(page={slug:''}){
 const home=!page.slug, homeHref=home?'#home':'/', editor=home?'#editor':'/#editor';
 const links=navLinks.map(([label,url,slug])=>{
  const href=home&&url==='/'?'#home':home&&url==='/#templates'?'#templates':url;
  const current=page.slug===slug?' aria-current="page"':((page.tool&&slug==='free-tools')||(!home&&!page.tool&&!page.toolHub&&slug==='caption-guides'&&!page.layout&&!page.profile))?' aria-current="location"':'';
  return '<a href="'+href+'"'+current+'>'+label+'</a>';
 }).join('');
 return '<header class="'+(home?'top':'guide-header')+' premium-header" id="siteHeader">'+brand(homeHref)+'<nav class="chrome-nav" id="primaryNavigation" aria-label="Main navigation">'+links+'</nav><a href="'+editor+'"'+(home?' id="openEditor"':'')+' class="nav-cta chrome-cta"><span>Open studio</span>'+icon('arrow')+'</a><button type="button" class="chrome-menu" aria-controls="primaryNavigation" aria-expanded="false" aria-label="Open navigation">'+icon('menu','menu-open-icon')+icon('close','menu-close-icon')+'</button>'+(home?'<div class="top-actions chrome-editor-actions" id="editorActions" hidden><span id="mode" class="mode">ZYVONE AI · v2.7</span><label class="file-button"><input id="upload" type="file" accept="video/*" hidden>'+icon('upload')+'<span class="desktop-label">Upload video</span><span class="phone-label">Upload</span></label><button id="export" class="primary">'+icon('download')+'<span class="desktop-label">Export video</span><span class="phone-label">Export</span></button></div>':'')+'</header>';
}
export function siteFooter(home=false){
 const h=home?'#home':'/',t=home?'#templates':'/#templates',e=home?'#editor':'/#editor';
 const group=(title,links)=>'<div class="chrome-footer-column"><h2>'+title+'</h2><ul>'+links.map(([name,href])=>'<li><a href="'+href+'">'+name+'</a></li>').join('')+'</ul></div>';
 const socials=creator.profiles.map(([label,url])=>'<a href="'+url+'" rel="me noopener noreferrer" target="_blank" aria-label="'+label+'" title="'+label+'">'+socialIcon(label)+'</a>').join('');
 return '<footer class="'+(home?'landing-footer ':'')+'premium-footer"><div class="chrome-footer-grid"><div class="chrome-footer-intro">'+brand(h,true)+'<p>Generate animated captions for your next Reel or Short.</p><a class="chrome-footer-cta" href="'+e+'">Open studio '+icon('arrow')+'</a></div>'+group('Product',[['Templates',t],['How it works','/how-it-works/'],['Features','/features/']])+group('Resources',[['Free tools','/free-tools/'],['Caption guides','/caption-guides/'],['Help &amp; FAQ','/help/'],['Privacy &amp; preferences','/privacy/']])+'<div class="chrome-footer-creator"><h2>Connect</h2><a class="chrome-creator-name" href="/about/">Muhammad Zubair</a><p>Founder &amp; developer</p><nav class="chrome-socials" aria-label="Founder social links">'+socials+'</nav><a class="chrome-agency" href="'+creator.website+'" target="_blank" rel="noopener noreferrer">A ZYVONE product <span aria-hidden="true">↗</span></a></div></div><div class="chrome-footer-bottom"><span>© ZYVONE · Caption Studio</span><a class="chrome-footer-case" href="https://www.zyvone.site/work/caption-studio" target="_blank" rel="noopener noreferrer">Project case study <span aria-hidden="true">↗</span></a></div></footer>';
}
export function editorFooter(){
 return '<footer class="workspace-footer"><div class="workspace-footer-info">'+icon('lock')+'<div><strong>Private workspace</strong><span>Developed by Muhammad Zubair</span></div></div><div class="workspace-footer-actions"><button id="saveProject" class="text-button">'+icon('save')+'<span>Save style &amp; captions</span></button><label class="text-button"><input id="loadProject" type="file" accept=".json" hidden>'+icon('folder')+'<span>Open saved project</span></label></div></footer>';
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)&&process.argv[2]){
 const file=process.argv[2];let html=readFileSync(file,'utf8');
 html=html.replace(/<header class="top(?: premium-header)?"[\s\S]*?<\/header>/,siteHeader());
 html=html.replace(/<footer class="landing-footer(?: premium-footer)?"[\s\S]*?<\/footer>/,siteFooter(true));
 html=html.replace(/<footer(?: class="workspace-footer")?>(?:(?!<\/footer>)[\s\S])*?id="saveProject"(?:(?!<\/footer>)[\s\S])*?<\/footer>/,editorFooter());
 if(!html.includes('/site-chrome.css?v=1'))html=html.replace(/(<link rel="stylesheet" href="theme\.css[^"]*">)/,'$1<link rel="stylesheet" href="/site-chrome.css?v=1"><script defer src="/site-chrome.js?v=1"></script>');
 html=html.replace(/app\.js\?v=2\.6(?:\.\d+)?"/g,'app.js?v=2.7"');
 writeFileSync(file,html);
}
