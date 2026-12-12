"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs/promises"),path=require("node:path");
const root=process.cwd();
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json"};
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,"http://127.0.0.1"),relative=decodeURIComponent(url.pathname==="/"?"index.html":url.pathname.slice(1));const target=path.resolve(root,relative);if(target!==root&&!target.startsWith(root+path.sep))throw Error("path escapes root");const bytes=await fs.readFile(target);res.writeHead(200,{"content-type":types[path.extname(target)]||"application/octet-stream"});res.end(bytes)}catch(e){res.writeHead(404);res.end("Not found")}});
const start=()=>new Promise(resolve=>server.listen(0,"127.0.0.1",()=>resolve("http://127.0.0.1:"+server.address().port+"/")));
(async()=>{const base=await start(),browser=await chromium.launch();
try{for(const width of [1440,400]){const height=width===400?890:844;const page=await browser.newPage({viewport:{width,height}}),errors=[];
page.setDefaultTimeout(8500);page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
page.on("response",r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push("HTTP "+r.status()+" "+r.url())});
await page.goto(base+"index.html",{waitUntil:"load"});await page.locator("#dashboardPane").waitFor();
assert((await page.url()).includes("interfaces/campus.html#dashboard"),"root routes to SPA");
async function open(id){console.log("SPA checkpoint "+width+" "+id);if(id==="advanced"){await page.locator("#brandHome").click();await page.locator('#siteNav [data-section="home"]').click();await page.getByRole("button",{name:"XLSX / MIX / GUT",exact:true}).click();return}const target=page.locator('#siteNav [data-section="'+id+'"],#quickNav [data-section="'+id+'"]');assert.equal(await target.count(),1,"unique navigation "+id);await target.click()}
async function geom(){const a=await page.evaluate(()=>({w:innerWidth,doc:document.documentElement.scrollWidth,iframes:document.querySelectorAll("iframe").length,bad:[...document.querySelectorAll(".statCard,.dashboardLink,.siteTop,.siteMain")].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+2||r.left< -2)}).slice(0,5).map(e=>({type:e.className,x:e.getBoundingClientRect().x,right:e.getBoundingClientRect().right}))}));assert.equal(a.iframes,0,"iframe forbidden");assert(a.doc<=a.w+1,"horizontal overflow "+JSON.stringify(a));assert.deepEqual(a.bad,[],"critical UI elements must fit viewport")}
// Real Chromium UI contract: default dark, reference layout, theme persistence, and checked-out build provenance.
const info=await page.evaluate(()=>window.OZON_BUILD_INFO);
assert(info&&info.version,"source version required");
if(process.env.GITHUB_SHA)assert.equal(info.kind,"ci-checkout","CI provenance required");
if(info.kind==="ci-checkout"){assert.equal(info.revision,process.env.GITHUB_SHA,"build metadata matches CI checkout");assert(!Number.isNaN(Date.parse(info.builtAt)),"CI timestamp valid")}
assert.equal(await page.locator("html").getAttribute("data-theme"),"dark","dark theme default");
assert.equal(await page.locator(".dashboardReferences .dashboardLink").count(),4,"all four reference sections");
assert.equal(await page.locator(".dashboardTools .dashboardLink").count(),6,"all six workflow shortcuts");
assert.equal(await page.locator("#siteNav [data-section=dashboard]").count(),0,"home house absent from rail");assert.equal(await page.locator("#siteNav .railGroup").count(),3);assert.equal(await page.locator("#siteNav button svg").count(),12);assert.equal(await page.locator(".appHeader #globalSearch").count(),1);assert.equal(await page.locator(".appHeader #menuToggle").count(),0);assert.equal(await page.locator("#quickNav [data-section]").count(),5);if(width===400){const h=await page.evaluate(()=>{const n=document.querySelector(".quickNav"),r=n.getBoundingClientRect();return [...n.querySelectorAll("button")].map(x=>{const b=x.getBoundingClientRect();return {text:x.textContent,left:b.left,right:b.right,within:b.left>=r.left-1&&b.right<=r.right+1}})});assert(h.every(x=>x.within),"header tabs clipped: "+JSON.stringify(h));}assert.equal(await page.locator(".dashboardStats .statCard").count(),4);assert.equal(await page.locator(".statCard").first().evaluate(e=>e.getBoundingClientRect().top),await page.locator(".statCard").last().evaluate(e=>e.getBoundingClientRect().top),"all metrics in one row");
const darkHeader=await page.locator(".appHeader").evaluate(e=>getComputedStyle(e).backgroundColor);
await fs.mkdir("reports/ui-visual",{recursive:true});
await page.screenshot({path:"reports/ui-visual/dashboard-"+width+"-dark.png",animations:"disabled"});
await page.locator("#themeToggle").click();
assert.equal(await page.locator("html").getAttribute("data-theme"),"light","light toggle works");
const lightHeader=await page.locator(".appHeader").evaluate(e=>getComputedStyle(e).backgroundColor);
assert.notEqual(darkHeader,lightHeader,"header theme visibly changes");
await page.screenshot({path:"reports/ui-visual/dashboard-"+width+"-light.png",animations:"disabled"});
await page.reload();await page.locator("#dashboardPane").waitFor();
assert.equal(await page.locator("html").getAttribute("data-theme"),"light","theme persists on reload");
await page.locator("#themeToggle").click();
assert.equal(await page.locator("html").getAttribute("data-theme"),"dark","dark restored");
await page.locator("#globalSearch").fill("УШК");
await page.locator("#globalSearchResults .searchResult").first().waitFor();
await page.locator("#globalSearch").fill("");
await page.setViewportSize({width,height:480});await geom();
const closedMain=await page.locator(".siteMain").evaluate(e=>e.getBoundingClientRect());
await page.locator("#menuToggle").click();assert.equal(await page.locator("#menuToggle").getAttribute("aria-expanded"),"true");
await page.screenshot({path:"reports/ui-visual/rail-"+width+"-expanded.png",animations:"disabled"});
const openGeometry=await page.evaluate(()=>({main:document.querySelector(".siteMain").getBoundingClientRect().toJSON(),rail:document.querySelector(".siteSidebar").getBoundingClientRect().toJSON(),footer:document.querySelector(".appFooter").getBoundingClientRect().toJSON()}));
if(width===400){const hdr=await page.locator(".appHeader").evaluate(e=>e.getBoundingClientRect());assert(Math.abs(openGeometry.rail.top-hdr.bottom)<2,"expanded rail must begin at header edge");assert(Math.abs(openGeometry.rail.left)<1,"expanded rail must remain at left edge")}
if(width<=700){assert(Math.abs(openGeometry.main.width-closedMain.width)<=2,"mobile expansion must not compress content");assert(openGeometry.rail.right>openGeometry.main.left,"mobile rail overlays content");assert(openGeometry.rail.width>=140,"expanded rail is legible")}
await geom();await page.locator("#siteNav [data-section=terms]").click();assert.equal(await page.locator("#menuToggle").getAttribute("aria-expanded"),"false","navigation collapses menu");assert.equal(await page.locator("body").evaluate(e=>e.classList.contains("railOpen")),false,"railOpen cleared after navigation");
await page.locator("#brandHome").click();await page.locator("#dashboardPane").waitFor();
await page.setViewportSize({width:844,height:390});await geom();
const landscape=await page.evaluate(()=>({header:document.querySelector(".appHeader").getBoundingClientRect().toJSON(),main:document.querySelector(".siteMain").getBoundingClientRect().toJSON(),footer:document.querySelector(".appFooter").getBoundingClientRect().toJSON()}));
assert(landscape.main.height>=120,"landscape maintains usable scrollable area");assert(Math.abs(landscape.footer.bottom-390)<=2,"landscape footer visible");
// No second mobile profile: Xiaomi-only portrait acceptance.
await page.setViewportSize({width,height});
await geom();assert.equal(await page.locator("#pageTitle").innerText(),"Панель управления");assert.equal(await page.locator("#brandHome").getAttribute("aria-current"),"page","brand active on dashboard");assert.equal(await page.locator("#siteNav [data-section=dashboard]").count(),0,"no home icon in rail");assert.equal(await page.locator(".dashboardReferences .dashboardLink[aria-current=page]").count(),0,"no selected guide card");await page.locator("#brandHome").click();assert((await page.url()).endsWith("#dashboard"),"brand opens dashboard");await open("knowledge");assert.equal(await page.locator("#pageTitle").innerText(),"Справочник технолога");assert.equal(await page.locator(".guideShortcuts button").count(),0,"no duplicate guide shortcuts");assert((await page.locator("#footerUiVersion").innerText())==="UI "+info.version);assert((await page.locator("#footerKbVersion").innerText())==="KB 2.5");await page.locator("#footerUiUpdated").filter({hasText:"Обновлён:"}).waitFor();if(info.kind==="ci-checkout"){assert(!((await page.locator("#footerUiUpdated").innerText()).includes("не подтверждено")),"UI date provenance");assert(!((await page.locator("#footerKbUpdated").innerText()).includes("не подтверждено")),"KB date provenance");assert.notEqual(info.uiUpdatedAt,info.kbUpdatedAt,"UI and KB must use separate file history")}await page.locator("#footerKbUpdated").filter({hasText:"Обновлена:"}).waitFor();assert.equal(await page.locator("#brandHome").getAttribute("aria-current"),"false");await page.locator("#footerInfoToggle").click();const stampText=await page.locator("#footerClock").innerText();await page.locator("#footerInfoToggle").click();assert(/\d{2}:\d{2}:\d{2}/.test(stampText),"seconds in clock");const before=await page.locator(".appHeader").evaluate(e=>e.getBoundingClientRect().top);await page.evaluate(()=>{const main=document.querySelector(".siteMain");const filler=document.createElement("div");filler.id="testScrollFiller";filler.style.height="2300px";main.append(filler);main.scrollTop=main.scrollHeight});await page.waitForFunction(()=>document.querySelector(".siteMain").scrollTop>100);const after=await page.locator(".appHeader").evaluate(e=>e.getBoundingClientRect().top);assert(Math.abs(before-after)<2,"sticky header");const footerRect=await page.locator(".appFooter").evaluate(e=>e.getBoundingClientRect());assert(Math.abs(footerRect.bottom-height)<3,"sticky footer after nonzero scroll");await page.evaluate(()=>{document.getElementById("testScrollFiller").remove();document.querySelector(".siteMain").scrollTop=0});await open("facts");await page.locator("#kbSearch").fill("OZ-222");await page.locator("#kbItems").getByText("OZ-222",{exact:false}).waitFor();await geom();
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
