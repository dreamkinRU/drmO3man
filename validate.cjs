const fs=require('node:fs');const vm=require('node:vm');const assert=require('node:assert/strict');const ctx={window:{}};vm.runInNewContext(fs.readFileSync('kb-data.js','utf8'),ctx);const d=ctx.window.OZON_KB;for(const k of ['facts','entities','relations','procedures','sources','gaps']){assert(Array.isArray(d[k]));assert.equal(new Set(d[k].map(x=>x.id)).size,d[k].length);if(k in d.manifest.counts)assert.equal(d[k].length,d.manifest.counts[k]);}const sources=new Set(d.sources.map(x=>x.id));for(const f of [...d.facts,...d.procedures])assert(sources.has(f.source),f.id);const names=new Set(d.entities.map(x=>x.name));for(const r of d.relations){assert(names.has(r.source),r.id);assert(names.has(r.target),r.id);}for(const p of d.procedures)assert(p.steps.length>1);for(const f of d.facts)assert(['CORE','EXP','SYS','ADJ','HIST','PLAN','MODEL'].includes(f.category));const html=fs.readFileSync('index.html','utf8');for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);console.log('Knowledge validation PASS');
const spa=fs.readFileSync('interfaces/campus.html','utf8');const js=fs.readFileSync('components/campus.js','utf8');assert(!spa.includes('<iframe'), 'SPA must not use iframe');assert(!js.includes('createElement("iframe")'), 'Dynamic iframe forbidden');assert(spa.includes('siteNav')&&spa.includes('kb-data.js'));new vm.Script(js);assert(fs.existsSync('legacy/index.html'));assert(fs.existsSync('components/spa.css'));console.log('SPA structural validation PASS');

function validateEvidence(d){
const bySource=new Map(d.sources.map(s=>[s.id,s])), allIds=new Set(), fingerprints=new Set();
for(const k of ['facts','entities','relations','procedures','sources','gaps','omsStatuses']){
 assert(Array.isArray(d[k]),k);
 for(const x of d[k]){
 assert(x.id&&!allIds.has(x.id),'Duplicate ID '+x.id);allIds.add(x.id);
 if(!['sources','gaps'].includes(k)){
 const source=bySource.get(k==='relations'?x.evidence_source:x.source);
 assert(source,'Missing evidence '+x.id);
 if(source.pages!==null){
 assert(typeof x.pages==='string'&&x.pages.trim(),'Missing pages '+x.id);
 for(const part of x.pages.split(',')){
 const m=part.trim().match(/^(\d+)(?:[–-](\d+))?$/);
 assert(m,'Invalid page range '+x.id);
 assert(+m[1]>=1&&+(m[2]||m[1])>=+m[1]&&+(m[2]||m[1])<=source.pages,'Page bounds '+x.id);
 }
 }else assert(!x.pages,'Expert source has no pages '+x.id);
 }
 if(k==='entities')assert(x.description&&x.description.trim(),'Missing definition '+x.id);
 if(k==='facts'){const key=x.text.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();assert(!fingerprints.has(key),'Duplicate fact text '+x.id);fingerprints.add(key)}
 }
}


}
validateEvidence(d);
for(const [name,mutate,expected] of [
['unknown source',x=>x.facts[0].source='missing',/Missing evidence/],
['page bounds',x=>{const f=x.facts.find(f=>f.pages);f.pages='999'},/Page bounds/],
['duplicate ID',x=>x.facts[1].id=x.facts[0].id,/Duplicate ID/],
['duplicate text',x=>x.facts[1].text=x.facts[0].text,/Duplicate fact text/]
]){const copy=JSON.parse(JSON.stringify(d));mutate(copy);assert.throws(()=>validateEvidence(copy),expected,name);}
console.log('Evidence negative regressions PASS 4/4');
console.log('Evidence structure PASS; semantic accuracy requires independent review');

for(const p of d.procedures)for(const key of ["conditions","resultCheck","diagnostic"])assert(typeof p[key]==="string"&&p[key].trim(),p.id+" "+key);
