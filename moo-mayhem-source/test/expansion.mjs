import assert from 'node:assert/strict';
import {after, beforeEach, test} from 'node:test';
import {Box3, Object3D, PerspectiveCamera, Scene, Vector3} from 'three';
import {Arena} from '../src/arena.js';
import {weapons} from '../src/arsenal.js';
import {campaign, stageGoal, totalStages, upgrades} from '../src/campaign.js';
import {Effects} from '../src/effects.js';
import {specials} from '../src/hazards.js';
import {Navigation} from '../src/navigation.js';

// Use an isolated browser-storage substitute, including for tests run on Node
// versions with their own implementation of localStorage.
const savedDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value))
}});
beforeEach(() => storage.clear());
after(() => {
  if (savedDescriptor) Object.defineProperty(globalThis, 'localStorage', savedDescriptor);
  else delete globalThis.localStorage;
});

// Run the game simulation with real actors, navigation and effects. No GPU,
// browser, audio or target-dependent frame timing is needed.
function arena(stage = 1, progress = campaign(), obstacles = []) {
  const scene = new Scene();
  const game = Object.assign(Object.create(Arena.prototype), {
    stage, region: Math.floor((stage - 1) / 4), progress,
    scene, sky: new Object3D(), cam: new PerspectiveCamera(65, 16/9, .055, 195),
    nav: new Navigation(obstacles), fx: new Effects(scene),
    blocks: obstacles.map(({x, z, w, d, h}) => new Box3(
      new Vector3(x-w/2, 0, z-d/2), new Vector3(x+w/2, h, z+d/2))),
    enemies: [], items: [], sound: {play() {}}, draw() {},
    ui: {announce() {}, points() {}, clear() {}}
  });
  game.start();
  game.clear();
  game.pending = [];
  return game;
}

function spawn(game, x, z, key = 'f') {
  game.pending.push(key);
  game.spawn(x, z);
  return game.enemies.at(-1);
}
const input = () => ({keys: new Set(), dx: 0, dy: 0, moveX: 0, moveY: 0});
const step = (n, fn) => { for (let i = 0; i < n; i++) fn(.01); };
const close = (n, expected) => assert.ok(Math.abs(n-expected) < .00001, n+' vs '+expected);

test('Dash clears chill, protects briefly and only recharges after its full cooldown', () => {
  const a = arena();
  spawn(a, 20, -20).stun = 30;
  const p = a.hero, controls = input();
  p.chill = 2;
  controls.dash = true;
  const advance = n => step(n, dt => a.tick(dt, controls));
  advance(1);
  assert.equal(p.chill, 0);
  assert.equal(p.dash, 5);
  assert.equal(a.hurtPlayer(12), false);
  advance(23);
  close(p.z, 10 - 24*.21);
  assert.equal(a.hurtPlayer(12), false);
  advance(8);
  assert.equal(a.hurtPlayer(12), true);
  assert.equal(p.hp, 88);
  assert.equal(a.hitsTaken, 1);
  controls.dash = true;
  advance(1);
  assert.equal(p.dashing, 0);
  advance(470);
  assert.equal(p.dash, 0);
  controls.dash = true;
  controls.moveX = 1;
  advance(1);
  assert.ok(p.x > 0 && p.dashing > 0);
});

test('Upgraded dash hits each enemy once and stops at solid cover', () => {
  const progress = campaign(true);
  progress.buy(8);
  progress.buy(9);
  const a = arena(1, progress, [{x:0, z:7, w:5, d:1, h:3}]);
  const near = spawn(a, 0, 8.5), behind = spawn(a, 0, 6.4);
  const controls = {...input(), dash:true};
  step(25, dt => a.controls(dt, controls));
  close(a.hero.dashCooldown, 4.5);
  close(a.hero.z, 7.88);
  assert.equal(near.hp, near.maxHp-55);
  assert.equal(behind.hp, behind.maxHp);
});

test('Honeycomb splashes and temporarily slows nearby farmers, with falloff and cover', () => {
  const a = arena(12, campaign(true), [{x:-1, z:0, w:.5, d:3, h:3}]);
  const target = spawn(a, 0, 0), near = spawn(a, 2, 0), edge = spawn(a, 3.8, 0);
  const covered = spawn(a, -2, 0), far = spawn(a, 6, 0);
  a.hero.slot = 2;
  a.fire(weapons[2], false);
  close(target.maxHp-target.hp, weapons[2].damage);
  assert.ok(target.hp < near.hp && near.hp < edge.hp && edge.hp < edge.maxHp);
  assert.equal(covered.hp, covered.maxHp);
  assert.equal(far.hp, far.maxHp);
  assert.equal(covered.sticky, 0);
  assert.equal(far.sticky, 0);
  assert.equal(near.sticky, 2.4);
  const before = new Vector3(near.x, 0, near.z);
  a.updateEnemies(.01);
  close(before.distanceTo(new Vector3(near.x, 0, near.z)), near.speed*.41*.01);
  step(245, dt => a.updateEnemies(dt));
  assert.equal(near.sticky, 0);
});

test('Storm Coil pierces both aligned targets but does not pass through a wall', () => {
  const a = arena(12, campaign(true), [{x:0, z:-2, w:6, d:1, h:3}]);
  const behind = spawn(a, 0, -5), middle = spawn(a, 0, 0);
  const front = spawn(a, 0, 4), aside = spawn(a, 2, 4);
  a.hero.slot = 3;
  a.fire(weapons[3], false);
  for (const e of [front, middle]) assert.equal(e.maxHp-e.hp, weapons[3].damage);
  for (const e of [behind, aside]) assert.equal(e.hp, e.maxHp);
});

for (const [region, name] of specials.slice(0,5).entries()) {
  test(name+' warns, hits once, can be evaded and ends on boss defeat', () => {
    const a = arena(1+region*4);
    const boss = spawn(a, 0, 0, 'b');
    spawn(a, 10, 10);
    boss.hp -= 100;
    boss.cast = .005;
    a.updateEnemies(.01);
    const advance = n => step(n, dt => {
      a.grace -= dt;
      a.hazards.update(a, dt);
    });
    assert.equal(a.hazards.active.length, [1,5,2,9,8][region]);
    advance(90);
    assert.ok(a.hazards.warning);
    assert.equal(a.hero.hp, 100);
    advance(260);
    assert.equal(a.hazards.active.length, 0);
    assert.equal(a.hitsTaken, 1);
    assert.equal(a.hero.hp, 100-[14,16,12,12,18][region]);
    assert.equal(boss.hp, boss.maxHp-(region===2?30:100));
    assert.equal(a.hero.chill, region===3?2:0);
    a.grace = 0;
    a.hazards.cast(a, boss);
    if (region===0) a.hero.y = 1;
    else a.hero.x = 14;
    advance(350);
    assert.equal(a.hitsTaken, 1);
    a.hazards.cast(a, boss);
    boss.hp = 0;
    advance(1);
    assert.equal(a.hazards.active.length, 0);
    assert.ok(a.hazards.pool.every(zone => !zone.root.visible));
  });
}

test('Stars accumulate across replays, only new challenges pay bonus coins, and best times persist', () => {
  const progress = campaign(), goal = stageGoal(1);
  assert.equal(progress.win(1, goal, 4), 70);
  assert.equal(progress.stars, 2);
  assert.equal(progress.win(1, goal+1, 3), 35);
  assert.equal(progress.stars, 3);
  assert.equal(progress.win(1, goal-1, 0), 15);
  assert.equal(campaign().data.coins, 120);
  assert.equal(campaign().data.times[0], (goal-1)*1000);
  assert.equal(campaign().data.stars[0], 7);
  assert.equal(progress.win(2, goal, 3), 90);
  assert.equal(progress.available, 3);
  const a = arena(4, progress);
  for (const key of ['f','t','b']) a.damage(spawn(a, 4, 4, key), 10000);
  assert.equal(a.earned, 2*(2+3+20));
  assert.equal(campaign().data.coins, 260);
});

