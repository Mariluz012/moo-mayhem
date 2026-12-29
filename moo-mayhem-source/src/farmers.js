import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Assemble the cuboids once per costume. Each rigid moving part becomes one draw.
const costumes = new Map();
const sides = [-1, 1];
const gold = 0xffb92b, shine = 0xffec80, leather = 0x572b24, black = 0x22182a;

// The visiting bosses share Earl's skeleton but have their own faces,
// silhouettes and tools. Coordinates below use the head or wrist as origin.
const uniforms = [
  null,
  { skin:0xc67042, glove:0x311d26, shirt:0xe94923, stripe:0x881729, thread:0xffb752, denim:0x45222a, edge:0xa35933, scarf:0xf92028 },
  { skin:0xedb242, glove:0x39212d, shirt:0x5a8934, stripe:0x22412a, thread:0xe8c049, denim:0x3d251e, edge:0x906134, scarf:0x7546a6 },
  { skin:0xebfaff, glove:0x10346a, shirt:0x1b73d9, stripe:0x103b8f, thread:0xbdf7ff, denim:0x1458a7, edge:0x36c7ee, scarf:0xe42a81 },
  { skin:0xffcc28, glove:0x633f97, shirt:0xb367ff, stripe:0x462479, thread:0xf2dfff, denim:0x392472, edge:0x9151ca, scarf:0x89c329 },
  { skin:0xbf5526, glove:0x342935, shirt:0x773529, stripe:0x351f2d, thread:0xff6414, denim:0x303144, edge:0x64647b, scarf:0xf43f0d }
];
const ironPlate=0x414458, steelRim=0x85889c, hot=0xff560b, bronze=0xc36934;

