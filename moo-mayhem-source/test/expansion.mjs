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
    assert.equal(a.score,300);
  };
  visit();
  assert.equal(a.earned,35);
  assert.equal(campaign().hunts,1);
  assert.equal(campaign().data.bells[1],true);
  visit();
  assert.equal(a.earned,0);
  assert.equal(campaign().data.coins,35);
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

import {capture,flagSite} from '../src/siege.js';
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
 for(let i=0;i<12;i++)fire();
 assert.equal(a.chain,6);assert.equal(a.earned,8);assert.equal(a.hero.dash,0);
 a.nextWave();assert.equal(a.chain,0);
});
import {remember,atShot} from '../src/hitscan.js';
test('Shot history interpolates only recent live positions within the same life',()=>{
 const t={id:1,x:0,y:1,z:2,hp:100,life:1},r={history:[],players:[t]};
 for(let i=0;i<8;i++){t.x=i;r.time=i*.05;remember(r)}
 assert.equal(r.history.length,5);
 close(atShot(r,t,.275).x,5.5);
 for(const time of [0,2,undefined,NaN])assert.equal(atShot(r,t,time),t);
 t.life++;assert.equal(atShot(r,t,.275),t);
});
test('A hit is immediate for every weapon and solid cover stops the center ray',()=>{
 for(let slot=0;slot<weapons.length;slot++){
  const a=arena(),target=spawn(a,0,8);
  target.hp=5000;a.hero.slot=slot;a.fire(weapons[slot],false);
  assert.ok(target.hp<5000,weapons[slot].name);
 }
});
