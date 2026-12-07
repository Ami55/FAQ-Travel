import http from 'node:http';
import {readFile} from 'node:fs/promises';
import handler from '../api/[route].js';
import worker from '../worker/index.js';
const assets={'/approved-paris.js':'approved-paris.js','/bulk.js':'bulk.js','/csv.js':'csv.js','/project-input.csv':'project-input.csv','/template.csv':'template.csv','/paris-demo-input.csv':'paris-demo-input.csv','/paris-demo-output.csv':'paris-demo-output.csv'};
http.createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname;if(path.startsWith('/api/'))return handler(req,res);if(path==='/'){const response=await worker.fetch(new Request('http://localhost/'));res.writeHead(200,{'Content-Type':'text/html'});return res.end(await response.text())}if(assets[path]){res.writeHead(200,{'Content-Type':path.endsWith('.js')?'text/javascript':'text/csv'});return res.end(await readFile(new URL('../public/'+assets[path],import.meta.url)))}res.writeHead(404);res.end('Not found')}catch{res.writeHead(500);res.end('Development server error')}}).listen(4173,'127.0.0.1',()=>console.log('Local: http://localhost:4173'));