function bossFace(region,b) {
  const coat=uniforms[region];
  const ice=0x74eefa, snow=0xf6ffff, indigo=0x152351;
  const plum=0x351b3b, leaf=0x68aa29;
  function glare(y,z,eye,iris,brow){
    for(const side of sides){
      b(eye,side*3.19,y,z,3.92,2.7,.48);
      b(iris,side*2.5,y-.08,z+.28,1.7,2.48,.36);
      b(snow,side*2.79,y+.29,z+.55,.68,.67,.22);
      b(brow,side*3.22,y+1.58,z+.41,5.64,1.48,.93,side*.37);
    }
  }
  if(region===1){
    // Red Ryder. Rolled black Stetson, sunburnt face and a bandit mask.
    b(coat.skin,0,6.3,0,13.55,11.7,11.5);
    b(black,0,6.9,-4.6,13.68,10.13,3.2);
    for(const side of sides){
      b(coat.skin,7*side,5.4,0,2,3.4,2.4);
      b(black,6.54*side,8.17,.44,1.3,5.36,7.4);
      b(gold,7.77*side,3.9,1.2,.95,1.58,.95);
    }
    glare(7.18,5.92,0xffe2a0,black,black);
    b(0x9b091d,0,2.55,0,13.89,5.04,12.3);
    b(0xff3020,0,3.22,6.6,13.82,3.88,1.16);
    b(0xec181c,0,1.41,6.88,9,3.16,1.48);
    b(0xac1124,0,.1,7.16,5.38,2.23,1.59);
    b(0xff6242,0,4.98,7,5.2,1.31,1.15);
    for(const side of sides)b(0xffc356,side*4.57,3,7.29,1.28,1.28,.38,.78);
    b(black,0,11.91,0,20.77,1.53,16.73);
    b(0x57323a,0,12.82,0,19.31,.48,16.29);
    b(black,0,14.7,0,14.33,4.45,12.68);
    b(coat.scarf,0,13.99,0,14.68,1.95,13);
    for(const side of sides){
      b(black,side*10.27,13.18,0,3.27,1.73,14.5,side*.6);
      b(black,side*11.58,14.12,0,1.47,2.31,13.2);
      b(0x422d39,side*4.54,17.52,0,4.21,1.55,11.77);
      b(gold,side*4.64,14.01,6.64,1,.98,.55);
    }
    b(gold,0,14.67,6.97,3.78,3.78,.94,.78);
    b(black,0,14.67,7.51,2.53,2.53,.42,.78);
    b(shine,0,14.67,7.93,1.15,1.15,.45);
  }else if(region===2){
    // A carved pumpkin propped up by straw, with a crooked felt hat.
    b(0xc45215,0,5.87,0,14.5,10.75,11.69);
    for(let i=-2;i<=2;i++){
      const h=13.7-Math.abs(i)*.96;
      b(i%2?0xff7211:0xf48c1b,i*2.83,5.93,0,2.64,h,h-.24);
    }
    for(const s of sides){
      b(0xe07011,s*7.08,5.85,0,1.96,8.42,8.65);
      b(black,s*3.39,7.54,6.63,4.55,3.33,1.26,s*.32);
      b(0xffdf23,s*3.19,7.38,7.33,2.81,1.78,.32,s*.32);
      b(0xfff998,s*2.85,7.6,7.62,1.18,1.46,.43);
      b(black,s*4.31,3.37,6.29,2.41,2.12,1.03,s*.57);
      b(shine,s*2.05,2.08,7.34,1.21,1.04,.44);
      b(0xffc32e,s*7.3,2.34,0,3.36,.76,1.97,s*.64);
    }
    b(black,0,2.54,6.71,7.55,2.73,1.18);
    b(black,0,5.19,6.96,1.75,1.75,.68,.78);
    b(0xe57912,0,3.46,7.36,1.41,1,.38);
    b(plum,0,11.86,0,21.21,1.75,16.35,-.075);
    b(0x2a152c,8.35,10.82,0,4.67,1.34,12.44,-.41);
    b(plum,-.81,14.04,0,13.01,4.51,11.69,-.09);
    b(0x9a47b7,-.79,13.66,0,13.83,1.75,12.15,-.09);
    b(plum,-2.43,16.48,0,8.42,2.51,8.61,.05);
    b(0x562769,-4.45,18.04,0,5.78,1.7,5.94,.11);
    b(0x402042,-7.19,18.13,0,3.27,1.31,3.6);
    b(gold,1.4,13.46,6.34,4.51,2.96,1.05,-.09);
    b(plum,1.4,13.46,7,2.62,1.54,.51,-.09);
  }else if(region===3){
    // Frost Jack. A lopsided carrot, coal smile, and a ring of ice spires.
    b(0xbdeefa,0,6.16,0,14.04,10.02,12.33);
    b(snow,0,6.24,.32,12.78,12.37,12.74);
    glare(7.45,6.92,0x2c74b8,indigo,indigo);
    for(const side of sides){
      b(ice,side*5.17,4.63,6.8,1.99,1.04,.53);
      b(0x327aea,side*7.36,6.46,0,1.56,6.42,5.66);
      b(ice,side*8.1,7.42,0,1.69,5.43,4.56,-side*.24);
      b(snow,side*9.13,9.75,0,.84,2.81,2.12,-side*.24);
    }
    b(0xea571a,0,4.83,7.46,3.15,2.21,2.85);
    b(0xff9323,.67,5.01,9.59,2.04,1.54,1.96);
    b(gold,1.1,5.12,10.99,1.12,.97,1.47);
    for(let k=-2;k<=2;k++)b(indigo,1.85*k,1.55+k*k*.32,6.9,1.22,1.31,.73);
    b(0x205189,0,11.79,0,15.1,2.91,14.01);
    b(ice,0,11.06,0,15.39,.76,14.35);
    for(let k=-2;k<=2;k++){
      const h= k===0?6.12:(k%2===0?4.85:3.32);
      b(k%2===0 ? 0x29bfff : 0x69eeff,k*3.15,12.22+h/2,0,2.78,h,12.33);
      b(snow,k*3.15,12.53+h,0,1.43,1.37,10.5);
      b(ice,k*3.15-.68,12.27+h/2,6.39,.76,h,.51);
    }
    b(0xebffff,0,12.87,7.33,3.02,3.02,1.1,.785);
    b(0x49b4ff,0,12.87,8.05,1.82,1.82,.59,.785);
  }else if(region===4){
    // King Cob. Distinct kernels, folded husks and a jewelled crown.
    b(0xd7850a,0,6.62,0,12.39,13.53,10.73);
    for(let x=-2;x<=2;x++)for(let y=0;y<5;y++){
      const color=(x+y)%2?0xffc12b:0xffdf43;
      b(color,x*2.5,y*2.42+1.73,0,2.28,2.17,12.54-Math.abs(x)*.62);
    }
    glare(7.28,6.23,0x3d2351,0xad59eb,plum);
    b(plum,0,2.6,6.58,6.38,2.19,.89);
    b(snow,0,3.01,7.14,4.83,.89,.45);
    b(gold,0,4.92,6.76,2.71,1.48,1.94);
    for(const s of sides){
      b(0x24753c,s*6.42,4.27,0,2.73,11.17,9.48,-s*.21);
      b(leaf,s*7.6,7.36,0,1.86,9.61,7.23,-s*.23);
      b(0xb9e833,s*7.59,4.91,4.09,1.43,9.12,1.35,-s*.34);
      b(leaf,s*4.15,1.12,5.76,6.71,1.96,1.41,s*.48);
    }
    b(0xa545e0,0,13.21,0,13.96,3.11,12.8);
    b(gold,0,11.98,0,14.5,1.52,13.19);
    b(shine,0,14.46,0,14.63,.97,13.39);
    for(const k of [-1,0,1]){
      b(gold,k*6,15.51,0,2.75,k===0?4.61:3.52,12.91);
      b(shine,k*6,17.67,0,1.85,1.49,12.13);
      b(k===0?0xf8329a:ice,k*6,15.09,6.87,2.11,2.11,.85,.78);
    }
  }else{
    // Cinder Smith. A soot-black welding hood with flared cheek guards,
    // a slit of white-hot light and two upright exhaust pipes.
    b(black,0,6.76,0,14.26,12.72,12.01);
    b(ironPlate,0,12.46,0,14.94,4.61,13.15);
    b(0x303142,0,15.13,0,11.63,1.78,11.16);
    b(bronze,0,13.51,0,2.48,6.22,13.7);
    b(hot,0,14.34,7.06,1.23,3.37,.56);
    b(steelRim,0,10.83,6.85,16.37,1.05,1.54);
    for(const s of sides){
      b(ironPlate,s*7.99,10.15,-1.6,2.87,10.11,4.84);
      b(black,s*8.96,15.57,-1.59,2.63,4.21,4.16);
      b(bronze,s*8.96,17.26,-1.59,3.16,1.36,4.64);
      b(hot,s*8.96,18.13,-1.59,2.33,.66,3.81);
      b(gold,s*8.96,18.6,-1.59,1.49,.71,2.81);
      b(bronze,s*7.6,7.94,4.09,2.51,3.24,5.21);
      b(steelRim,s*7.42,8.04,6.91,1.41,1.42,.66);
      b(ironPlate,s*6.43,3.72,3.09,2.8,7.18,7.33,s*.15);
      b(hot,s*3.22,7.43,6.33,5.64,2.64,.72,s*.24);
      b(shine,s*2.92,7.49,6.81,4.22,1.17,.45,s*.24);
      b(ironPlate,s*3.35,9.22,7.25,6.48,1.39,1.26,s*.24);
      b(steelRim,s*5.23,13.05,6.74,1.34,1.29,.63);
    }
    b(0x2e2d3f,0,3.03,6.71,10.91,5.96,2.41);
    b(0xb43112,0,2.95,8.02,8.34,3.63,.53);
    for(let i=-2;i<=2;i++)b(hot,i*1.73,3.1,8.38,.81,3.26-Math.abs(i)*.58,.43);
    b(steelRim,0,5.35,7.85,10.98,.78,.8);
    b(bronze,0,.7,7.85,10.05,.94,.82);
    b(ironPlate,0,8.17,7.7,1.44,5.67,1.87);
  }
}

