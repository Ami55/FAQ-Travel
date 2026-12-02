import assert from'node:assert/strict';
import {Readable,Writable}from'node:stream';
import {once}from'node:events';
import handler from'../api/[route].js';
import worker from'../worker/index.js';
const names=['VERCEL','APP_PASSWORD','OPENAI_API_KEY'];const before=Object.fromEntries(names.map(n=>[n,process.env[n]]));
async function invoke(path,body={},headers={}){const req=Readable.from([]);Object.assign(req,{url:path,method:path==='/api/config'?'GET':'POST',headers:{host:'example.com',origin:'https://example.com','content-type':'application/json',...headers},body});const parts=[];const res=new Writable({write(chunk,encoding,cb){parts.push(Buffer.from(chunk));cb()}});res.headersSent=false;res.writeHead=(status,values)=>{res.statusCode=status;res.headers=values;res.headersSent=true};res.flushHeaders=()=>{};const finished=once(res,'finish');await handler(req,res);await finished;return{status:res.statusCode,text:Buffer.concat(parts).toString()}}
try{
 process.env.VERCEL='1';process.env.OPENAI_API_KEY='server-secret-test';delete process.env.APP_PASSWORD;
 assert.equal((await invoke('/api/research')).status,400);
 process.env.APP_PASSWORD='access-test';assert.equal((await invoke('/api/research')).status,400);
 const config=await invoke('/api/config');assert.equal(JSON.parse(config.text).configured,true);assert.ok(!config.text.includes('server-secret-test'));assert.ok(!config.text.includes('access-test'));
 const validation=await invoke('/api/research',{});assert.equal(validation.status,400);assert.ok(!validation.text.includes('server-secret-test'));
 const badOrigin=await invoke('/api/research',{}, {origin:'https://other.example'});assert.equal(badOrigin.status,403);
 const html=await(await worker.fetch(new Request('http://localhost/'),{OPENAI_API_KEY:'server-secret-test'})).text();assert.ok(!html.includes('server-secret-test'));assert.ok(!html.includes('Paste your API key'));assert.match(html,/Bulk CSV/);assert.ok(!html.includes('App access password'));assert.ok(!html.includes('x-app-password'));
 const actualFetch=globalThis.fetch;globalThis.fetch=async(url,options)=>{assert.equal(options.headers.Authorization,'Bearer server-secret-test');return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({answers:Array.from({length:20},(_,i)=>({number:i+1,answer:'Supported answer '+i,source_ids:i?[1]:[999],status:'supported',review_note:''}))})}]}]})};
 const response=await worker.fetch(new Request('https://example.com/api/answers',{method:'POST',headers:{origin:'https://example.com','content-type':'application/json'},body:JSON.stringify({questions:Array.from({length:20},(_,i)=>'Question '+i+'?'),researchContext:'Cited facts',sources:[{id:1,url:'https://example.com/source'}]})}),{OPENAI_API_KEY:'server-secret-test'});assert.equal(response.status,200);const result=await response.json();assert.equal(result.answers.length,20);assert.equal(result.answers[0].status,'needs_review');assert.equal(result.answers[1].status,'supported');globalThis.fetch=actualFetch;
 console.log('PASS: server-only API key; password-free production access; origin protection; sanitized config; Node adapter; 20 answer generation and unsupported-source review flags.');
}finally{for(const n of names)if(before[n]===undefined)delete process.env[n];else process.env[n]=before[n]}
