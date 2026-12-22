import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {model} from './arsenal.js';
import {makeFarmer} from './farmers.js';

const ink=0x15233d, steel=0x44536e, rim=0x94adca, glint=0xd8f5ff;
const blue=0x1256b7, sky=0x16a5fa, gold=0xffb921, cream=0xffed98;
const both=[-1,1];
let helmet,shields;

// Reuse the fork farmer's facial features up to the bottom of the brim.
// Filter a copy of the index so the ordinary farmer keeps his straw hat.
function hardHat(source){
  const face=source.clone(), pos=face.attributes.position, ix=face.index.array;
  const kept=[];
  for(let i=0;i<ix.length;i+=3){
    if(Math.min(pos.getY(ix[i]),pos.getY(ix[i+1]),pos.getY(ix[i+2]))<10.98)
      kept.push(ix[i],ix[i+1],ix[i+2]);
  }
  face.setIndex(kept);
  const hat=model(b=>{
    b(0,11.9,0,16.3,2.2,14.4,ink);
    b(0,14,0,16.65,4.5,14.3,blue);
    b(0,16.8,0,14.6,2.2,12.7,sky);
    b(0,18,0,11.4,.96,10.6,blue);
    b(0,17.95,0,2.96,1.87,12,sky);
    b(0,11.46,.81,18.73,1.1,17.16,ink);
    b(0,12.25,.81,19.25,1.04,17.5,sky);
    b(0,12.4,9.65,14.31,.64,1.28,glint);
    // Ribbed crown, ear protectors and a yellow square headlamp.
    for(const s of both){
      b(s*4.67,17.56,0,1.7,1.67,12.99,blue);
      b(s*5.49,14.14,7.18,3.4,1.3,.43,glint);
      b(s*7.72,9.28,-.06,1.95,7.51,3.8,ink);
      b(s*8.63,6.48,-.05,2.63,5.55,5.88,blue);
      b(s*9.91,6.52,-.05,.75,3.83,4.08,gold);
      b(s*10.34,6.52,-.05,.21,1.8,2.28,ink);
    }
    b(0,15.1,7.41,5.74,5.1,2.21,ink);
    b(0,15.1,8.58,4.58,4.07,.89,gold);
    b(0,15.29,9.02,3.11,2.51,.43,cream);
    b(-.44,15.63,9.3,1.73,1.24,.25,0xffffff);
  });
  hat.geometry.deleteAttribute('uv');
  const geometry=mergeGeometries([face,hat.geometry]);
  face.dispose();
  hat.geometry.dispose();
  hat.material.dispose();
  return geometry;
}

// One shared mesh per armour level. Every lost quarter darkens a lamp and
// exposes more of the old orange paint beneath the blue wagon panels.
function wagonShield(level){
  const panel=model(b=>{
    b(0,0,0,15.2,18.2,1.68,0x5b3026);
    b(0,0,-.7,12.54,20.35,1.02,0x8c4825);
    // Rear straps and a steel handle behind the boards.
    for(const s of both){
      b(0,s*5.7,-1.53,14.21,1.83,1.06,steel);
      b(2.11,s*2.05,-2.39,1.8,1.5,3.55,rim);
    }
    b(2.11,0,-3.91,1.44,5.1,1.64,ink);
    for(let i=0;i<5;i++){
      const x=(i-2)*2.82, chip=level<=[2,1,2,1,3][i];
      b(x,0,.92,2.67,17.2,1.38,chip?0xf48c15:i%2?blue:0x057bd8);
      b(x-.89,0,1.62,.43,16,.19,chip?gold:sky);
    }
    for(const s of both){
      b(7.45*s,0,.5,1.66,17.48,3.08,ink);
      b(7.58*s,0,1.64,1.37,15.69,1.14,rim);
      b(7.4*s,.03,2.25,1.01,10.83,.34,steel);
      b(0,s*9.08,0,13.38,2.53,3.82,ink);
      b(0,s*8.44,1.85,13.31,1.81,1.13,steel);
      b(0,s*9.63,1.59,12.48,.82,1.35,rim);
      for(const t of both){
        b(6.26*s,7.78*t,1.71,2.94,2.79,1.76,ink);
        b(6.26*s,7.78*t,2.54,1.56,1.54,.87,glint);
        b(5.05*s,4.81*t,1.89,1.22,1.18,.61,rim);
      }
    }
    for(let i=0;i<4;i++)b((i-1.5)*2.22,8.53,2.54,1.71,1.19,.57,i<level?(level>2?0x68fff5:gold):ink);
    for(let i=0;i<5;i++)b((i-2)*1.78,-8.46,2.52,1.75,1.46,.57,i%2?ink:gold);
    // A white spade stamped into a dark enamel badge.
    b(0,.2,1.96,6.21,13.57,.61,ink);
    b(0,-1.9,1.98,8.83,6.67,.66,ink);
    b(0,1.61,2.57,1.37,4.76,.67,gold);
    b(0,5.83,2.54,5,1.04,.62,cream);
    b(0,3.72,2.54,4.66,.82,.62,gold);
    for(const s of both)b(s*2.1,4.77,2.49,.97,2.69,.73,gold);
    b(0,-2.19,2.55,7.1,4.6,.84,glint);
    b(0,-4.61,2.54,4.76,1.62,.84,glint);
    b(0,-5.83,2.52,2.33,1.13,.81,rim);
    b(-.7,-1.78,3.04,1.24,3.3,.34,0xffffff);
  });
  panel.material.dispose();
  return panel.geometry;
}

export function makeForeman(){
  const farmer=makeFarmer('fork');
  const hips=farmer.root.children[0], body=hips.children[0];
  const [head,,arm]=body.children;
  helmet??=hardHat(head.geometry);
  shields??=[1,2,3,4].map(wagonShield);
  head.geometry=helmet;
  const shield=new T.Mesh(shields[3],body.material);
  shield.castShadow=shield.receiveShadow=true;
  body.add(shield);
  function setShield(ratio){
    shield.visible=ratio>0;
    if(shield.visible)shield.geometry=shields[Math.ceil(Math.min(1,ratio)*4)-1];
  }
  function animate(time,speed=0,attack=0,flash=0){
    farmer.animate(time,speed,attack,flash);
    if(!shield.visible)return;
    // Brace the free arm and turn the guard aside on the forward fork thrust.
    const strike=T.MathUtils.smoothstep(attack,.28,.5)*(1-T.MathUtils.smoothstep(attack,.6,1));
    const sway=hips.children[1].rotation.x;
    arm.rotation.set(-1.07+sway*.08, -.23+strike*.21, -.12);
    shield.position.set(3.84+strike*2.34,2.36+sway*.47+strike*3.28,11.43+strike*.95-flash*.64);
    shield.rotation.set(-body.rotation.x-.09,.05+strike*.31,-.035+sway*.048);
  }
  animate(0);
  return {root:farmer.root,animate,dispose:farmer.dispose,setShield};
}