function bossTool(region,b){
  const grip=region===3?0x115aa4:region===4?0x633497:0x5a3024;
  b(grip,0,-.41,0,1.81,25.82,1.81);
  b(gold,0,-12.48,0,2.51,2.21,2.51);
  b(shine,0,9.61,0,2.46,1.42,2.48);
  if(region===1){
    // Red-hot longhorn branding iron.
    b(black,0,13.44,0,2.57,5.04,2.64);
    b(black,0,17.11,0,8.13,6.59,3.52);
    b(0xeb3514,0,17.11,1.89,6.93,5.42,.63);
    b(shine,0,16.91,2.42,3.24,3.24,.54,.78);
    for(const s of sides){
      b(0xcc381b,s*4.81,18.93,0,3.24,2.67,3.31);
      b(0xff7816,s*6.01,20.47,0,2.25,3.36,2.62);
      b(shine,s*6.25,22.77,0,1.4,2.6,1.56);
    }
  }else if(region===2){
    // Stepped, hooked harvesting blade with a bright cutting edge.
    b(0x61351a,0,16.28,0,1.77,10.87,1.86);
    b(0x4d3769,0,19.62,0,3.61,4.79,3.39);
    b(0xa4c14e,0,19.87,1.86,1.91,2.18,.54,.78);
    for(let k=0;k<6;k++){
      const y=20.51-k*k*.335;
      b(0x737b9a,-2.51-k*1.85,y,0,2.06,3.8,1.78);
      b(0xd7efff,-2.51-k*1.85,y-1.36,.13,2.07,1.28,1.84);
    }
    b(0xd7efff,-12.31,10.22,0,.97,2.62,1.41);
  }else if(region===3){
    // Frozen sledgehammer.
    b(0x11639a,0,16,0,13.07,6.77,5.64);
    b(0x43cdf7,0,16.28,0,11.94,5.8,6.13);
    for(const s of sides){
      b(0x7bedff,s*6.73,16.57,0,2.29,8.14,6.61);
      b(0xe9ffff,s*6.73,20.38,0,2.43,1.82,6.68);
      b(0x91ecff,s*5.14,11.61,0,1.25,3.96,2.86);
    }
    b(0xc4ffff,0,16.57,3.16,4.01,4.01,.63,.78);
    b(0x3479de,0,16.57,3.63,2.14,2.14,.49,.78);
  }else if(region===4){
    // Royal corn sceptre with tiny orbital satellites.
    b(gold,0,16.82,0,5.36,9.94,4.83);
    for(let i=0;i<4;i++)for(const s of sides){
      b(i%2?shine:0xffdd29,s*1.28,13.79+i*2.22,2.73,2.25,1.91,1.27);
    }
    for(const s of sides){
      b(0x91cc25,s*2.8,13.47,0,2.48,7.41,3.71,-s*.61);
      b(0xed52fc,s*6.41,17.24+s*2.49,0,2.04,2.04,2.04,.78);
    }
    b(0xaf52ff,0,17.24,0,12.49,.97,1.74,.37);
    b(0x80f5ff,0,23.04,0,2.67,2.67,2.41,.78);
  }else{
    // A blacksmith's cross-peen hammer with a glowing striking face.
    b(ironPlate,0,6.99,0,2.96,8.61,2.88);
    for(let i=0;i<3;i++)b(bronze,0,3.49+i*2.12,0,3.18,.92,3.22);
    b(black,-1.34,16.68,0,12.19,10.97,8.67);
    b(ironPlate,-1.18,16.68,0,11.61,8.81,9.14);
    b(0xbf310e,-7.26,16.68,0,3.45,11.82,9.38);
    b(hot,-8.39,16.68,0,1.71,12.18,9.91);
    b(shine,-9.59,16.68,0,.89,11.19,9.06);
    b(steelRim,5.44,16.68,0,2.21,9.13,7.87);
    b(ironPlate,7.23,16.68,0,1.89,5.34,6.59);
    b(bronze,8.44,16.68,0,1.35,2.11,5.96);
    b(black,-.75,16.68,4.81,5.68,5.68,.78,.785);
    b(hot,-.75,16.68,5.17,4.48,4.48,.89,.785);
    b(shine,-.75,16.68,5.71,2.64,2.64,.64,.785);
    for(const s of sides)for(const q of sides)b(steelRim,-1.19+s*4.69,16.68+q*3.23,4.77,1.21,1.21,.67);
  }
}

