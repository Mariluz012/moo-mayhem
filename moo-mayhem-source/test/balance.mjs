import assert from 'node:assert/strict';
import {weapons,cadence} from '../src/arsenal.js';
import {duelHit,reach,peak,headDamage,coopHit} from '../src/duel.js';
function shot(slot,d,head=false){
 const p={x:0,y:0,z:0,pitch:head?0:Math.atan(-.46/d),yaw:0};
 return duelHit(slot,p,{x:0,y:0,z:-d},[])?.amount||0;
}
function ttk(slot,d){
 const g=weapons[slot],n=Math.ceil(100/shot(slot,d));
 if((slot===12||slot===19)&&Number.isFinite(n)){
  const p={slot};let time=0;
  for(let j=1;j<n;j++)time+=cadence(p,time);
  return time;
 }
 return Number.isFinite(n)?Number(((n-1)*g.interval+Math.floor((n-1)/g.max)*g.reload).toFixed(3)):Infinity;
}
for(const [i,g] of weapons.entries()){
 assert.equal(shot(i,2),peak[i]);
 assert.equal(shot(i,2,true),headDamage[i]);
 if(i!==10){
  assert.ok(peak[i]<[22,82,51,46,58,74,15,110,35,26,0,58,12,38,45,16,43,14,34,24,39,50,29][i]);
  assert.ok(headDamage[i]>[33,82,66,69,87,111,23,110,53,39,0,78,19,70,65,26,80,23,60,40,60,70,53][i]);
  for(const d of [2,8,18,35].filter(d=>d<reach[i])){
   assert.ok(shot(i,d,true)>shot(i,d));
  }
 }
 assert.equal(shot(i,reach[i]+1),0);
 assert.ok(coopHit(i,2)>0);
 assert.ok(ttk(i,2)<=1.15);
 assert.equal(shot(i,2,true)>=100,[5,7].includes(i));
 console.log(g.name,...[2,8,18,35].map(d=>ttk(i,d)));
}
assert.ok(ttk(6,8)<ttk(0,8)&&ttk(6,18)>ttk(0,18));
assert.ok(ttk(7,2)<ttk(1,2)&&ttk(1,12)<ttk(7,12));
assert.ok(ttk(9,18)>ttk(8,18));
assert.ok(ttk(10,2)<ttk(9,2));
import {fieldBonus} from '../src/campaign.js';
const hero={ammo:Array(12).fill(0),fuel:5,hp:50,dash:4,moo:6};
const baseline=structuredClone(hero);
for(let i=5;i<=10;i++){
 fieldBonus(undefined,i,hero);
 fieldBonus({data:{cleared:0}},i,hero);
}
assert.deepEqual(hero,baseline);
for(let i=5;i<=10;i++)fieldBonus({data:{cleared:12}},i,hero);
assert.deepEqual([hero.ammo[5],hero.ammo[6],hero.dash,hero.fuel,hero.moo,hero.hp],[1,6,0,30,4,62]);
import {optics,sight} from '../src/sights.js';
assert.equal(optics.length,weapons.length);
assert.equal(new Set(weapons.map((g,i)=>sight(i,g.color))).size,weapons.length);
// Center and edge tests at equal distance, including the wider shotgun cones.
for(let i=0;i<weapons.length;i++){
 if(i===10)continue;
 const aim=(x,y)=>duelHit(i,{x:0,y:0,z:0,yaw:0,pitch:Math.atan((y-1.72)/5)},{x,y:0,z:-5},[]);
 for(const [x,y,head] of [[0,1.72,true],[.37,1.88,true],[.40,1.88,false],[0,1.57,false],[0,2.13,false]]){
  const hit=aim(x,y);
  assert.equal(hit.head,head);
  for(let j=0;j<50;j++)assert.deepEqual(aim(x,y),hit);
 }
 assert.ok(shot(i,2)<100);
}
import {shotSample} from '../src/sound.js';
const tones=new Set();
for(const [slot,gun] of weapons.entries()){
 const data=shotSample(slot);
 assert.ok(data.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
 assert.ok(data.some(v=>Math.abs(v)>.16),gun.name);
 tones.add(data.findLastIndex(v=>Math.abs(v)>.001)+'/'+data[400].toFixed(5));
}
assert.equal(tones.size,weapons.length);
const twin={slot:19};
assert.deepEqual([0,.08,.42,.50,1].map(t=>cadence(twin,t)),[.08,.34,.08,.34,.08]);
assert.equal(duelHit(18,{x:0,y:6,z:0,pitch:Math.atan(-6/20),yaw:0},{x:0,y:0,z:-20},[]).amount,82);