test('Six-rank saves retain progress and can unlock new weapons. Dev changes stay separate.', () => {
  const legacy = {coins:200, cleared:1, ranks:[4,2,0,1,1,0]};
  storage.set('bessie-campaign', JSON.stringify(legacy));
  const p = campaign();
  assert.deepEqual(p.data.ranks, [...legacy.ranks,0,0,0,0,0,0]);
  assert.equal(p.stars, 1);
  assert.equal(p.data.coins, 200);
  assert.equal(p.buy(6), false);
  const a = arena(2,p);
  assert.equal(a.weaponCount, 2);
  a.controls(.01, {...input(), swap:2});
  assert.equal(a.hero.slot, 0);
  p.win(2);
  assert.ok(p.buy(6));
  assert.equal(p.data.coins, 195);
  a.start();
  assert.equal(a.weaponCount, 3);
  a.controls(.01, {...input(), swap:2});
  assert.equal(a.hero.slot, 2);
  assert.equal(p.buy(7), false);
  for (let n=3; n<=6; n++) p.win(n);
  a.start();
  assert.equal(a.weaponCount, 4);
  const original = storage.get('bessie-campaign');
  const dev = campaign(true);
  assert.equal(dev.available, totalStages);
  assert.equal(dev.buy(7), true);
  assert.equal(dev.data.coins, 0);
  dev.tune(true);
  assert.deepEqual(campaign(true).data.ranks, upgrades.map(u=>u[3]));
  dev.win(totalStages, 30, 0);
  dev.tune(false);
  assert.ok(campaign(true).data.ranks.every(n=>n===0));
  assert.equal(storage.get('bessie-campaign'), original);
  assert.deepEqual(campaign().data, p.data);
});

test('Lava vents pulse, stop burning when jumping, and cool after 3.65 seconds', () => {
  const a=arena(24),boss=spawn(a,0,0,'b');
  a.hazards.cast(a,boss);
  assert.equal(a.hazards.active.length,3);
  const advance=n=>step(n,dt=>{a.grace-=dt;a.hazards.update(a,dt)});
  advance(100);
  assert.ok(a.hazards.warning);
  assert.equal(a.hitsTaken,0);
  advance(100);
  assert.equal(a.hitsTaken,1);
  a.hero.y=1;
  advance(120);
  assert.equal(a.hitsTaken,1);
  a.hero.y=0;
  advance(30);
  assert.equal(a.hitsTaken,2);
  a.hero.z=-5;
  advance(260);
  assert.equal(a.hazards.active.length,0);
  assert.equal(a.hero.hp,80);
});

test('Frostbite interrupts a bee throw, freezes a group, and only slows bosses', () => {
  const a=arena(24,campaign(true));
  const target=spawn(a,0,0),near=spawn(a,2,0,'k'),boss=spawn(a,-2,0,'b');
  near.attack=.49;
  a.hero.slot=4;
  a.fire(weapons[4],false);
  close(target.maxHp-target.hp,139);
  assert.equal(near.attack,0);
  assert.equal(boss.stun,0);
  assert.ok(boss.sticky>1);
  step(75,dt=>a.updateEnemies(dt));
  assert.equal(near.attack,0);
  assert.equal(near.x,2);
  assert.ok(near.frozen>0);
  step(80,dt=>a.updateEnemies(dt));
  assert.equal(near.frozen,0);
  assert.equal(boss.sticky,0);
});

test('Bees briefly track, then fly straight and can be cleared with Power Moo', () => {
  const a=arena(10),keeper=spawn(a,0,0,'k');
  a.toss(keeper);
  const bee=a.items[0];
  assert.equal(bee.bee,true);
  a.hero.x=6;
  step(101,dt=>a.updateItems(dt));
  assert.ok(bee.vx>1);
  const original=bee.vx;
  a.hero.x=-1;
  step(10,dt=>a.updateItems(dt));
  assert.equal(bee.vx,original);
  a.moo();
  a.updateItems(.01);
  assert.ok(!a.items.includes(bee));
  assert.equal(a.hero.hp,100);
});

test('Bell hunts save on pickup, confer a shield, and only pay the first time', () => {
  const a=arena(2);
  const visit=()=>{
    a.start();
    for(const {x,z} of a.stashes.points){
      Object.assign(a.hero,{x,z});
      a.tick(.01,input());
      assert.equal(a.hero.shield,2.5);
    }
    assert.equal(a.stashes.count,3);
    assert.equal(a.score,900);
    assert.equal(a.hero.cd,0);
  };
  visit();
  assert.equal(a.earned,35);
  assert.equal(campaign().hunts,1);
  assert.equal(campaign().data.bells[1],true);
  visit();
  assert.equal(a.earned,0);
  assert.equal(campaign().data.coins,35);
});

test('Captured infirmaries heal the herd, pause under pressure and exhaust five charges',async()=>{
 const {capture}=await import('../src/siege.js');
 const site={x:0,z:0,value:.99},a={x:0,z:0,hp:40},b={x:2,z:0,hp:95},far={x:8,z:0,hp:50};
 assert.ok(capture(site,[a,b,far],[],1));
 capture(site,[a,b,far],[{x:1,z:1,hp:5}],1);
 assert.equal(site.aid,5);
 for(let i=0;i<6;i++)assert.equal(capture(site,[a,b,far],[],1),false);
 assert.deepEqual([a.hp,b.hp,far.hp,site.aid],[80,100,50,0]);
});

test('An old 20-stage complete save unlocks the new location and the fifth gun',()=>{
  storage.set('bessie-campaign', JSON.stringify({cleared:20,coins:240}));
  const p=campaign();
  assert.equal(p.available,21);
  assert.equal(p.stars,20);
  assert.ok(p.buy(10));
  const game=arena(21,p);
  assert.equal(game.weaponCount,5);
  assert.equal(p.data.coins,150);
});

test('Starting gear is restricted to unlocked weapons and survives reloads',()=>{
  const p=campaign();
  assert.equal(p.equip(3),false);
  assert.equal(p.equip(1),true);
  assert.equal(campaign().data.preferred,1);
  const a=arena(1,campaign());
  assert.equal(a.hero.slot,1);
  p.win(6);
  assert.ok(p.equip(3));
  assert.equal(arena(7,campaign()).hero.slot,3);
  assert.equal(p.equip(4),false);
});

test('Only weapon KOs count for mastery. Both gates apply and ammo is refunded.',()=>{
  const p=campaign(),a=arena(1,p);
  a.damage(spawn(a,0,0),500);
  assert.equal(p.data.kills[0],0);
  for(let i=0;i<69;i++)p.credit(0);
  a.damage(spawn(a,1,1),500,0);
  assert.equal(campaign().data.kills[0],70);
  assert.equal(p.mastered(0),false);
  p.win(10);
  assert.equal(campaign().mastered(0),true);
  a.hero.ammo[0]=7;
  a.damage(spawn(a,2,2),500,0);
  assert.equal(a.hero.ammo[0],10);
  assert.equal(campaign().data.kills[0],70);
});

test('Mastery effects add pellets, extra sticky damage, lightning chains and ice shatter',()=>{
  const p=campaign(true);
  p.tune(true);
  let a=arena(18,p),e=spawn(a,0,8,'b');
  a.hero.slot=1;
  a.fire(weapons[1],false);
  close(e.maxHp-e.hp,10*18*3.5);
  a=arena(18,p);e=spawn(a,0,2,'b');
  a.hero.slot=2;
  e.sticky=1;
  a.fire(weapons[2],false);
  close(e.maxHp-e.hp,96*2.08*1.45);
  a=arena(18,p);e=spawn(a,0,1,'b');
  const next=spawn(a,3,1);
  const far=spawn(a,-6,1);
  a.hero.slot=3;
  a.fire(weapons[3],false);
  close(next.maxHp-next.hp,81*2.2*.55);
  close(far.hp,far.maxHp);
  a=arena(18,p);e=spawn(a,0,0);
  e.frozen=1;
  a.hero.slot=4;
  a.fire(weapons[4],false);
  close(e.maxHp-e.hp,139*1.9+100);
  p.tune(false);
  assert.equal(campaign(true).mastered(4),false);
});

