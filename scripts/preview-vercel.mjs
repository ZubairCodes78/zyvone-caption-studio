// Local-only development server with production-equivalent security headers.
// Run through npm run dev; never deploy this Node server to Vercel.
import {createServer} from 'node:http';
import {createReadStream,statSync,readFileSync,existsSync} from 'node:fs';
import path from 'node:path';import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
execFileSync(process.execPath,[path.join(base,'scripts/build-vercel.mjs')],{env:{...process.env,VERCEL_ENV:'preview'},stdio:'inherit'});
const root=path.join(base,'vercel-output');
const config=JSON.parse(readFileSync(path.join(base,'vercel.json'),'utf8'));
const common=Object.fromEntries(config.headers[0].headers.map(x=>[x.key,x.value]));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.woff':'font/woff','.mp4':'video/mp4','.txt':'text/plain; charset=utf-8','.xml':'application/xml'};
const server=createServer((req,res)=>{
 for(const [k,v] of Object.entries(common))res.setHeader(k,v);res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex');
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
 let route;try{route=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400);res.end();return;}
 let file=path.resolve(root,'.'+route);if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(400);res.end();return;}
 if(existsSync(file)&&statSync(file).isDirectory()){if(!route.endsWith('/')){res.writeHead(308,{Location:route+'/'});res.end();return}file=path.join(file,'index.html')}
 const found=existsSync(file)&&statSync(file).isFile();if(!found)file=path.join(root,'404.html');const size=statSync(file).size;
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.setHeader('Accept-Ranges','bytes');
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
 if(found&&range){const start=Number(range[1]),end=range[2]?Math.min(size-1,Number(range[2])):size-1;if(start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}res.writeHead(206,{'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':end-start+1});if(req.method==='HEAD')res.end();else createReadStream(file,{start,end}).pipe(res);return;}
 res.writeHead(found?200:404,{'Content-Length':size});if(req.method==='HEAD')res.end();else createReadStream(file).pipe(res);
});
const argument=(key)=>{const i=process.argv.indexOf(key);return i>=0?process.argv[i+1]:undefined};
server.listen(Number(argument('--port')||process.env.PORT||4173),argument('--host')||'127.0.0.1',()=>console.log('Header-aware preview listening on '+server.address().port));
