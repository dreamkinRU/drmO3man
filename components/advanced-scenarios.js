"use strict";
function viewGut(){
const cfg=OZON_SCENARIOS.gut,s=begin("GUT: действующая и целевая архитектура",cfg.source);
node("p",s,"Раздельные модели: документированное сосуществование и проектная цель. Линии — типизированные отношения, не хронологическая последовательность.");
const cols=node("div",s,undefined,{class:"grid2"}),left=node("div",cols),right=node("div",cols);
const label=node("label",left,"Модель");const mode=node("select",label,undefined,{id:"gutMode"});
node("option",mode,"Документированное сосуществование",{value:"current"});node("option",mode,"Проектная цель",{value:"target"});
const status=node("p",left,"",{id:"gutStatus"}),g=svg("svg",left,{viewBox:"0 0 640 440",width:"640",height:"440",role:"img","aria-label":"Граф отношений GUT"}),detail=node("div",right,undefined,{id:"gutDetail"});
const layouts={
current:[["legacy",70,70,"Lozon / legacy","Смешанный состав может включать legacy-постинги."],["container",340,70,"GUT-контейнер","Новый цифровой контейнер на один цикл использования тары."],["pandora",340,200,"Pandora","Мастер-система свойств и статусов GUT."],["move",65,320,"Move-api","Операции перемещения и изменения состояния."],["bos",345,320,"BOS / BOSCO","Состав, местоположение и иерархии."]],
target:[["inventory",220,38,"inventory_id","Проект общего идентификатора."],["mono",55,174,"Монопостинг","Целевой вариант: GUT-экземпляр."],["multi",360,174,"Мультипостинг","GUT-экземпляры внутри package (целевая модель)."],["package",360,290,"package","Контейнер мультипостинга; не этап монопостинга."],["pandora",60,352,"Pandora","Целевая регистрация экземпляров и контейнеров."]]};
const links={
current:[["container","pandora","свойства / статусы"],["container","move","операции"],["container","bos","место / состав"],["legacy","container","может сосуществовать"]],
target:[["inventory","mono","идентифицирует"],["inventory","multi","идентифицирует"],["multi","package","экземпляры внутри"],["mono","pandora","целевая регистрация"],["package","pandora","целевая регистрация"]]};
function redraw(){
const m=cfg[mode.value],nodes=layouts[mode.value],coords=Object.fromEntries(nodes.map(n=>[n[0],{x:n[1]+106,y:n[2]+26}]));
g.replaceChildren();status.textContent=m.status;detail.replaceChildren();node("h3",detail,"Модель и границы");node("p",detail,m.note);
for(const [a,b,label] of links[mode.value]){const x=coords[a],y=coords[b];svg("line",g,{x1:x.x,y1:x.y,x2:y.x,y2:y.y,stroke:"#64748b","stroke-width":2,"stroke-dasharray":label.includes("сосуществовать")?"5 5":""});const t=svg("text",g,{x:(x.x+y.x)/2,y:(x.y+y.y)/2-8,fill:"#344861","font-size":10,"text-anchor":"middle"},label)}
nodes.forEach((v,i)=>{const [id,x,y,name,desc]=v;const item=svg("g",g,{"data-gut":i,role:"button",tabindex:0,"aria-label":name});
svg("rect",item,{x,y,width:212,height:53,rx:9,fill:mode.value==="target"?"#f3dbb7":"#dae9fa",stroke:mode.value==="target"?"#b87923":"#2563eb"});
svg("text",item,{x:x+106,y:y+30,"text-anchor":"middle",fill:"#172b44","font-size":14},name);
const choose=()=>{detail.replaceChildren();node("h3",detail,name);node("p",detail,desc);node("p",detail,m.note)};item.onclick=choose;item.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose()}}});
}
mode.onchange=redraw;redraw()
}
function viewStraight(){
const cfg=OZON_SCENARIOS.straight,s=begin("Тренажёр выпрямления потока",cfg.source);
node("p",s,"Только учебная модель. После каждого изменения цепочки ранее выполненные проверки аннулируются. Итог требует отдельного постконтроля.");
const cols=node("div",s,undefined,{class:"grid2"}),left=node("div",cols),right=node("div",cols),path=node("div",left,undefined,{id:"straightPath"}),controls=node("div",left,undefined,{class:"actions"}),checks=node("div",right),result=node("div",s,undefined,{id:"straightResult"});
const saved=window.OZON_PROGRESS?.get().straight||{removed:[],checks:[],post:[],applied:false,completed:false};
const removed=new Set((saved.removed||[]).filter(x=>cfg.chain.slice(1,-1).includes(x)));
const applied=!!saved.applied;let isApplied=applied,finished=!!saved.completed;
node("h3",left,"Логическая цепочка");node("h3",checks,"Контроль до изменения");
const inputs=[];for(const [id,title] of cfg.checks){const lab=node("label",checks),box=node("input",lab,undefined,{type:"checkbox",id:"straightCheck-"+id});box.checked=(saved.checks||[]).includes(id);inputs.push([id,box]);lab.append(D.createTextNode(title))}
function persist(){window.OZON_PROGRESS?.straight({removed:[...removed],checks:inputs.filter(x=>x[1].checked).map(x=>x[0]),post:postInputs.filter(x=>x[1].checked).map(x=>x[0]),applied:isApplied,completed:finished})}
for(const [,box] of inputs)box.onchange=()=>{finished=false;persist()};
const apply=node("button",right,"Применить в учебной модели",{id:"straightApply"});
const postBox=node("div",right,undefined,{id:"straightPost"});node("h3",postBox,"Постконтроль после изменения");
const postInputs=[];cfg.post.forEach((line,i)=>{const lab=node("label",postBox),box=node("input",lab,undefined,{type:"checkbox",id:"straightPost-"+i});box.checked=(saved.post||[]).includes(String(i))&&isApplied;postInputs.push([String(i),box]);lab.append(D.createTextNode(line));box.onchange=()=>{finished=false;persist()}});
const finish=node("button",right,"Завершить проверку",{id:"straightFinish"}),state=node("p",right,"",{id:"straightState","aria-live":"polite"});
function draw(){path.replaceChildren();const a=cfg.chain.filter(name=>!removed.has(name));const g=svg("svg",path,{viewBox:"0 0 650 100",width:"650",height:"100",role:"img","aria-label":"Логическая цепочка"});
for(const [i,name] of a.entries()){const w=Math.min(145,600/a.length),x=8+i*600/a.length;svg("rect",g,{x,y:18,width:w,height:48,rx:6,fill:"#dae9fa",stroke:"#2563eb"});svg("text",g,{x:x+w/2,y:46,"text-anchor":"middle",fill:"#172b44","font-size":13},name);if(i<a.length-1)svg("path",g,{d:"M"+(x+w)+" 42h"+(600/a.length-w-2),stroke:"#8496ac","stroke-width":2})}
node("p",path,a.join(" → "));controls.replaceChildren();
for(const t of cfg.chain.slice(1,-1)){const b=node("button",controls,(removed.has(t)?"Вернуть ":"Исключить ")+t,{"data-transit":t});b.onclick=()=>{removed.has(t)?removed.delete(t):removed.add(t);for(const [,input] of inputs)input.checked=false;for(const [,input] of postInputs)input.checked=false;isApplied=false;finished=false;state.textContent="Маршрут изменён: предыдущие подтверждения сброшены";result.replaceChildren();persist();draw()}}}
apply.onclick=()=>{result.replaceChildren();if(!removed.size){node("p",result,"Выберите хотя бы один промежуточный узел",{class:"error"});return}if(inputs.some(i=>!i[1].checked)){node("p",result,"Не завершены обязательные проверки",{class:"error"});return}isApplied=true;finished=false;for(const [,i] of postInputs)i.checked=false;node("p",result,"Учебная цепочка: "+cfg.chain.filter(n=>!removed.has(n)).join(" → "));node("p",result,"Изменение учебной модели применено. Выполните постконтроль отдельно.");state.textContent="Применено локально — постконтроль не завершён";persist()};
finish.onclick=()=>{if(!isApplied){state.textContent="Сначала примените учебную модель";return}if(postInputs.some(x=>!x[1].checked)){state.textContent="Постконтроль не завершён";return}finished=true;state.textContent="Практикум завершён: проверки подтверждены";persist()};
if(isApplied){node("p",result,"Учебная цепочка: "+cfg.chain.filter(n=>!removed.has(n)).join(" → "));state.textContent=finished?"Практикум завершён: проверки подтверждены":"Применено локально — постконтроль не завершён"}draw()
}