test('Guard unlock and dev-only training toggles cannot be used on a regular new save',()=>{
  for(const dev of [true,false]){
    const a=arena(1,campaign(dev));
    a.practice={safe:true,ammo:true};
    a.controls(.01,{...input(),pressed:true,guard:true});
    assert.equal(a.guard.active>0,dev);
    assert.equal(a.hero.ammo[0],dev?18:17);
    assert.equal(a.hurtPlayer(10),!dev);
  }
  const p=campaign();p.win(8);
  const a=arena(9,p);
  a.controls(.01,{...input(),guard:true});
  assert.equal(a.guard.active,2.5);
});

test('Foreman shields absorb rounds, pass electricity and break on a shockwave',()=>{
  const a=arena(13);
  const e=spawn(a,0,5,'a');
  assert.equal(e.type,'foreman');
  a.damage(e,70,0);
  assert.equal(e.armor,20);
  assert.equal(e.hp,e.maxHp);
  a.damage(e,25,3);
  assert.equal(e.armor,20);
  assert.equal(e.hp,e.maxHp-25);
  a.damage(e,34,1);
  assert.equal(e.armor,0);
  assert.equal(e.hp,e.maxHp-39);
  const f=spawn(a,1,5,'a');
  a.moo();
  assert.equal(f.armor,0);
  assert.equal(f.hp,f.maxHp-65);
  a.damage(f,1000,2);
  assert.equal(a.earned,6);
});

import {plant,pulse} from '../src/beacon.js';
test('Beacon respects cover, heals living allies and pulses exactly eight times',()=>{
 for(const dt of [.05,.01,1/90]){
  const f=plant({x:0,z:0}),nav=new Navigation([{x:2,z:0,w:1,d:2,h:3}]);
  const a={hp:30,x:1,z:0},down={hp:0,x:1,z:1},far={hp:10,x:8,z:0};
  const target={hp:500,x:0,z:4},covered={hp:500,x:3,z:0};
  for(let t=0;t<9;t+=dt)pulse(f,dt,[a,down,far],[target,covered],nav,(e,d)=>e.hp-=d);
  assert.deepEqual([a.hp,down.hp,far.hp,target.hp,covered.hp],[70,0,10,308,500]);
 }
});
test('Beacon burst requires three pulses, respects cover and only spends the field once',async()=>{
 const {plant,discharge}=await import('../src/beacon.js');
 const f=plant({x:0,z:0},2),ally={x:8,z:0,hp:65},down={x:0,z:0,hp:0};
 const targets=[{x:9,z:0,hp:120},{x:2,z:2,hp:120},{x:10,z:0,hp:120}];
 const burst=()=>discharge(f,[ally,down],targets,{clear:(a,b)=>!b.z},(t,d)=>t.hp-=d);
 f.pulses=2;assert.equal(burst(),false);
 f.pulses++;assert.equal(burst(),true);assert.equal(burst(),false);
 assert.deepEqual([ally.hp,down.hp,...targets.map(t=>t.hp)],[89,0,36,120,120]);
});
test('Burst intercept reaches the nine-metre edge and conserves shots behind cover',async()=>{
 const {burstCovers,harvestVolley}=await import('../src/beacon.js');
 const nav=new Navigation([{x:2,z:0,w:1,d:2,h:3}]),f=plant({x:0,z:0}),owner={energy:80};
 assert.ok(burstCovers(f,{x:0,z:9},nav));
 assert.ok(!burstCovers(f,{x:0,z:9.1},nav));
 assert.ok(!burstCovers(f,{x:4,z:0},nav));
 assert.equal(harvestVolley(owner,4),20);assert.equal(owner.energy,100);
});
test('A primed beacon interrupts a reachable rally and leaves the follow-up for a weapon',()=>{
 const a=arena(1,campaign(true)),boss=spawn(a,0,4,'b');
 boss.hp=boss.maxHp=500;boss.rallyEnd=a.time+3;
 a.field=plant(a.hero);a.field.pulses=3;
 a.controls(.01,{...input(),beacon:true});
 assert.ok(a.field.interrupted);assert.equal(boss.rallyEnd,0);
 assert.equal(boss.hp,440);assert.ok(!boss.openingClaimed);
 a.damage(boss,1,0);assert.equal(boss.hp,389);assert.ok(boss.openingClaimed);
});
test('Rescue returns to a primed beacon and co-op assistance doubles only with clear cover',async()=>{
 const {reviveProgress}=await import('../src/beacon.js');
 const a=arena(1,campaign(true)),f=a.field=plant({x:4,z:4});f.pulses=3;
 a.hero.hp=0;assert.ok(a.rescue([0,9],'stim'));
 assert.deepEqual([a.hero.x,a.hero.z],[4,4]);
 const patient={x:4,z:3,revive:.3},helper={x:5,z:3,hp:80};
 close(reviveProgress(patient,[helper],[f],{clear:()=>true},.1),.5);
 close(reviveProgress(patient,[helper],[f],{clear:from=>from!==f},.1),.4);
 assert.equal(reviveProgress(patient,[],[f],{clear:()=>true},.1),0);
});
test('Beacon unlock, hunt upgrades, healing, cooldown and reset',()=>{
 const p=campaign(),a=arena(1,p);
 a.controls(.01,{...input(),beacon:true});assert.equal(a.field,null);
 for(let i=1;i<=8;i++){p.win(i);p.hunt(i)}
 a.start();a.hero.hp=20;
 a.tick(.01,{...input(),beacon:true});assert.equal(a.hero.hp,27);assert.equal(a.field.level,2);
 const f=a.field;
 a.tick(.01,{...input(),beacon:true});assert.equal(a.field,f);close(a.energy,.03);
 a.damage(a.enemies[0],999);close(a.energy,6.03);
 a.start();assert.equal(a.energy,100);assert.equal(a.field,null);
});

