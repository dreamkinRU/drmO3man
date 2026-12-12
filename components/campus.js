"use strict";
(function(){
const d=document,nav=d.getElementById("siteNav"),view=d.getElementById("view"),title=d.getElementById("pageTitle"),summary=d.getElementById("progressSummary");
const sections=[["dashboard","Главная"],["knowledge","Справочник технолога"],["terms","Термины и сокращения"],["faq","FAQ"],["directories","Другие справочники"],["facts","Факты"],["entities","Сущности"],["procedures","Инструкции"],["sources","Источники"],["gaps","Пробелы"],["home","Практикумы"],["trainer","Тренажёр знаний"],["sus","СУС"],["scan","Scan it"],["topology","МУС"],["flows","Потоки"],["advanced","XLSX / MIX / GUT"],["network","Граф связей"],["exam","Аттестация"]];
const standalone={sus:"sus/index.html",scan:"sus/scan-it.html",topology:"topology.html",flows:"flows.html",advanced:"advanced.html"};
const lazy={
 sus:{html:"sus/index.html",scripts:["../components/sus-scenarios.js"]},
 scan:{html:"sus/scan-it.html",scripts:["../components/scan-it.js"]},
 topology:{html:"topology.html",scripts:["../components/topology-labs.js"]},
 flows:{html:"flows.html",scripts:["../components/flows.js"]},
 advanced:{html:"advanced.html",scripts:["../components/advanced-scenarios.js","../components/advanced-workbench.js"]}
};
const quickNav=d.getElementById("quickNav"),buildInfo=window.OZON_BUILD_INFO||{};
const quickSections=["sus","topology","scan","flows","network"];
let token=0,activeCleanup=null,searchTerm="",category="",sourceFilter="";
const db=window.OZON_KB;
const icons={dashboard:"⌂",knowledge:"▤",terms:"А-Я",faq:"?",directories:"▱",facts:"▤",entities:"◇",procedures:"≡",sources:"◫",gaps:"!",home:"▦",trainer:"✧",sus:"⚙",scan:"▥",topology:"⬡",flows:"⑂",advanced:"▣",network:"⑂",exam:"◈"};
function el(tag,into,txt,cls){const x=d.createElement(tag);if(txt!==undefined)x.textContent=txt;if(cls)x.className=cls;into.append(x);return x}
function btn(into,txt,fn,cls){const x=el("button",into,txt,cls||"ghost");x.type="button";x.onclick=fn;return x}
function counts(){return [["Факты",db.facts.length,"facts"],["Сущности",db.entities.length,"entities"],["Инструкции",db.procedures.length,"procedures"],["Связи",db.relations.length,"network"]]}
function completedLessons(){try{return JSON.parse(localStorage.getItem("drmlt.completedLessons")||"{}")}catch(e){return {}}}
function trainingStats(){const x=OZON_PROGRESS.get();if(window.matchMedia("(min-width:1000px)").matches){const lessons=completedLessons(),done=db.procedures.filter(p=>lessons[p.id]===JSON.stringify(p.steps)).length+(x.straight.completed?1:0)+(x.assessment.passed?1:0),total=db.procedures.length+2;return {done,total,percent:Math.round(100*done/total)}}const done=(x.straight.completed?1:0)+(x.assessment.passed?1:0);return {done,total:2,percent:Math.round(100*done/2)}}
function stamp(t){return new Date(t).toLocaleString("ru-RU",{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false})}
function footer(){const section=route()[0];const set=(id,value)=>{const n=d.getElementById(id);if(n)n.textContent=value};
const c=counts(),s=trainingStats(),verified=/^[a-f0-9]{40}$/.test(buildInfo.revision||"")&&buildInfo.kind==="ci-checkout";
const when=t=>t&&!Number.isNaN(Date.parse(t))?stamp(t):"не подтверждено";
set("footerUiVersion","UI "+(buildInfo.version||"—"));set("footerKbVersion","KB "+(db.manifest.version||"—"));
set("footerUiUpdated","Обновлён: "+when(buildInfo.uiUpdatedAt));
set("footerKbUpdated","Обновлена: "+when(buildInfo.kbUpdatedAt));
set("footerDataUpdated","Обновлены: "+when(buildInfo.kbUpdatedAt));
set("footerDataState",verified?"Загружены":"Без сведений");
set("footerPage","Раздел: "+sections.find(x=>x[0]===section)[1]);set("footerCounts",c.map(([name,value])=>name[0]+":"+value).join(" · "));
set("footerVersion","UI "+(buildInfo.version||"—")+" · KB "+db.manifest.version+" · Git "+(verified?buildInfo.revision.slice(0,7):"не подтверждён"));
set("footerBuild",verified?"CI checkout: "+when(buildInfo.builtAt)+" (не время публикации)":"Время сборки: не подтверждено");
set("footerTraining","Прогресс: "+s.percent+"% ("+s.done+"/"+s.total+")");set("footerViewport","Реальный viewport: "+window.innerWidth+"×"+window.innerHeight+" CSS px · DPR "+(window.devicePixelRatio||"—"));
const link=d.getElementById("footerGitLink");if(link){link.hidden=!verified;if(verified)link.href="https://github.com/dreamkinRU/drmO3man/commit/"+buildInfo.revision}
const clock=()=>set("footerClock",stamp(new Date()));clock();return clock}
const infoToggle=d.getElementById("footerInfoToggle"),infoDetail=d.getElementById("footerInfoDetail");
infoToggle.onclick=()=>{infoDetail.hidden=!infoDetail.hidden;infoToggle.setAttribute("aria-expanded",String(!infoDetail.hidden))};
const updateClock=footer();setInterval(()=>{if(!d.hidden)updateClock()},1000);
function progress(){const x=OZON_PROGRESS.get();summary.textContent="Выпрямление: "+(x.straight.completed?"завершено":x.straight.applied?"постконтроль":"не завершено")+" · Аттестация: "+(x.assessment.passed?"PASS":"не пройдена")}
function route(){let s=decodeURIComponent(location.hash.slice(1)||"dashboard");if(s.startsWith("advanced/"))return ["advanced",s.slice(9)];if(s.startsWith("flows/"))return ["flows",s.slice(6)];if(sections.some(x=>x[0]===s))return [s,""];return ["dashboard",""]}
function change(id,tab){const [from]=route();if(from!==id){searchTerm="";category="";if(id!=="facts")sourceFilter=""}history.pushState(null,"","#"+id+(tab?"/"+tab:""));activate()}
function clean(){token++;if(activeCleanup){try{activeCleanup()}catch(e){console.error(e)}activeCleanup=null}window.onpopstate=null;window.onhashchange=null;view.replaceChildren()}
function activate(){const [id,tab]=route();clean();for(const n of nav.querySelectorAll("[data-section]"))n.setAttribute("aria-current",n.dataset.section===id?"page":"false");
const brand=d.getElementById("brandHome");brand.setAttribute("aria-current",id==="dashboard"?"page":"false");title.textContent=id==="dashboard"?"Панель управления":sections.find(x=>x[0]===id)[1];d.getElementById("sectionSubtitle").textContent=id==="dashboard"?"База знаний и обучение технологов":"База знаний · учебные модели · проверенные источники";const sectionPill=d.getElementById("currentSectionPill");if(sectionPill)sectionPill.textContent=(id==="dashboard"?"▦  Главная":"▦  "+sections.find(x=>x[0]===id)[1]);
progress();footer();for(const n of quickNav.children)n.setAttribute("aria-current",n.dataset.section===id?"page":"false");
 if(window.matchMedia("(min-width:1000px)").matches&&["knowledge","terms","faq","directories","facts","entities","procedures","sources","gaps"].includes(id))return desktopKnowledge(id); if(lazy[id]){mount(id,tab,token);return}if(id==="dashboard")return dashboard();if(id==="terms")return terms();if(id==="faq")return faq();if(id==="directories")return directories();if(id==="network")return network();if(id==="exam")return exam();if(id==="trainer")return trainer();if(["knowledge","facts","entities","procedures","sources","gaps"].includes(id))return knowledge(id);home()}
const railGroups=[["База знаний",["knowledge","terms","faq","directories"]],["Структура знаний",["facts","entities","procedures","sources","gaps"]],["Обучение",["home","trainer","exam"]]];
const glyphs={sus:"M12 2l2 2 3-.2 1 3 3 1-1 3 2 2-2 3 1 3-3 1-1 3-3-.3-2 2-2-2-3 .3-1-3-3-1 1-3-2-3 2-2-1-3 3-1 1-3 3 .2z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",topology:"M12 2l4 2.5v5L12 12 8 9.5v-5L12 2z M6 12l4 2.5v5L6 22 2 19.5v-5L6 12z M18 12l4 2.5v5L18 22l-4-2.5v-5L18 12z M12 12v3 M8 9l-2 3 M16 9l2 3",scan:"M3 7V3h4 M17 3h4v4 M21 17v4h-4 M7 21H3v-4 M7 7v10 M10 7v10 M14 7v10 M17 7v10",flows:"M4 3l8 10v8 M20 3l-8 10 M2 3h5 M17 3h5 M9 21h6",advanced:"M3 3h18v18H3z M3 9h18 M9 3v18 M15 3v18 M3 15h18",knowledge:"M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3z M12 6v16",terms:"M3 5h12 M9 3v2 M5 5q0 7 9 10 M13 5q0 7-9 10 M13 21l4-10 4 10 M15 17h4",faq:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M9 9a3 3 0 1 1 4 3l-1 2 M12 17v1",directories:"M3 6h7l2 3h9v11H3z",facts:"M3 5c0-4 18-4 18 0v14c0 4-18 4-18 0z M3 5c0 4 18 4 18 0 M3 12c0 4 18 4 18 0",entities:"M3 3h8v8H3z M13 3h8v8h-8z M8 13h8v8H8z",procedures:"M5 2h10l4 4v16H5z M14 2v5h5 M8 11h8 M8 15h8 M8 19h5",sources:"M5 2h10l4 4v16H5z M14 2v5h5 M8 12h8 M8 16h8",gaps:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6v8 M12 17v1",home:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",trainer:"M2 9l10-6 10 6-10 6z M6 12v6q6 5 12 0v-6 M22 9v8",exam:"M8 4H4v18h16V4h-4 M8 2h8v5H8z M7 14l3 3 7-7",network:"M12 4l-8 14h16L12 4z M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M4 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M20 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4"};
function glyph(into,id){const ns="http://www.w3.org/2000/svg",s=d.createElementNS(ns,"svg"),p=d.createElementNS(ns,"path");for(const [k,v] of Object.entries({viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.6","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))s.setAttribute(k,v);if(id==="terms"){const t=d.createElementNS(ns,"text");t.setAttribute("x","12");t.setAttribute("y","16");t.setAttribute("text-anchor","middle");t.setAttribute("fill","currentColor");t.setAttribute("stroke","none");t.setAttribute("font-size","10");t.setAttribute("font-weight","700");t.textContent="А-Я";s.append(t)}else{p.setAttribute("d",glyphs[id]||glyphs.home);s.append(p)}into.append(s)}
for(const [group,ids] of railGroups){const g=el("div",nav,undefined,"railGroup");el("div",g,group,"railGroupTitle");for(const id of ids){const name=sections.find(x=>x[0]===id)[1];const x=btn(g,"",()=>{change(id);nav.classList.remove("open");menu.setAttribute("aria-expanded","false");menu.setAttribute("aria-label","Развернуть рельсу");d.body.classList.remove("railOpen")},"navitem");glyph(x,id);const label=el("span",x,undefined,"railLabel");el("strong",label,name);el("small",label,({knowledge:"Рабочие знания и регламенты",terms:"Понятия и сокращения",faq:"Частые вопросы",directories:"Дополнительные материалы",facts:"Проверенные данные",entities:"Логистические объекты",procedures:"Порядок действий",sources:"Документы и основания",gaps:"Открытые вопросы",home:"Учебные сценарии",trainer:"Проверка знаний",exam:"Итоговая проверка"})[id]);x.dataset.section=id;x.setAttribute("aria-label",name);x.title=name}}
for(const id of quickSections){const b=btn(quickNav,(id==="advanced"?"XLSX":id==="network"?"Граф":sections.find(x=>x[0]===id)[1]),()=>change(id),"quickItem");b.dataset.section=id}
const menu=d.getElementById("menuToggle");
d.getElementById("brandHome").onclick=()=>change("dashboard");
menu.onclick=()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));menu.setAttribute("aria-label",open?"Свернуть рельсу":"Развернуть рельсу");d.body.classList.toggle("railOpen",open)};
d.getElementById("themeToggle").onclick=()=>{const next=d.documentElement.dataset.theme==="light"?"dark":"light";d.documentElement.dataset.theme=next;try{localStorage.setItem("drmlt.theme",next)}catch(e){}d.getElementById("themeToggle").setAttribute("aria-label",next==="light"?"Переключить на тёмную тему":"Переключить на светлую тему")};
try{d.documentElement.dataset.theme=localStorage.getItem("drmlt.theme")==="light"?"light":"dark"}catch(e){d.documentElement.dataset.theme="dark"}
window.addEventListener("popstate",activate);window.addEventListener("hashchange",activate);
function linkCard(into,id,heading,detail,icon){const b=btn(into,"",()=>change(id),"dashboardLink");const mark=el("span",b,undefined,"dashboardIcon");glyph(mark,id);const words=el("span",b);el("strong",words,heading);el("small",words,detail);el("span",b,"›","dashboardArrow");return b}
function headerSearch(){const search=el("div",d.querySelector(".appHeader"));search.className="dashboardSearch";const field=el("input",search);field.type="search";field.id="globalSearch";field.placeholder="Глобальный поиск по всем разделам…";field.setAttribute("aria-label","Глобальный поиск");const output=el("div",d.querySelector(".appHeader"));output.id="globalSearchResults";output.hidden=true;
const entries=[...(window.matchMedia("(min-width:1000px)").matches?db.gaps.map(x=>({text:x.id+" "+x.question,id:"gaps"})):[]),...db.facts.map(x=>({text:x.id+" "+x.text,id:"facts"})),...db.entities.map(x=>({text:x.id+" "+x.name,id:"entities"})),...db.procedures.map(x=>({text:x.id+" "+x.name,id:"procedures"})),...db.sources.map(x=>({text:x.id+" "+x.title,id:"sources"}))];
field.oninput=()=>{const q=field.value.trim().toLocaleLowerCase("ru");output.replaceChildren();output.hidden=!q;if(!q)return;for(const e of entries.filter(x=>x.text.toLocaleLowerCase("ru").includes(q)).slice(0,window.matchMedia("(min-width:1000px)").matches?entries.length:8))btn(output,e.text,()=>{output.hidden=true;field.value="";change(e.id);const input=d.getElementById("kbSearch");if(input){input.value=q;input.dispatchEvent(new Event("input",{bubbles:true}))}},"searchResult");if(!output.children.length)el("p",output,"Совпадений нет","hint")};
}
headerSearch();
function dashboard(){const root=el("div",view);root.id="dashboardPane";
const stats=el("div",root);stats.className="dashboardStats";for(const [name,value,id] of counts()){const b=btn(stats,"",()=>change(id),"statCard");glyph(b,id);const words=el("div",b);el("strong",words,String(value));el("span",words,name)}
const heading=(text,link)=>{const h=el("div",root);h.className="dashboardHeading";el("h2",h,text);if(link)btn(h,"Все разделы →",()=>change("home"),"headingLink")};
heading("Рабочие инструменты",true);const work=el("div",root);work.className="dashboardTools";
for(const x of [["sus","СУС","Сортировка","⚙"],["topology","МУС","Топология склада","⬡"],["scan","Scan it","Обработка","▥"],["flows","Потоки","Маршруты","⑂"],["procedures","Инструкции","Порядок действий","▤"],["network","Граф связей","Логистика","◇"]])linkCard(work,...x);
heading("Справочники");const refs=el("div",root);refs.className="dashboardReferences";
for(const x of [["knowledge","Справочник технолога","Рабочие знания и регламенты","▤"],["terms","Термины","Понятия и сокращения","А-Я"],["faq","FAQ","Частые вопросы","?"],["directories","Другие справочники","Дополнительные материалы","▱"]])linkCard(refs,...x);
const row=el("div",root);row.className="dashboardTwins";const learn=el("section",row);learn.className="dashboardPanel trainingPanel";
const st=trainingStats();const lh=el("h2",learn);glyph(lh,"trainer");el("span",lh,"Учебный процесс");
el("p",learn,"Выполнение программы","trainingCaption");
const prog=el("div",learn);prog.className="trainingBarRow";const bar=el("div",prog);bar.className="trainingBar";const fill=el("div",bar);fill.style.width=st.percent+"%";fill.className="trainingBarFill";el("strong",prog,st.percent+"%");
btn(learn,"Продолжить обучение",()=>change("home"),"trainingOpen");
const overview=el("section",row);overview.className="dashboardPanel statsPanel";const oh=el("h2",overview);glyph(oh,"facts");el("span",oh,"Статистика базы");
for(const [name,count] of [["Факты",db.facts.length],["Сущности",db.entities.length],["Инструкции",db.procedures.length],["Источники",db.sources.length]]){const r=el("div",overview);r.className="statLine";el("span",r,name);el("strong",r,String(count))}
const recent=el("section",root);recent.className="dashboardPanel dashboardRecent";
const rh=el("div",recent);rh.className="dashboardHeading";el("h2",rh,"Последние материалы");btn(rh,"Все материалы ›",()=>change("procedures"),"headingLink");
const list=el("div",recent);list.className="recentItems";
for(const p of db.procedures.slice(0,3)){const b=btn(list,"",()=>{change("procedures");const input=d.getElementById("kbSearch");if(input){input.value=p.id;input.dispatchEvent(new Event("input",{bubbles:true}))}},"recentItem");glyph(b,"sources");const words=el("span",b);el("strong",words,p.name);el("small",words,p.id+" · "+p.source);el("span",b,"Инструкция","recentTag")}
}

function desktopKnowledge(id){
 const root=el("section",view,undefined,"desktopKB"),stats=el("div",root,undefined,"dashboardStats");
 for(const [name,value,key] of counts()){const b=btn(stats,"",()=>change(key),"statCard");glyph(b,key);const w=el("div",b);el("strong",w,String(value));el("span",w,name)}
 const layout=el("div",root,undefined,"kbWorkspace"),tree=el("aside",layout,undefined,"kbPanel kbTree"),center=el("section",layout,undefined,"kbPanel"),detail=el("aside",layout,undefined,"kbPanel kbInspector");detail.hidden=true;
 const types={facts:"Факт",entities:"Сущность",procedures:"Инструкция",sources:"Источник",gaps:"Пробел",relations:"Связь",omsStatuses:"Статус OMS"};
 const rows=Object.keys(types).flatMap(kind=>(db[kind]||[]).map(x=>({kind,x,name:x.name||x.title||x.question||(kind==="relations"?x.source+" → "+x.target:x.id),description:x.text||x.question||x.description||(x.steps?x.steps.join(" → "):x.type||""),source:kind==="sources"?x.id:kind==="relations"?x.evidence_source:x.source})));
 const allowed={terms:["entities"],faq:["procedures","gaps"],directories:["entities","relations","omsStatuses"],knowledge:Object.keys(types)}[id]||[id];
 const base=rows.filter(r=>allowed.includes(r.kind));let topic="",kind="",selected=null;
 el("h3",tree,"Темы и разделы");const topicButtons=[];
 function topicButton(label,key,into){const b=btn(into,label,()=>{topic=key;selected=null;detail.hidden=true;render()},"kbTopic");topicButtons.push([b,key])}
 topicButton("Все материалы","",tree);const systems=el("details",tree);el("summary",systems,"Рабочие системы");for(const [label,ids] of [["СУС",["SRC-INT-005","SRC-INT-006"]],["Scan it",["SRC-INT-007"]],["МУС",["SRC-INT-003"]],["Прямой поток",["SRC-INT-001","SRC-INT-002"]],["Возвратный поток",["SRC-INT-004"]]])topicButton(label,"system:"+ids.join(","),systems);
 for(const src of db.sources){const group=el("details",tree);el("summary",group,src.title);topicButton("Материалы источника",src.id,group);for(const cat of [...new Set(db.facts.filter(f=>f.source===src.id).map(f=>f.category))])topicButton(cat,src.id+"|"+cat,group)}
 const classes=el("details",tree);el("summary",classes,"Каталог по типам");for(const [key,label] of Object.entries(types))if(allowed.includes(key))topicButton(label,"kind:"+key,classes);topicButton("Без прямой привязки","unlinked",tree);
 const heading=el("h3",center,"Элементы раздела"),controls=el("div",center,undefined,"knowledgeControls"),select=el("select",controls);el("option",select,"Все типы").value="";for(const k of allowed)el("option",select,types[k]).value=k;
 const search=el("input",controls);search.id="kbSearch";search.type="search";search.placeholder="Фильтр по названию, тексту или ID";search.value=searchTerm;
 const table=el("table",center,undefined,"kbTable"),head=el("thead",table),hr=el("tr",head);for(const t of ["Тип","Название","Краткое описание"])el("th",hr,t);const body=el("tbody",table),count=el("p",center,undefined,"hint");body.id="kbItems";
 function inspect(r){selected=r;detail.hidden=false;detail.replaceChildren();const bar=el("div",detail,undefined,"kbDetailBar");el("strong",bar,types[r.kind]);btn(bar,"Закрыть",()=>{detail.hidden=true;selected=null;render()});el("h2",detail,r.name);el("small",detail,r.x.id);if(r.description)el("p",detail,r.description);
 if(r.x.steps){el("h3",detail,"Порядок действий");const list=el("ol",detail);for(const step of r.x.steps)el("li",list,step)}
 el("h3",detail,"Источник");const src=db.sources.find(s=>s.id===r.source);if(src){btn(detail,src.title+" · "+src.id,()=>{change("sources");const f=d.getElementById("kbSearch");if(f){f.value=src.id;f.dispatchEvent(new Event("input"))}});el("p",detail,r.x.pages?"Страницы: "+r.x.pages:r.source==="EXP-001"?"Пояснение технолога, без номера страницы":"Страница не установлена","hint")}else el("p",detail,"Прямая доказательная привязка отсутствует.","hint");
 if(r.kind==="entities"){el("h3",detail,"Связанные сущности");for(const e of db.relations.filter(e=>e.source===r.x.name||e.target===r.x.name)){const name=e.source===r.x.name?e.target:e.source;btn(detail,name+" · "+e.type,()=>{const next=rows.find(y=>y.kind==="entities"&&y.name===name);if(next)inspect(next)})}}
 if(r.kind==="sources"){el("h3",detail,"Материалы источника");for(const y of rows.filter(y=>y.source===r.x.id&&y.kind!=="sources"))btn(detail,y.x.id+" · "+y.name,()=>inspect(y))}
 if(r.kind==="gaps")el("p",detail,"Ответ не подтверждён.","hint");if(r.x.status)el("p",detail,"Статус: "+(r.x.status==="planned"?"Проект — общий запуск не подтверждён":r.x.status==="documented"?"Документировано":r.x.status),"hint");render()}
 function render(){body.replaceChildren();for(const [b,key] of topicButtons)b.setAttribute("aria-pressed",String(topic===key));const q=search.value.toLocaleLowerCase("ru").trim();const filtered=base.filter(r=>(!kind||r.kind===kind)&&(!topic||(topic==="unlinked"?!r.source:topic.startsWith("kind:")?r.kind===topic.slice(5):topic.startsWith("system:")?topic.slice(7).split(",").includes(r.source):topic.includes("|")?r.source===topic.split("|")[0]&&r.x.category===topic.split("|")[1]:r.source===topic))&&JSON.stringify(r).toLocaleLowerCase("ru").includes(q));for(const r of filtered){const tr=el("tr",body);tr.classList.toggle("selected",selected===r);el("td",tr,types[r.kind]);const cell=el("td",tr);btn(cell,r.x.id+" · "+r.name,()=>inspect(r),"kbRecord");el("td",tr,r.description||"Описание не зарегистрировано");tr.onclick=e=>{if(e.target.tagName!=="BUTTON")inspect(r)}}count.textContent="Показано: "+filtered.length+" из "+base.length}
 select.onchange=()=>{kind=select.value;render()};search.oninput=()=>{searchTerm=search.value;render()};render()
}

function terms(){const s=el("section",view);el("h3",s,"Термины и сокращения");el("p",s,"Список сформирован только из имеющихся записей базы знаний; неподтверждённые определения не добавлены.","hint");const terms=[...db.entities.filter(e=>/УШК|СУС|МУС|Шут|Постинг|АХ|Гут|GUT/.test(e.name)).map(e=>e.name)];for(const name of new Set(terms)){const a=el("article",s);a.className="kbCard";el("strong",a,name);const facts=db.facts.filter(f=>f.text.toLowerCase().includes(name.toLowerCase()));el("p",a,facts.length?facts.slice(0,3).map(x=>x.text+" ("+x.id+")").join(" · "):"Определение требует проверки по источнику.")}}
function faq(){const s=el("section",view);el("h3",s,"FAQ — частые вопросы");el("p",s,"Вопросы сформированы из существующих инструкций и пробелов; это не подтверждённая статистика обращений.","hint");for(const p of db.procedures.slice(0,5)){const a=el("article",s);a.className="kbCard";el("strong",a,"Как выполнить «"+p.name+"»?");el("p",a,p.steps.join(" → "));el("small",a,p.source+" · "+p.id)}for(const g of db.gaps){const a=el("article",s);a.className="kbCard";el("strong",a,g.question);el("p",a,"Ответ ещё не подтверждён: "+g.id)}}
function directories(){const s=el("section",view);el("h3",s,"Другие справочники");el("p",s,"Тематические материалы из существующих источников, без дублирования фактов.","hint");for(const x of db.sources){const a=el("article",s);a.className="kbCard";el("strong",a,x.title);el("small",a,x.id+" · "+(x.pages?x.pages+" страниц":"экспертный источник"));btn(a,"Открыть источник",()=>{change("sources");const input=d.getElementById("kbSearch");if(input){input.value=x.id;input.dispatchEvent(new Event("input",{bubbles:true}))}})}}
function home(){const s=el("section",view);el("h3",s,"Выберите рабочую задачу");el("p",s,"База знаний и учебные практикумы работают в одном приложении. Все изменения — только в браузере.");const a=el("div",s);a.className="actions";for(const [id,name] of sections.slice(1))btn(a,name,()=>change(id),"action");const p=el("section",view);el("h3",p,"Локальный прогресс");el("p",p,OZON_PROGRESS.storageAvailable()?"Состояние сохраняется в этом браузере.":"Хранилище браузера недоступно: прогресс может не сохраняться.","hint");btn(p,"Сбросить учебный прогресс",()=>{if(confirm("Сбросить результаты выпрямления и аттестации?")){OZON_PROGRESS.reset();try{localStorage.removeItem("drmlt.completedLessons")}catch(e){}activate()}})}
function knowledge(id){
 const db=window.OZON_KB;const s=el("section",view);s.id="knowledgePane";
 const controls=el("div",s);controls.className="knowledgeControls";const search=el("input",controls);search.id="kbSearch";search.type="search";search.placeholder="Поиск по тексту, ID или источнику";search.value=searchTerm;
 const items=el("div",s);items.id="kbItems";
 const matches=x=>String(x).toLocaleLowerCase("ru").includes(searchTerm.toLocaleLowerCase("ru"));
 const sourceName=id=>db.sources.find(x=>x.id===id)?.title||id;
 const provenance=(a,source,pages)=>{const src=db.sources.find(x=>x.id===source),bar=el("div",a);bar.className="sourceRow";glyph(bar,"sources");const name=el("span",bar);el("small",name,src?src.title:source||"Источник не привязан");if(pages)el("small",name,"Стр. "+pages);
 if(src){btn(bar,src.id+" ›",()=>{searchTerm=src.id;change("sources");const input=d.getElementById("kbSearch");if(input){input.value=src.id;input.dispatchEvent(new Event("input",{bubbles:true}))}},"sourceButton");}else el("small",bar,"Нет подтверждённой привязки");};

 function render(){items.replaceChildren();let rows=[];
 const card=(heading,text,extra)=>{const a=el("article",items);a.className="kbCard";el("strong",a,heading);if(text)el("p",a,text);if(extra)el("small",a,extra);return a};
 if(id==="knowledge"){el("h3",items,"Справочник технолога");el("p",items,"Проверенные понятия и рабочие пояснения. Разделы фактов, инструкций и источников находятся в левой рельсе.","guideIntro");const key=el("article",items);key.className="kbCard";el("h3",key,"Направление → УШК → шут");el("p",key,"УШК — управляющий QR, связанный с направлением сортировки и шутом. Пример идентификатора: А-01-01-01. Содержимое QR не подтверждено.");provenance(key,"EXP-001",null);el("p",items,"Учебная база не подключена к production. Отсутствие прямой ссылки на исходный PDF отмечается в карточке источника.","hint");return}
 if(id==="facts"){rows=db.facts.filter(x=>(!category||x.category===category)&&(!sourceFilter||x.source===sourceFilter)&&matches(x.id+" "+x.text+" "+sourceName(x.source)));for(const x of rows){const a=card(x.id+" · "+x.category,x.text);provenance(a,x.source,x.pages)}}
 if(id==="entities"){rows=db.entities.filter(x=>matches(x.id+" "+x.name));for(const x of rows){const a=card(x.id,x.name);const evidence=db.facts.filter(f=>f.text.toLocaleLowerCase("ru").includes(x.name.toLocaleLowerCase("ru")));const sources=[...new Set(evidence.map(f=>f.source))];if(sources.length===1){el("small",a,"Связанные записи: "+evidence.length+" (прямая атрибуция сущности отсутствует)");provenance(a,sources[0],null)}else el("small",a,"Прямой источник сущности не привязан; связанных фактов: "+evidence.length)}}
 if(id==="procedures"){rows=db.procedures.filter(x=>matches(x.id+" "+x.name+" "+x.steps.join(" ")));for(const x of rows){const a=card(x.id+" · "+x.name,"",sourceName(x.source)+" · стр. "+x.pages);const controls=el("div",a);controls.className="procedureActions";const toggle=btn(controls,"Открыть шаги",()=>{list.hidden=!list.hidden;toggle.textContent=list.hidden?"Открыть шаги":"Скрыть шаги"},"stepsToggle");const list=el("ol",a);list.hidden=true;for(const step of x.steps)el("li",list,step)}}
 if(id==="sources"){rows=db.sources.filter(x=>matches(x.id+" "+x.title));for(const x of rows){const a=card(x.id,x.title,x.pages?x.pages+" страниц":"Экспертный источник");el("p",a,"Содержимое оригинала доступно только по наименованию и страницам документа; публичная ссылка на PDF в базе не хранится.","hint");btn(a,"Связанные факты",()=>{sourceFilter=x.id;change("facts")})}}
 if(id==="gaps"){rows=db.gaps.filter(x=>matches(x.id+" "+x.question));for(const x of rows)card(x.id,x.question,"Вопрос ещё не закрыт")}
 if(!rows.length&&id!=="knowledge")el("p",items,"Записи не найдены.","hint")}
 search.oninput=()=>{searchTerm=search.value;render()};render()
}
async function mount(id,tab,lease){
 const cfg=lazy[id],host=el("section",view);host.className="practice";host.id="practiceHost";el("p",host,"Загрузка учебного модуля…","hint");
 try{
 const response=await fetch(new URL(cfg.html,d.baseURI));if(!response.ok)throw Error("HTTP "+response.status);const html=await response.text();if(lease!==token)return;
 const doc=new DOMParser().parseFromString(html,"text/html");
 const shell=el("div",host);shell.className="practiceContent";shell.dataset.practice=id;
 const header=doc.querySelector("header");if(header){const heading=el("div",shell);heading.className="practiceHeading";heading.textContent=(header.querySelector("strong")?.textContent||sections.find(x=>x[0]===id)[1]).trim()}
 for(const child of [...doc.body.children]){if(child.tagName==="HEADER"){const actions=[...child.querySelectorAll("button")];if(actions.length){const toolbar=el("div",shell);toolbar.className="practiceToolbar";for(const action of actions)toolbar.append(d.importNode(action,true))}continue}if(child.tagName==="SCRIPT"||child.tagName==="LINK")continue;
 const clone=d.importNode(child,true);if(clone.matches("footer")){clone.querySelectorAll("a[href]").forEach(a=>a.remove())}shell.append(clone)}
 
 if(lease!==token)return;
 const scripts=[];for(const source of cfg.scripts){const res=await fetch(new URL(source,d.baseURI));if(!res.ok)throw Error(source+" HTTP "+res.status);scripts.push(await res.text());if(lease!==token)return}
 // Isolated closures preserve the original educational logic while avoiding global variables and cross-module handlers.
 const initialTab=tab|| (id==="advanced"?"xlsx":id==="flows"?"tasks":"");let localTab=initialTab;
 const fakeHistory={pushState:(_s,_t,hash)=>{localTab=String(hash).replace(/^#/,"");history.pushState(null,"","#"+id+"/"+localTab)},replaceState:(_s,_t,hash)=>{localTab=String(hash).replace(/^#/,"");history.replaceState(null,"","#"+id+"/"+localTab)}};
 const fakeLocation={get hash(){return "#"+localTab},reload(){change(id,localTab)}};
 const fn=new Function("document","window","location","history","OZON_PROGRESS","OZON_ADVANCED_GRAPHS","OZON_SCENARIOS","SUS_SCENARIOS","FLOW_DATA","readXlsx",scripts.join("\n")+"\n//# sourceURL=ozonkb-"+id+".js");
 const scopedDoc=new Proxy(d,{get(target,key){if(key==="getElementById")return key=>shell.querySelector("#"+CSS.escape(key));if(key==="querySelector")return selector=>shell.querySelector(selector);if(key==="querySelectorAll")return selector=>shell.querySelectorAll(selector);const value=Reflect.get(target,key,target);return typeof value==="function"?value.bind(target):value}});
 const fakeWindow={onpopstate:null,onhashchange:null,OZON_PROGRESS:window.OZON_PROGRESS};
 fn(scopedDoc,fakeWindow,fakeLocation,fakeHistory,window.OZON_PROGRESS,window.OZON_ADVANCED_GRAPHS,window.OZON_SCENARIOS,window.SUS_SCENARIOS,window.FLOW_DATA,window.readXlsx);
 activeCleanup=()=>{fakeWindow.onpopstate=null;fakeWindow.onhashchange=null;shell.replaceChildren()};
 host.firstElementChild?.matches(".hint")&&host.firstElementChild.remove();
 }catch(e){if(lease===token){host.replaceChildren();el("p",host,"Не удалось загрузить практикум: "+e.message,"error");console.error(e)}}
}

const sourceEdges=(OZON_KB.relations||[]).map(r=>({from:"kb:"+r.source,to:"kb:"+r.target,label:r.type,scope:"База знаний · "+r.id}));
for(const kind of ["direct","returns"]){const m=OZON_ADVANCED_GRAPHS[kind];for(const e of m.edges){const a=m.nodes.find(n=>n.id===e.from),b=m.nodes.find(n=>n.id===e.to);if(a&&b)sourceEdges.push({from:kind+":"+a.name,to:kind+":"+b.name,label:e.label,scope:kind==="direct"?m.source: m.source})}}
const names=[...new Set(sourceEdges.flatMap(e=>[e.from,e.to]))],columns=5,colWidth=213,rowHeight=80;
function label(id){return id.replace(/^(kb|direct|returns):/,"")}
function network(){const s=el("section",view);el("h3",s,"Глобальная карта зависимостей");el("p",s,"Рёбра сформированы из relations базы знаний и из двух документированных карт потоков. Совпадающие имена в разных моделях намеренно не объединяются автоматически.","hint");
const search=el("input",s);search.type="search";search.placeholder="Поиск сервиса, сущности, связи";search.id="networkSearch";
const detail=el("p",s,"Выберите вершину, чтобы увидеть реальные записанные связи.");detail.id="graphDetail";
const scroll=el("div",s);scroll.id="graphViewport";const svg=d.createElementNS("http://www.w3.org/2000/svg","svg");svg.id="diagram";scroll.append(svg);
const ns=(tag,parent,attrs,text)=>{const a=d.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,String(v));if(text!==undefined)a.textContent=text;parent.append(a);return a};
const indexed=names.map((name,i)=>({id:name,x:10+i%columns*colWidth,y:20+Math.floor(i/columns)*rowHeight})),byId=new Map(indexed.map(n=>[n.id,n]));let selected="";
function render(){const oldCount=s.querySelector("#graphCount");if(oldCount)oldCount.remove();const q=search.value.trim().toLowerCase();svg.replaceChildren();const visible=new Set(indexed.filter(n=>!q||label(n.id).toLowerCase().includes(q)||sourceEdges.some(e=>(e.from===n.id||e.to===n.id)&&e.label.toLowerCase().includes(q))).map(n=>n.id));
const height=30+Math.ceil(indexed.length/columns)*rowHeight;svg.setAttribute("viewBox","0 0 1100 "+height);svg.setAttribute("height",String(height));const g=ns("g",svg,{});
for(const e of sourceEdges){const a=byId.get(e.from),b=byId.get(e.to);if(!a||!b||!visible.has(a.id)||!visible.has(b.id))continue;ns("line",g,{x1:a.x+99,y1:a.y+23,x2:b.x+99,y2:b.y+23,stroke:selected&&(selected===e.from||selected===e.to)?"#d3621f":"#b3c2d2","stroke-width":selected&&(selected===e.from||selected===e.to)?2.7:1.1})}
for(const n of indexed){if(!visible.has(n.id))continue;const item=ns("g",svg,{class:"node"+(selected===n.id?" active":""),tabindex:0,role:"button","aria-label":label(n.id),"data-entity":n.id});ns("rect",item,{x:n.x,y:n.y,width:198,height:48,rx:8,fill:n.id.startsWith("kb:")?"#e1eafa":n.id.startsWith("direct:")?"#dcf3e7":"#fdf0dc",stroke:"#6e8cac"});ns("text",item,{x:n.x+99,y:n.y+29,"text-anchor":"middle",fill:"#14253b","font-size":label(n.id).length>20?10:12},label(n.id).slice(0,31));const pick=()=>{selected=n.id;const related=sourceEdges.filter(e=>e.from===n.id||e.to===n.id);detail.textContent=label(n.id)+"\n"+related.map(e=>e.scope+" — "+label(e.from)+" → "+label(e.to)+" · "+e.label).join("\n");render()};item.addEventListener("click",pick);item.addEventListener("keydown",ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();pick()}})}
el("span",s,visible.size+" из "+names.length+" вершин · "+sourceEdges.length+" записанных связей","hint").id="graphCount"}
search.oninput=()=>{const old=s.querySelector("#graphCount");if(old)old.remove();render()};render()}

const cases=[
{q:"Вы меняете транзитный узел после проверки маршрута. Что необходимо сделать?",opts:["Сохранить старые отметки проверок","Сбросить прежние подтверждения и проверить новую цепочку"],right:1},
{q:"Мультипостинг в целевой модели GUT представлен как:",opts:["GUT-экземпляры внутри package","Следующий этап после монопостинга"],right:0},
{q:"Когда учебное выпрямление считается завершённым?",opts:["После исключения узла","После применения модели и отдельного постконтроля"],right:1},
{q:"Можно ли считать целевую модель inventory_id действующей на всех постингах?",opts:["Да","Нет, это проектная цель"],right:1},
{q:"Как проверять выпрямление потока?",opts:["Только логическую цепочку","Логическую цепочку, системное состояние и физический маршрут отдельно"],right:1}
];
function exam(){const s=el("section",view);el("h3",s,"Практическая аттестация");el("p",s,"Проверяются решения по типовым учебным ситуациям. Это внутренний тренировочный результат, не подтверждение квалификации в Ozon.","hint");
const saved=OZON_PROGRESS.get().assessment;el("p",s,"Обязательное практическое условие: тренажёр выпрямления должен быть завершён после всех контрольных этапов.","hint");const answers=Array.isArray(saved.answers)?saved.answers.slice(0,cases.length):[];const groups=[];
cases.forEach((c,i)=>{const group=el("div",s);group.className="question";el("strong",group,(i+1)+". "+c.q);const buttons=el("div",group);buttons.className="choices";const row=[];c.opts.forEach((option,j)=>{const b=btn(buttons,option,()=>{answers[i]=j;row.forEach((b,k)=>b.classList.toggle("selected",k===j));OZON_PROGRESS.assessment({answers,passed:false});progress()});b.dataset.question=String(i);b.dataset.answer=String(j);b.classList.toggle("selected",answers[i]===j);row.push(b)});groups.push(row)});
const feedback=el("p",s,"");feedback.id="assessmentResult";btn(s,"Проверить ответы",()=>{const correct=cases.filter((c,i)=>answers[i]===c.right).length,practice=OZON_PROGRESS.get().straight.completed,passed=correct===cases.length&&practice;OZON_PROGRESS.assessment({answers,passed});feedback.className=passed?"ok":"error";feedback.textContent=correct+"/"+cases.length+" правильных решений. Практикум выпрямления: "+(practice?"завершён":"НЕ завершён")+". "+(passed?"Учебная аттестация PASS.":"Аттестация не пройдена; завершите практикум с постконтролем и исправьте ошибки.");progress()},"action");if(saved.passed){feedback.className="ok";feedback.textContent="Последняя учебная аттестация: PASS"}}


function trainer(){const db=window.OZON_KB,s=el("section",view);el("h3",s,"Тренажёр знаний");el("p",s,"Выберите операции из задокументированных инструкций. Отработка не меняет настройки СУС.","hint");
for(const t of db.procedures){const a=el("article",s);a.className="kbCard";el("strong",a,t.id+" · "+t.name);let at=0,errors=0;const question=el("p",a),options=el("div",a),feedback=el("p",a);options.className="choices";if(window.matchMedia("(min-width:1000px)").matches){const src=db.sources.find(x=>x.id===t.source);el("small",a,(src?src.title:t.source)+" · стр. "+t.pages);btn(a,"Открыть инструкцию",()=>{change("procedures");const f=d.getElementById("kbSearch");if(f){f.value=t.id;f.dispatchEvent(new Event("input"));const record=view.querySelector(".kbRecord");if(record)record.click()}});}function next(){options.replaceChildren();if(at>=t.steps.length){question.textContent="Задание завершено";feedback.textContent="Ошибок: "+errors;if(window.matchMedia("(min-width:1000px)").matches&&errors===0){try{const lessons=completedLessons();lessons[t.id]=JSON.stringify(t.steps);localStorage.setItem("drmlt.completedLessons",JSON.stringify(lessons));footer()}catch(e){feedback.textContent+=" · Не удалось сохранить прогресс"}}btn(options,"Повторить",()=>{at=0;errors=0;next()});return}question.textContent="Шаг "+(at+1)+" из "+t.steps.length+": выберите операцию";const correct=t.steps[at];for(const op of [...new Set([correct,t.steps[(at+1)%t.steps.length],t.steps[(at+2)%t.steps.length]])].sort((a,b)=>a.localeCompare(b,"ru"))){btn(options,op,()=>{if(op===correct){at++;next()}else{errors++;feedback.textContent="Неверно. Ошибок: "+errors}})}}next()}}
activate();
})();
