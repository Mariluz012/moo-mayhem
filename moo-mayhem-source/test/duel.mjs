import assert from 'node:assert/strict';
import {Scene} from 'three';
import {makePasture} from '../src/pasture.js';
import {Navigation} from '../src/navigation.js';
import {duelHit,validKit,maps,arenaStage} from '../src/duel.js';
import {chromium} from 'playwright-core';
assert.deepEqual(validKit([5,7]),[5,9]);
assert.deepEqual(validKit([10,10]),[0,10]);
const p={x:0,y:0,z:0,yaw:0,pitch:0},t={x:0,y:0,z:-12};
assert.equal(duelHit(5,p,t,[]).amount,125);
assert.equal(duelHit(5,{...p,pitch:-.06},t,[]).amount,54);
assert.equal(duelHit(5,p,{...t,x:1},[]),undefined);
assert.equal(duelHit(10,p,t,[]),undefined);
assert.equal(duelHit(10,p,{...t,z:-2},[]).amount,68);
const cover=[{left:-2,right:2,near:-7,far:-5,h:3}];
assert.equal(duelHit(5,p,t,cover),undefined);
assert.ok(duelHit(5,{...p,y:5,pitch:Math.atan(-5/12)},t,cover));
const layouts=new Set();
for(const i of maps.keys()){
 const map=makePasture(new Scene(),arenaStage(i),i);
 const nav=new Navigation(map.obstacles,map.field);
 layouts.add(JSON.stringify(nav.boxes));
 for(const [x,z] of map.field?.spawns??[[0,18],[0,-18],[18,0],[-18,0],[17,17],[-17,-17],[17,-17],[-17,17]]){
  const p={x,y:0,z};nav.slide(p,0,0,.4);assert.deepEqual(p,{x,y:0,z});
 }
}
assert.equal(layouts.size,maps.length);
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1080,height:680}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await page.goto('http://127.0.0.1:'+(process.env.PORT||3000));
 await page.click('#loadout');
 assert.equal(await page.locator('#kitList .gunArt').count(),23);
 for(const [index,main,back,skill] of [[0,12,16,'feed'],[1,13,15,'glide'],[2,14,11,'rush'],[3,17,20,'skate'],[4,18,21,'perch'],[5,19,22,'buck']]){
  await page.locator('#presets button').nth(index).click();
  assert.deepEqual(await page.locator('#kitList [aria-pressed=true]').evaluateAll(list=>list.map(el=>+el.dataset.slot)),[main,back]);
  assert.equal(await page.locator('#tactics [aria-pressed=true]').getAttribute('data-skill'),skill);
 }
 await page.click('[data-skill="hook"]');
 await page.click('#outfit');
 await page.click('#coats button:nth-child(2)');
 await page.click('#hats button:nth-child(3)');
 await page.click('#styleDone');
 await page.waitForSelector('#kit');
 await page.click('[data-slot="5"]');await page.click('[data-slot="10"]');
 assert.equal(await page.locator('#kitList [aria-pressed=true]').count(),2);
 await page.click('#kitDone');await page.reload();await page.click('#start');
 const gun=name=>page.waitForFunction(n=>document.querySelector('#gun').textContent===n,name);
 await gun('Fencepost sniper');
 assert.equal(await page.isVisible('#reticle'),false);
 assert.match(await page.textContent('#portrait'),/Strawberry.*Crown/);
 await page.mouse.down({button:'right'});
 await page.waitForSelector('#scope[data-slot="5"] svg');
 await page.mouse.down({button:'left'});
 await page.waitForFunction(()=>document.querySelector('#ammo').textContent==='3');
 await page.mouse.up({button:'left'});
 assert.ok(await page.isVisible('#scope'));
 await page.mouse.up({button:'right'});
 await page.waitForSelector('#scope',{state:'hidden'});
 await page.mouse.down({button:'left'});
 await page.mouse.down({button:'right'});
 await page.waitForSelector('#scope');
 await page.mouse.up({button:'right'});
 await page.waitForSelector('#scope',{state:'hidden'});
 await page.waitForFunction(()=>document.querySelector('#ammo').textContent==='2');
 await page.mouse.up({button:'left'});
 await page.keyboard.down('Space');
 await page.waitForFunction(()=>parseInt(document.querySelector('#jetMeter').textContent.slice(4))<75);
 await page.keyboard.up('Space');
 await page.keyboard.press('q');await gun('Haymaker axe');
 await page.keyboard.press('3');await page.waitForTimeout(400);await gun('Haymaker axe');
 await page.keyboard.press('q');await gun('Fencepost sniper');
 assert.equal(await page.isVisible('#reticle'),false);
 assert.deepEqual(errors,[]);
 console.log('Fifteen maps, headshots, aerial cover, loadout persistence, jet and swap passed');
}finally{await browser.close()}
