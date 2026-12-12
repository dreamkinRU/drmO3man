const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({headless:true});try{for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(pathToFileURL(process.cwd()+'/index.html').href);
await page.getByRole('heading',{name:'Навигатор логистического технолога'}).waitFor();
await page.locator('#search').fill('OZ-222');await page.getByRole('heading',{name:'OZ-222',exact:true}).waitFor();
await page.getByRole('button',{name:'Инструкции',exact:true}).click();await page.getByRole('button',{name:'Открыть шаги'}).first().click();await page.locator('#content input[type=checkbox]').first().check();
await page.getByRole('button',{name:'Граф потоков',exact:true}).click();await page.getByRole('button',{name:'УШК',exact:true}).click();assert.equal(await page.locator('#content .check').count(),2);
await page.getByRole('button',{name:'Тренажёр',exact:true}).click();await page.getByText('Какая первая операция?').first().waitFor();
assert.deepEqual(errors,[]);await page.close();console.log('Chromium PASS '+viewport.width);
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});