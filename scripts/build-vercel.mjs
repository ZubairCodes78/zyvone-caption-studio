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
if(process.env.SITE_URL&&!configured)throw Error('SITE_URL must be a valid HTTPS origin, e.g. https://captions-zyvone.site');
const production=process.env.VERCEL_ENV==='production'&&!!configured;
const origin=configured||cleanUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL)||cleanUrl(process.env.VERCEL_URL);
const routes=[{slug:'',nav:'Home'},...pages];
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});cpSync(dist,out,{recursive:true});
for(const p of routes){
 const file=path.join(out,p.slug,'index.html');let html=readFileSync(file,'utf8');
 // Public analytics bootstrap is first-party and uses optional consent. It never loads on an editing document.
 if(!p.tool)html=html.replace(/(<script defer src="(?:\/)?glass-motion\.js[^"]*"><\/script>)/,'<script defer src="/analytics.js?v=1"></script>$1');
 html=html.replace(/theme\.css\?v=2\.6(?:\.1)?"/g,'theme.css?v=2.6.2"').replace(/app\.js\?v=2\.6(?:\.1)?"/g,'app.js?v=2.6.2"');

 if(origin){
 const home=origin+'/',url=home+(p.slug?p.slug+'/':''),image=origin+'/social-card.png',org='https://www.zyvone.site/#organization',site=home+'#website',person='https://www.zyvone.site/#zubair',app=home+'#app';
 html=html.replace('<!-- ZYVONE_SEO_URLS -->','<link rel="canonical" href="'+esc(url)+'"><meta property="og:url" content="'+esc(url)+'">');
 html=html.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")\/?social-card\.png(")/g,'$1'+esc(image)+'$2');
 html=html.replace(/(<script type="application\/ld\+json" id="(?:product|page)-schema">)(.*?)(<\/script>)/s,(_,a,b,c)=>{
  const old=JSON.parse(b);delete old['@context'];
  const graph=[{'@type':'Person','@id':person,name:creator.name,url:home+'about/',jobTitle:creator.role,sameAs:creator.profiles.map(([,url])=>url),worksFor:{'@id':org}},{'@type':'Organization','@id':org,name:'ZYVONE',url:creator.website,logo:'https://www.zyvone.site/app-icon.png',founder:{'@id':person}},{'@type':'WebSite','@id':site,url:home,name:'ZYVONE Caption Studio',inLanguage:'en',publisher:{'@id':org}}];
  const page={'@type':p.profile?'ProfilePage':(p.hub||p.toolHub)?'CollectionPage':'WebPage','@id':url+'#webpage',url,name:p.title||'Free AI Caption Generator for Reels & Shorts | ZYVONE',description:p.desc||old.description,inLanguage:'en',isPartOf:{'@id':site},publisher:{'@id':org},author:{'@id':person},primaryImageOfPage:{'@type':'ImageObject',url:image,width:1200,height:630}};
  if(p.profile)page.mainEntity={'@id':person};
  else page.about={'@id':app};
  if(p.toolHub)page.mainEntity={'@type':'ItemList',itemListElement:pages.filter(q=>q.tool).map((q,i)=>({'@type':'ListItem',position:i+1,name:q.nav,url:home+q.slug+'/'}))};
  if(p.tool)page.mainEntity={'@id':url+'#tool'};
  if(p.hub)page.mainEntity={'@type':'ItemList',itemListElement:pages.filter(q=>!q.hub&&!q.profile).map((q,i)=>({'@type':'ListItem',position:i+1,name:q.nav,url:home+q.slug+'/'}))};
  if(p.slug){
   if(p.tool)graph.push({'@type':'WebApplication','@id':url+'#tool',name:p.title,url,description:p.desc,applicationCategory:'MultimediaApplication',operatingSystem:'Web browser',isAccessibleForFree:true,offers:{'@type':'Offer',price:'0',priceCurrency:'USD'},publisher:{'@id':org},isPartOf:{'@id':app}});
   page.breadcrumb={'@id':url+'#breadcrumb'};
   graph.push({'@type':'SoftwareApplication','@id':app,name:'ZYVONE Caption Studio',url:home,applicationCategory:'MultimediaApplication',operatingSystem:'Web browser',isAccessibleForFree:true,publisher:{'@id':org}},page,{'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:home},{'@type':'ListItem',position:2,name:p.nav,item:url}]});
  }else{
   page.mainEntity={'@id':app};
   graph.push(page,{...old,'@id':app,url:home,image,publisher:{'@id':org},creator:{'@id':person},provider:{'@id':org},isAccessibleForFree:true,softwareVersion:'2.7.0',availableLanguage:['English','Hindi','Urdu'],subjectOf:{'@type':'CreativeWork','@id':'https://www.zyvone.site/work/caption-studio#case-study',url:'https://www.zyvone.site/work/caption-studio',name:'ZYVONE Caption Studio case study'}});
  }
  return a+JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')+c;
 });
 }
 if(production)html=html.replace('<meta name="robots" content="noindex,nofollow">','<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">');
 writeFileSync(file,html);
}
if(production){
 writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\nDisallow: /dist/\nDisallow: /scripts/\nDisallow: /tests/\nDisallow: /vercel-output/\nDisallow: /node_modules/\nDisallow: /.git/\n\nSitemap: '+origin+'/sitemap.xml\n');
 writeFileSync(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+routes.map(p=>'<url><loc>'+esc(origin+'/'+(p.slug?p.slug+'/':''))+'</loc></url>').join('\n')+'\n</urlset>\n');
}else{
 // Crawlable noindex allows compliant crawlers to see the robots directive. Use Deployment Protection for secrecy.
 writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\n');
 rmSync(path.join(out,'sitemap.xml'),{force:true});
}
console.log('ZYVONE built to vercel-output. '+(production?'Production SEO enabled for '+origin:'Noindex build; set SITE_URL and use a production deployment to allow indexing.'));
