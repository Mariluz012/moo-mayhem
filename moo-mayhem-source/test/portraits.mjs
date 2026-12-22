// Run "node test/portraits.mjs" to regenerate the Boss Rush cutouts.
// The 3D generator is bundled in memory and does not require the preview server.
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const root = new URL('../', import.meta.url);
const entry = `
import * as T from 'three';
import {makeFarmer} from './src/farmers.js';

const renderer = new T.WebGLRenderer({alpha:true, antialias:false, preserveDrawingBuffer:true});
renderer.setSize(192,192);
renderer.setClearColor(0,0);
const scene = new T.Scene();
scene.add(new T.HemisphereLight(0xcbe4ff, 0xffbeb2, 1.3));

function light(hex, power, x, y, z) {
  const sun = new T.DirectionalLight(hex, power);
  sun.position.set(x,y,z);
  scene.add(sun);
  return sun;
}
light(0xfff1d5, 3.15, -4, 6, 5.5);
const fill = light(0x94b8ff, 1.06, 4, 2, 1);
const rim = light(0xffce7f, 3.7, 3, 4, -3);
const bounce = light(0xff8f49, .78, -1, -4, 1);

// Span, eye-line framing, turn and bounced light per encounter.
const poses = [
  [2.29,2.36,-.24,0xffc341],
  [2.44,2.26,-.33,0xff6933],
  [2.18,2.39,-.21,0xff8821],
  [2.00,2.48,-.31,0x54deff],
  [2.01,2.44,-.28,0xf38fff],
  [2.00,2.46,-.26,0xff4411]
];
window.portrait = index => {
  const [span, level, turn, hue] = poses[index];
  const half=span/2;
  const camera = new T.OrthographicCamera(-half,half,half,-half,.1,20);
  camera.position.set(0,level+.61,8);
  camera.lookAt(0,level,0);
  rim.color.setHex(hue);
  fill.intensity = index===1 || index===2 ? 2.74 : 1.06;
  bounce.color.setHex(hue);
  bounce.intensity = index===5 ? 2.55 : .75;
  const actor = makeFarmer('boss',index);
  // At this crop the weapon would clip across the left cheek. Hide only
  // the mesh parented under the forearm, leaving the shoulder silhouette.
  actor.root.traverse(part => {
    if (part.isMesh && part.parent.isMesh && part.parent.parent.isMesh) part.visible=false;
  });
  actor.animate(.8,0,0,0);
  actor.root.rotation.y=turn;
  scene.add(actor.root);
  renderer.render(scene,camera);
  const url = renderer.domElement.toDataURL('image/png');
  scene.remove(actor.root);
  actor.dispose();
  return url;
};
`;
const bundle = await build({
  stdin:{contents:entry,resolveDir:fileURLToPath(root)},
  bundle:true, write:false
});
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args:['--enable-unsafe-swiftshader']
});
try {
  const page = await browser.newPage();
  page.on('pageerror', e=>console.error(e));
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  for (let i=0;i<6;i++){
    const url=await page.evaluate(index=>window.portrait(index),i);
    assert.ok(url.startsWith('data:image/png;base64,'));
    const data=Buffer.from(url.split(',')[1],'base64');
    assert.equal(data.readUInt32BE(16),192);
    assert.equal(data.readUInt32BE(20),192);
    assert.equal(data[25],6,'Expected RGBA pixels');
    await writeFile(new URL('assets/boss-'+i+'.png',root),data);
    console.log('boss-'+i+'.png',data.length,'bytes');
  }
} finally {
  await browser.close();
}
