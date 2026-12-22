import * as T from 'three';
import {model} from './arsenal.js';

const ink=0x222134, slate=0x393d54, chalk=0xfffae8, seam=0xc6d0da;
const amber=0xf39418, gold=0xffc533, honey=0xffea67, red=0xe33928;
const sides=[-1,1];

// Reusable rigid pieces. The suit uses one material per keeper for hit flashes.
const suit=model(b=>{
  b(0,6.2,0,12.5,12.8,8.7,chalk);
  b(0,12.3,0,14,3.6,10.4,gold);
  b(0,13.3,0,14.2,1.45,10.5,amber);
  b(0,2,0,12.9,2.3,9.2,ink);
  b(0,2,4.76,3.4,2.6,.62,amber);
  b(0,2,5.13,2,1.3,.42,ink);
  b(0,6.9,4.55,.61,7.4,.43,seam);
  // A portable hive with stacked wooden trays and shoulder straps.
  b(0,7.4,-7.2,12.4,13.7,5.9,ink);
  for(let k=0;k<3;k++){
    b(0,3.2+k*4.2,-7.4,13.4,3.4,6.4,k===1?amber:gold);
    b(0,3.83+k*4.2,-10.62,6.1,.83,.54,ink);
  }
  for(const s of sides){
    b(s*4.35,8.42,4.55,2,8.5,.85,slate);
    b(s*4.35,9.45,5.16,2.35,1.5,.5,gold);
    b(s*4.35,5.66,5.21,2.35,.8,.46,seam);
    b(s*5.3,2.25,4.8,2.93,3.6,1.21,amber);
    b(s*5.3,3.63,4.97,3.1,1.24,1.57,gold);
  }
});
const hood=model(b=>{
  b(0,6.6,0,15,13,12.4,chalk);
  b(0,6.7,5.2,13.53,11.1,3.3,slate);
  b(0,6.85,6.99,12.84,9.7,.71,ink);
  // Fine mesh only round the edges so the eyes read from across the orchard.
  for(const s of sides){
    b(s*6.03,6.6,7.4,.37,9.6,.18,0x646c75);
    b(s*2.97,7.17,7.51,4.12,2.72,.36,amber);
    b(s*2.51,7.24,7.78,2.64,2.1,.27,honey);
    b(s*2.34,7.21,7.95,.92,2.21,.27,ink);
    for(let i=0;i<3;i++){
      b(s*(1.65+i*1.35),8.15+i*.47,7.99,1.64,1.16,.43,ink);
      b(s*(1.21+i*1.51),3.91,7.78,.56,1.85,.27,slate);
    }
    b(s*7.54,6.45,0,1.4,6.32,6.18,seam);
    b(s*8.32,6.45,0,.53,4.62,4.91,amber);
  }
  for(const y of [2.4,5,10.5])b(0,y,7.44,12.4,.37,.17,0x606376);
  b(0,12.14,0,21.86,1.1,17.5,amber);
  b(0,13,0,22.4,.78,18.2,chalk);
  b(0,15.16,0,15.23,3.61,12.9,chalk);
  b(0,17.4,0,12.35,1.36,10.8,seam);
  b(0,14.41,0,15.53,2,13.14,ink);
  b(0,14.92,6.92,4,2.61,.88,gold);
  b(0,14.92,7.39,1.3,2.65,.22,ink);
  for(const s of sides)b(s*1.43,16.49,7,1.92,1.18,.84,0xb6eeff);
});
const boot=model(b=>{
  b(0,-2.8,0,5.96,6.59,7,chalk);
  b(0,-5.18,0,6.1,1.56,7.3,seam);
  b(0,-7.64,0,6.04,3.85,6.88,amber);
  b(0,-6.4,0,6.17,1.53,7.02,gold);
  b(0,-8.98,1.82,6.11,2.45,5.87,gold);
  b(0,-10.44,.73,6.2,1.19,8.37,ink);
});
const sleeve=model(b=>{
  b(0,-2.05,0,4.89,7.79,6.02,chalk);
  b(0,-1.46,0,5.02,1.32,6.33,gold);
  b(0,-5.83,0,5.12,1.28,6.18,slate);
  b(0,-8.22,0,4.76,4.18,5.4,amber);
  b(0,-7.27,0,5.2,1.46,5.86,gold);
});
const launcher=model(b=>{
  b(0,0,1.33,6.67,6.45,9.88,slate);
  for(let i=0;i<3;i++)b(0,0,i*3.2-2,7.22,7.02,1.75,gold);
  b(0,0,5.9,7.55,7.41,2,ink);
  b(0,0,7,5.86,5.74,.49,amber);
  b(0,0,7.32,4.52,4.84,.28,ink);
  b(0,4.3,2.11,2.25,2.19,2.8,red);
});

