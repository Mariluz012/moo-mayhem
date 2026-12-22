import assert from 'node:assert/strict';
import {Scene} from 'three';
import {makePasture} from '../src/pasture.js';
import {Navigation} from '../src/navigation.js';
import {duelHit,validKit,maps} from '../src/duel.js';
import {chromium} from 'playwright-core';
assert.deepEqual(validKit([5,7]),[5,9]);
assert.deepEqual(validKit([10,10]),[0,10]);
const p={x:0,y:0,z:0,yaw:0,pitch:0},t={x:0,y:0,z:-12};
assert.equal(duelHit(5,p,t,[]).amount,111);
assert.equal(duelHit(5,{...p,pitch:-.06},t,[]).amount,74);
assert.equal(duelHit(5,p,{...t,x:1},[]),undefined);
assert.equal(duelHit(10,p,t,[]),undefined);
assert.equal(duelHit(10,p,{...t,z:-2},[]).amount,68);
const cover=[{left:-2,right:2,near:-7,far:-5,h:3}];
assert.equal(duelHit(5,p,t,cover),undefined);
assert.ok(duelHit(5,{...p,y:5,pitch:Math.atan(-5/12)},t,cover));
const layouts=new Set();
for(const i of maps.keys()){
 const nav=new Navigation(makePasture(new Scene(),1+i*4,i).obstacles);
 layouts.add(JSON.stringify(nav.boxes));
 for(const [x,z] of [[0,18],[0,-18],[18,0],[-18,0],[17,17],[-17,-17],[17,-17],[-17,17]])assert.equal(nav.floor({x,z},.4),0);
}
assert.equal(layouts.size,6);
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1080,height:680}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await page.goto('http://127.0.0.1:'+(process.env.PORT||3000));
 await page.click('#loadout');
 await page.selectOption('#soloMain','5');await page.selectOption('#soloBackup','10');
 await page.click('#kitDone');await page.reload();await page.click('#start');
 const gun=name=>page.waitForFunction(n=>document.querySelector('#gun').textContent===n,name);
 await gun('Fencepost sniper');
 await page.keyboard.down('Space');
 await page.waitForFunction(()=>parseInt(document.querySelector('#jetMeter').textContent.slice(4))<75);
 await page.keyboard.up('Space');
 await page.keyboard.press('q');await gun('Haymaker axe');
 await page.keyboard.press('3');await page.waitForTimeout(400);await gun('Haymaker axe');
 await page.keyboard.press('q');await gun('Fencepost sniper');
 assert.deepEqual(errors,[]);
 console.log('Six maps, headshots, aerial cover, loadout persistence, jet and swap passed');
}finally{await browser.close()}
