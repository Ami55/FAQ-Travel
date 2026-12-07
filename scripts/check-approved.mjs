import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../worker/index.js';
import {PARIS_PRIMARY,PARIS_ADDITIONAL,PARIS_SET_VERSION,isApprovedParisSeed} from '../public/approved-paris.js';
import * as csv from '../public/csv.js';

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
assert.equal(digest(PARIS_PRIMARY),'858ce2f83d00875152405835101c31d08725a6ff2334a0af7ec5b667ddf734d8');
assert.equal(digest(PARIS_ADDITIONAL),'dfb893d3f6f81ba8096f735da1204c0e9ae1c5ba3a35e0ab8f7c8e001e10f436');
assert.equal(PARIS_PRIMARY.length,20);assert.equal(PARIS_ADDITIONAL.length,20);
assert.equal(isApprovedParisSeed('private tours in Rome'),false);
assert.equal(isApprovedParisSeed('private Louvre tours in Paris'),false);
assert.equal(isApprovedParisSeed('private tours in Paris','Country'),false);

const base='http://localhost:4173';
const originalFetch=globalThis.fetch;
let providerCalls=0;
globalThis.fetch=async()=>{providerCalls++;throw new Error('Approved questions must not invoke AI')};
const request=()=>new Request(base+'/api/research',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({seed:'private tours in Paris',url:'https://publication.example/paris'})});
try {
 const res=await worker.fetch(request(),{});assert.equal(res.status,200);const data=await res.json();
 assert.equal(data.mode,'approved');assert.equal(data.researchMode,PARIS_SET_VERSION);
 assert.deepEqual(data.questions.map(q=>q.question),PARIS_PRIMARY);
 assert.deepEqual(data.additionalQuestions.map(q=>q.question),PARIS_ADDITIONAL);
 assert.ok(data.questions.every(q=>q.score===undefined));
 assert.deepEqual(data.additionalQuestions.map(q=>q.rank),Array.from({length:20},(_,i)=>i+21));
 const req=request();req.headers.set('Accept','application/x-ndjson');
 const stream=await worker.fetch(req,{});const events=(await stream.text()).trim().split('\n').map(JSON.parse);
 assert.equal(events.at(-1).type,'result');assert.deepEqual(events.at(-1).data.questions.map(q=>q.question),PARIS_PRIMARY);
 assert.equal(providerCalls,0);
}finally{globalThis.fetch=originalFetch}

// Exercise the real browser export while viewing the Additional tab.
const html=await(await worker.fetch(new Request(base))).text();
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const elements=new Map();const blobs=[];
const element=id=>{if(!elements.has(id))elements.set(id,{value:'',textContent:'',innerHTML:'',hidden:false,disabled:false,files:[],classList:{toggle(){}},setAttribute(){},removeAttribute(){},showModal(){},close(){},focus(){},replaceChildren(){},append(){},scrollIntoView(){},querySelectorAll(){return[]}});return elements.get(id)};
const document={getElementById:element,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({style:{},children:[],click(){},append(...nodes){this.children.push(...nodes)}})};
const context=vm.createContext({document,window:{addEventListener(){}},structuredClone,Blob,URL:{createObjectURL(blob){blobs.push(blob);return'blob:test'},revokeObjectURL(){}},navigator:{clipboard:{writeText:async()=>{}}},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},fetch:async()=>({json:async()=>({configured:false})}),AbortController,AbortSignal,Date});
vm.runInContext(code,context);
assert.match(element('workspace').innerHTML,/APPROVED · Exact wording/);
assert.match(element('questions').innerHTML,/What should I look for when choosing a private Paris tour/);
vm.runInContext("tab='additional';render();",context);
assert.match(element('questions').innerHTML,/What time should I book a Seine cruise/);
element('csv').onclick();
const exported=csv.parseCSV(await blobs.at(-1).text()).map(r=>r[0]);
assert.deepEqual(exported,PARIS_PRIMARY);
assert.ok(!exported.includes(PARIS_ADDITIONAL[0]));

