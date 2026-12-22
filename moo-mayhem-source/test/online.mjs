import {attach} from "./pad.mjs";
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:'+(process.env.PORT||3000);
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
 const pages=[],errors=[];
 for(const name of ['Daisy','Mocha']){
  const p=await b.newPage({viewport:{width:1024,height:680}});pages.push(p);
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await p.goto(url);
  await p.click('#multi');await p.fill('#nick',name);
  await p.waitForFunction(()=>document.querySelector('#publicList').textContent.length);
 }
 const [a,c]=pages;
 await a.click('#netLoadout');await a.click('[data-slot="6"]');await a.click('[data-slot="10"]');await a.click('#kitDone');await a.waitForSelector('#browse');
 await a.screenshot({path:'scratch/online.png'});
 if(process.env.SIEGE)await a.selectOption("#mode",{index:5});
 await a.click('#create');await a.waitForSelector('#lobby');
 await c.fill('#code',await a.textContent('#netTitle'));await c.click('#join');await c.waitForSelector('#lobby');
 await c.fill('#messageNet','Moo!');await c.keyboard.press('Enter');
 await a.waitForFunction(()=>document.querySelector('#messages').textContent.includes('Moo!'));
 await c.click('#ready');await a.click('#ready');await a.screenshot({path:'scratch/room.png'});
 await a.click('#begin');
 for(const p of pages)await p.waitForFunction(()=>document.querySelector('#scores').textContent.includes('Mocha'));
 if(process.env.SIEGE)await c.waitForFunction(()=>document.querySelector("#left").textContent.includes("Flag 1"));
 const button=await attach(a,"DualSense Wireless Controller");await button(12,true);await button(12,false);await a.waitForFunction(()=>document.querySelector("#beaconText").textContent.includes("%"));
 await a.waitForFunction(()=>document.querySelector('#gun').textContent==='Hornet SMG');
 await a.keyboard.down('f');await a.waitForTimeout(800);await a.keyboard.up('f');
 await a.screenshot({path:process.env.SIEGE?'scratch/siege.png':'scratch/netgame.png'});
 console.log(await a.textContent('#scores'),await c.textContent('#wave'));
 if(await a.isVisible('#hud')){await a.keyboard.press('p');await a.click('#pause .homeBtn:visible, #lobby #leaveRoom:visible');}
 await c.waitForSelector('#lobby');await a.click('#exitNet');await a.click('#start');await a.waitForSelector('#hud');
 assert.deepEqual(errors,[]);
 console.log('Two browsers joined, chatted, readied, played, disconnected and returned to solo');
}finally{await b.close()}
