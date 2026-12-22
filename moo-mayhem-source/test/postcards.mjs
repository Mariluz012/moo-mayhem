// Render the shop's offline previews directly from the Three.js stage scenes.
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {writeFile} from 'node:fs/promises';
const code=(await build({stdin:{contents:`
  import {Arena} from './src/arena.js';
  window.preview=(region)=>{
    const canvas=document.createElement('canvas');
    const a=new Arena(canvas,{}, {clear(){}},region*4+1);
    a.renderer.setPixelRatio(1);a.renderer.setSize(680,312);
    a.cam.aspect=680/312;
    a.cam.fov=48;
    a.cam.position.set(4,6,8);
    a.cam.lookAt(0,4,-25);
    a.cam.updateProjectionMatrix();
    a.sky.position.copy(a.cam.position);
    a.renderer.clear();
    a.renderer.render(a.scene,a.cam);
    const image=canvas.toDataURL('image/jpeg',.92);
    a.dispose();
    return image.split(',')[1];
  }
`,resolveDir:process.cwd()},write:false,bundle:true})).outputFiles[0].text;
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
  const p=await browser.newPage();
  await p.addScriptTag({content:code});
  for(let r=0;r<6;r++){
    const image=await p.evaluate(index=>window.preview(index),r);
    await writeFile('assets/region-'+r+'.jpg',Buffer.from(image,'base64'));
  }
}finally{await browser.close()}
