import assert from 'node:assert/strict';
import {weapons} from '../src/arsenal.js';
import {duelHit,reach,peak,coopHit} from '../src/duel.js';
function shot(slot,d,head=false){
 const p={x:0,y:0,z:0,pitch:head?0:Math.atan(-.46/d),yaw:0};
 return duelHit(slot,p,{x:0,y:0,z:-d},[])?.amount||0;
}
function ttk(slot,d){
 const g=weapons[slot],n=Math.ceil(100/shot(slot,d));
 return Number.isFinite(n)?Number(((n-1)*g.interval+Math.floor((n-1)/g.max)*g.reload).toFixed(3)):Infinity;
}
for(const [i,g] of weapons.entries()){
 assert.equal(shot(i,2),peak[i]);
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
const hero={ammo:Array(11).fill(0),fuel:5,hp:50,dash:4,moo:6};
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
