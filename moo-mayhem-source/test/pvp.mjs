import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
 const pages=[],errors=[];
 for(const id of ['5','6']){
  const page=await b.newPage({viewport:{width:1000,height:660}});
  pages.push(page);page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  page.setDefaultTimeout(18000);
  await page.goto('http://127.0.0.1:'+(process.env.PORT||3000));
  await page.click('#multi');await page.fill('#nick','Player'+id);
  await page.click('#netLoadout');await page.click('[data-slot="'+id+'"]');
  await page.click('[data-slot="10"]');await page.click('#kitDone');
  await page.selectOption('#mode',{index:2});await page.selectOption('#map','25');
 }
 const [a,c]=pages;
 await a.click('#create');await a.waitForSelector('#lobby');
 await c.fill('#code',await a.textContent('#netTitle'));await c.click('#join');await c.waitForSelector('#lobby');
 await c.click('#ready');await a.click('#ready');await a.click('#begin');
 for(const [i,p] of pages.entries())await p.waitForFunction(n=>document.querySelector('#gun').textContent===n,['Fencepost sniper','Hornet SMG'][i]);
 await a.mouse.move(500,330);await a.mouse.down({button:'right'});await a.waitForSelector('#scope');
 assert.equal(await a.textContent('#ammo'),'4');await a.mouse.down({button:'left'});await a.waitForFunction(()=>document.querySelector('#scores').textContent.includes('Player5  1'));
 await a.mouse.up({button:'left'});await a.mouse.up({button:'right'});await a.keyboard.press('q');
 await a.waitForFunction(()=>document.querySelector('#gun').textContent==='Haymaker axe');
 await c.waitForSelector('#down');
 await c.screenshot({path:'scratch/airDown.png'});
 await c.click('#changeKit');
 await c.click('#kitList [data-slot="8"]');
 await c.click('#kitList [data-slot="11"]');
 await c.click('[data-skill="cloak"]');
 await c.click('#kitDone');
 await c.keyboard.press('r');
 await c.waitForFunction(()=>document.querySelector('#gun').textContent==='Orchard DMR'&&document.querySelector('#hp').textContent==='100');
 await c.keyboard.press('v');
 await a.waitForFunction(()=>document.querySelector('.nameTag')?.hidden);
 await c.keyboard.press('2');
 await c.waitForFunction(()=>document.querySelector('#gun').textContent==='Kickback');
 await c.waitForTimeout(520);
 await c.keyboard.press('f');
 await a.waitForFunction(()=>!document.querySelector('.nameTag')?.hidden);
 await c.waitForFunction(()=>document.querySelector('#ammo').textContent==='1');
 assert.deepEqual(errors,[]);console.log('PvP browser duel, rekit, respawn, cloak and reveal passed');
}finally{await b.close()}
