import assert from 'node:assert/strict';
import worker from '../worker/index.js';
const base='http://localhost:4173';
const send=(body,origin=base)=>worker.fetch(new Request(base+'/api/research',{method:'POST',headers:{Origin:origin,'content-type':'application/json'},body:JSON.stringify(body)}),{OPENAI_API_KEY:'mock'});
assert.equal((await send({})).status,400);
assert.equal((await send({},'https://other.example')).status,403);
assert.equal((await send({apiKey:'mock',seed:'',notes:'',url:''})).status,400);
const actualFetch=globalThis.fetch;let calls=0;
const categories=['Finding & Booking','Pricing & Costs','Comparisons & Alternatives','Guide & Provider Evaluation','Benefits & Outcomes','Booking Process','Trust & Credibility','Destination-Specific Requirements','Tour Flexibility','Risks & Objections'];
const candidates=Array.from({length:40},(_,i)=>({question:'Which booking decision '+i+' matters?',category:categories[i%10],rationale:'Fixture rationale',source_ids:[1,999],scores:[80,80,80,80,80,80]}));
const fanoutCategories=['Finding booking options','Comparing booking channels','Price and total cost','Value and alternatives','Choosing the guide','Reviews and trust','Tour itinerary and duration','Customization and traveler fit','Logistics and availability','Booking risks and flexibility'];
const fanoutFixture={branches:fanoutCategories.map((category,i)=>({category,queries:Array.from({length:[7,6,5,4,3,2,1,0,6,3][i]},(_,j)=>'Rome booking option '+i+' '+j)}))};
let selected=Array.from({length:20},(_,i)=>i);
const captured=[];
globalThis.fetch=async(url,options)=>{assert.equal(url,'https://api.openai.com/v1/responses');const body=JSON.parse(options.body);captured.push(body);assert.equal(body.store,false);calls++;if(body.text?.format?.name==='query_fanout'){assert.equal(body.model,'gpt-6-luna');assert.equal(body.reasoning.effort,'none');assert.equal(body.tools,undefined);assert.ok(!body.input.includes('existing_faqs_and_context'));}if(body.text?.format?.name==='query_fanout')return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(fanoutFixture)}]}]});if(body.tools)assert.ok(body.input.includes(fanoutFixture.branches[0].queries[0]));else assert.ok(body.input.includes('QUERY FANOUT'));const output=body.tools?[{type:'web_search_call',status:'completed'},{type:'message',content:[{type:'output_text',text:'Fixture research',annotations:[{type:'url_citation',url:'https://example.com/research',title:'Fixture source'}]}]}]:[{type:'message',content:[{type:'output_text',text:JSON.stringify({summary:'Fixture',candidates,selected,coverage:categories.map(category=>({category,assessment:'Assessed'})),limitations:[]})}]}];return Response.json({status:'completed',output})};
const good=await send({apiKey:'mock',seed:'Rome private tours',notes:'',url:''});assert.equal(good.status,200);const data=await good.json();assert.equal(data.questions.length,20);assert.equal(data.questions[0].score,80);assert.deepEqual(data.questions[0].source_ids,[1]);assert.equal(calls,3);assert.equal(data.fanout.branches.length,10);assert.deepEqual(data.fanout.branches.map(b=>b.queries.length),[7,6,5,4,3,2,1,0,6,3]);
// Publishing metadata must never influence any of the three provider requests.
captured.length=0;
const intentInput={seed:'private tours in Paris',targetQuery:'book a private Paris guide',travelerContext:'family with limited walking'};
const firstIntent=await(await send({...intentInput,url:'https://destination-one.example/paris',scope:'city',notes:'OLD_PAGE_CONTENT_MARKER',seoTitle:'SEO_MARKER'})).json();
const firstPrompts=structuredClone(captured);captured.length=0;
const secondIntent=await(await send({...intentInput,url:'https://destination-two.example/another-page',scope:'tour',notes:'DIFFERENT_PAGE_CONTENT',seoTitle:'DIFFERENT_SEO'})).json();
assert.equal(firstPrompts.length,3);assert.ok(firstPrompts[2].instructions.includes('Approved wording reference'));assert.ok(firstPrompts[2].instructions.includes('Do not combine where to book'));assert.ok(firstPrompts.every(body=>body.instructions.includes('Booking-channel selection is a core funnel')));assert.ok(firstPrompts.every(body=>body.instructions.includes('we sell private tours led by local guides')));assert.ok(firstPrompts.every(body=>body.instructions.includes('Audience stage: consideration')));assert.ok(firstPrompts.every(body=>body.instructions.includes('Apply this gate to all 40 candidates')));assert.deepEqual(captured,firstPrompts);
assert.ok(JSON.stringify(firstPrompts).includes(intentInput.targetQuery));
assert.ok(JSON.stringify(firstPrompts).includes(intentInput.travelerContext));
assert.ok(!JSON.stringify(firstPrompts).includes('destination-one.example'));
assert.ok(!JSON.stringify(firstPrompts).includes('OLD_PAGE_CONTENT_MARKER'));
assert.equal(firstIntent.researchMode,'adaptive-fanout-v6');
assert.equal(secondIntent.publishingUrl,'https://destination-two.example/another-page');
captured.length=0;
await send({...intentInput,url:'',pageType:'Shore excursion'});
assert.ok(captured.every(body=>body.input.includes('Shore excursion')));
assert.equal((await send({...intentInput,url:'',pageType:'Invalid'})).status,400);
console.log('PASS: changing publishing URL, old page scope/content, or SEO metadata leaves all three provider requests identical; seed, target query and traveler needs drive generation.');
selected=Array(20).fill(0);assert.equal((await send({apiKey:'mock',seed:'Rome',notes:'',url:''})).status,502);
globalThis.fetch=async()=>Response.json({error:{message:'secret provider message'}},{status:401});const bad=await send({apiKey:'mock',seed:'Rome',notes:'',url:''});assert.equal(bad.status,502);assert.match((await bad.json()).error,/rejected/);
globalThis.fetch=actualFetch;
console.log('PASS: input validation, origin protection, three-stage workflow (mocked), 20-question validation, scoring, citation IDs, duplicate selection rejection, sanitized auth errors. Live provider call NOT tested.');
// Progress must be delivered before either provider request completes.
const streamSend=(body,signal)=>worker.fetch(new Request(base+'/api/research',{method:'POST',headers:{Origin:base,'content-type':'application/json',Accept:'application/x-ndjson'},body:JSON.stringify(body),signal}),{OPENAI_API_KEY:'mock'});
const fixture={apiKey:'mock',seed:'Rome',notes:'',url:''};
let release;const gate=new Promise(resolve=>{release=resolve});
const validSelected=Array.from({length:20},(_,i)=>i);
globalThis.fetch=async(url,options)=>{await gate;const body=JSON.parse(options.body);assert.equal(body.reasoning.effort,body.text?.format?.name==='query_fanout'?'none':'low');assert.equal(body.model,body.text?.format?.name==='query_fanout'?'gpt-6-luna':'gpt-6.2-astra');if(body.text?.format?.name==='query_fanout'){assert.equal(body.model,'gpt-6-luna');assert.equal(body.reasoning.effort,'none');assert.equal(body.tools,undefined);assert.ok(!body.input.includes('existing_faqs_and_context'));}if(body.text?.format?.name==='query_fanout')return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(fanoutFixture)}]}]});return Response.json({status:'completed',output:body.tools?[{type:'web_search_call',status:'completed'},{type:'message',content:[{type:'output_text',text:'Fixture research',annotations:[{type:'url_citation',url:'https://example.com/research',title:'Fixture source'}]}]}]:[{type:'message',content:[{type:'output_text',text:JSON.stringify({summary:'Fixture',candidates,selected:validSelected,coverage:categories.map(category=>({category,assessment:'Assessed'})),limitations:[]})}]}]})};
const streamed=await streamSend(fixture);assert.match(streamed.headers.get('content-type'),/ndjson/);
const reader=streamed.body.getReader();const first=new TextDecoder().decode((await reader.read()).value);assert.match(first,/Validating/);release();
let text=first;for(;;){const{value,done}=await reader.read();if(done)break;text+=new TextDecoder().decode(value)}
const events=text.trim().split('\n').map(JSON.parse);assert.deepEqual(events.filter(e=>e.type==='stage').map(e=>e.stage),[0,1,2,3]);assert.equal(events.find(e=>e.type==='fanout').data.branches.length,10);assert.ok(events.findIndex(e=>e.type==='fanout')<events.findIndex(e=>e.stage===2));assert.equal(events.at(-1).type,'result');assert.equal(events.at(-1).data.questions.length,20);
globalThis.fetch=async()=>{throw new DOMException('fixture timeout','TimeoutError')};
const timed=await streamSend(fixture);const timedEvents=(await timed.text()).trim().split('\n').map(JSON.parse);assert.equal(timedEvents.at(-1).type,'error');assert.match(timedEvents.at(-1).message,/Query fanout did not finish within 90 seconds/);
let upstreamSignal;
globalThis.fetch=async(url,options)=>{upstreamSignal=options.signal;return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('stopped','AbortError')),{once:true}))};
const canceled=await streamSend(fixture);const cancelReader=canceled.body.getReader();await cancelReader.read();await cancelReader.read();assert.ok(upstreamSignal);await cancelReader.cancel();assert.equal(upstreamSignal.aborted,true);
globalThis.fetch=actualFetch;
// Compile the actual browser script and verify export delimiters.
const html=await(await worker.fetch(new Request(base))).text();
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const vm=await import('node:vm');new vm.Script(code);
const delimiter=code.match(/buffer.indexOf\((.*?)\)/)[1];assert.equal(vm.runInNewContext(delimiter),'\n');
assert.match(html,/Cancel research/);assert.match(html,/Model rating:/);assert.match(html,/Practical priority/);
console.log('PASS: progress arrives before provider completion; stages 0/1/2/3; complete streamed result; stage-specific timeout; cancellation aborts upstream; browser script parses and NDJSON delimiter is correct.');

