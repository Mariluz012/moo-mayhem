// The full combat pilot lives in rush.mjs. Here, fast-forward enemy KOs to
// check the release UI at the end of all six encounters and on a retry.
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {bosses} from '../src/campaign.js';

const source=await readFile('src/main.js','utf8');
const code=(await build({
  stdin:{contents:source+`
  window.completeRush=()=>{
    if(!arena.rush)throw Error('Expected Rush');
    const seen=[], controls={keys:new Set(),moveX:0,moveY:0,dx:0,dy:0};
    for(let i=0;i<9000;i++){
      for(const e of arena.enemies){
        if(e.type==='boss')seen.push(arena.bossRegion);
        arena.damage(e,9999);
      }
      const result=arena.tick(1/90,controls);
      if(result){
        arena.draw(.01);finish(result==='won');
        return seen;
      }
    }
    throw Error('Rush did not finish');
  };`,resolveDir:process.cwd()+'/src'},write:false,bundle:true,format:'iife'
})).outputFiles[0].text;
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1024,height:668}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const url='http://127.0.0.1:3000/';
  await page.goto(url);
  await page.evaluate(()=>{
    localStorage.setItem('bessie-record','1234');
    localStorage.setItem('bessie-campaign',JSON.stringify({cleared:12,coins:137}));
  });
  await page.route(url+'rush-test',async route=>{
    const html=await readFile('dist/index.html','utf8');
    const shell=html.slice(0,html.indexOf('<script>'))+'</body></html>';
    await route.fulfill({contentType:'text/html',body:shell});
  });
  await page.goto(url+'rush-test');
  await page.addScriptTag({content:code});
  await page.click('#stages');await page.click('#rushMode');await page.click('#launch');
  await page.waitForSelector('#boss');
  assert.deepEqual(await page.evaluate(()=>window.completeRush()),bosses.map((_,i)=>i));
  await page.waitForSelector('#over');
  assert.equal(await page.textContent('#result'),'Rush clear!');
  assert.match(await page.textContent('#message'),/6\/6 cleared/);
  assert.equal(await page.textContent('#retry'),'Retry rush');
  await page.waitForTimeout(250);
  await page.screenshot({path:'scratch/rush-win.png'});
  await page.click('#retry');
  await page.waitForSelector('#boss');
  assert.match(await page.textContent('#wave'),/Rush • Boss 1\/6/);
  await page.keyboard.press('p');
  await page.click('#pause .homeBtn');
  assert.equal(await page.textContent('#best .best'),'1,234');
  assert.equal(await page.textContent('#start'),'Stage 13');
  await page.goto(url);
  await page.click('#stages');await page.click('#rushMode');
  assert.match(await page.textContent('#goals'),/Best 6\/6/);
  assert.match(await page.textContent('#goals'),/Wins 1/);
  assert.match(await page.textContent('#hunt'),/65 coins/);
  assert.deepEqual(errors,[]);
  console.log('Rush win, retry, independent high score and persisted progress passed');
}finally{await browser.close()}
