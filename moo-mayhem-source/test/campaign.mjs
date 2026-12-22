import {flagSite} from '../src/siege.js';
// Step the same physics and combat as the browser game, independent of frame rate.
import * as T from 'three';
import { Arena } from '../src/arena.js';
import { makePasture } from '../src/pasture.js';
import { Navigation } from '../src/navigation.js';
import { Effects } from '../src/effects.js';
import assert from 'node:assert/strict';
const scene=new T.Scene(), pasture=makePasture(scene);
const cam=new T.PerspectiveCamera(65,16/9,.055,195);
const a=Object.assign(Object.create(Arena.prototype),{
 scene,pasture,nav:new Navigation(pasture.obstacles),cam,sky:new T.Object3D(),
 enemies:[],items:[],fx:new Effects(scene),
 blocks:pasture.obstacles.map(({x,z,w,d,h})=>new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2))),
 sound:{play(){}},ui:{announce(){},points(){},clear(){}},draw(){}
});
const dist=e=>Math.hypot(e.x-a.hero.x,e.z-a.hero.z);
let seed=5;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
function run(playing){
 a.start();
 let step=0,result=null,prev=0;
 const input={dx:0,dy:0,moveX:0,moveY:0,keys:new Set()};
 for(;step<18000&&!result;step++){
   const p=a.hero;
   if(a.wave!==prev){
     if(false)console.log('Wave',a.wave,'at',(step/90).toFixed(1),'s. HP',p.hp, 'score',a.score);
     prev=a.wave;
   }
   if(playing){
    const enemies=[...a.enemies].sort((e,b)=>dist(e)-dist(b));
    const target=enemies.find(e=>a.nav.clear(e,p,.01))||enemies[0];
    if(target){
      const yaw=Math.atan2(target.x-p.x,p.z-target.z);
      const da=Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw));
      input.dx=T.MathUtils.clamp(da,-.044,.044);
      input.fire=Math.abs(da)<.06;
      input.moo=dist(target)<4.5;
      input.jump=a.hazards.warning==='Jump!';
      input.dash=a.hazards.warning==='Dash out!'||a.hazards.warning==='Lava! Move!';
      input.moveY=dist(target)<5?.57:0;
      input.moveX=dist(target)<14&&a.nav.clear(target,p,.01)?.56:0;
    }else{input.fire=false;input.moveY=0}
   }
   result=a.tick(1/90,input);
   if(step%4===0)a.fx.update(4/90);
   assert(Number.isFinite(p.y+p.x+p.z));
 }
 console.log('Round:',result,'time',(step/90).toFixed(1),'enemies',a.kills,'points',a.score,'health',a.hero.hp);
 return result;
}
import {campaign,totalStages} from '../src/campaign.js';
const progress=campaign();
for(let stage=1;stage<=totalStages;stage++){
 const scene=new T.Scene(), pasture=makePasture(scene,stage);
 for(let n=1;n<=3;n++)assert.ok(flagSite(new Navigation(pasture.obstacles),n));
 Object.assign(a,{stage,region:Math.floor((stage-1)/4),progress,scene,pasture,nav:new Navigation(pasture.obstacles),
 blocks:pasture.obstacles.map(({x,z,w,d,h})=>new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2)))});
 let tries=0;
 while(tries++<6){
  console.log('Stage',stage,progress.data.ranks);
  for(const i of [0,3,5,4,2,1])progress.buy(i);
  if(run(true)==='won'){progress.win(stage,a.time,a.hitsTaken);break}
 }
 assert.equal(progress.data.cleared,stage);
 a.clear();
}