const fanoutDelimiter=code.match(/b.category\+('.*?')/)[1];assert.equal(vm.runInNewContext(fanoutDelimiter),'\n');
// A failed later stage must still deliver the completed fanout before the error.
globalThis.fetch=async(url,options)=>{const body=JSON.parse(options.body);if(body.text?.format?.name==='query_fanout'){assert.equal(body.model,'gpt-6-luna');assert.equal(body.reasoning.effort,'none');assert.equal(body.tools,undefined);assert.ok(!body.input.includes('existing_faqs_and_context'));}if(body.text?.format?.name==='query_fanout')return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(fanoutFixture)}]}]});throw new DOMException('fixture timeout','TimeoutError')};
const partialEvents=(await(await streamSend(fixture)).text()).trim().split('\n').map(JSON.parse);assert.ok(partialEvents.some(e=>e.type==='fanout'));assert.equal(partialEvents.at(-1).type,'error');assert.match(partialEvents.at(-1).message,/Web research did not finish within 90 seconds/);
fanoutFixture.branches[0].queries[1]=fanoutFixture.branches[0].queries[0];assert.equal((await send(fixture)).status,502);globalThis.fetch=actualFetch;
console.log('PASS: distinct fanout generated before research, passed to research and selection, streamed independently, preserved on later failure, duplicate fanout rejected, copy delimiter valid.');

assert.equal(data.additionalQuestions.length,20);assert.equal(new Set([...data.questions,...data.additionalQuestions].map(q=>q.question)).size,40);assert.ok(data.additionalQuestions.every(q=>!data.questions.some(selected=>selected.question===q.question)));assert.ok(data.additionalQuestions.every((q,i,a)=>i===0||a[i-1].score>=q.score));assert.match(html,/More questions/);console.log('PASS: 20 additional candidates, disjoint from selected FAQs, ordered by score, rendered in a separate section.');
