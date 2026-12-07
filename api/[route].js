import {Readable} from 'node:stream';
import worker from '../worker/index.js';
export const config={maxDuration:300};
export default async function handler(req,res){
 const env=process.env;const path=new URL(req.url,'http://localhost').pathname;
 const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
 if(path==='/api/config')return send(200,{configured:!!env.OPENAI_API_KEY});
 if(!['/api/research','/api/answers'].includes(path))return send(404,{error:'Not found.'});
 if(req.method!=='POST')return send(405,{error:'Use POST.'});
 if(path==='/api/answers'&&!env.OPENAI_API_KEY)return send(503,{error:'Set OPENAI_API_KEY in the server environment.'});
 const origin=(req.headers['x-forwarded-proto']==='http'?'http':'https')+'://'+req.headers.host;
 const local=!env.VERCEL&&/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host||'');
 const url=(local?'http://'+req.headers.host:origin)+req.url;
 const abort=new AbortController();res.on('close',()=>{if(!res.writableEnded)abort.abort()});
 try{
  let body;if(req.body!==undefined)body=typeof req.body==='string'?req.body:JSON.stringify(req.body);else{const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>130000)return send(413,{error:'Request too large.'});chunks.push(chunk)}body=Buffer.concat(chunks)}
  if(Buffer.byteLength(body)>130000)return send(413,{error:'Request too large.'});
  const response=await worker.fetch(new Request(url,{method:'POST',headers:req.headers,body,signal:abort.signal}),env);
  res.writeHead(response.status,Object.fromEntries(response.headers));res.flushHeaders();
  if(response.body)Readable.fromWeb(response.body).on('error',()=>res.destroy()).pipe(res);else res.end();
 }catch{if(!res.headersSent)send(500,{error:'The server could not process this request.'});else res.end()}
}
