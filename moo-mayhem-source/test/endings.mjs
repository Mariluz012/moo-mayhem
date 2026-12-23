import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
// Drive the actual game logic with programmatic aiming and selected renders.
// The entry point below is bundled into this test only.
const code=(await build({stdin:{contents:(await readFile('src/main.js','utf8'))+`
let seed=5;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
window.testUntil=(wave,playing)=>{
 const a=arena;
 const dist=e=>Math.hypot(e.x-a.hero.x,e.z-a.hero.z);
 const turn={keys:new Set(),dx:0,dy:0,moveX:0,moveY:0};
 const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
 for(let i=0;i<14000&&a.wave<wave;i++){
   if(playing){
     const p=a.hero;
     const enemies=[...a.enemies].sort((e,b)=>dist(e)-dist(b));
     const target=enemies.find(e=>a.nav.clear(e,p,.01))||enemies[0];
     if(target){
       const yaw=Math.atan2(target.x-p.x,p.z-target.z);
       const da=Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw));
       turn.dx=clamp(da,-.044,.044);
       turn.fire=Math.abs(da)<.06;
       turn.moo=dist(target)<4.5;
       turn.jump=a.hazards.warning==='Jump!';
       turn.moveY=dist(target)<5?.57:0;
       turn.moveX=dist(target)<14&&a.nav.clear(target,p,.01)?.56:0;
     }else{turn.fire=false;turn.moveY=0}
   }
   const result=a.tick(1/90,turn);
   if(i%4===0)a.fx.update(4/90);
   if(result){a.draw(0);finish(result==='won');return result}
 }
 if(wave===5){
   const b=a.enemies.find(e=>e.type==='boss');
   a.hero.yaw=Math.atan2(b.x-a.hero.x,a.hero.z-b.z);
 }
 a.draw(.01);
 return a.wave;
}`,resolveDir:process.cwd()+'/src',loader:'js'},bundle:true,write:false,format:'iife'})).outputFiles[0].text;
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1000,height:650}});
const errors=[];
page.on('pageerror',err=>{console.log(err);errors.push(err)});
try{
 const html=await readFile('dist/index.html','utf8');
 await page.setContent(html.slice(0,html.indexOf('<script>'))+'</body></html>');
 await page.addScriptTag({content:code});
 await page.click('#sound');
 await page.click('#start');
 await page.waitForSelector('[data-state="play"] #hud');
 assert.equal(await page.evaluate(()=>window.testUntil(6,false)),'lost');
 await page.waitForTimeout(500);
 await page.screenshot({path:'scratch/lost.png'});
 await page.click('#soloKit');await page.click('[data-slot="11"]');await page.click('[data-skill="leap"]');
 await page.click('#kitDone');await page.keyboard.press('r');
 await page.waitForFunction(()=>document.querySelector('#hp').textContent==='100'&&document.querySelector('#skillMeter span').textContent==='Super jump');
 assert.equal(await page.evaluate(()=>window.testUntil(6,false)),'lost');
 assert.equal(await page.isVisible('#rescue'),false);
 await page.click('#retry');
 await page.waitForSelector('[data-state="play"] #hud');
 assert.equal(await page.evaluate(()=>window.testUntil(5,true)),5);
 await page.waitForTimeout(500);
 await page.screenshot({path:'scratch/earl.png'});
 assert.equal(await page.evaluate(()=>window.testUntil(6,true)),'won');
 await page.waitForTimeout(500);
 await page.screenshot({path:'scratch/won.png'});
 await page.click('#retry');
 await page.waitForSelector('[data-state="play"] #hud');
 assert.equal(await page.locator('#score').textContent(),'0');
 assert.equal(await page.locator('#hp').textContent(),'100');
 console.log('Defeat, retry, boss, victory and replay passed');
 assert.equal(errors.length,0);
}finally{await browser.close()}
