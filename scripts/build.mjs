import {writeFile,mkdir} from 'node:fs/promises';
import worker from '../worker/index.js';
await mkdir(new URL('../public/',import.meta.url),{recursive:true});
const response=await worker.fetch(new Request('http://localhost/'));
await writeFile(new URL('../public/index.html',import.meta.url),await response.text());
console.log('Built public/index.html; API secrets remain server-side.');

// Static, downloadable before/after demo: no credentials or API calls.
const {PARIS_PRIMARY}=await import('../public/approved-paris.js');
const {required,prepareSheet,fillQuestions,put,exportCSV}=await import('../public/csv.js');
const headers=[...required,...Array.from({length:20},(_,i)=>['FAQ '+(i+1),'Answer '+(i+1)]).flat()];
const row=['demo-paris-001','https://www.toursbylocals.com/tours/france/paris','private tours in Paris','','','',...Array(40).fill('')];
await writeFile(new URL('../public/paris-demo-input.csv',import.meta.url),exportCSV({headers,rows:[row]}));
const sheet=prepareSheet([headers,[...row]]);fillQuestions(sheet,sheet.rows[0],{questions:PARIS_PRIMARY.map(question=>({question}))});put(sheet,sheet.rows[0],'FAQ Status','questions_ready');
await writeFile(new URL('../public/paris-demo-output.csv',import.meta.url),exportCSV(sheet));
console.log('Built Paris CSV demo: blank input and primary-only filled output.');