function buildCostume(type,region=0) {
  const boss = type === 'boss', pitcher = type === 'tomato';
  const coat = boss && uniforms[region];
  const skin = coat ? coat.skin : boss ? 0xe98a56 : pitcher ? 0xffb362 : 0xffa96c;
  const blush = boss ? 0xc34730 : 0xe36d46;
  const hair = boss ? 0xfff3d0 : pitcher ? 0xae4019 : 0x623024;
  const shade = boss ? 0xb79588 : pitcher ? 0x7d2918 : 0x3e1c20;
  const shirt = coat ? coat.shirt : pitcher ? 0xa344c6 : boss ? 0xb11a35 : 0xfa3a26;
  const stripe = coat ? coat.stripe : pitcher ? 0x612790 : boss ? 0x5b162a : 0x9e1b26;
  const thread = coat ? coat.thread : pitcher ? 0xf093db : 0xff9d5b;
  const denim = coat ? coat.denim : boss ? 0x2c3355 : pitcher ? 0x215c84 : 0x15569e;
  const edge = coat ? coat.edge : boss ? 0x4e567e : pitcher ? 0x4397b0 : 0x2789d2;
  const glove = coat ? coat.glove : boss ? 0x4e2430 : skin;
  let bits = [];

  function block(c, x, y, z, w, h, d, roll = 0) {
    const b = new THREE.BoxGeometry(w, h, d);
    b.deleteAttribute('uv');
    if (roll) b.rotateZ(roll);
    b.translate(x, y, z);
    const colors = new THREE.Float32BufferAttribute(new Float32Array(24 * 3), 3);
    const color = new THREE.Color(c);
    for (let i = 0; i < colors.count; i++) {
      colors.setXYZ(i, color.r, color.g, color.b);
    }
    b.setAttribute('color', colors);
    bits.push(b);
  }
  function finish() {
    const geometry = mergeGeometries(bits);
    bits = [];
    return geometry;
  }

  // From the neck up. The forward face is on the positive Z side.
  if (coat) bossFace(region,block);
  else {
    block(skin, 0, 6.3, 0, 13.4, 12.2, 11.5);
    block(hair, 0, 7.2, -4.75, 13.7, 9.7, 2.7);
    block(hair, 0, 10.9, 0, 13.9, 2.1, 11.9);
    for (const s of sides) {
      block(skin, s * 7, 5.1, 0, 2, 3.2, 2.3);
      block(blush, s * 7.9, 5, 0, 0.4, 1.8, 1.3);
      block(hair, s * 6.4, 8.6, -1.8, 1, 3.4, 6.3);
      block(hair, s * 6.42, 7.7, 2.3, 1, 4.9, 2.25);
      block(shade, s * 6.43, 5.5, 2.28, 1.1, 1.2, 2.3);
      block(blush, s * 4.7, 4.75, 5.78, 2.4, 1, 0.28);
      // Heavy brows and pinprick catchlights give the face a clear glare.
      block(0xfffcee, s * 3.3, 7.25, 5.86, 3.7, 2.85, 0.4);
      block(black, s * 2.63, 7.15, 6.13, 1.9, 2.65, 0.34);
      block(0xfffcf2, s * 2.97, 7.67, 6.34, 0.65, 0.65, 0.2);
      block(boss ? 0x644849 : shade, s * 3.28, 8.7, 6.24, 5.1, 1.38, 0.85, s * 0.36);
      if (boss) block(hair, s * 3.7, 9.26, 6.65, 4.7, 0.88, 0.3, s * 0.36);
    }
    block(black, 0, 1.87, 5.87, 6.5, 2.3, 0.6);
    block(0xfff3cc, 0, 2, 6.21, 5.4, 1.45, 0.25);
    block(0x935452, -0.85, 2.3, 6.35, 0.3, 0.73, 0.2);
    if (boss) {
      block(shade, 0, 0.53, 5.62, 10, 1.9, 1.95);
      block(hair, 0, -0.23, 6.3, 6.5, 1.36, 1.57);
      block(hair, -1, -1, 6.45, 2.2, 0.95, 1.15);
    }
    for (const s of sides) {
      block(shade, s * 2.4, 3.36, 6.6, 4.83, 2.05, 1.5);
      block(hair, s * 2.1, 3.88, 6.86, 4.24, 2.09, 1.78);
      block(hair, s * 4.54, 2.71, 6.73, 2.42, 2.74, 1.84);
      block(shade, s * 5.4, 1.8, 6.37, 1.44, 1.85, 1.31);
    }
    block(blush, 0, 5.19, 6.78, 3.22, 2.56, 2.62);
    block(0xff9669, 0, 5.62, 7.83, 3.25, 1.72, 0.78);
    // Broad straw brim, striped crown and a ragged edge.
    const straw = boss ? 0xb35921 : pitcher ? 0xffb129 : 0xffcf49;
    const lightStraw = boss ? 0xf69925 : 0xffdf65;
    const darkStraw = boss ? 0x74361b : 0xc4771f;
    block(darkStraw, 0, 11.65, 0, 21.8, 1.28, 16.3);
    block(straw, 0, 12.32, 0, 22.2, 1.08, 16.6);
    block(lightStraw, 0, 12.55, 8.29, 22.2, 0.7, 0.24);
    block(straw, 0, 15.25, 0, 14.7, 5.25, 12.7);
    block(lightStraw, 0, 18.32, 0, 12.65, 1.24, 10.65);
    block(pitcher ? stripe : boss ? black : 0xb52221, 0, 13.81, 0, 15.12, 2, 13.12);
    block(boss ? gold : shirt, 0, 14.92, 0, 14.91, 0.48, 12.96);
    for (const s of sides) {
      block(lightStraw, s * 9.96, 12.74, -0.5, 2.42, 0.83, 14.2);
      block(darkStraw, s * 4.1, 16.6, 6.36, 1.58, 0.72, 0.15);
      block(lightStraw, s * 1.75, 16.02, 6.36, 1.72, 0.72, 0.15);
      block(straw, s * 8.43, 11.76, 8.3, 1.32, 1.34, 0.23);
      if (boss) block(straw, s * 10.91, 13.38, 0, 1.14, 2.63, 13.84);
    }
    // Hat badges identify enemy classes from a distance.
    if (pitcher) {
      block(0xf31a23, 0, 14.54, 6.76, 3.62, 2.92, 0.81);
      block(0x559334, 0, 16.16, 6.94, 2.47, 0.92, 0.83);
    } else if (boss) {
      block(gold, 0, 14.6, 6.83, 3.53, 3.53, 0.9, Math.PI / 4);
      block(shine, 0, 14.65, 7.33, 2.3, 2.3, 0.48, Math.PI / 4);
    } else {
      block(gold, 3.56, 13.79, 6.62, 2.8, 2.42, 0.55);
      block(leather, 3.56, 13.79, 6.92, 1.53, 1.23, 0.35);
    }
  }
  const head = finish();

  // Plaid shirt, denim bib, suspenders, stitched pockets and belt buckle.
  block(skin, 0, 13.26, 0, 6.8, 3.3, 5.8);
  block(shirt, 0, 8.13, 0, 12.15, 10, 7.67);
  for (const y of [7.8, 11.6]) {
    block(stripe, 0, y, 0, 12.23, 1.39, 7.78);
    block(thread, 0, y - 0.96, 0, 12.25, 0.44, 7.82);
  }
  block(denim, 0, 2.72, 0, 12.63, 6.7, 8.2);
  block(denim, 0, 6.94, 0, 9.33, 3.81, 8.34);
  for (const s of sides) {
    block(stripe, s * 1.94, 10.69, 0, 1.17, 4.8, 7.84);
    block(denim, s * 4.32, 10.92, 0, 2.2, 4.9, 8.63);
    block(edge, s * 5.21, 11.09, 4.32, 0.48, 4.47, 0.25);
    block(gold, s * 4.26, 9.38, 4.42, 1.3, 1.3, 0.56);
    block(edge, s * 3.41, 3.34, -4.19, 4.01, 2, 0.28);
  }
  block(edge, 0, 6.32, 4.31, 5.12, 2.75, 0.52);
  block(denim, 0, 6.67, 4.59, 4.09, 1.86, 0.25);
  block(leather, 0, 2.14, 0, 12.98, 1.91, 8.56);
  block(gold, 0, 2.15, 4.44, 3.71, 2.52, 0.68);
  block(boss ? shine : leather, 0, 2.18, 4.8, 2.34, 1.24, 0.36);
  if (coat) {
    block(coat.scarf,0,12.43,0,13,2.01,9.08);
    if(region===1){
      block(leather,0,7.75,4.8,13.72,2.81,.91,.52);
      for(let k=-2;k<=2;k++)block(gold,k*1.98,7.75+k*1.12,5.41,1.18,2.25,.67,.52);
    }else if(region===2){
      block(0xa27239,1.32,7.22,4.91,5.21,3.77,.49,.18);
      for(let k=0;k<4;k++)block(black,-.69+1.21*k,8.48+.21*k,5.26,.37,1.24,.27,.27);
      for(const s of sides)block(0xffb316,5.1*s,12.7,1.21,4.48,1.58,5.98,s*.55);
    }else if(region===3){
      block(coat.scarf,3.3,8.64,5.14,3.19,8.36,1.16);
      block(shine,3.3,6.15,5.73,3.28,1.18,.26);
      block(0xdbffff,0,3.61,0,13.12,1.29,9.42);
      for(const y of [6.56,9.34])block(black,-.5,y,4.81,1.17,1.17,.74);
    }else if(region===4){
      block(0x7c2aba,0,7,-4.63,14.07,13.65,1.82);
      block(gold,0,7.63,4.93,5.72,5.72,.76,.785);
      block(0xf9259c,0,7.63,5.48,3.77,3.77,.64,.785);
      block(0xffb1ee,-.81,8.32,5.84,1.22,1.22,.55);
    }else{
      // Furnace door, flue, stepped flames and grate.
      block(ironPlate,0,7.6,4.15,12.7,9.26,2.31);
      block(black,0,7.85,5.48,9.4,7.49,1.14);
      block(0xdf3005,0,7.72,6.08,7.95,6.31,.46);
      block(hot,0,7.3,6.43,7.2,5.1,.42);
      for(const s of sides){
        block(gold,s*2.35,7.17,6.69,1.55,3.99,.46);
        block(bronze,s*5.46,7.97,5.54,1.53,8.36,1.18);
        for(const y of [5.36,10.64])block(steelRim,s*5.41,y,6.14,1.18,1.19,.71);
        block(black,s*1.77,7.62,7.25,.65,6.85,.69);
      }
      block(gold,0,7.92,6.64,2.75,5.25,.53);
      block(0xffffbc,0,7.2,7.01,1.5,4.09,.52);
      for(const y of [4.45,11.21])block(steelRim,0,y,6.75,9.35,.95,1.62);
    }
  } else if (boss) {
    block(0xe92321, 0, 12.63, 0, 12.92, 2.27, 9.76);
    block(0xdc1317, 0, 11.37, 4.85, 8.17, 1.64, 0.7);
    block(0xc10b15, 0, 10.04, 4.82, 4.69, 1.41, 0.86);
    block(shine, 0, 6.65, 4.93, 2.73, 2.73, 0.53, Math.PI / 4);
  }
  const torso = finish();

  block(denim, 0, -2.92, 0, 5.94, 6.46, 6.71);
  block(edge, 0, -5.92, 0, 6.16, 1.59, 6.93);
  block(leather, 0, -8.26, 0, 6.01, 3.29, 6.72);
  block(0x834025, 0, -8.92, 2.73, 6.09, 2.19, 4.27);
  block(black, 0, -10.41, 0.69, 6.17, 1.18, 8.54);
  if(boss&&region===5){
    block(ironPlate,0,-4.31,3.53,5.71,4.28,1.04);
    block(hot,0,-4.31,4.11,4.87,.74,.32);
    block(steelRim,0,-8.91,4.92,6.24,2.06,.74);
  }
  const leg = finish();

  block(shirt, 0, -1.34, 0, 4.57, 6.11, 6.57);
  block(stripe, 0, -0.51, 0, 4.68, 1.38, 6.62);
  block(stripe, 0, -1.36, 0, 1.31, 6.14, 6.73);
  block(thread, 0, -1.42, 0, 4.69, 0.4, 6.75);
  block(stripe, 0, -1.28, 0.68, 4.74, 5.93, 1.42);
  block(stripe, 0, -3.91, 0, 4.89, 1.93, 6.98);
  block(skin, 0, -5.97, 0, 4.16, 2.49, 4.62);
  block(glove, 0, -8.67, 0, 4.83, 4.12, 5.33);
  block(boss ? gold : blush, 0, -7.31, 0, 4.94, 0.76, 5.41);
  if (coat) {
    const accent=[null,leather,0xeeb23f,0xf3fffe,gold,bronze][region];
    block(accent,0,.44,0,5.36,2.21,7.15);
    block(accent,0,-4.28,0,4.95,.86,7.18);
    if(region===2){
      for(const s of sides)block(shine,1.64*s,-5.08,2.58,.71,2.91,1.45,s*.32);
    }
    if(region===4)block(0x61e7ff,0,.43,3.59,1.73,1.73,.59,.785);
    if(region===5){
      block(ironPlate,0,.84,0,6.27,4.98,8.04);
      block(steelRim,0,3.25,0,5.29,.85,7.14);
      block(hot,0,-1.34,0,6.31,.72,8.13);
      for(const s of sides)block(bronze,s*1.69,1.11,4.04,1.26,1.26,.81);
      block(ironPlate,0,-7.1,0,5.45,4.59,5.67);
      block(hot,0,-6.2,0,5.6,.7,5.84);
    }
  }
  const arm = finish();

  if (coat) {
    bossTool(region,block);
  } else if (pitcher) {
    block(0xd70927, 0, -0.3, 0, 7.12, 6.1, 7.12);
    block(0xff2532, 0, 0, 0, 7.9, 4.53, 7.94);
    block(0xff8d67, -1.6, 1.1, 4, 1.5, 1.35, 0.3);
    block(0x4d9d20, 0, 3.16, 0, 5.4, 0.98, 2);
    block(0x7ab420, 0, 3.21, 0, 2, 1.1, 5.41);
    block(0x38772c, 0, 4.01, 0, 1.11, 2.14, 1.12);
  } else {
    const metal = boss ? gold : 0x92aac5, glint = boss ? shine : 0xf7faff;
    const iron = boss ? 0xd16416 : 0x4c5777;
    block(0x884321, 0, -1.33, 0, 1.58, 24, 1.62);
    block(0xc97230, -0.54, -1.33, 0.83, 0.48, 23.93, 0.15);
    block(iron, 0, -13.03, 0, 1.94, 2.11, 1.94);
    block(iron, 0, 10.72, 0, 2.51, 6.43, 2.45);
    block(metal, 0, 8.26, 0, 2.92, 1, 2.87);
    const span = boss ? 5 : 4;
    block(iron, 0, 13.42, 0, 2 * span + 1.7, 2.43, 1.86);
    block(metal, 0, 14.16, 0, 2 * span + 1.7, 1.43, 2);
    for (const i of [-1, 0, 1]) {
      const x = i * span, h = (i ? 7 : 8.25) + (boss ? 1.91 : 0);
      block(metal, x, 14.1 + h * 0.5, 0, 1.66, h, 1.73);
      block(glint, x - 0.38, 14.72 + h * 0.5, 0.87, 0.73, h, 0.23);
      block(glint, x, 14.75 + h, 0, 1, 1.88, 1.11);
      if (boss) block(gold, x, 13.75 + h, 0, 2.71, 1.62, 1.84);
    }
  }
  return { head, torso, leg, arm, weapon: finish() };
}