import {capture,flagSite,defendFlag} from '../src/siege.js';
test('Flag defender KOs bank capture time and repair two spent infirmary pulses',()=>{
 const site={x:0,z:0,value:0},ally={x:0,z:1,hp:50},enemy={x:4,z:0,hp:10};
 assert.equal(defendFlag(site,{x:5,z:0}),undefined);
 assert.ok(defendFlag(site,enemy));
 capture(site,[ally],[enemy],2);assert.equal(site.boost,3);
 capture(site,[],[],1);assert.equal(site.boost,3);
 capture(site,[ally],[],4);assert.equal(site.value,7/8);
 assert.ok(capture(site,[ally],[],1));assert.equal(site.aid,5);
 assert.equal(defendFlag(site,enemy),undefined);
 for(let i=0;i<3;i++)capture(site,[ally],[],1);
 assert.ok(defendFlag(site,enemy));assert.ok(defendFlag(site,enemy));
 assert.equal(defendFlag(site,enemy),undefined);assert.equal(site.aid,4);
});
test('Rally shields protect living flag holders once at each capture milestone',()=>{
 const site={x:0,z:0,value:.49},p={x:4,z:0,hp:80,shield:0};
 const far={...p,x:4.1},down={...p,hp:0},guarded={...p,shield:6};
 const herd=[p,far,down,guarded];
 capture(site,herd,[p],.2);assert.equal(p.shield,0);
 capture(site,herd,[],.2);assert.deepEqual(herd.map(t=>t.shield),[2,0,0,6]);
 p.shield=0;capture(site,herd,[],.1);assert.equal(p.shield,0);
 assert.ok(capture(site,herd,[],8));assert.equal(p.shield,4);
 p.shield=0;capture(site,herd,[],1);assert.equal(p.shield,0);
});
test('Crossfeed knocks a usable dressing loose before the medic dies and conserves supplies on knockout',()=>{
 const a=arena(),medic=spawn(a,0,0,'t');
 medic.hp=200;medic.bandages=3;
 a.damage(medic,1,0);assert.equal(a.items.length,0);
 a.damage(medic,1,9);assert.equal(medic.bandages,2);
 const pack=a.items[0];assert.equal(pack.bandages,1);
 a.hero.x=pack.x;a.hero.z=pack.z;a.hero.hp=70;a.updateItems(.01);
 assert.equal(a.hero.hp,82);
 a.damage(medic,1,0);assert.equal(medic.bandages,2);
 a.damage(medic,300,9);assert.equal(medic.bandages,0);
 assert.equal(a.items.filter(item=>item.bandages).reduce((n,item)=>n+item.bandages,0),2);
});
test('A depleted medic can raid a captured infirmary and defenders interrupt the timer',()=>{
 const f={x:0,z:0,value:1,aid:2,aidTime:0},medic={x:2,z:0,hp:25,bandages:1};
 const defender={x:4,z:0,hp:100};
 capture(f,[],[medic],2);assert.equal(f.raidTime,2);
 capture(f,[defender],[medic],1);assert.equal(f.raidTime,0);
 capture(f,[],[medic],2);assert.equal(f.aid,2);
 capture(f,[],[medic],1);assert.equal(medic.bandages,2);assert.equal(f.aid,1);
 capture(f,[],[medic],3);assert.equal(medic.bandages,3);assert.equal(f.aid,0);
 f.aid=1;capture(f,[],[medic],4);assert.equal(f.aid,1);
});
test('Medic diverts from the player to a stocked flag and resumes combat when defended',()=>{
 const a=arena(),medic=spawn(a,8,0,'t');medic.bandages=0;
 a.flag={value:1,aid:2,x:0,z:0,aidTime:0};a.hero.x=18;a.hero.z=0;
 const start=medic.x;
 for(let i=0;i<100;i++)a.updateEnemies(.01);
 assert.ok(medic.x<start);assert.equal(medic.attack,0);
 capture(a.flag,[a.hero],[medic],.01);assert.ok(a.flag.approaching);
 a.hero.x=0;capture(a.flag,[a.hero],[medic],.01);assert.ok(!a.flag.approaching);
});
test('A healthy defender can restock one flag pulse per Moo and leave the remaining dressing',()=>{
 const a=arena(),p=a.hero;a.flag={value:1,aid:4,x:p.x,z:p.z};
 a.drop('satchel',p.x+5,1,p.z);const pack=a.items.at(-1);pack.bandages=2;
 p.hp=99;a.moo();assert.equal(a.flag.aid,4);
 p.hp=100;a.moo();assert.equal(a.flag.aid,5);assert.equal(pack.bandages,1);
 a.moo();assert.equal(pack.bandages,1);
 a.flag.aid=3;a.moo();assert.equal(pack.life,0);assert.equal(a.flag.aid,4);
 a.moo();assert.equal(a.flag.aid,4);
});
test('A timed counter moo refreshes on parry and reaches a distant farmer exactly once',()=>{
 const a=arena(),p=a.hero,e=spawn(a,p.x+11,p.z);e.hp=300;p.moo=6;
 a.guard.activate(a);a.drop(false,p.x,1,p.z);a.guard.update(a,.01);
 assert.equal(p.moo,0);assert.ok(p.counterUntil>a.time);
 a.moo();assert.equal(e.hp,205);a.moo();assert.equal(e.hp,205);
 p.counterUntil=a.time+2;a.time+=2;a.moo();assert.equal(e.hp,205);
});
test('Flags pause under contest, count only living friends and pay once',()=>{
 const a=arena(1,campaign(true));a.start();
 const flag=a.flag;
 assert.ok(flag);
 const friend={...flag,hp:80},enemy={...flag,hp:5};
 capture(flag,[friend],[enemy],1);assert.equal(flag.value,0);
 enemy.hp=0;capture(flag,[friend,{...friend,hp:0}],[enemy],1);
 assert.equal(flag.value,.125);
 capture(flag,[friend,friend],[],2);assert.equal(flag.value,.5);
 flag.value=.999;
 a.hero.x=flag.x;a.hero.z=flag.z;
 a.tick(.02,input());a.tick(.02,input());
 assert.equal(a.flags,1);assert.equal(a.earned,15);
 a.start(false,true);assert.equal(a.flag,null);
});

test('Deadeye counts the center once per trigger, misses reset, reward once per wave',()=>{
 const a=arena(),e=spawn(a,0,4);
 e.hp=10000;
 a.hero.slot=1;
 const fire=()=>a.fire(weapons[1],false);
 fire();assert.equal(a.chain,1);
 a.cam.rotation.y=Math.PI;fire();assert.equal(a.chain,0);
 a.view();a.hero.dash=4;
 a.hero.ammo[1]=0;
 for(let i=0;i<12;i++)fire();
 assert.equal(a.hero.ammo[1],Math.ceil(weapons[1].max/3));
 assert.equal(a.chain,6);assert.equal(a.earned,8);assert.equal(a.hero.dash,0);
 a.nextWave();assert.equal(a.chain,0);
});
import {remember,atShot} from '../src/hitscan.js';
test('Shot history interpolates only recent live positions within the same life',()=>{
 const t={id:1,x:0,y:1,z:2,hp:100,life:1},r={history:[],players:[t]};
 for(let i=0;i<8;i++){t.x=i;r.time=i*.05;remember(r)}
 assert.equal(r.history.length,7);
 close(atShot(r,t,.275).x,5.5);
 for(const time of [0,2,undefined,NaN])assert.equal(atShot(r,t,time).x,t.x);
 t.life++;assert.equal(atShot(r,t,.275),t);
});
test('A hit is immediate for every weapon and solid cover stops the center ray',()=>{
 for(let slot=0;slot<weapons.length;slot++){
  const a=arena(),target=spawn(a,0,8);
  target.hp=5000;a.hero.slot=slot;a.fire(weapons[slot],false);
  assert.ok(target.hp<5000,weapons[slot].name);
 }
});

