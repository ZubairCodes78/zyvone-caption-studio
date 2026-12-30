import {cpSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {pages,esc} from './seo-pages.mjs';
import {creator} from './creator.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dist=path.join(root,'dist'),out=path.join(root,'vercel-output');
const cleanUrl=(raw)=>{
 if(!raw)return null;
 try{const u=new URL(raw.includes('://')?raw:'https://'+raw);return u.protocol==='https:'&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash&&!u.port&&u.hostname.includes('.')?u.origin:null}catch{return null}
};
const configured=cleanUrl(process.env.SITE_URL);
if(process.env.SITE_URL&&!configured)throw Error('SITE_URL must be a valid HTTPS origin, e.g. https://captions.zyvone.site');
const production=process.env.VERCEL_ENV==='production'&&!!configured;
const origin=configured||cleanUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL)||cleanUrl(process.env.VERCEL_URL);
const routes=[{slug:'',nav:'Home'},...pages];
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});cpSync(dist,out,{recursive:true});
for(const p of routes){
 const file=path.join(out,p.slug,'index.html');let html=readFileSync(file,'utf8');
 if(origin){
 const home=origin+'/',url=home+(p.slug?p.slug+'/':''),image=origin+'/social-card.png',org=home+'#organization',site=home+'#website',person=home+'about/#person';
 html=html.replace('<!-- ZYVONE_SEO_URLS -->','<link rel="canonical" href="'+esc(url)+'"><meta property="og:url" content="'+esc(url)+'">');
 html=html.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")\/?social-card\.png(")/g,'$1'+esc(image)+'$2');
 html=html.replace(/(<script type="application\/ld\+json" id="(?:product|page)-schema">)(.*?)(<\/script>)/s,(_,a,b,c)=>{
  const old=JSON.parse(b);delete old['@context'];
  const graph=[{'@type':'Person','@id':person,name:creator.name,url:home+'about/',jobTitle:creator.role,sameAs:creator.profiles.map(([,url])=>url),worksFor:{'@id':org}},{'@type':'Organization','@id':org,name:'ZYVONE',url:creator.website,logo:origin+'/brand-mark.png',founder:{'@id':person}},{'@type':'WebSite','@id':site,url:home,name:'ZYVONE Caption Studio',inLanguage:'en',publisher:{'@id':org}}];
  const page={'@type':p.profile?'ProfilePage':p.hub?'CollectionPage':'WebPage','@id':url+'#webpage',url,name:p.title||'Free AI Caption Generator for Reels & Shorts | ZYVONE',description:p.desc||old.description,inLanguage:'en',isPartOf:{'@id':site},publisher:{'@id':org},author:{'@id':person}};
  if(p.profile)page.mainEntity={'@id':person};
  if(p.hub)page.mainEntity={'@type':'ItemList',itemListElement:pages.filter(q=>!q.hub&&!q.profile).map((q,i)=>({'@type':'ListItem',position:i+1,name:q.nav,url:home+q.slug+'/'}))};
  if(p.slug){
   page.breadcrumb={'@id':url+'#breadcrumb'};
   graph.push(page,{'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:home},{'@type':'ListItem',position:2,name:p.nav,item:url}]});
  }else{
   page.mainEntity={'@id':home+'#app'};
   graph.push(page,{...old,'@id':home+'#app',url:home,image,publisher:{'@id':org},creator:{'@id':person},isAccessibleForFree:true});
  }
  return a+JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')+c;
 });
 }
 if(production)html=html.replace('<meta name="robots" content="noindex,nofollow">','<meta name="robots" content="index,follow,max-image-preview:large">');
 writeFileSync(file,html);
}
if(production){
 writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
 writeFileSync(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+routes.map(p=>'<url><loc>'+esc(origin+'/'+(p.slug?p.slug+'/':''))+'</loc></url>').join('\n')+'\n</urlset>\n');
}else{
 // Crawlable noindex allows compliant crawlers to see the robots directive. Use Deployment Protection for secrecy.
 writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\n');
 rmSync(path.join(out,'sitemap.xml'),{force:true});
}
console.log('ZYVONE built to vercel-output. '+(production?'Production SEO enabled for '+origin:'Noindex build; set SITE_URL and use a production deployment to allow indexing.'));
