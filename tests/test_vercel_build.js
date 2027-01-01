const assert=require('node:assert/strict'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
const run=(env)=>execFileSync(process.execPath,['scripts/build-vercel.mjs'],{env:{...process.env,SITE_URL:'',VERCEL_ENV:'',...env},stdio:'pipe'});
const read=name=>fs.readFileSync('vercel-output/'+name,'utf8');
const routes=['','english-captions/','hinglish-captions/','reels-shorts-captions/','animated-caption-templates/','help/','privacy/','instagram-reels-caption-generator/','youtube-shorts-caption-generator/','hindi-roman-caption-generator/','urdu-roman-caption-generator/','srt-subtitle-editor/','caption-readability-guide/','video-captions-no-watermark/','caption-guides/','about/','how-it-works/','features/','free-tools/','subtitle-converter/','subtitle-to-text/','subtitle-checker/','audio-video-to-text/'];
const conf=JSON.parse(fs.readFileSync('vercel.json','utf8')),headers=Object.fromEntries(conf.headers[0].headers.map(x=>[x.key,x.value]));
try{
 run({VERCEL_ENV:'production',SITE_URL:'https://captions.example.com'});
 const titles=new Set();
 for(const r of routes){
  const h=read(r+'index.html');assert(h.includes('rel="canonical" href="https://captions.example.com/'+r+'"'));
  assert(h.includes('content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"'));
  assert(h.includes('https://captions.example.com/social-card.png'));if(['subtitle-converter/','subtitle-to-text/','subtitle-checker/','audio-video-to-text/'].includes(r)){assert(!h.includes('/analytics.js?v=1'));assert(h.includes('data-tool='));}else assert(h.includes('/analytics.js?v=1'));
  assert(read('sitemap.xml').includes('<loc>https://captions.example.com/'+r+'</loc>'));
  assert.equal((h.match(/<h1(?:\s|>)/g)||[]).length,1);
  const title=h.match(/<title>(.*?)<\/title>/s)[1];assert(!titles.has(title));titles.add(title);
  const visibleTitle=title.replace(/&(?:amp|quot|lt|gt|#39);/g,'x');
  assert(visibleTitle.length<=55,'Long title: '+r+' ('+visibleTitle.length+' characters)');
  for(const img of h.match(/<img\b[^>]*>/gi)||[]){
   const alt=img.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
   assert(alt,'Missing image alt: '+r+' '+img);
   assert((alt[1]??alt[2]).trim()||/aria-hidden="true"|role="presentation"/i.test(img),'Empty image alt without explicit decorative role: '+r+' '+img);
  }
  const graph=JSON.parse(h.match(/<script type="application\/ld\+json" id="(?:product|page)-schema">(.*?)<\/script>/s)[1])['@graph'];
  assert(graph.some(x=>['WebPage','ProfilePage','CollectionPage'].includes(x['@type'])&&x.url==='https://captions.example.com/'+r));assert(graph.some(x=>x['@type']==='Organization'&&x['@id']==='https://www.zyvone.site/#organization'));assert(graph.some(x=>x['@type']==='Person'&&x.name==='Muhammad Zubair'&&x['@id']==='https://www.zyvone.site/#zubair'&&x.sameAs.includes('https://x.com/ZubairAttari37')&&x.sameAs.length===5));assert(h.includes('Muhammad Zubair'));
  if(r)assert(graph.some(x=>x['@type']==='BreadcrumbList'));else assert(graph.some(x=>x['@type']==='SoftwareApplication'&&x.offers.price==='0'&&x.subjectOf.url==='https://www.zyvone.site/work/caption-studio'));
 }
 assert(read('index.html').includes('href="/free-tools/"'));assert(read('free-tools/index.html').includes('href="/subtitle-converter/"'));assert(read('audio-video-to-text/index.html').includes('WebApplication'));
 assert(read('robots.txt').includes('Allow: /'));assert(read('robots.txt').includes('Sitemap: https://captions.example.com/sitemap.xml'));
 assert(read('404.html').includes('noindex,nofollow'));
 assert.equal((read('sitemap.xml').match(/<loc>/g)||[]).length,routes.length);
 assert(read('index.html').includes('href="/hinglish-captions/"'));assert(read('index.html').includes('href="https://www.zyvone.site/work/caption-studio"'));assert(read('about/index.html').includes('href="https://www.zyvone.site/work/caption-studio"'));assert(read('index.html').includes('https://www.instagram.com/zubair_zyvone1/'));assert(read('about/index.html').includes('https://x.com/ZubairAttari37'));assert(read('caption-guides/index.html').includes('href="/srt-subtitle-editor/"'));assert(read('index.html').includes('href="/how-it-works/"'));assert(read('index.html').includes('href="/features/"'));assert(read('how-it-works/index.html').includes('Step 4'));assert(read('features/index.html').includes('Animated typography'));
 run({VERCEL_ENV:'preview',SITE_URL:'https://captions.example.com'});
 for(const r of routes)assert(read(r+'index.html').includes('noindex,nofollow'));
 assert(!fs.existsSync('vercel-output/sitemap.xml'));
 run({VERCEL_ENV:'production',VERCEL_PROJECT_PRODUCTION_URL:'some.vercel.app'});
 assert(read('index.html').includes('noindex,nofollow'));
 assert.throws(()=>run({VERCEL_ENV:'production',SITE_URL:'http://captions.example.com'}));
 assert(headers['Content-Security-Policy'].includes("script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net"));assert(headers['Content-Security-Policy'].includes('https://www.googletagmanager.com/gtm.js;'));assert(read('analytics.js').includes('GTM-MJLKVCQC'));
 assert(!/script-src[^;]*'unsafe-inline'/.test(headers['Content-Security-Policy']));assert(headers['Content-Security-Policy'].includes("frame-ancestors 'none'"));
 assert(headers['Strict-Transport-Security']);assert.equal(headers['X-Content-Type-Options'],'nosniff');assert.equal(conf.trailingSlash,true);
 console.log('23-page SEO and founder identity, canonical URLs, concise unique titles/H1s, image alts, JSON-LD graph, sitemap, 404/noindex safeguards and Vercel headers passed.');
}finally{fs.rmSync('vercel-output',{recursive:true,force:true});}