import {activate,cast,crossing,kick,warp,fresh} from '../src/motion.js';
test('Reel leaves lateral momentum, release coasts, shell impulse stacks and never tunnels',()=>{
 for(const hz of [80,120,200]){
  const a=arena(),p=a.hero,keys=input();
  p.vx=6;p.y=1;p.ground=false;
  keys.skill=true;
  for(let i=0;i<hz*.5;i++)a.controls(1/hz,keys);
  assert.ok(p.hook&&p.vx>3&&p.vz<-14);
  const entry=p.vz;
  keys.skill=true;a.controls(1/hz,keys);
  assert.equal(p.hook,null);assert.ok(Math.abs(entry-p.vz)<.3);
  p.yaw=Math.PI;p.slot=11;keys.pressed=true;
  a.controls(1/hz,keys);
  assert.equal(p.ammo[11],1);assert.ok(p.vz<entry-4);assert.ok(Math.hypot(p.vx,p.vz)>37&&Math.hypot(p.vx,p.vz)<=42.001);
  for(let i=0;i<hz*2;i++)a.controls(1/hz,keys);
  assert.ok(p.z>=-22.62&&Number.isFinite(p.x));
 }
 const q=arena(1,campaign(),[{x:0,z:12,w:7,d:.1,h:5}]);
 q.hero.vx=3;kick(q.hero);
 step(22,dt=>q.controls(dt,input()));
 assert.ok(q.hero.z<11.58&&q.hero.x>0);
});
test('Super jump, downward Kickback, wall jump and stim have distinct movement effects',()=>{
 const a=arena(),p=a.hero;
 p.slot=11;p.pitch=-1.1;a.controls(.01,{...input(),pressed:true});
 step(44,dt=>a.controls(dt,input()));
 assert.ok(p.y>4);
 Object.assign(p,fresh('leap'),{y:0,ground:true});
 a.controls(.01,{...input(),skill:true});
 step(60,dt=>a.controls(dt,input()));assert.ok(p.y>5.8);
 Object.assign(p,fresh('wall'),{x:22.6,z:8,y:0,ground:true});
 a.controls(.01,{...input(),skill:true});
 step(50,dt=>a.controls(dt,input()));assert.ok(p.z<2.1&&p.wall);
 a.controls(.01,{...input(),jump:true});assert.ok(!p.wall&&p.vx<-9&&p.vy>9);
 Object.assign(p,fresh('stim'),{x:0,z:0,y:0,ground:true,chill:1});
 const k={...input(),skill:true,moveY:-1};
 step(100,dt=>a.controls(dt,k));assert.ok(p.z<-12&&p.cd>8);
});
test('Cloak stops targeting until the player fires, rescue preserves the live wave once',()=>{
 const a=arena(),p=a.hero,enemy=spawn(a,1,5);
 Object.assign(p,fresh('cloak'));
 a.controls(.01,{...input(),skill:true});
 step(100,dt=>a.updateEnemies(dt));
 assert.equal(enemy.z,5);assert.ok(p.active>2);
 a.controls(.01,{...input(),pressed:true});assert.equal(p.active,0);
 a.updateEnemies(.01);assert.ok(enemy.z>5);
 p.hp=0;const time=a.time,wave=a.wave;
 assert.ok(a.rescue([5,11],'stim'));assert.equal(a.hero.skill,'stim');
 assert.deepEqual(a.kit,[5,11]);assert.equal(a.hero.slot,5);
 assert.equal(a.time,time);assert.equal(a.wave,wave);assert.equal(a.enemies[0],enemy);
 p.hp=0;assert.equal(a.rescue([5,11],'leap'),false);
});
test('Portal rays stop at cover, transfer direction and block immediate feedback',()=>{
 const a=arena(1,campaign(),[{x:0,z:0,w:3,d:2,h:3}]),p=a.hero;
 Object.assign(p,fresh('gate'));
 close(cast(p,a.nav).z,1);
 assert.equal(activate(p,a.nav),undefined);close(p.gates[0].z,1.44);
 assert.equal(activate(p,a.nav),'Recharging');
 step(40,dt=>a.controls(dt,input()));
 p.yaw=Math.PI/2;p.pitch=-.38;
 assert.equal(activate(p,a.nav),undefined);assert.equal(p.gates.length,2);
 p.z=.98;p.yaw=0;p.vx=4;p.vz=-16;p.vy=3;
 const w=crossing({x:0,y:0,z:2.3},p,p.gates);assert.ok(w);
 warp(p,w);close(p.vx,-16);close(p.vz,-4);close(p.vy,3);
 assert.ok(p.x>3&&p.z===10);
 assert.equal(crossing({x:0,y:0,z:2.3},{...p,x:0,z:1},p.gates),undefined);
});

test('Linked hitscan respects total range, near actors and cover without moving the camera',()=>{
 const gates=[{x:0,y:0,z:5,nx:0,nz:1},{x:12,y:0,z:0,nx:-1,nz:0}];
 const a=arena(),e=spawn(a,5,0);
 a.hero.gates=gates;e.hp=400;
 a.hero.slot=11;a.fire(weapons[11],false);
 assert.equal(e.hp,400);
 a.hero.slot=0;a.fire(weapons[0],false);assert.equal(e.hp,373);
 assert.equal(a.cam.position.z,10);
 const other=spawn(a,0,7);other.hp=400;
 a.fire(weapons[0],false);assert.equal(other.hp,373);assert.equal(e.hp,373);
 for(const obstacle of [{x:0,z:7},{x:9,z:0}]){
  const b=arena(1,campaign(),[{...obstacle,w:1,d:1,h:3}]);
  b.hero.gates=gates;const t=spawn(b,5,0);t.hp=400;
  b.fire(weapons[0],false);assert.equal(t.hp,400);
 }
});

import {checks,Course} from '../src/circuit.js';
test('The circuit requires the rooftop and records the fastest lap per ability and profile',()=>{
 const a=arena(),run=new Course(a.scene,'leap',false);
 for(let lap=0;lap<2;lap++){
  const dt=lap?2:1;
  for(const [i,[x,z]] of checks.entries()){
   a.time+=dt;Object.assign(a.hero,{x,y:0,z});run.update(a);
   if(i===4){
    assert.equal(run.index,4);
    a.hero.y=5.4;run.update(a);
   }
  }
 }
 assert.equal(run.laps,2);assert.equal(run.best,5);
 assert.equal(new Course(a.scene,'leap',false).best,5);
 assert.equal(new Course(a.scene,'leap',true).best,0);
 assert.equal(new Course(a.scene,'hook',false).best,0);
});

import {MotionView} from '../src/motionView.js';
test('Portal views are exclusive to owners and allies, even when pooled meshes change teams',()=>{
 const a=arena(),view=new MotionView(a.scene);
 const gates=[{x:0,y:0,z:5,nx:0,nz:1},{x:12,y:0,z:0,nx:-1,nz:0}];
 let calls=0;
 a.renderer={shadowMap:{},setRenderTarget(){},clear(){},render(){calls++},getDrawingBufferSize(){}};
 a.hero.gates=gates;view.update(a);
 const mat=view.rings[0].material.uniforms;
 assert.ok(mat.live.value&&mat.viewMap.value);
 a.hero.gates=[];a.team=0;a.sharedVision=true;
 const maker={team:0,hp:100,gates};
 a.others=[maker];view.update(a);
 assert.equal(mat.sealed.value,0);assert.ok(mat.live.value&&mat.viewMap.value);
 maker.team=1;calls=0;view.update(a);
 assert.equal(calls,0);assert.equal(mat.live.value,0);assert.equal(mat.viewMap.value,null);
 assert.equal(mat.sealed.value,1);
 a.sharedVision=false;maker.team=0;view.update(a);
 assert.equal(calls,0);assert.equal(mat.sealed.value,1);
 a.hero.gates=gates;view.update(a);
 assert.ok(mat.live.value);assert.equal(view.rings[2].material.uniforms.sealed.value,1);
 view.dispose();
});

