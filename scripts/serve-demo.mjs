import http from 'node:http';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const allowed=new Map([
 ['/demo/', ['demo/index.html','text/html; charset=utf-8']],
 ['/demo/index.html', ['demo/index.html','text/html; charset=utf-8']],
 ['/demo/preview.css', ['demo/preview.css','text/css; charset=utf-8']],
 ['/demo/visual-demo.css', ['demo/visual-demo.css','text/css; charset=utf-8']],
 ['/demo/preview.js', ['demo/preview.js','text/javascript; charset=utf-8']],
 ['/app/globals.css', ['app/globals.css','text/css; charset=utf-8']],
 ['/app/visual-system.css', ['app/visual-system.css','text/css; charset=utf-8']],
]);
const port=Number(process.env.PORT||4173);
const server=http.createServer(async(req,res)=>{
 const pathname=new URL(req.url||'/',`http://localhost:${port}`).pathname;
 if(pathname==='/'){res.writeHead(302,{Location:'/demo/'});res.end();return}
 const asset=allowed.get(pathname);
 if(!asset){res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');return;}
 try{const file=await readFile(path.resolve(base,asset[0]));res.writeHead(200,{'Content-Type':asset[1],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(file)}
 catch{res.writeHead(500);res.end('Failed to load file')}
});
server.listen(port,'127.0.0.1',()=>console.log(`FitFlow demo: http://localhost:${port}/demo/`));
