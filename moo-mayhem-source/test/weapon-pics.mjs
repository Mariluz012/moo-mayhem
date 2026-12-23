// Run "node test/weapon-pics.mjs" to refresh the offline shop thumbnails.
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const root = new URL('../',import.meta.url);
const entry = `
import * as T from 'three';
import {weapons,blaster,honeycomb,stormCoil,frostbite,fieldGun} from './src/arsenal.js';
const guns=[blaster(0),blaster(1),honeycomb(),stormCoil(),frostbite(),...weapons.slice(5).map((_,i)=>fieldGun(i+5))];
const player={recoil:0,loading:0,ammo:weapons.map(w=>w.max)};
const renderer=new T.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});
renderer.setSize(240,180);
renderer.setClearColor(0,0);
const scene=new T.Scene();
scene.add(new T.HemisphereLight(0xc9ddff,0xffcbaa,1.55));
function light(color,power,x,y,z){
  const l=new T.DirectionalLight(color,power);
  l.position.set(x,y,z);
  scene.add(l);
  return l;
}
light(0xfff3d9,2.4,-5,8,-3);
light(0x8ebcff,1.46,3,2,6);
const glow=light(0xffffff,1.8,2,-5,-3);

window.thumbnail=index=>{
  const gun=guns[index];
  gun.userData.update?.(.34,player);
  // Lift the darkest steel slightly so the grip reads on navy shop cards.
  gun.material.emissive.setHex(0x1e2740);
  scene.add(gun);
  glow.color.setHex(weapons[index].color);
  const cam=new T.OrthographicCamera(-1,1,1,-1,.1,500);
  cam.position.set(-110,44,58);
  cam.lookAt(0,0,0);
  cam.updateMatrixWorld();
  gun.updateMatrixWorld();
  // Fit only the visible model, including the bee, spark or snowflake.
  const box=new T.Box3(),v=new T.Vector3();
  gun.traverseVisible(child=>{
    if(!child.isMesh)return;
    const position=child.geometry.attributes.position;
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(child.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
      box.expandByPoint(v);
    }
  });
  const center=box.getCenter(v);
  const width=Math.max(box.max.x-box.min.x,(box.max.y-box.min.y)*4/3)*1.055;
  cam.left=center.x-width/2;
  cam.right=center.x+width/2;
  cam.top=center.y+width*3/8;
  cam.bottom=center.y-width*3/8;
  cam.updateProjectionMatrix();
  renderer.render(scene,cam);
  scene.remove(gun);
  return renderer.domElement.toDataURL('image/png');
};
`;
const bundle=await build({
  stdin:{contents:entry,resolveDir:fileURLToPath(root)},
  bundle:true,write:false,
  plugins:[{name:'shop-pose',setup(builder){
    builder.onLoad({filter:/\/arsenal\.js$/},async ({path})=>{
      const source=await readFile(path,'utf8');
      // Keep the grip at the bottom of the stock, omit the first-person arms.
      const isolated=source.replace("hooves(b);\n  if(i===10)", "if(i!==10)hooves(b);\n  if(i===10)").replace(/function hooves\(b\) \{[\s\S]*?\n\}/,
        'function hooves(b) { b(0,-14,9,12,17,13,black); }');
      assert.notEqual(isolated,source);
      return {contents:isolated+'\nexport {blaster,honeycomb,stormCoil,frostbite,fieldGun};'};
    });
  }}]
});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader']
});
try{
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e));
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  for(let i=Number(process.env.FIRST_GUN)||0;i<23;i++){
    const url=await page.evaluate(index=>window.thumbnail(index),i);
    const data=Buffer.from(url.split(',')[1],'base64');
    assert.equal(data.readUInt32BE(16),240);
    assert.equal(data.readUInt32BE(20),180);
    assert.equal(data[25],6,'Expected RGBA pixels');
    await writeFile(new URL('assets/weapon-'+i+'.png',root),data);
    console.log('weapon-'+i+'.png',data.length,'bytes');
  }
}finally{await browser.close()}
