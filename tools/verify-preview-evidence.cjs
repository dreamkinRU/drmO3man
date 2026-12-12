"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,"..");
const widths=[[1440,844],[400,890]];
const shots=[],required=["index.html","interfaces/campus.html","components/campus.js","components/spa.css","components/build-info.js","kb-data.js","README.md"];
for(const file of required){if(!fs.statSync(path.join(root,file)).isFile())throw Error("Missing preview asset: "+file)}
function record(file,width,height){
 const b=fs.readFileSync(path.join(root,file));
 if(b.length<5000)throw Error("Empty/small screenshot: "+file);
 if(b.subarray(0,8).toString("hex")!=="89504e470d0a1a0a")throw Error("Invalid PNG: "+file);
 const actual=[b.readUInt32BE(16),b.readUInt32BE(20)];
 if(actual[0]!==width||actual[1]!==height)throw Error(file+" has unexpected size "+actual.join("x"));
 const sha256=crypto.createHash("sha256").update(b).digest("hex");
 shots.push({file,width,height,bytes:b.length,sha256});return sha256;
}
for(const [width,height] of widths){
 const dark=record("reports/ui-visual/dashboard-"+width+"-dark.png",width,height);
 const light=record("reports/ui-visual/dashboard-"+width+"-light.png",width,height);
 if(dark===light)throw Error("Dark and light screenshot are identical at "+width+"px");
}
record("reports/ui-visual/rail-400-expanded.png",400,480);
const contents=fs.readFileSync(path.join(root,"components/build-info.js"),"utf8");
const match=contents.match(/window\.OZON_BUILD_INFO=Object\.freeze\((\{[^\n]+\})\);/);
if(!match)throw Error("Checkout metadata must be generated and JSON");
const info=JSON.parse(match[1]),head=(process.env.GITHUB_SHA||"").toLowerCase();
if(!/^[a-f0-9]{40}$/.test(head)||info.revision!==head||info.kind!=="ci-checkout")throw Error("Metadata SHA/provenance mismatch");
if(info.version!=="3.0.0-rc.3"||!Number.isFinite(Date.parse(info.builtAt))||!Number.isFinite(Date.parse(info.uiUpdatedAt))||!Number.isFinite(Date.parse(info.kbUpdatedAt)))throw Error("Invalid UI version or generated timestamp");
const manifest={schema:1,sourceCommit:head,checkoutGeneratedAt:info.builtAt,notPagesDeployment:true,viewportPairs:widths,shots,referencePixelPerfectCertified:false};
fs.mkdirSync(path.join(root,"reports"),{recursive:true});
fs.writeFileSync(path.join(root,"reports/preview-manifest.json"),JSON.stringify(manifest,null,2)+"\n");
console.log("PREVIEW EVIDENCE PASS "+shots.length+" screenshots; checkout "+head);
