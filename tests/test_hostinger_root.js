const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const origin='https://captions-zyvone.site';
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)])}
try{
 // Compare generated public files against a fresh production build. The dist HTML
 // intentionally stays noindex for local/preview use.
 execFileSync(process.execPath,['scripts/build-vercel.mjs'],{env:{...process.env,SITE_URL:origin,VERCEL_ENV:'production',VERCEL_URL:'',VERCEL_PROJECT_PRODUCTION_URL:''}});
 const all=walk('vercel-output');
 for(const f of all){
  const root=f.slice('vercel-output/'.length);
  assert(fs.existsSync(root),'Missing Hostinger root asset '+root);
  assert(fs.readFileSync(f).equals(fs.readFileSync(root)),'Stale or different Hostinger root asset '+root);
 }
 const html=fs.readFileSync('index.html','utf8');
 assert(html.includes('content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"'));
 assert(html.includes('href="'+origin+'/"'));assert(!html.includes('noindex,nofollow'));
 assert(fs.readFileSync('dist/index.html','utf8').includes('noindex,nofollow'));
 assert(fs.readFileSync('404.html','utf8').includes('noindex,nofollow'));
 const robot=fs.readFileSync('robots.txt','utf8'),map=fs.readFileSync('sitemap.xml','utf8');
 assert(robot.includes('Sitemap: '+origin+'/sitemap.xml'));assert(robot.includes('Allow: /'));assert(robot.includes('Disallow: /scripts/'));
 assert.equal((map.match(/<loc>/g)||[]).length,23);
 assert(map.includes('<loc>'+origin+'/hinglish-captions/</loc>'));
 const ht=fs.readFileSync('.htaccess','utf8');
 assert(ht.includes('DirectoryIndex index.html'));assert(ht.includes('Options -Indexes'));assert(ht.includes('ErrorDocument 404 /404.html'));assert(!ht.includes('X-Robots-Tag "noindex, nofollow"'));assert(ht.includes('dist|scripts|tests'));assert(ht.includes('Content-Security-Policy'));
 assert(ht.includes('<Files "404.html">'));assert(ht.includes('X-Robots-Tag "noindex"'));
 console.log(all.length+' Hostinger production assets, canonical sitemap, public crawl and protected 404/source rules verified.');
}finally{fs.rmSync('vercel-output',{recursive:true,force:true})}