let serial = 0;
export function makeFarmer(type,region=0,medic=false) {
  const key=type==='boss' ? 'boss-'+region : type;
  if (!costumes.has(key)) costumes.set(key, buildCostume(type,region));
  const parts = costumes.get(key);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const boss = type === 'boss', pitcher = type === 'tomato';
  const phase = serial++ * 2.4;
  const root = new THREE.Group();
  const hips = new THREE.Group();
  root.add(hips);
  hips.scale.setScalar(boss ? 0.0765 : 0.05);
  if (boss) hips.scale.x *= 1.08;
  function attach(parent, key, x, y, z) {
    const node = new THREE.Mesh(parts[key], material);
    node.position.set(x, y, z);
    node.castShadow = node.receiveShadow = true;
    parent.add(node);
    return node;
  }
  const torso = attach(hips, 'torso', 0, 0, 0);
  let pack;
  if(medic){
    pack=new THREE.Mesh(new THREE.BoxGeometry(12,12,6),new THREE.MeshLambertMaterial({color:0x8bff63}));
    pack.position.set(0,8,-7);torso.add(pack);
    const stripe=new THREE.Mesh(new THREE.BoxGeometry(15,3,13),new THREE.MeshLambertMaterial({color:0xacf784}));
    stripe.position.set(0,8,0);torso.add(stripe);
    pack.userData.stripe=stripe;
  }
  const head = attach(torso, 'head', 0, 13.72, 0.44);
  const legs = sides.map(s => attach(hips, 'leg', s * 3.13, 0, 0));
  const arms = sides.map(s => attach(torso, 'arm', s * 8.38, 10.96, 0));
  const weapon = attach(arms[0], 'weapon', 0, pitcher ? -13.74 : -8.73, 0);
  const ease = THREE.MathUtils.smoothstep;
  const weaponOffset = !boss ? 0 : region === 5 ? .22 : [1,3,4].includes(region) ? .096 : 0;
  let heat;
  if (boss && region === 5) {
    // An additive halo draws the firelight without a per-pixel scene light.
    if (!parts.heat) {
      parts.heat = new THREE.CircleGeometry(7.83, 12);
      const colors = new THREE.Float32BufferAttribute(new Float32Array(parts.heat.attributes.position.count * 4), 4);
      colors.setXYZW(0,1,.12,.015,1);
      parts.heat.setAttribute('color', colors);
    }
    const glow = new THREE.MeshLambertMaterial({
      vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending
    });
    heat = new THREE.Mesh(parts.heat, glow);
    heat.position.set(0,7.68,7.75);
    torso.add(heat);
  }

  function animate(time, speed = 0, attack = 0, flash = 0) {
    const wave = time * (boss ? 7.25 : 10.75) + phase;
    const step = Math.sin(wave) * speed;
    const breath = Math.sin(3.17 * time + phase);
    // Anticipation, fast extension at the strike, then a slower recovery.
    const wind = ease(attack, 0, 0.33) * (1 - ease(attack, 0.33, 0.5));
    const hit = ease(attack, 0.33, 0.5) * (1 - ease(attack, 0.58, 1));
    const lean = 0.06 + 0.075 * speed - wind * 0.16 + hit * 0.28 - flash * 0.15;
    if (heat) {
      heat.material.opacity=.64+.11*Math.sin(time*9)+.07*Math.sin(time*19)+.18*wind;
      heat.material.emissive.setRGB(0,0,0);
      heat.scale.setScalar(1+wind*.3);
    }

    hips.position.y = (11.05 + Math.abs(step) * 0.61) * hips.scale.y;
    legs[0].rotation.x = step * 0.68;
    legs[1].rotation.x = -step * 0.68;
    torso.position.y = breath * 0.18;
    torso.rotation.set(lean, step * 0.14 - wind * 0.25 + hit * 0.22, step * 0.041);
    head.rotation.set(-lean * 0.81 + 0.036 * breath, -torso.rotation.y * 0.75, -step * 0.065);
    arms[1].rotation.set(-0.26 + step * 0.58 - wind * 0.68 + hit * 0.84, 0, 0.11 + wind * 0.17);

    if (pitcher) {
      const throwArc = -1.56 * ease(attack, 0, 0.33) + 2.37 * ease(attack, 0.33, 0.7) - 0.81 * ease(attack, 0.7, 1);
      arms[0].rotation.set(-1.98 - step * 0.17 + throwArc, 0, -0.25);
      weapon.rotation.x = -arms[0].rotation.x - lean;
      weapon.visible = attack < 0.5 || attack >= 0.91;
    } else {
      arms[0].rotation.set(-0.68 - step * 0.28 + wind * 0.67 - hit * 1.22, 0, -0.15);
      weapon.rotation.x = 0.31 - arms[0].rotation.x - lean + step * 0.11 + wind * 0.39 + hit * 1.16;
      // Rest broad weapon heads farther out so the boss face stays readable.
      weapon.rotation.z = 0.28 - hit * 0.12 + weaponOffset * (1 - hit);
    }
    material.emissive.setRGB(flash, flash * 0.57, flash * 0.34);
  }
  animate(0, 0, 0, 0);
  return { root, animate, dispose() { material.dispose(); heat?.material.dispose(); if(pack){for(const part of [pack,pack.userData.stripe]){part.geometry.dispose();part.material.dispose()}} } };
}
