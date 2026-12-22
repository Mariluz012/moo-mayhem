// Run Boss Rush through the same inputs and physics as a player. No damage
// overrides, boss skips, WebGL renderer, or development mode are needed.
import assert from 'node:assert/strict';
import {Box3, MathUtils, Object3D, PerspectiveCamera, Scene, Vector3} from 'three';
import {Arena} from '../src/arena.js';
import {bosses, campaign, regions, rushUnlock} from '../src/campaign.js';
import {Effects} from '../src/effects.js';
import {specials} from '../src/hazards.js';
import {Navigation} from '../src/navigation.js';
import {makePasture} from '../src/pasture.js';

const storage=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key)??null,
  setItem:(key,value)=>storage.set(key,String(value))
}});
let seed=137;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);

function create(stage,progress){
  const scene=new Scene(), pasture=makePasture(scene,stage), announcements=[];
  const game=Object.assign(Object.create(Arena.prototype),{
    scene,stage,progress,pasture,region:Math.floor((stage-1)/4),announcements,
    cam:new PerspectiveCamera(65,16/9,.055,195),sky:new Object3D(),
    enemies:[],items:[],fx:new Effects(scene),nav:new Navigation(pasture.obstacles),
    blocks:pasture.obstacles.map(({x,z,w,d,h})=>new Box3(
      new Vector3(x-w/2,0,z-d/2),new Vector3(x+w/2,h,z+d/2))),
    sound:{play(){}},ui:{announce(text){announcements.push(text)},points(){},clear(){}},draw(){}
  });
  game.start(false,true);
  return game;
}

function run(stage,progress,fight){
  const a=create(stage,progress),p=a.hero;
  assert.equal(a.rush,true);
  assert.equal(a.waveCount,bosses.length);
  assert.equal(a.stashes.active,false);
  assert.equal(a.mutator,'');
  const dist=e=>Math.hypot(e.x-p.x,e.z-p.z);
  const input={keys:new Set(),moveX:0,moveY:0,dx:0,dy:0};
  const seen=[];
  let result;
  for(let step=0;step<90*240&&!result;step++){
    if(a.wave>seen.length){
      assert.equal(a.bossRegion,a.wave-1);
      assert.equal(a.enemies.filter(e=>e.type==='boss').length,1);
      assert.equal(a.hazards.active.length,0);
      seen.push(bosses[a.bossRegion]);
    }
    if(fight){
      const enemies=a.enemies.slice().sort((x,y)=>dist(x)-dist(y));
      const visible=enemies.find(e=>a.nav.clear(e,p,.01));
      const target=visible||enemies[0];
      input.fire=false;
      input.moveX=input.moveY=0;
      if(target){
        const yaw=Math.atan2(target.x-p.x,p.z-target.z)-p.yaw;
        const turn=Math.atan2(Math.sin(yaw),Math.cos(yaw));
        input.dx=MathUtils.clamp(turn,-.044,.044);
        input.fire=Math.abs(turn)<.06;
        input.moo=dist(target)<5;
        input.jump=a.hazards.warning==='Jump!';
        input.dash=a.hazards.warning==='Dash out!'||a.hazards.warning==='Lava! Move!';
        input.moveY=dist(target)<5?.57:0;
        input.moveX=visible&&dist(target)<16?.65:0;
      }
    }
    result=a.tick(1/90,input);
    if(step%4===0)a.fx.update(4/90);
    assert.ok(Number.isFinite(p.x+p.y+p.z));
  }
  console.log(regions[a.region],result,a.time.toFixed(1)+'s',a.wave+' bosses encountered',p.hp+' HP',a.hitsTaken+' hits');
  assert.equal(result,fight?'won':'lost');
  if(fight){
    assert.deepEqual(seen,bosses);
    for(const special of specials)assert.ok(a.announcements.includes(special+'!'),special+' never fired');
  }
  const waves=result==='won'?a.wave:a.wave-1;
  const prize=progress.finishRush(waves,a.time,a.score);
  a.clear();
  assert.equal(a.hazards.active.length,0);
  return {prize,time:Math.ceil(1000*a.time),score:a.score,earned:a.earned};
}

// Start with ordinary campaign rewards only. Even the shortest stage has
// at least 38 knockouts including a boss, worth over 90 coins before bonuses.
const progress=campaign();
for(let stage=1;stage<=rushUnlock;stage++){
  assert.equal(progress.canRush,false);
  if(stage===rushUnlock){
    const locked=create(stage,progress);
    assert.equal(locked.rush,false);
    assert.equal(locked.waveCount,5);
    assert.equal(progress.finishRush(bosses.length,1,9999),0);
    locked.clear();
  }
  progress.earn(90);
  progress.win(stage,110,7);
}
assert.equal(progress.canRush,true);
for(const [slot,count] of [[0,10],[2,5],[3,1],[4,1],[5,1],[8,2]]){
  for(let i=0;i<count;i++)assert.ok(progress.buy(slot));
}
const saved=structuredClone(progress.data);
const loss=run(1,progress,false);
assert.equal(loss.prize,0);
assert.equal(campaign().data.rush.won,0);
const first=run(1,progress,true);
assert.equal(first.prize,150);
assert.equal(campaign().data.rush.best,first.time);
const repeat=run(rushUnlock,progress,true);
assert.equal(repeat.prize,65);
const loaded=campaign().data;
assert.deepEqual(loaded.rush,{
  best:Math.min(first.time,repeat.time),won:2,waves:bosses.length,
  score:Math.max(loss.score,first.score,repeat.score)
});
assert.equal(loaded.coins,saved.coins+loss.earned+first.earned+repeat.earned+first.prize+repeat.prize);
for(const key of ['cleared','stars','times','bells','ranks'])assert.deepEqual(loaded[key],saved[key]);
assert.equal(storage.has('bessie-dev-campaign'),false);
console.log('Boss Rush unlock, defeat, six special attacks, replay, earnings and independent records passed');