// Exercise actual CSV upload -> approved research -> primary-only fill -> download.
const columns=[...csv.required,'productType','place','FAQ 1','Answer 1'];
const input=['001','https://publication.example/paris','','','','','Tour','paris',PARIS_PRIMARY[0],'Existing answer remains unchanged.'];
const raw=csv.exportCSV({headers:columns,rows:[input]});
element('bulk-file').files=[{name:'test.csv',size:raw.length,text:async()=>raw}];
const bulkContext=vm.createContext({...csv,PARIS_SET_VERSION,isApprovedParisSeed,document,window:{queryStudioHeaders:()=>({'Content-Type':'application/json',Accept:'application/x-ndjson'}),addEventListener(){}},Blob,URL:{createObjectURL(blob){blobs.push(blob);return'blob:bulk'},revokeObjectURL(){}},setTimeout:()=>0,AbortController,AbortSignal,TextDecoder,fetch:async(path,options)=>{if(path==='/project-input.csv')return new Response(await readFile(new URL('../public/project-input.csv',import.meta.url),'utf8'));assert.equal(path,'/api/research');return worker.fetch(new Request(base+path,{...options,headers:{...options.headers,Origin:base}}),{})}});
const bulk=(await readFile(new URL('../public/bulk.js',import.meta.url),'utf8')).replace(/^import[^\n]*\n/gm,'');
vm.runInContext(bulk,bulkContext);
await element('bulk-file').onchange();
await element('bulk-start').onclick();
assert.match(element('bulk-message').textContent,/1 ready/);
element('bulk-export').onclick();
const saved=csv.prepareSheet(csv.parseCSV(await blobs.at(-1).text()));
assert.deepEqual(Array.from({length:20},(_,i)=>csv.value(saved,saved.rows[0],'FAQ '+(i+1))),PARIS_PRIMARY);
assert.equal(csv.value(saved,saved.rows[0],'Answer 1'),'Existing answer remains unchanged.');
assert.equal(csv.value(saved,saved.rows[0],'Answer 2'),'');
assert.equal(csv.value(saved,saved.rows[0],'Page id'),'001');
assert.equal(saved.headers.filter(h=>/^FAQ \d+$/.test(h)).length,20);
assert.ok(!saved.rows[0].some(v=>PARIS_ADDITIONAL.includes(v)));
console.log('PASS: all 40 approved strings pinned verbatim; no paid calls for Paris; Additional visible but both single-page and actual bulk CSV exports contain only the primary 20; existing answers and metadata preserved.');

const demoInput=csv.prepareSheet(csv.parseCSV(await readFile(new URL('../public/paris-demo-input.csv',import.meta.url),'utf8')));
const demoOutput=csv.prepareSheet(csv.parseCSV(await readFile(new URL('../public/paris-demo-output.csv',import.meta.url),'utf8')));
assert.equal(demoInput.rows.length,1);assert.equal(demoOutput.rows.length,1);
assert.ok(Array.from({length:20},(_,i)=>csv.value(demoInput,demoInput.rows[0],'FAQ '+(i+1))).every(q=>q===''));
assert.deepEqual(Array.from({length:20},(_,i)=>csv.value(demoOutput,demoOutput.rows[0],'FAQ '+(i+1))),PARIS_PRIMARY);
for(const name of csv.required)assert.equal(csv.value(demoInput,demoInput.rows[0],name),csv.value(demoOutput,demoOutput.rows[0],name));
assert.ok(Array.from({length:20},(_,i)=>csv.value(demoOutput,demoOutput.rows[0],'Answer '+(i+1))).every(a=>a===''));
assert.match(html,/PARIS DEMO/);assert.match(html,/Try CSV demo/);assert.match(html,/How does the CSV get filled/);
console.log('PASS: downloadable Paris input/output demo has exactly 20 primary questions, no additional questions or answers, and unchanged metadata.');

