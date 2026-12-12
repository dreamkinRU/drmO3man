"use strict";
const {chromium,request}=require("playwright");
const fs=require("node:fs");
const start=Date.now(),base=new URL(process.env.PAGES_BASE_URL||"https://dreamkinru.github.io/drmO3man/");
if(!base.pathname.endsWith("/"))base.pathname+="/";
const expectedBase=base.href;
const pages=["index.html","interfaces/campus.html","interfaces/sus/index.html","interfaces/sus/scan-it.html","interfaces/topology.html","interfaces/flows.html","interfaces/advanced.html"];
const sections={sus:"interfaces/sus/index.html",scan:"interfaces/sus/scan-it.html",topology:"interfaces/topology.html",flows:"interfaces/flows.html",advanced:"interfaces/advanced.html"};
const results=[],assets=new Set();let fail=false;
function url(p){const u=new URL(p,base);if(u.origin!==base.origin||!u.href.startsWith(expectedBase))throw Error("URL escapes project: "+u.href);return u.href}
function report(kind,target,ok,extra,started){const r={kind,target,status:ok?"PASS":"FAIL",ms:Date.now()-started,...extra};results.push(r);if(!ok)fail=true;console.log(r.status+" "+kind+" "+target+" "+r.ms+"ms"+(r.reason?" "+r.reason:""))}
async function http(client,p,kind){const t=Date.now(),where=url(p);
 try{const response=await client.get(where,{timeout:25000,maxRedirects:5}),body=await response.text(),status=response.status(),destination=response.url();
 const html=/^\s*(?:<!doctype\s+html|<html\b)/i.test(body),wanted=kind==="PAGE",ok=status===200&&destination.startsWith(expectedBase)&&!!body&&(wanted===html);
 report(kind,p,ok,{http:status,contentType:response.headers()["content-type"]||"",bytes:Buffer.byteLength(body),finalUrl:destination,reason:ok?"":"Non-200, wrong document type or redirect"},t);
 return ok?body:null}catch(e){report(kind,p,false,{reason:e.message},t);return null}}
async function main(){const client=await request.newContext({ignoreHTTPSErrors:false});
 try{for(const p of pages){const html=await http(client,p,"PAGE");if(!html)continue;for(const m of html.matchAll(/<(?:script|link)\b[^>]*>/gi)){const at=m[0].match(/\b(?:src|href)\s*=\s*["']([^"']+)["']/i);if(!at||!/\.(?:js|css)(?:[?#]|$)/i.test(at[1]))continue;assets.add(url(new URL(at[1],url(p)).href))}}for(const asset of [...assets].sort())await http(client,asset,"ASSET")}
 finally{await client.dispose()}
 const browser=await chromium.launch();
 try{for(const width of [1280,400]){const p=await browser.newPage({viewport:{width,height:844},serviceWorkers:"block"}),problems=[],t=Date.now();
 p.on("pageerror",e=>problems.push("uncaught: "+e.message));
 p.on("console",m=>{if(m.type()==="error")problems.push("console: "+m.text())});
 p.on("requestfailed",r=>{if(r.url().startsWith(expectedBase))problems.push("request: "+r.url()+" "+r.failure()?.errorText)});
 p.on("response",r=>{if(r.url().startsWith(expectedBase)&&r.status()>=400)problems.push("HTTP "+r.status()+" "+r.url())});
 try{const target=url("interfaces/campus.html"),resp=await p.goto(target,{waitUntil:"load",timeout:35000}),ok=!!resp&&resp.status()===200&&await p.locator('#quickNav [data-section="network"]').count()===1&&await p.locator("#siteNav button svg").count()===12&&await p.locator("#siteNav .railGroup").count()===3;
 report("CAMPUS "+width,target,ok,{http:resp?.status()||0},t);
 if(ok){
 const section=async id=>{if(id==="advanced"){await p.locator("#brandHome").click();await p.locator('#siteNav [data-section="home"]').click();await p.getByRole("button",{name:"XLSX / MIX / GUT",exact:true}).click();return}const target=p.locator('#siteNav [data-section="'+id+'"],#quickNav [data-section="'+id+'"]');if(await target.count()!==1)throw Error("Non-unique route "+id);await target.click()};
 for(const [id,rel] of Object.entries(sections)){const begin=Date.now(),old=problems.length,expected=url(rel);
 try{await section(id);const area=p.locator('#practiceHost .practiceContent[data-practice="'+id+'"]');await area.waitFor({state:"visible",timeout:20000});
 const stats=await area.evaluate(e=>({text:e.innerText.length,chars:e.outerHTML.length,iframes:document.querySelectorAll("iframe").length,overflow:document.documentElement.scrollWidth-window.innerWidth}));
 const success=stats.text>10&&stats.chars>200&&stats.iframes===0&&stats.overflow<=1&&problems.length===old;
 report("NAV "+width+" "+id,expected,success,{module:stats,newErrors:problems.slice(old)},begin)
 }catch(e){report("NAV "+width+" "+id,expected,false,{reason:e.message,newErrors:problems.slice(old)},begin)}}
 await section("knowledge");
 report("KNOWLEDGE "+width,"#knowledge",await p.locator("#kbItems").count()===1,{},Date.now());
 await section("network");
 report("NETWORK "+width,"#network",await p.locator("#networkSearch").count()===1,{},Date.now());
 await section("exam");
 report("EXAM "+width,"#exam",await p.locator("#assessmentResult").count()===1,{},Date.now());
 const geometry=await p.evaluate(()=>({w:innerWidth,scrollWidth:document.documentElement.scrollWidth,iframes:document.querySelectorAll("iframe").length}));
 report("ARCHITECTURE "+width,"no iframe / no page overflow",geometry.iframes===0&&geometry.scrollWidth<=geometry.w+1,geometry,Date.now())
 }
 report("CONSOLE "+width,target,problems.length===0,{errors:problems},t)
 }catch(e){report("BROWSER "+width,url("interfaces/campus.html"),false,{reason:e.message,errors:problems},t)}finally{await p.close()}
 }}finally{await browser.close()}}
(async()=>{try{await main()}catch(e){report("RUNNER","global",false,{reason:e.stack||String(e)},start)}
 const done={base:expectedBase,commit:process.env.GITHUB_SHA||null,elapsedMs:Date.now()-start,checks:results};
 fs.mkdirSync("reports",{recursive:true});fs.writeFileSync("reports/pages-smoke.json",JSON.stringify(done,null,2)+"\n");
 const success=results.filter(r=>r.status==="PASS").length;
 const out=["## GitHub Pages live verification","",expectedBase,"", "**"+(fail?"FAIL":"PASS")+"** "+success+"/"+results.length+" checks · "+done.elapsedMs+" ms","","| Check | Result | Duration |","|---|---|---:|",...results.map(r=>"| "+r.kind+" | "+r.status+" | "+r.ms+" ms |")].join("\n")+"\n";
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,out);
 console.log("PAGES HTTPS "+(fail?"FAIL":"PASS")+" "+success+"/"+results.length+" "+done.elapsedMs+"ms");
 if(fail)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1});
