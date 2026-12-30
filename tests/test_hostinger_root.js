const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)])}
const all=walk('dist');
for(const f of all){
 const root=f.slice(5);
 assert(fs.existsSync(root),'Missing Hostinger root asset '+root);
 if(root!=='robots.txt')assert(fs.readFileSync(f).equals(fs.readFileSync(root)),'Stale or different Hostinger root asset '+root);
}
assert(fs.readFileSync('index.html','utf8').includes('noindex,nofollow'));
assert.equal(fs.readFileSync('robots.txt','utf8'),'User-agent: *\nAllow: /\n');assert(!fs.existsSync('sitemap.xml'));
const ht=fs.readFileSync('.htaccess','utf8');
assert(ht.includes('DirectoryIndex index.html'));assert(ht.includes('Options -Indexes'));assert(ht.includes('ErrorDocument 404 /404.html'));assert(ht.includes('X-Robots-Tag "noindex, nofollow"'));assert(ht.includes('dist|scripts|tests'));assert(ht.includes('Content-Security-Policy'));
console.log(all.length+' Hostinger root assets match dist; noindex and server rules checked.');
