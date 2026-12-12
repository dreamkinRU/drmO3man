"use strict";
window.OZON_PROGRESS=(function(){
const key="ozonkb.training.v1";let state={version:1,straight:{removed:[],checks:[],post:[],applied:false,completed:false},assessment:{answers:[],passed:false}};
try{const raw=JSON.parse(localStorage.getItem(key));if(raw&&raw.version===1&&raw.straight&&raw.assessment)state=raw}catch(e){}
function store(){try{localStorage.setItem(key,JSON.stringify(state));return true}catch(e){return false}}
return {get(){return JSON.parse(JSON.stringify(state))},straight(value){if(state.straight.completed&&value.completed===false)state.assessment.passed=false;state.straight={...state.straight,...value};store()},assessment(value){state.assessment={...state.assessment,...value};store()},reset(){state={version:1,straight:{removed:[],checks:[],post:[],applied:false,completed:false},assessment:{answers:[],passed:false}};store()},storageAvailable(){try{const k=key+".probe";localStorage.setItem(k,"1");localStorage.removeItem(k);return true}catch(e){return false}}}
})();
