import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1100,height:670}});
page.on('pageerror',console.error);
await page.goto('http://127.0.0.1:3000/');
await page.evaluate(()=>localStorage.setItem('bessie-campaign',JSON.stringify({coins:450,cleared:18})));
await page.reload();
await page.screenshot({path:'scratch/front.png'});
await page.click('#shop');await page.waitForTimeout(300);
assert.match(await page.textContent('#bountyCard'),/coins/);
await page.screenshot({path:'scratch/store.png'});
await page.click('#goods [data-upgrade="0"]');
await page.reload();await page.click('#shop');
assert.match(await page.innerText('#wallet'),/420/);
await page.click('#prev');await page.click('#launch');
await page.waitForSelector('#hud');await page.waitForSelector('#bountyMeter');console.log(await page.innerText('#wave'));
await page.keyboard.press('Escape');await page.click('#pause .homeBtn');
await page.click('#shop');await page.click('#next');await page.click('#launch');
await page.waitForSelector('#hud');console.log(await page.innerText('#wave'));
}finally{await browser.close()}