let sequence=0;
export function makeBeekeeper(){
  const root=new T.Group(), hips=new T.Group(), phase=sequence++*2.27;
  const material=new T.MeshLambertMaterial({vertexColors:true});
  root.add(hips);
  hips.scale.setScalar(.05);
  function part(parent,source,x,y,z){
    const node=new T.Mesh(source.geometry,material);
    node.position.set(x,y,z);
    node.castShadow=node.receiveShadow=true;
    parent.add(node);
    return node;
  }
  const body=part(hips,suit,0,0,0);
  const head=part(body,hood,0,13.4,0);
  const legs=sides.map(s=>part(hips,boot,s*3.18,0,0));
  const arms=sides.map(s=>part(body,sleeve,s*8.61,10.81,0));
  const hive=part(arms[0],launcher,0,-8.3,4.9);
  const ease=T.MathUtils.smoothstep;
  function animate(time,speed=0,attack=0,flash=0){
    const gait=Math.sin(time*10.6+phase)*speed;
    const breath=Math.sin(time*3.51+phase);
    const lift=ease(attack,0,.33)*(1-ease(attack,.68,1));
    const kick=ease(attack,.49,.54)*(1-ease(attack,.54,.71));
    hips.position.y=(11.04+.55*Math.abs(gait))*.05;
    legs[0].rotation.x=gait*.66;
    legs[1].rotation.x=-gait*.66;
    body.position.y=.18*breath;
    body.rotation.set(.074*speed-.18*kick-.14*flash,gait*.13*(1-lift),gait*.03);
    head.rotation.set(.035*breath-body.rotation.x*.7,-body.rotation.y*.8,.045*lift);
    arms[0].rotation.set(-.8-.82*lift-.16*gait*(1-lift)-kick*.34,0,-.11);
    arms[1].rotation.set(-.29+.59*gait-.55*lift,0,.13);
    hive.rotation.x=-arms[0].rotation.x-body.rotation.x-.22*(1-lift)-kick*.22;
    material.emissive.setRGB(flash,flash*.58,flash*.36);
  }
  animate(0);
  return {root,animate,dispose:()=>material.dispose()};
}

const bee=model(b=>{
  b(0,0,0,.33,.3,.47,ink);
  b(0,0,-.14,.35,.31,.11,gold);
  b(0,0,.05,.35,.31,.09,amber);
  b(0,0,.19,.36,.34,.13,gold);
  b(0,0,-.27,.075,.075,.1,ink);
  for(const s of sides){
    b(s*.084,.018,.26,.105,.12,.02,ink);
    b(s*.074,.024,.278,.058,.072,.018,red);
    b(s*.099,.19,.13,.032,.095,.036,ink);
  }
});
const wing=model(b=>{
  b(.099,0,0,.204,.032,.129,0x89eaff);
  b(.125,.012,0,.108,.032,.159,0xe1f8ff);
});
export function makeBeeShot(){
  const shot=bee.clone();
  for(const s of sides){
    const blade=wing.clone();
    blade.position.set(s*.11,.14,-.03);
    blade.scale.x=s;
    shot.add(blade);
  }
  return shot;
}

// Track for one second at most. After passing close to the player a bee
// commits to its line of flight, so a well-timed sidestep stays effective.
export function steerBee(shot,p,dt){
  const age=shot.age??0;
  const dx=p.x-shot.x,dz=p.z-shot.z;
  const speed=Math.hypot(shot.vx,shot.vz);
  let yaw=Math.atan2(shot.vx,shot.vz);
  if(dx*dx+dz*dz<9||dx*shot.vx+dz*shot.vz<=0)shot.committed=true;
  if(!shot.committed&&age<1){
    const offset=Math.atan2(dx,dz)-yaw;
    const maxTurn=Math.min(1-age,dt)*1.06;
    yaw+=T.MathUtils.clamp(Math.atan2(Math.sin(offset),Math.cos(offset)),-maxTurn,maxTurn);
    shot.vx=speed*Math.sin(yaw);
    shot.vz=speed*Math.cos(yaw);
  }
  shot.age=age+dt;
  if(shot.mesh){
    shot.mesh.rotation.y=yaw;
    shot.mesh.rotation.z=.093*Math.sin(shot.age*16);
    const flap=.39+.62*Math.sin(shot.age*52);
    shot.mesh.children[0].rotation.z=-flap;
    shot.mesh.children[1].rotation.z=flap;
  }
}
