import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:980,height:620},acceptDownloads:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(15000);
  const root='http://127.0.0.1:3000/';
  await page.goto(root);
  await page.evaluate(()=>{
    localStorage.setItem('bessie-campaign',JSON.stringify({coins:497,cleared:13,ranks:[4,3,1,0,1,1]}));
    localStorage.setItem('bessie-record','7654');
  });
  await page.reload();
  await page.click('#shop');
  await page.click('[data-weapon="4"]');
  await page.click('[data-upgrade="10"]');
  await page.click('#leave');
  await page.click('#savesBtn');
  const download=page.waitForEvent('download');
  await page.click('#export');
  const file=await download;
  const buffer=await readFile(await file.path());
  const backup=JSON.parse(buffer.toString());
  assert.equal(backup.data.preferred,4);
  assert.equal(backup.data.coins,407);
  const upload=()=>page.setInputFiles('#saveFile',{name:file.suggestedFilename(),mimeType:'application/json',buffer});
  // The managed browser disables file URLs. Serve each offline artifact from
  // memory on an empty origin with the browser disconnected from the network.
  await page.evaluate(()=>localStorage.clear());
  await page.route(root+'offline-*',async route=>{
    const dev=route.request().url().endsWith('dev');
    await route.fulfill({contentType:'text/html',body:await readFile(dev?'Moo Mayhem Dev.html':'Moo Mayhem.html')});
  });
  await page.context().setOffline(true);
  await page.goto(root+'offline-dev');
  await page.click('#savesBtn');await upload();
  await page.waitForFunction(()=>document.querySelector('#saveStatus').textContent.toLowerCase().includes('dev backup'));
  assert.ok(await page.isHidden('#restore'));
  await page.goto(root+'offline-regular');
  await page.click('#savesBtn');await upload();
  await page.waitForSelector('#restore');
  await page.screenshot({path:'scratch/import-confirm.png'});
  await page.click('#cancelRestore');
  assert.equal(await page.textContent('#savedCoins'),'0');
  await upload();
  await page.click('#restore');
  assert.equal(await page.textContent('#savedCoins'),'407');
  await page.reload();
  assert.equal(await page.textContent('#start'),'Stage 14');
  assert.equal(await page.textContent('#best .best'),'7,654');
  await page.click('#start');
  await page.waitForSelector('#hud');
  assert.equal(await page.textContent('#gun'),'Frostbite');
  await page.keyboard.press('g');
  await page.waitForFunction(()=>document.querySelector('#guardState').textContent.startsWith('Reflect'));
  await page.keyboard.press('p');
  await page.waitForSelector('#resume');
  assert.ok(await page.isHidden('#practice'));
  assert.deepEqual(errors,[]);
  console.log('Preview export, dev rejection, cancel, offline file import, persistence, equipped Frostbite and Guard passed');
}finally{await browser.close()}
