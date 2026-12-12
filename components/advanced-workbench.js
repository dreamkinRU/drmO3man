"use strict";
const D=document,root=D.getElementById("lab"),tabs=D.getElementById("tabs");
const types=["Default","Noread","DelSource","MaxRecirc","InvalidStatuses"];
const seedChutes=[{name:"A-01",type:"Default",note:"",linked:true},{name:"A-02",type:"Default",note:"",linked:false},{name:"A-03",type:"Noread",note:"",linked:false}];
let chutes=seedChutes.map(x=>({...x})),candidate=null,selected=null;
let cells=[{id:"C-01",kind:"transition",dest:"Аллея Б"},{id:"C-02",kind:"dispatch",dest:"Направление СУС 01"}],cellSelected="C-01";
const defs=[["xlsx","XLSX → шуты"],["mix","Редактор MIX"],["direct","Прямой поток"],["returns","Возвратный поток"],["gut","GUT: модели"],["straight","Выпрямление"]];
function node(tag,parent,text,attrs={}){const e=D.createElement(tag);if(text!==undefined)e.textContent=text;for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e}
function svg(tag,parent,attrs={},text){const e=D.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;parent.append(e);return e}
function begin(title,source){root.replaceChildren();const section=node("section",root);node("h2",section,title);node("p",section,"Источник: "+source,{class:"source"});return section}
function activate(id){for(const b of tabs.children)b.setAttribute("aria-current",b.dataset.tab===id?"page":"false");if(id==="xlsx")viewXlsx();if(id==="mix")viewMix();if(id==="direct"||id==="returns")viewFlow(id);if(id==="gut")viewGut();if(id==="straight")viewStraight()}
for(const [id,title] of defs){const b=node("button",tabs,title,{"data-tab":id});b.onclick=()=>{history.pushState(null,"","#"+id);activate(id)}}
window.onpopstate=()=>activate(defs.some(x=>x[0]===location.hash.slice(1))?location.hash.slice(1):"xlsx");
function validateRows(rows){if(!rows.length)return {errors:["Файл не содержит строк шутов"]};
 const headers=rows[0].map(x=>String(x||"").trim());const nameIdx=headers.indexOf("Название"),typeIdx=headers.indexOf("Тип"),noteIdx=headers.indexOf("Заметка");
 if(nameIdx<0||typeIdx<0)return {errors:["Требуются заголовки «Название» и «Тип»"]};
 const seen=new Set(),parsed=[],errors=[];
 for(let i=1;i<rows.length;i++){const r=rows[i];if(!r||!r.some(x=>String(x||"").trim()))continue;const name=String(r[nameIdx]||"").trim(),type=String(r[typeIdx]||"").trim(),note=noteIdx>=0?String(r[noteIdx]||""):"";
 if(!name||name.length>12)errors.push("Строка "+(i+1)+": название 1–12 символов");
 if(seen.has(name))errors.push("Строка "+(i+1)+": дубликат «"+name+"»");seen.add(name);
 if(!types.includes(type))errors.push("Строка "+(i+1)+": неизвестный тип «"+type+"»");
 parsed.push({name,type,note,linked:false})}
 if(!parsed.length)errors.push("Пустая таблица шутов");
 const incoming=new Map(parsed.map(r=>[r.name,r]));const removed=chutes.filter(r=>!incoming.has(r.name));
 for(const r of removed){if(r.type!=="Default")errors.push("Нельзя удалить «"+r.name+"»: тип "+r.type+" (сначала изменить на Default)");
 if(r.linked)errors.push("Нельзя удалить «"+r.name+"»: есть связь с маршрутом")}
 const proposed=parsed.map(r=>{const before=chutes.find(c=>c.name===r.name);return {...r,linked:!!before?.linked}});
 const created=proposed.filter(r=>!chutes.some(c=>c.name===r.name)).length;
 const updated=proposed.filter(r=>{const before=chutes.find(c=>c.name===r.name);return before&&(before.type!==r.type||before.note!==r.note)}).length;
 const skipped=proposed.length-created-updated;
 return {errors,proposed,created,updated,skipped,deleted:removed.length}
}
function inventory(host){host.replaceChildren();const t=node("table",host,undefined,{id:"inventory"});const tr=node("tr",node("thead",t));for(const h of ["Шут","Тип","Примечание","Привязка"])node("th",tr,h);
 for(const r of chutes){const row=node("tr",node("tbody",t));for(const v of [r.name,r.type,r.note,r.linked?"Есть направление":"Нет"])node("td",row,v)}
}
function viewXlsx(){const s=begin("Применение XLSX к учебным шутам","СУС — Функциональные шуты, стр. 6–10");node("p",s,"Файл должен содержать «Название», «Тип», «Заметка». Строки, которых нет в файле, считаются удаляемыми. Выполнение двухэтапное: проверить → применить. Операции только внутри учебной модели.");
 const actions=node("div",s,undefined,{class:"actions"}),file=node("input",actions,undefined,{id:"xlsxFile",type:"file",accept:".xlsx","aria-label":"Выбрать XLSX"});
 const apply=node("button",actions,"Применить изменения",{id:"apply"});apply.disabled=true;const reset=node("button",actions,"Восстановить пример",{id:"reset"});
 const exportBtn=node("button",actions,"Экспорт модели JSON",{id:"export"});
 const feedback=node("p",s,"", {id:"feedback","aria-live":"polite"}),preview=node("div",s,undefined,{id:"preview"});node("h3",s,"Модель шутов");const listing=node("div",s);inventory(listing);
 file.onchange=async()=>{candidate=null;apply.disabled=true;preview.replaceChildren();const f=file.files?.[0];if(!f)return;
 try{if(f.size>5e6)throw Error("Файл больше 5 МБ");const raw=await readXlsx(await f.arrayBuffer());const result=validateRows(raw);if(result.errors.length){feedback.textContent="Отклонено:\n"+result.errors.join("\n");return}
 candidate=result;feedback.textContent="Предпросмотр: создать "+result.created+", изменить "+result.updated+", удалить "+result.deleted+", без изменений "+result.skipped+".";
 const table=node("table",preview);const tr=node("tr",node("thead",table));for(const h of ["Шут","Тип","Действие"])node("th",tr,h);
 for(const c of result.proposed){const r=node("tr",node("tbody",table));node("td",r,c.name);node("td",r,c.type);node("td",r,chutes.some(x=>x.name===c.name)?"Сохранить / обновить":"Создать")}
 apply.disabled=false}catch(e){feedback.textContent="Ошибка чтения: "+e.message}};
 apply.onclick=()=>{if(!candidate)return;const stats=candidate;chutes=candidate.proposed.map(x=>({...x}));candidate=null;apply.disabled=true;preview.replaceChildren();file.value="";inventory(listing);feedback.textContent="Применено локально: создано "+stats.created+", обновлено "+stats.updated+", удалено "+stats.deleted+". Никаких запросов к СУС."};
 reset.onclick=()=>{chutes=seedChutes.map(x=>({...x}));candidate=null;file.value="";apply.disabled=true;preview.replaceChildren();inventory(listing);feedback.textContent="Учебные данные восстановлены"};
 exportBtn.onclick=()=>{const blob=new Blob([JSON.stringify({kind:"ozonkb-demo-chutes",chutes},null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=D.createElement("a");a.href=url;a.download="chutes-training.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}
}
function classify(){return cells.some(x=>x.kind==="transition")&&cells.some(x=>x.kind==="dispatch")?"MIX":cells.some(x=>x.kind==="transition")?"Промежуточный степ":cells.some(x=>x.kind==="dispatch")?"Отгрузочный степ":"Пустой степ"}
function viewMix(){const s=begin("SVG-редактор ячеек МУС","МУС как устроена многоуровневая сортировка Ozon, стр. 3–5");
 node("p",s,"Переход → аллея следующего степа. Отгрузка → направление СУС. MIX содержит оба типа ячеек. Щёлкните ячейку на схеме для изменения.");
 const classification=node("p",s,"",{id:"classification"}),wrap=node("div",s,undefined,{id:"editorMapWrap"}),canvas=svg("svg",wrap,{id:"editorMap",viewBox:"0 0 760 340",width:"760",height:"340",role:"img","aria-label":"Схема ячеек и направлений"});
 const col=node("div",s,undefined,{class:"grid2"}),f=node("div",col);node("h3",f,"Изменение ячейки");
 const idLabel=node("p",f,"",{id:"selectedCell"}),kind=node("select",f,undefined,{id:"kind"});node("option",kind,"Переход",{value:"transition"});node("option",kind,"Отгрузка",{value:"dispatch"});
 const dest=node("input",f,undefined,{id:"dest",placeholder:"Аллея или направление СУС","aria-label":"Цель ячейки"});
 const actions=node("div",f,undefined,{class:"actions"});const save=node("button",actions,"Сохранить ячейку",{id:"saveCell"});const add=node("button",actions,"Добавить ячейку",{id:"addCell"});const remove=node("button",actions,"Удалить ячейку",{id:"deleteCell"});
 const note=node("p",f,"",{id:"cellFeedback","aria-live":"polite"});
 const detail=node("div",col);node("h3",detail,"Связи");const list=node("div",detail,undefined,{id:"links"});
 function select(id){cellSelected=id;const c=cells.find(x=>x.id===id);if(!c)return;idLabel.textContent="Выбрана "+id;kind.value=c.kind;dest.value=c.dest;draw()}
 function draw(){canvas.replaceChildren();classification.textContent="Конфигурация: "+classify();const count=cells.length;
 svg("rect",canvas,{x:8,y:25,width:130,height:80,rx:10,fill:"#e1edff",stroke:"#005bff"});
 svg("text",canvas,{x:73,y:57,"text-anchor":"middle",fill:"#172b44","font-size":15},"Степ МУС");
 svg("text",canvas,{x:73,y:77,"text-anchor":"middle",fill:"#53627a","font-size":12},"Озон.Хаб / АХ");
 const target=svg("g",canvas);list.replaceChildren();
 for(const [i,c] of cells.entries()){const y=20+i*70;
 svg("path",canvas,{d:"M138 65 H180 V"+(y+24)+" H230",stroke:"#8496ac","stroke-width":2,fill:"none"});
 const g=svg("g",canvas,{"data-cell":c.id,tabindex:0,role:"button","aria-label":"Изменить "+c.id,class:cellSelected===c.id?"selected":""});
 svg("rect",g,{x:230,y,width:170,height:48,rx:7,fill:c.kind==="transition"?"#e8eefa":"#ddf0e2",stroke:c.kind==="transition"?"#64748b":"#1d7f52"});
 svg("text",g,{x:315,y:y+18,"text-anchor":"middle","font-size":13,fill:"#172b44"},c.id+" · "+(c.kind==="transition"?"Переход":"Отгрузка"));
 svg("text",g,{x:315,y:y+36,"text-anchor":"middle","font-size":11,fill:"#172b44"},c.dest.slice(0,23));
 svg("path",canvas,{d:"M400 "+(y+24)+" H454",stroke:"#8496ac","stroke-width":2,fill:"none"});
 svg("rect",canvas,{x:454,y,width:290,height:48,rx:7,fill:"#f2f5f8",stroke:"#aab8ca"});
 svg("text",canvas,{x:599,y:y+20,"text-anchor":"middle","font-size":12,fill:"#172b44"},c.kind==="transition"?"Аллея следующего степа":"Направление СУС");
 svg("text",canvas,{x:599,y:y+37,"text-anchor":"middle","font-size":12,fill:"#172b44"},c.dest.slice(0,40));
 const line=node("p",list,c.id+" → "+c.dest);line.style.cursor="pointer";line.onclick=()=>select(c.id);
 g.onclick=()=>select(c.id);g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(c.id)}}}
 canvas.setAttribute("viewBox","0 0 760 "+Math.max(180,35+count*70));canvas.setAttribute("height",String(Math.max(180,35+count*70)));
 }
 save.onclick=()=>{const c=cells.find(x=>x.id===cellSelected);if(!c)return;const v=dest.value.trim();if(!v){note.textContent="Укажите аллею или направление";return}c.kind=kind.value;c.dest=v;note.textContent="Ячейка изменена локально";draw()};
 add.onclick=()=>{const v=dest.value.trim();if(!v){note.textContent="Укажите аллею или направление";return}const id="C-"+String(Math.max(0,...cells.map(x=>Number(x.id.slice(2))))+1).padStart(2,"0");cells.push({id,kind:kind.value,dest:v});note.textContent="Добавлена "+id;select(id)};
 remove.onclick=()=>{cells=cells.filter(x=>x.id!==cellSelected);cellSelected=cells[0]?.id||null;note.textContent="Ячейка удалена";if(cellSelected)select(cellSelected);else{draw();idLabel.textContent="Нет ячеек";dest.value=""}};
 if(cellSelected)select(cellSelected);else draw()
}
function viewFlow(type){const model=OZON_ADVANCED_GRAPHS[type];const s=begin(type==="direct"?"Интерактивная карта прямого потока":"Интерактивная карта возвратного потока",model.source);
 node("p",s,"Выберите сущность на диаграмме или в списке. Сплошные связи показывают определённый тип отношения; пунктир — связь, которая не обязана быть синхронной. Схема учебная, не карта API.");
 const wrap=node("div",s,undefined,{id:"mapWrap"}),map=svg("svg",wrap,{id:"graph",viewBox:"0 0 1000 550",width:"1000",height:"550",role:"img","aria-label":"Карта сущностей "+type});
 const d=node("div",s,undefined,{id:"detail","aria-live":"polite"}),buttons=node("div",s,undefined,{class:"actions"});
 let highlighted=null;
 const coordinates={},laneIdx=new Map(model.lanes.map((x,i)=>[x.id,i]));
 function draw(){map.replaceChildren();for(const lane of model.lanes){const i=laneIdx.get(lane.id),group=model.nodes.filter(x=>x.lane===lane.id),y=18+i*177;
 svg("text",map,{x:24,y:y+12,"font-size":14,fill:"#172b44","font-weight":"bold"},lane.title);
 svg("line",map,{x1:14,y1:y+147,x2:986,y2:y+147,stroke:"#e3eaf3"});
 for(const [j,n] of group.entries()){const x=20+j* (960/group.length)+5,cy=y+48;coordinates[n.id]={x:x+76,y:cy+27};
 const g=svg("g",map,{"data-node":n.id,role:"button",tabindex:0,"aria-label":"Сущность "+n.name,class:highlighted===n.id?"selected":""});
 svg("rect",g,{x,y:cy,width:152,height:55,rx:7,fill:highlighted===n.id?"#b6d0ff":"#e6effc",stroke:"#005bff"});
 svg("text",g,{x:x+76,y:cy+22,"text-anchor":"middle","font-size":n.name.length>15?10:13,fill:"#172b44"},n.name);
 svg("text",g,{x:x+76,y:cy+41,"text-anchor":"middle","font-size":9,fill:"#53627a"},n.id);
 g.onclick=()=>choose(n.id);g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose(n.id)}}}}
 for(const edge of model.edges){const a=coordinates[edge.from],b=coordinates[edge.to];if(!a||!b)continue;const linked=highlighted&&(edge.from===highlighted||edge.to===highlighted);
 const y1=a.y,y2=b.y,x1=a.x+70,x2=b.x-70;
 const path=svg("path",map,{d:y1===y2?"M"+x1+" "+y1+" H"+x2:"M"+a.x+" "+(y1+30)+" Q"+(a.x+b.x)/2+" "+(y1+y2)/2+" "+b.x+" "+(y2-30),stroke:linked?"#005bff":"#8294a8","stroke-width":linked?3:1.7,fill:"none","stroke-dasharray":edge.kind==="optional"?"5 5":"",class:linked?"edge selected":"edge"});
 const label=svg("text",map,{x:(a.x+b.x)/2,y:(y1+y2)/2-5,"text-anchor":"middle","font-size":10,fill:"#526779"},edge.label);if(!linked)label.setAttribute("opacity",".78")}
 }
 function choose(id){highlighted=id;const n=model.nodes.find(x=>x.id===id);const connected=model.edges.filter(x=>x.from===id||x.to===id);d.replaceChildren();node("strong",d,n.name);node("p",d,n.description);node("p",d,"Связи: "+(connected.map(e=>{const other=model.nodes.find(n=>n.id===(e.from===id?e.to:e.from));return e.label+" ↔ "+(other?.name||"?")}).join("; ")||"Отдельная сущность в этой карте"));draw()}
 for(const n of model.nodes){const b=node("button",buttons,n.name,{"data-pick":n.id});b.onclick=()=>choose(n.id)}choose(model.nodes[0].id)}
activate(defs.some(x=>x[0]===location.hash.slice(1))?location.hash.slice(1):"xlsx");
