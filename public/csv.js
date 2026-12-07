export function parseCSV(text){
 text=text.replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',quoted=false,closed=false;
 const endCell=()=>{row.push(cell);cell='';closed=false};const endRow=()=>{endCell();if(row.some(v=>v!==''))rows.push(row);row=[]};
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c;continue}
  if(c===','){endCell();continue}if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;endRow();continue}if(closed){if(c===' '||c==='\t')continue;throw new Error('Unexpected text after a closing CSV quote.')}
  if(c==='"'){if(cell)throw new Error('A CSV quote must start a field.');quoted=true}else cell+=c;
 }
 if(quoted)throw new Error('Unclosed quoted CSV field.');if(cell||row.length||closed)endRow();return rows;
}
export const canonical=s=>String(s).trim().replace(/\s+/g,' ').toLowerCase();
export const required=['Page id','URL','Target KW','Target Query','SEO Title','SEO Description'];
export function prepareSheet(matrix,{maxRows=100}={}){
 if(!Array.isArray(matrix)||!matrix.length)throw new Error('The file is empty.');
 const raw=matrix[0];if(raw.length>160||raw.some(h=>typeof h!=='string'||!h.trim()))throw new Error('Use nonempty column headers (maximum 160 columns).');
 const data=matrix.slice(1);if(data.length>maxRows)throw new Error('Use up to '+maxRows+' pages per batch.');if(data.some(r=>r.length>raw.length))throw new Error('A data row has more cells than its header. Check CSV quoting.');
 const groups=new Map();raw.forEach((h,i)=>{const k=canonical(h);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i)});
 for(const h of required)if(!groups.has(canonical(h)))throw new Error('Missing column: '+h);
 const warnings=[];for(const[k,ids]of groups)if(ids.length>1){if(!/^(faq|answer) \d+$/.test(k))throw new Error('Duplicate input column: '+raw[ids[0]]);warnings.push('Merged duplicate '+raw[ids[0]]+' columns. Conflicting values are never overwritten.')}
 const headers=[...groups.values()].map(ids=>raw[ids[0]]);
 const rows=data.map((r,n)=>[...groups.values()].map(ids=>{const values=[...new Set(ids.map(i=>r[i]??'').filter(v=>v!==''))];if(values.length>1)throw new Error('Conflicting duplicate values in row '+(n+2)+', column '+raw[ids[0]]);return values[0]??''}));
 for(let i=1;i<=20;i++)for(const prefix of ['FAQ','Answer'])if(!headers.some(h=>canonical(h)===canonical(prefix+' '+i))){headers.push(prefix+' '+i);rows.forEach(r=>r.push(''))}
 for(const name of ['FAQ Status','FAQ Error','FAQ Sources','FAQ Review Notes'])if(!headers.some(h=>canonical(h)===canonical(name))){headers.push(name);rows.forEach(r=>r.push(''))}
 return{headers,rows,warnings};
}
export function column(sheet,name){return sheet.headers.findIndex(h=>canonical(h)===canonical(name))}
export function value(sheet,row,name){return row[column(sheet,name)]||''}
export function put(sheet,row,name,text){row[column(sheet,name)]=String(text??'')}
export function complete(sheet,row){return Array.from({length:20},(_,i)=>i+1).every(i=>value(sheet,row,'FAQ '+i).trim()&&value(sheet,row,'Answer '+i).trim())}
export function exportCSV(sheet){return '\uFEFF'+[sheet.headers,...sheet.rows].map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n')}
export function safeGenerated(text){return /^[\s]*[=+@-]/.test(text)?"'"+text:text}
export function fillQuestions(sheet,row,research){
 const used=new Set();const normalize=q=>q.toLowerCase().replace(/[^a-z0-9]/g,'');
 for(let i=1;i<=20;i++){const q=value(sheet,row,'FAQ '+i);if(!q&&value(sheet,row,'Answer '+i))throw new Error('Answer '+i+' has content but FAQ '+i+' is blank. Fix this pair before running.');if(q){if(used.has(normalize(q)))throw new Error('Existing FAQ questions contain duplicates.');used.add(normalize(q))}}
 const questions=research.questions.map(q=>q.question);let next=0;
 for(let i=1;i<=20;i++)if(!value(sheet,row,'FAQ '+i)){while(next<questions.length&&used.has(normalize(questions[next])))next++;if(next>=questions.length)throw new Error('Not enough distinct new questions to fill the empty slots.');const q=questions[next++];used.add(normalize(q));put(sheet,row,'FAQ '+i,safeGenerated(q))}
 return Array.from({length:20},(_,i)=>value(sheet,row,'FAQ '+(i+1)));
}
