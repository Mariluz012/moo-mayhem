import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const errors=[];
const root='http://127.0.0.1:3000/';
async function testPage(mobile=false){
 const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile});
 page.setDefaultTimeout(15000);
 page.on('pageerror',error=>{console.error(error);errors.push(error)});
 page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,300))});
 if(!mobile)await page.goto(root);
 else await page.setContent(await readFile('Moo Mayhem.html','utf-8'));
 await page.evaluate(()=>document.fonts.ready);
 const shot=async id=>page.screenshot({path:'scratch/'+id+'.png'});
 const button=async id=>mobile?page.tap('#'+id):page.click('#'+id);
 if(!mobile)await shot('start');
 await button('guide');
 await page.waitForTimeout(300);
 await shot(mobile?'mobileguide':'how');
 await button('gotit');
 await button('sound');
 await button('sound');
 await button('start');
 await page.waitForSelector('[data-state="play"] #hud',{timeout:20000});
 await page.waitForTimeout(450);
 const status=()=>page.evaluate(()=>[document.body.dataset.state,document.pointerLockElement?.id,...['hp','ammo','score','gun','wave','left','prompt'].map(id=>document.getElementById(id).innerText)]);
 console.log('Started',await status());
 await shot(mobile?'mobile':'game');
 if(mobile){
   await button('shoot');await button('switch');
   await page.waitForFunction(()=>document.querySelector('#gun').textContent==='Trail pistol');
   await button('jump');await button('moo');
   await page.waitForFunction(()=>document.querySelector('#feed').textContent.startsWith('MOO'));
   await page.setViewportSize({width:390,height:844});
   await page.waitForTimeout(500);
   await shot('portrait');
   await button('pauseBtn');
 }else{
   await page.mouse.down();
   await page.waitForFunction(()=>document.getElementById('score').textContent!=='0');
   await page.mouse.up();
   console.log('After fire',await status());
   await shot('fight');
   await page.keyboard.press('r');
   await page.waitForFunction(()=>document.querySelector('#prompt').textContent!=='');
   await page.waitForFunction(()=>document.querySelector('#ammo').textContent==='18');
   await page.keyboard.down('w'); await page.keyboard.press('Space');
   await page.keyboard.press('q');
   await page.waitForFunction(()=>document.querySelector('#gun').textContent==='Trail pistol');
   await page.waitForTimeout(800);
   await page.keyboard.up('w');
   await page.keyboard.press('e');
   await page.waitForTimeout(350);
   await shot('burst');
   await page.keyboard.press('p');
 }
 await page.waitForSelector('#resume');
 console.log('Paused',await status());
 await shot(mobile?'mobilepause':'paused');
 await button('resume');
 await page.waitForSelector('[data-state="play"] #hud');
 await page.keyboard.press('Escape');
 await page.waitForSelector('#pause');
 if(mobile)await page.locator('#pause .homeBtn').tap();
 else await page.locator('#pause .homeBtn').click();
 await page.waitForSelector('#start');
 if(!mobile){
   await page.reload();
   assert.notEqual(await page.locator('#best .best').textContent(),'0');
 }
 await page.close();
}
try{
 await testPage();
 await testPage(true);
 assert.equal(errors.length,0);
}finally{await browser.close()}
