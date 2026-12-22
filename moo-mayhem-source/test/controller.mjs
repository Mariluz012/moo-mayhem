import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:960,height:600}});
import {attach} from './pad.mjs';
page.setDefaultTimeout(15000);
try{
 await page.goto('http://127.0.0.1:3000/');
 const press=await attach(page,'Xbox Wireless Controller');
 await press(0,true);await press(0,false);
 await page.waitForFunction(()=>document.body.dataset.state==='play'&&Number(document.querySelector('#ammo').textContent)>0);
 const ammo=Number(await page.textContent('#ammo'));
 await page.evaluate(()=>window.pad.axes=[.5,-.7,.3,-.2]);
 await press(7,true);
 await page.waitForFunction(n=>Number(document.querySelector('#ammo').textContent)<n,ammo);
 await press(7,false);
 await page.evaluate(()=>window.pad.axes.fill(0));
 await press(9,true);await press(9,false);
 await page.waitForSelector('#pause');
 await press(13,true);await press(13,false);
 assert.notEqual(await page.evaluate(()=>document.activeElement.id),'resume');
 await press(9,true);await press(9,false);
 await page.waitForFunction(()=>document.body.dataset.state==='play');
 await page.evaluate(()=>window.pad.connected=false);
 await page.waitForSelector('#pause');
 console.log('Controller play, firing, pause navigation, resume and unplug passed');
}finally{await browser.close()}