import {fieldPlan} from '../src/fields.js';
test('Rebound takes a buffered input, a late slide jump keeps speed and a ledge forgives one late press',()=>{
 for(const hz of [80,120,200]){
  for(const buffered of [true,false]){
   const a=arena(),p=a.hero,k=input();
   Object.assign(p,{y:1,ground:false,vy:-9,vz:-16,flow:1,links:1});
   k.jump=buffered;k.slide=!buffered;
   const advance=n=>{for(let j=0;j<Math.round(n*hz);j++)a.controls(1/hz,k)};
   advance(.14);
   if(!buffered){
    advance(.36);assert.ok(p.skid&&!p.hop);
    k.jump=true;advance(.03);
   }
   assert.equal(p.links,2);assert.ok(p.vy>7);
   assert.equal(p.lastLink,buffered?'Rebound':'Slide jump');
   assert.ok(-p.vz>(buffered?18:16));
  }
  const a=arena(),p=a.hero;
  Object.assign(p,{y:2,ground:true});a.controls(1/hz,input());
  a.controls(1/hz,{...input(),jump:true});assert.ok(p.vy>8);
  const v=p.vy;a.controls(1/hz,{...input(),jump:true});assert.ok(p.vy<v);
 }
});
test('A fast bank, inline dash and recoil keep the chain and respect a 42 m/s cap',()=>{
 const a=arena(),p=a.hero,k=input();
 Object.assign(p,{y:6,ground:false,vz:-26,links:1,flow:1});
 k.moveX=1;
 step(30,dt=>a.controls(dt,k));
 assert.ok(p.vx>14&&p.vz<-17&&Math.hypot(p.vx,p.vz)>25);
 p.yaw=Math.atan2(p.vx,-p.vz);k.moveX=0;k.moveY=-1;k.dash=true;
 step(21,dt=>a.controls(dt,k));
 assert.ok(Math.hypot(p.vx,p.vz)>33);
 p.yaw+=Math.PI;kick(p);
 close(Math.hypot(p.vx,p.vz),42);
 assert.equal(p.links,3);assert.equal(p.lastLink,'Kickback');
 step(10,dt=>a.controls(dt,k));
 assert.ok(Math.hypot(p.vx,p.vz)>41);
});
test('XL lanes, pads, high flight, raised roof and six-checkpoint lap on every new map',()=>{
 for(const id of [7,8,9,10,11,12,13,14,15]){
  const f=fieldPlan(id),a=arena(),p=a.hero;
  a.nav=new Navigation(f.blocks,f);
  assert.equal(f.pads.length,id>=12?16:14);assert.equal(f.spawns.length,8);
  assert.equal(a.nav.edge,[72,88,104,84,92,112,96,100,104][id-7]);assert.equal(a.nav.ceiling,250);
  for(const pt of [...f.pads,...f.spawns.map(([x,z])=>({x,z}))]){
   const pos={x:pt.x,z:pt.z,y:0};a.nav.slide(pos,0,0,2.4);
   close(pos.x,pt.x);close(pos.z,pt.z);
  }
  Object.assign(p,{x:0,z:f.r-10});const k={...input(),moveY:-1};
  step(112,dt=>a.controls(dt,k));
  assert.ok(p.vz<-25&&p.vy>0);assert.equal(p.lastLink,'Launch');
  step(152,dt=>a.controls(dt,k));
  assert.ok(p.links>=1&&p.flow>0);
  const high=f.pads.find(q=>q.high&&q.x>0);
  Object.assign(p,fresh('hook'),{x:high.x,z:high.z,y:0,ground:true,yaw:-Math.PI/2});
  step(275,dt=>a.controls(dt,input()));
  assert.ok(p.y>85&&p.y<90);assert.equal(p.lastLink,'Sky launch');
  Object.assign(p,{y:249.9,vy:60});a.controls(.01,input());close(p.y,250);close(p.vy,0);
  const course=new Course(a.scene,'hook',false,f);
  assert.equal(course.best,0);
  for(const [i,[x,z]] of f.checkpoints.entries()){
   const y=i===4?course.roof:0;
   const pt={x,z,y};a.nav.slide(pt,0,0,.4);
   assert.deepEqual(pt,{x,z,y});assert.equal(a.nav.floor(pt,.4),y);
   a.time++;Object.assign(p,{x,y,z});course.update(a);
  }
  assert.equal(course.laps,1);
  const replay=new Course(a.scene,'hook',false,f);
  assert.equal(replay.best,5);assert.equal(replay.bestSplits.length,6);
  const [x,z]=f.checkpoints[0];Object.assign(p,{x,z,y:0,vx:24,vz:0,fuel:40});
  replay.update(a);assert.equal(p.fuel,65);assert.equal(replay.fastGates,1);
  assert.ok(replay.pace.startsWith('Ahead'));
  const [x2,z2]=f.checkpoints[1];Object.assign(p,{x:x2,z:z2,dash:4});
  replay.update(a);assert.equal(p.dash,0);assert.equal(replay.fastChain,0);
  for(const [i,[x,z]] of f.checkpoints.entries()){
   if(i<2)continue;
   a.time+=2;Object.assign(p,{x,z,y:i===4?replay.roof:0});replay.update(a);
  }
  assert.equal(replay.flowBest,8);
  assert.equal(replay.best,5);
  assert.equal(new Course(a.scene,'hook',false,f).flowBest,8);
  assert.equal(new Course(a.scene,'hook',true,f).flowBest,0);

 }
});
test('XL precision range is specific to sniper and DMR and still respects cover',async()=>{
 const {duelHit}=await import('../src/duel.js');
 const p={x:0,y:60,z:60,yaw:0,pitch:0},q={x:0,y:60,z:-60};
 assert.equal(duelHit(5,p,q,[]),undefined);
 assert.equal(duelHit(5,p,q,[],0,true).amount,125);
 assert.equal(duelHit(8,p,q,[],0,true),undefined);
 q.z=-30;assert.equal(duelHit(8,p,q,[],0,true).amount,62);
 assert.equal(duelHit(8,p,q,[{left:-3,right:3,near:0,far:4,h:70}],0,true),undefined);
});
test('KO rings are capped, visibly expand and expire without changing the arena',()=>{
 const a=arena();for(let i=0;i<9;i++)a.fx.knockout(1,4,3,!!(i%2));
 a.fx.update(.1);
 assert.equal(a.fx.rings.length,5);
 assert.ok(a.fx.rings.every(r=>r.visible&&r.scale.x>1));
 a.fx.update(.6);assert.ok(a.fx.rings.every(r=>!r.visible));
});

test('Hangar doors admit runners and fire, roof slabs catch grapples and block vertical shots',async()=>{
 const {blocked}=await import('../src/duel.js');
 const f=fieldPlan(10),nav=new Navigation(f.blocks,f);
 const p={x:0,y:0,z:42,yaw:0,pitch:1.5};
 assert.equal(nav.headroom(p,.38),11.75);
 assert.equal(blocked(nav.boxes,p,0,-1,0,25),false);
 assert.equal(blocked(nav.boxes,p,0,-1,2,8),true);
 assert.equal(blocked(nav.boxes,{...p,y:18},0,-1,-2,8),true);
 assert.equal(blocked(nav.boxes,{...p,x:23},0,-1,0,30),true);
 close(cast(p,nav).y,14);
 const gate={...p,...fresh('gate')};
 assert.ok(activate(gate,nav));assert.equal(gate.gates.length,0);
 const a=arena();a.nav=nav;
 Object.assign(a.hero,p,{vy:50,ground:false});
 step(35,dt=>a.controls(dt,input()));assert.ok(a.hero.y<=11.75&&a.hero.y>11);
 Object.assign(a.hero,p,{y:20,vy:-40,ground:false});
 step(25,dt=>a.controls(dt,input()));close(a.hero.y,15);
});

test('Opening dash clears each indoor lane, and a gold pad reaches the spire',()=>{
 for(const id of [10,11]){
  const f=fieldPlan(id),a=arena(),p=a.hero;
  a.nav=new Navigation(f.blocks,f);
  Object.assign(p,{z:f.r-10});
  const k={...input(),moveY:-1};
  step(88,dt=>a.controls(dt,k));k.dash=true;
  step(125,dt=>a.controls(dt,k));assert.ok(p.vz<-28&&p.z<34);
 }
 const f=fieldPlan(12),a=arena(),p=a.hero;
 a.nav=new Navigation(f.blocks,f);
 Object.assign(p,{x:43,z:0,yaw:-Math.PI/2});
 const k={...input(),moveY:-1};
 // Launch toward the keep, then brake when the tower comes underfoot.
 step(190,dt=>a.controls(dt,k));k.moveY=1;
 for(let n=0;n<140&&p.vx<-.35;n++)a.controls(.01,k);
 k.moveY=0;step(270,dt=>a.controls(dt,k));
 close(p.y,58);assert.ok(p.ground);
});