const fixedMatrix=csv.parseCSV(await readFile(new URL('../public/project-input.csv',import.meta.url),'utf8'));
await element('load-project').onclick();
assert.match(element('bulk-message').textContent,/Input ready/);
assert.match(element('city-selection').textContent,/1 selected/);
vm.runInContext("selectRows([sheet.rows.findIndex(r=>value(sheet,r,'productType')==='Tour'&&value(sheet,r,'place').toLowerCase()==='paris'),sheet.rows.findIndex(r=>value(sheet,r,'productType')==='Tour'&&value(sheet,r,'place').toLowerCase()==='rome')])",bulkContext);
assert.match(element('city-selection').textContent,/2 selected/);
vm.runInContext("selectRows([sheet.rows.findIndex(r=>value(sheet,r,'productType')==='Tour'&&value(sheet,r,'place').toLowerCase()==='paris')])",bulkContext);
assert.match(element('city-selection').textContent,/1 selected/);
await element('bulk-start').onclick();
element('bulk-export').onclick();
const projectMatrix=csv.parseCSV(await blobs.at(-1).text());
assert.equal(projectMatrix.length,fixedMatrix.length);
for(let i=1;i<fixedMatrix.length;i++)for(let j=0;j<fixedMatrix[0].length;j++){
 const isParis=fixedMatrix[i][fixedMatrix[0].indexOf('place')]==='paris'&&fixedMatrix[i][fixedMatrix[0].indexOf('productType')]==='Tour';
 const faq=/^FAQ (\d+)$/.exec(fixedMatrix[0][j]);
 if(isParis&&faq&&!fixedMatrix[i][j])assert.equal(projectMatrix[i][j],PARIS_PRIMARY[Number(faq[1])-1]);
 else assert.equal(projectMatrix[i][j],fixedMatrix[i][j]);
}
console.log('PASS: fixed inventory loads all 1,843 rows; only selected Paris receives primary FAQs; all original cells in every other row and all metadata/answers remain unchanged.');

element('additional-export').onclick();
const extraMatrix=csv.parseCSV(await blobs.at(-1).text());
assert.equal(extraMatrix.length,2);assert.equal(extraMatrix[0][3],'Additional 1');assert.deepEqual(extraMatrix[1].slice(3),PARIS_ADDITIONAL);
const beforeAdditional=vm.runInContext('JSON.stringify(sheet)',bulkContext);
await element('additional-run').onclick();
assert.equal(vm.runInContext('JSON.stringify(sheet)',bulkContext),beforeAdditional);
element('bulk-checkpoint').onclick();const savedCheckpoint=await blobs.at(-1).text();
assert.equal(JSON.parse(savedCheckpoint).jobs.filter(j=>j.additional?.length===20).length,1);
element('bulk-file').files=[{name:'saved.json',size:savedCheckpoint.length,text:async()=>savedCheckpoint}];await element('bulk-file').onchange();
element('additional-export').onclick();assert.deepEqual(csv.parseCSV(await blobs.at(-1).text())[1].slice(3),PARIS_ADDITIONAL);
console.log('PASS: Additional CSV contains only the separate 20; primary sheet unchanged; Additional sets survive checkpoint export and restore.');

// Browser restart recovery must not repeat completed paid work.
const storage=new Map();const localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)};
bulkContext.window.localStorage=localStorage;
vm.runInContext('persistProgress()',bulkContext);
assert.match(element('save-status').textContent,/Saved automatically/);
const preserved=vm.runInContext('JSON.stringify(sheet)',bulkContext);
const priorFetch=bulkContext.fetch;let replayCalls=0;
bulkContext.fetch=async()=>{replayCalls++;throw new Error('No network allowed for completed recovery')};
vm.runInContext('sheet=null;jobs=[]',bulkContext);
assert.equal(vm.runInContext('restoreProgress()',bulkContext),true);
assert.equal(vm.runInContext('JSON.stringify(sheet)',bulkContext),preserved);
await element('bulk-start').onclick();await element('additional-run').onclick();assert.equal(replayCalls,0);
assert.equal(vm.runInContext('JSON.stringify(sheet)',bulkContext),preserved);
bulkContext.fetch=priorFetch;
const previousSnapshot=JSON.parse(storage.get('query-studio-bulk-progress-v1'));
const parisIndex=previousSnapshot.sheet.rows.findIndex(r=>r[previousSnapshot.sheet.headers.indexOf('place')].toLowerCase()==='paris'&&r[previousSnapshot.sheet.headers.indexOf('productType')]==='Tour');
previousSnapshot.jobs[parisIndex].status='running';storage.set('query-studio-bulk-progress-v1',JSON.stringify(previousSnapshot));
vm.runInContext('sheet=null;jobs=[]',bulkContext);assert.equal(vm.runInContext('restoreProgress()',bulkContext),true);
assert.equal(vm.runInContext('jobs['+parisIndex+'].status',bulkContext),'questions_ready');
await element('load-project').onclick();assert.equal(vm.runInContext('JSON.stringify(sheet)',bulkContext),preserved);
console.log('PASS: autosave restores all rows and Additional sets without network calls; completed work skips generation; interrupted work restores safely; reloading included input preserves completed work.');
