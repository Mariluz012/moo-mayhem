import { chromium } from 'playwright-core'
const browser = await chromium.launch({executablePath:'/usr/bin/chromium', args:['--no-sandbox','--enable-unsafe-swiftshader']})
const page = await browser.newPage()
page.on('pageerror',console.log)
page.on('console',m=>console.log(m.type(), m.text().slice(0,180)))
await page.goto('http://127.0.0.1:3000/')
await page.evaluate(()=>document.fonts.ready)
for (const [width,height] of [[1440,900],[1280,720],[390,844],[1024,768],[1920,800],[820,1180],[900,850],[740,360]]){
 await page.setViewportSize({width,height})
 await page.screenshot({path:'scratch/menu'+width+'.png'})
}
console.log(await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')))
await browser.close()