test('Harvest tactics change movement, ammo and fuel and respect cooldowns',()=>{
 const a=arena(),p=a.hero;
 a.kit=[12,16];
 Object.assign(p,fresh('feed'),{slot:12,loading:1,fuel:10});
 p.ammo[12]=p.ammo[16]=0;
 a.controls(.01,{...input(),skill:true});
 assert.equal(p.ammo[12],42);assert.equal(p.ammo[16],3);assert.equal(p.loading,0);
 assert.ok(p.fuel>=80&&p.fuel<81);
 p.ammo[12]=3;a.controls(.01,{...input(),skill:true});assert.equal(p.ammo[12],3);
 Object.assign(p,fresh('glide'),{y:10,ground:false,vy:-15,fuel:100});
 a.controls(.01,{...input(),skill:true});assert.ok(p.vy>8);
 a.controls(.1,{...input(),jet:true});close(p.fuel,98.65);
 Object.assign(p,fresh('rush'),{yaw:Math.PI/2,vz:28});
 a.controls(.01,{...input(),skill:true});assert.ok(p.vx>37&&Math.abs(p.vz)<1&&p.vy>5);
});
test('Soda Pop chains, Perch hovers and cancels, Buck retreats and Rush carries',()=>{
 const a=arena(),p=a.hero;
 Object.assign(p,fresh('skate'),{slot:20,yaw:0,y:0,z:20,ground:true});
 a.controls(.01,{...input(),skill:true,pressed:true});
 assert.ok(p.vz<-36);
 step(55,dt=>a.controls(dt,input()));
 a.controls(.01,{...input(),pressed:true});assert.ok(p.vz<-45&&p.vz>=-52);
 Object.assign(p,fresh('perch'),{x:0,y:0,z:5,ground:true});
 a.controls(.01,{...input(),skill:true});
 step(70,dt=>a.controls(dt,input()));assert.ok(p.y>15&&p.vy===0);
 p.fuel=0;step(30,dt=>a.controls(dt,{...input(),jet:true,moveX:1}));
 assert.ok(p.y>19&&p.vx>14&&p.fuel===0);
 a.controls(.01,{...input(),skill:true});assert.ok(!p.active&&p.vy<=-25);
 Object.assign(p,fresh('buck'),{y:0,ground:true});
 p.ammo[p.slot]=0;p.loading=1;
 a.controls(.01,{...input(),skill:true});assert.ok(p.vz>32&&p.vy>13);
 assert.equal(p.ammo[p.slot],weapons[p.slot].max);assert.equal(p.loading,0);
 a.kit=[20,17];a.controls(.01,{...input(),swap:1});assert.equal(p.slot,17);assert.equal(p.swap,0);
 Object.assign(p,fresh('rush'),{x:0,y:0,z:19,ground:true});
 a.controls(.01,{...input(),skill:true});
 step(80,dt=>a.controls(dt,input()));
 assert.ok(p.ground&&p.vz<-35&&p.z<-9&&p.cd<4.3);
});

import {bounty,medals,crossfeed,rallyPaused,breakRally} from '../src/bounty.js';
test('Clean sweeps pay once per wave, grow on consecutive clears and reset on damage',()=>{
 const a=arena();
 for(const [index,coins] of [3,6,9,9,0].entries()){
  if(index)a.nextWave();
  if(index===4)a.hitsTaken++;
  a.pending=[];a.enemies=[];
  const before=a.progress.data.coins;
  a.tick(.01,input());
  assert.equal(a.progress.data.coins-before,coins);
  a.tick(.01,input());
  assert.equal(a.progress.data.coins-before,coins);
 }
});
test('Power Moo harvests only live nearby projectiles and caps the beacon award',()=>{
 const a=arena();a.energy=40;a.beaconEnabled=true;
 const p=a.hero;
 for(let i=0;i<4;i++)a.drop(false,p.x+i,1,p.z);
 a.drop(true,p.x,1,p.z);a.drop(false,p.x+11,1,p.z);
 a.moo();assert.equal(a.energy,64);
 assert.ok(a.items.slice(0,4).every(shot=>shot.life===0));
 assert.ok(a.items.slice(4).every(shot=>shot.life>0));
 a.moo();assert.equal(a.energy,64);
 a.energy=99;a.drop(false,p.x,1,p.z);a.moo();assert.equal(a.energy,100);
});
test('Volley reload needs two fresh projectiles and the second Quick Draw rank',()=>{
 const a=arena(),p=a.hero;a.kit=[6,11];p.slot=11;p.ammo[6]=0;
 const toss=()=>a.drop(false,p.x+2,1,p.z);
 a.ranks[4]=1;toss();toss();a.moo();assert.equal(p.ammo[6],0);
 a.ranks[4]=2;toss();a.moo();assert.equal(p.ammo[6],0);
 toss();toss();a.moo();assert.equal(p.ammo[6],10);
 a.moo();assert.equal(p.ammo[6],10);
});
test('Quick Draw reloads the other equipped gun on a Crossfeed without overfilling',()=>{
 const a=arena(),p=a.hero;a.kit=[6,11];a.ranks[4]=1;
 const target=spawn(a,0,4);target.hp=999;
 p.ammo[6]=0;p.ammo[11]=1;
 a.damage(target,5,6);a.damage(target,5,11);
 assert.equal(p.ammo[6],10);assert.equal(p.ammo[11],1);
 a.time+=5;a.damage(target,5,11);a.damage(target,5,6);
 assert.equal(p.ammo[11],2);
 a.time+=5;a.damage(target,5,11);a.damage(target,5,6);
 assert.equal(p.ammo[11],2);
});
test('Life Bloom rank two calls only the nearest visible medic pack',()=>{
 const a=arena(),p=a.hero;p.hp=35;
 for(const d of [8,4]){
  a.drop('satchel',p.x+d,.64,p.z);
  a.items.at(-1).bandages=1;
 }
 a.ranks[5]=1;a.moo();assert.equal(p.hp,35);
 a.ranks[5]=2;a.moo();assert.equal(p.hp,47);
 assert.equal(a.items[1].life,0);assert.ok(a.items[0].life>0);
 p.y=9;a.moo();assert.equal(p.hp,47);
 p.y=0;a.nav.clear=()=>false;a.moo();assert.equal(p.hp,47);
});
test('Life Bloom emergency healing needs a secondary finish and refreshes each wave',()=>{
 const a=arena(),p=a.hero;a.ranks[5]=1;p.hp=30;
 const finish=slot=>a.damage(spawn(a,0,4),999,slot);
 finish(0);assert.equal(p.hp,35);assert.equal(p.lifelineUsed,false);
 p.hp=30;finish(9);assert.equal(p.hp,55);assert.equal(p.lifelineUsed,true);
 p.hp=10;finish(10);assert.equal(p.hp,15);
 a.nextWave();finish(10);assert.equal(p.hp,40);
});
test('Unused medic dressings drop a satchel for the next wounded player',()=>{
 const a=arena(),medic=spawn(a,0,4,'t');medic.bandages=2;
 a.damage(medic,999);
 const pack=a.items.find(i=>i.bandages);
 assert.equal(pack.bandages,2);Object.assign(a.hero,{x:0,z:4,hp:100});
 a.updateItems(.01);assert.ok(a.items.includes(pack));
 a.hero.hp=97;a.updateItems(.01);assert.equal(a.hero.hp,100);
 assert.equal(pack.bandages,1);assert.ok(a.items.includes(pack));
 a.hero.hp=31;a.updateItems(.01);assert.equal(a.hero.hp,43);
 assert.ok(!a.items.includes(pack));
});
test('Orchard medics spend three dressings on visible wounded allies only',async()=>{
 const {dressWound}=await import('../src/beacon.js');
 const a=arena(5);a.nextWave();
 while(a.pending.length)a.spawn();
 const medic=a.enemies.find(e=>e.bandages);medic.x=medic.z=0;
 assert.equal(medic.bandages,3);
 const ally={x:0,z:4,hp:20,maxHp:100},far={...ally,z:12,hp:1};
 const group=[medic,ally,far];medic.hp=1;
 assert.equal(dressWound(medic,group,{clear:()=>false},3),undefined);
 for(const time of [4,8,12]){
  assert.equal(dressWound(medic,group,a.nav,time),ally);
  assert.equal(dressWound(medic,group,a.nav,time+.1),undefined);
 }
 assert.equal(ally.hp,92);assert.equal(medic.bandages,0);
 assert.equal(dressWound(medic,group,a.nav,20),undefined);
});
test('A weapon follow-up claims one rally opening and banks the coin reward',()=>{
 const a=arena(),boss=spawn(a,0,4,'b');boss.hp=500;
 boss.rallyEnd=a.time+3;
 assert.ok(breakRally(boss,a.time));
 const coins=a.progress.data.coins;
 a.damage(boss,10);assert.equal(boss.hp,490);
 a.damage(boss,10,0);assert.equal(boss.hp,430);
 a.damage(boss,10,0);assert.equal(boss.hp,420);
 assert.equal(a.progress.data.coins,coins+12);
 boss.openingClaimed=false;a.time=boss.staggerEnd;
 a.damage(boss,10,0);assert.equal(boss.hp,410);
});
test('Half-health boss rallies heal once or yield to a fresh combo and stagger',()=>{
 const boss={type:'boss',hp:50,maxHp:100};
 crossfeed(boss,0,0);crossfeed(boss,9,.1);
 assert.equal(rallyPaused(boss,.2),true);
 assert.equal(crossfeed(boss,0,.3),false);
 assert.equal(crossfeed(boss,9,.4),true);
 assert.equal(breakRally(boss,.4),true);
 assert.equal(rallyPaused(boss,1),true);
 assert.equal(rallyPaused(boss,2),false);
 assert.equal(boss.hp,50);
 const healed={type:'boss',hp:49,maxHp:100};
 rallyPaused(healed,1);assert.equal(breakRally(healed,4),false);
 assert.equal(rallyPaused(healed,4),false);assert.equal(healed.hp,57);
 healed.hp=40;rallyPaused(healed,10);assert.equal(healed.hp,40);
});
test('Crossfeed rewards a weapon-class change on one target and enforces recovery',()=>{
 const t={},other={};
 assert.equal(crossfeed(t,0,0),false);
 assert.equal(crossfeed(t,5,1),false);
 assert.equal(crossfeed(other,9,2),false);
 assert.equal(crossfeed(t,9,4),true);
 assert.equal(crossfeed(t,0,7.99),false);
 assert.equal(crossfeed(t,9,8),false);
 assert.equal(crossfeed(t,0,11.01),false);
 assert.equal(crossfeed(t,10,12),true);
 const a=arena(),e=spawn(a,0,4);
 e.hp=200;a.damage(e,10,9);a.damage(e,10,0);assert.equal(e.hp,156);
});
test('All 24 bounties pay once and persist across restarts without crossing profiles',()=>{
 const p=campaign();
 for(let stage=1;stage<=24;stage++){
  const a=arena(stage,p),task=bounty(stage);
  const slot=task.name==='Sidekick'?9:0;
  a.hero.y=task.name==='Sky High'?4:0;
  a.hero.cd=5;
  for(let i=0;i<task.need;i++){
   const target=spawn(a,0,task.name==='Longshot'?-9:8);
   const before=p.data.coins;
   a.damage(target,10000,slot);
   assert.equal(p.data.coins-before,(a.mutator==='Rich harvest'?4:2)+(i===task.need-1?task.reward:0));
  }
  assert.equal(a.hero.cd,0);assert.equal(a.contract,null);
  assert.equal(campaign().contracts,stage);
  assert.equal(arena(stage,p).contract,null);
  p.win(stage,90,10);
 }
 assert.equal(campaign(true).contracts,0);
 const a=arena(1,p);Object.assign(a.hero,{hp:50,cd:6,fuel:0,loading:1});a.hero.ammo.fill(0);a.nextWave();
 assert.equal(a.hero.hp,65);assert.equal(a.hero.cd,0);assert.equal(a.hero.fuel,100);
 assert.deepEqual(a.hero.ammo,weapons.map(w=>w.max));
 a.start(false,true);assert.equal(a.contract,null);
});
test('Medals stack once per match without granting extra score',()=>{
 const p={x:0,y:3,z:0,slot:9,medals:0,medalXP:0,score:1};
 assert.equal(medals(p,{x:0,z:4}).xp,30);
 assert.equal(medals(p,{x:0,z:4}),null);
 assert.equal(medals(p,{x:14,z:0}).xp,10);
 assert.equal(p.medalXP,40);assert.equal(p.score,1);
 assert.equal(medals(p,{x:14,z:0},false,23.99),null);
 assert.deepEqual(medals(p,{x:14,z:0},false,24),{label:'Pacesetter',xp:10});
 assert.equal(medals(p,{x:14,z:0},false,42),null);
 assert.equal(medals(p,{x:14,z:0},false,0,false,23.9),null);
 assert.deepEqual(medals(p,{x:14,z:0},false,0,false,24),{label:'Run and Gun',xp:10});
 assert.equal(medals(p,{x:14,z:0},false,0,false,40),null);
});

