"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs/promises"),path=require("node:path");
const root=process.cwd();
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json"};
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,"http://127.0.0.1"),relative=decodeURIComponent(url.pathname==="/"?"index.html":url.pathname.slice(1));const target=path.resolve(root,relative);if(target!==root&&!target.startsWith(root+path.sep))throw Error("path escapes root");const bytes=await fs.readFile(target);res.writeHead(200,{"content-type":types[path.extname(target)]||"application/octet-stream"});res.end(bytes)}catch(e){res.writeHead(404);res.end("Not found")}});
const start=()=>new Promise(resolve=>server.listen(0,"127.0.0.1",()=>resolve("http://127.0.0.1:"+server.address().port+"/")));
(async()=>{const base=await start(),browser=await chromium.launch();
try{for(const width of [1280,390]){const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
page.setDefaultTimeout(8500);page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
page.on("response",r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push("HTTP "+r.status()+" "+r.url())});
await page.goto(base+"index.html",{waitUntil:"load"});await page.locator("#kbItems").waitFor();
assert((await page.url()).includes("interfaces/campus.html#knowledge"),"root routes to SPA");
async function open(id){console.log("SPA checkpoint "+width+" "+id);if(width<701&&!(await page.locator("#siteNav").isVisible()))await page.locator("#menuToggle").click();await page.locator('#siteNav [data-section="'+id+'"]').click()}
async function geom(){const a=await page.evaluate(()=>({w:window.innerWidth,doc:document.documentElement.scrollWidth,iframes:document.querySelectorAll("iframe").length}));assert.equal(a.iframes,0,"iframe forbidden");assert(a.doc<=a.w+1,"horizontal overflow "+JSON.stringify(a))}
await geom();assert.equal(await page.locator("#pageTitle").innerText(),"Справочник технолога");assert(await page.locator(".guideShortcuts button").count()>=5,"guide shortcuts");await page.locator("#brandHome").click();assert((await page.url()).endsWith("#knowledge"),"brand opens guide");await page.locator("#footerVersion").filter({hasText:"2.5"}).waitFor();await page.locator("#footerBuild").filter({hasText:"Сборка:"}).waitFor();const before=await page.locator(".appHeader").evaluate(e=>e.getBoundingClientRect().top);await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));const after=await page.locator(".appHeader").evaluate(e=>e.getBoundingClientRect().top);assert(Math.abs(before-after)<2,"sticky header");await page.evaluate(()=>window.scrollTo(0,0));await open("facts");await page.locator("#kbSearch").fill("OZ-222");await page.locator("#kbItems").getByText("OZ-222",{exact:false}).waitFor();await geom();
await open("entities");await page.locator("#kbItems").getByText("ENT-111",{exact:false}).waitFor();
await open("procedures");await page.locator("#kbItems button").first().click();await page.locator("#kbItems ol:not([hidden]) li").first().waitFor();
await open("sources");await page.locator("#kbItems").getByText("SRC-INT-001",{exact:false}).waitFor();
await open("gaps");await page.locator("#kbItems").getByText("GAP-67",{exact:false}).waitFor();
await open("trainer");await page.getByText("Шаг 1 из",{exact:false}).first().waitFor();
const modules=[
["scan",async()=>{await page.locator("#nav").click();await page.locator("#sorter").selectOption("ty");await page.locator("#direction").click();await page.locator("#scan").check();await page.locator("#save").click();await page.locator("#result").waitFor({state:"visible"});await page.locator("#reset").click();await page.locator("#sorter:disabled").waitFor()}],
["sus",async()=>{await page.locator("#sorter").selectOption("demo");await page.locator("#edit").click();await page.locator("#all").click();await page.locator("#save").click();await page.locator("#right").getByText("scan it",{exact:false}).first().waitFor()}],
["topology",async()=>{await page.locator('#tabs [data-tab="mus"]').click();await page.locator("#mode").selectOption("two");await page.locator("#mode").waitFor()}],
["flows",async()=>{await page.locator('#tabs [data-tab="direct"]').click();await page.getByText("Прямой поток",{exact:false}).first().waitFor()}],
["advanced",async()=>{await page.locator('#tabs [data-tab="gut"]').click();await page.locator("#gutMode").selectOption("target");await page.locator("#gutStatus").filter({hasText:"НЕ production"}).waitFor();await page.locator('[data-tab="straight"]').click();await page.locator('[data-transit="Транзит Б"]').waitFor()}]
];
for(const [id,verify] of modules){await open(id);await page.waitForFunction(k=>{const h=document.querySelector("#practiceHost");return !!h&&(!!h.querySelector(".practiceContent[data-practice=\""+k+"\"]")||!!h.querySelector(".error"))},id);const failure=await page.locator("#practiceHost .error").allTextContents();if(failure.length)throw Error("Module "+id+": "+failure.join(" / ")+"; browser errors: "+errors.join("; "));await verify();await geom();assert.equal(await page.locator("#siteNav").count(),1,"single main nav");assert.equal(await page.locator("iframe").count(),0,"native module")}
await open("network");await page.locator("#networkSearch").fill("УШК");await page.locator('[data-entity="kb:УШК"]').click();await page.locator("#graphDetail").filter({hasText:"REL-116"}).waitFor();await geom();
await open("exam");await page.locator('[data-question="0"][data-answer="1"]').click();await page.getByRole("button",{name:"Проверить ответы"}).click();await page.locator("#assessmentResult").filter({hasText:"Аттестация не пройдена"}).waitFor();await geom();
await page.goto(base+"interfaces/campus.html#advanced/gut");await page.locator("#gutMode").waitFor();assert.equal(await page.locator("#pageTitle").innerText(),"XLSX / MIX / GUT");
for(const p of ["interfaces/sus/index.html","interfaces/sus/scan-it.html","interfaces/topology.html","interfaces/flows.html","interfaces/advanced.html","legacy/index.html"]){const r=await page.request.get(base+p);assert.equal(r.status(),200,"legacy "+p)}
if(errors.length)throw Error(errors.join("\n"));console.log("SPA architecture and modules PASS "+width);await page.close()
}}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
