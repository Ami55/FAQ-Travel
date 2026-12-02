import {writeFile,mkdir} from 'node:fs/promises';
import worker from '../worker/index.js';
await mkdir(new URL('../public/',import.meta.url),{recursive:true});
const response=await worker.fetch(new Request('http://localhost/'));
await writeFile(new URL('../public/index.html',import.meta.url),await response.text());
console.log('Built public/index.html; API secrets remain server-side.');
