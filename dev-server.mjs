// Servidor local de demonstração: arquivos estáticos + API com banco em memória. Não é usado no Netlify.
import http from 'node:http';import {readFile} from 'node:fs/promises';import {extname,join} from 'node:path';import {createApp} from './lib/server.mjs';
class MemoryStore{m=new Map();n=0;async get(k){return structuredClone(this.m.get(k)?.data||null)}async getWithMetadata(k){return structuredClone(this.m.get(k)||null)}async setJSON(k,d,o={}){const old=this.m.get(k);if(o.onlyIfNew&&old||o.onlyIfMatch&&old?.etag!==o.onlyIfMatch)return{modified:false};const etag=String(++this.n);this.m.set(k,{data:structuredClone(d),etag});return{modified:true,etag}}async delete(k){this.m.delete(k)}}
const port=Number(process.env.PORT||8888),origin='http://localhost:'+port;
const app=createApp({store:new MemoryStore(),env:{ADMIN_EMAIL:'admin@santissima.test',SETUP_TOKEN:'t'.repeat(40),APP_ORIGIN:origin}});
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.jpeg':'image/jpeg'};
http.createServer(async(req,res)=>{const url=new URL(req.url,origin);
 if(url.pathname==='/api/central'){const chunks=[];for await(const c of req)chunks.push(c);const r=await app.handle(new Request(origin+url.pathname,{method:req.method,headers:{...req.headers,'x-nf-client-connection-ip':'127.0.0.1'},body:req.method==='POST'?Buffer.concat(chunks):undefined}));
  const hdr={};r.headers.forEach((v,k)=>hdr[k]=v);res.writeHead(r.status,hdr);return res.end(Buffer.from(await r.arrayBuffer()));}
 let f=url.pathname==='/'?'/index.html':url.pathname;try{const body=await readFile(join('public',f));res.writeHead(200,{'content-type':types[extname(f)]||'application/octet-stream'});res.end(body)}catch{const body=await readFile('public/index.html');res.writeHead(200,{'content-type':types['.html']});res.end(body)}
}).listen(port,()=>console.log('central em '+origin));