import {duelHit} from '../src/duel.js';
test('Speed scales body and head width, with unchanged damage, falloff and cover',()=>{
 const p={x:0,y:0,z:0,yaw:0,pitch:0};
 const shot=(speed,x,slot=0,boxes=[])=>duelHit(slot,p,{x,y:0,z:-8,speed},boxes);
 assert.ok(!shot(9,.69)&&shot(10,.681)&&!shot(20,.80));
 assert.equal(shot(42,.849).amount,17);assert.equal(shot(42,.851),undefined);
 assert.equal(shot(42,.417).amount,38);assert.equal(shot(42,.419).amount,17);
 assert.equal(shot(0,.4).head,false);
 for(const slot of [6,12,17])assert.ok(shot(0,.71,slot)&&!shot(0,.72,slot));
 assert.equal(shot(42,.81,0,[{left:-1,right:1,near:-6,far:-5,h:3}]),undefined);
 assert.equal(shot(42,.7,1).amount,shot(0,.7,1).amount);
});
test('Server speed survives packet gaps but resets on a portal jump',()=>{
 const t={id:1,x:0,y:0,z:0,life:1,hp:100,serial:0};
 const r={history:[],players:[t]};
 for(let i=0;i<7;i++){t.x=4.2*Math.floor(i/2);r.time=i*.05;remember(r)}
 close(atShot(r,t,.125).speed,42);close(atShot(r,t,.075).x,2.1);
 t.x=-21;t.serial++;r.time=.35;remember(r);
 const after=atShot(r,t,.325);assert.equal(after.x,-21);assert.equal(after.speed,0);
});
test('Range uses duel damage, respawns targets and never awards campaign credit',()=>{
 const a=arena(),saved=JSON.stringify(a.progress.data);
 a.rangeMode=true;a.start(false,false,true);
 const run=a.course,t=run.targets[0];
 a.hero.slot=5;a.fire(weapons[5],false);
 assert.equal(t.hp,0);assert.equal(run.heads,1);assert.equal(run.kos,1);
 a.hero.yaw=Math.PI;a.fire(weapons[5],false);
 assert.equal(run.shots,2);assert.equal(run.hits,1);
 step(90,dt=>run.update(a,dt));assert.equal(t.hp,100);
 assert.equal(run.targets[2].trail.tail.visible,true);
 run.targets[2].trail.update(run.targets[2],.01,false);
 assert.equal(run.targets[2].trail.tail.visible,false);
 assert.equal(JSON.stringify(a.progress.data),saved);
});

test('Milk Run starts on fire, caps overkill and locks the score at the buzzer',()=>{
 const a=arena();a.rangeMode=a.timedRange=true;a.start(false,false,true);
 const run=a.course;
 run.update(a,0);assert.equal(run.remaining,45);
 a.hero.slot=5;a.fire(weapons[5],false);
 assert.equal(run.points,187);
 run.update(a,10);assert.equal(run.bountyLane,1);
 run.update(a,45);assert.equal(run.remaining,0);
 run.fire(a,weapons[5]);assert.equal(run.shots,1);assert.equal(run.points,187);
 a.start(false,false,true);assert.equal(a.course.best,187);
 const dev=arena(1,campaign(true));dev.rangeMode=dev.timedRange=true;dev.start(false,false,true);
 assert.equal(dev.course.best,0);
});

test('Butter Slide raises the cap for chained boosts, jumps and dashes only while active',async()=>{
 const {beginDash,dashStep,popBoost,jump,cool,steer,launch}=await import('../src/motion.js');
 const a=arena(),p=a.hero;
 Object.assign(p,fresh('skate'),{x:0,z:0,yaw:0});
 activate(p,a.nav);assert.equal(p.active,6);assert.equal(p.cd,12);
 for(let i=0;i<3;i++)popBoost(p);
 close(p.vz,-52);
 p.ground=true;p.hop=.15;jump(p,true,.01);close(p.vz,-52);
 p.y=p.vy=0;launch(p,{pads:[{x:0,z:0}]});close(p.vz,-52);
 beginDash(p,0,true);dashStep(p,a.nav,.01);close(p.vz,-52);
 cool(p,6);dashStep(p,a.nav,.01);close(p.vz,-42);
 assert.equal(activate(p,a.nav),'Recharging');
 cool(p,6);assert.equal(activate(p,a.nav),undefined);
});
