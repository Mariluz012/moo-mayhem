import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Box3,Scene,Vector3} from 'three';
import {Arena} from '../src/arena.js';
import {Effects} from '../src/effects.js';
import {Guard} from '../src/guard.js';

function fight(){
  const scene=new Scene(), sounds=[];
  const game=Object.assign(Object.create(Arena.prototype),{
    scene,items:[],enemies:[],blocks:[],hero:{x:0,y:0,z:0,hp:100},ranks:Array(12).fill(0),
    sound:{play(id){sounds.push(id)}},ui:{announce(){},points(){}},
    hitsTaken:0,kills:0,score:0,earned:0,fx:new Effects(scene)
  });
  const guard=new Guard(scene);
  function enemy(type,z=-9){
    const e={type,x:0,z,hp:180,points:150};
    game.enemies.push(e);
    return e;
  }
  function tick(n=1){
    while(n-->0){
      guard.update(game,.01);
      game.updateItems(.01);
      game.fx.update(.01);
    }
  }
  return {game,guard,tick,enemy,sounds};
}
const block=z=>new Box3(new Vector3(-2,0,z-.05),new Vector3(2,3,z+.05));

for(const type of ['tomato','beekeeper','boss']){
  test('Milk Guard sends a '+type+' shot back without hitting Bessie',()=>{
    const {game,guard,tick,enemy,sounds}=fight();
    const thrower=enemy(type),other=enemy('fork',4);
    game.toss(thrower);
    game.items[0].owner=thrower;
    game.drop(true,0,.6,0);
    assert.ok(guard.activate(game));
    tick(180);
    assert.deepEqual([thrower.hp,other.hp,game.hero.hp],[70,180,100]);
    assert.equal(game.items.length,1);
    assert.ok(game.items[0].apple);
    assert.equal(guard.returns.length,0);
    assert.ok(sounds.includes('reflect'));
  });
}

test('Reflections expire on cover and cannot intercept through a bale',()=>{
  const {game,guard,tick,enemy}=fight(),owner=enemy('tomato');
  guard.activate(game);
  game.drop(false,0,1.2,-2,0,0,10);
  game.blocks.push(block(-1));
  tick();
  assert.equal(game.items.length,1);
  game.blocks.length=0;
  tick();
  assert.equal(guard.returns.length,1);
  game.blocks.push(block(-4));
  tick(35);
  assert.equal(guard.returns.length,0);
  assert.equal(owner.hp,180);
});

test('An orphan shot seeks the nearest visible enemy, even after Guard expires',()=>{
  const {game,guard,tick,enemy}=fight();
  const owner=enemy('tomato'),close=enemy('fork',5),far=enemy('fork',12);
  owner.hp=0;
  guard.activate(game);
  tick(246);
  game.drop(false,0,1.2,-1,0,0,10);
  game.items[0].owner=owner;
  tick(15);
  assert.equal(guard.active,0);
  assert.equal(guard.returns.length,1);
  tick(20);
  assert.equal(close.hp,70);
  assert.equal(far.hp,180);
  assert.equal(game.hero.hp,100);
});

test('Cooldown scales by rank, the field expires, and reset removes all returns',()=>{
  const {game,guard,tick,enemy}=fight();
  const owner=enemy('tomato');
  guard.activate(game);
  assert.equal(guard.cooldown,16);
  tick(250);
  assert.equal(guard.active,0);
  assert.equal(guard.field.visible,false);
  assert.equal(guard.activate(game),false);
  game.drop(false,0,1.2,-1,0,0,10);
  tick(10);
  assert.equal(game.hero.hp,90);
  tick(1340);
  game.ranks[11]=4;
  assert.ok(guard.activate(game));
  assert.equal(guard.cooldown,12);
  game.toss(owner);
  const mesh=game.items[0].mesh;
  tick(60);
  assert.equal(guard.returns.length,1);
  guard.reset();
  assert.equal(mesh.parent,null);
  assert.equal(guard.cooldown,0);
  assert.equal(guard.active,0);
  assert.equal(guard.returns.length,0);
  guard.dispose();
  assert.equal(guard.field.parent,null);
});

test('Perfect Guard refunds three seconds once per activation, only during the opening window',()=>{
 for(const [delay,refund] of [[15,3],[45,0]]){
  const {game,guard,tick}=fight();guard.activate(game);tick(delay);
  game.drop(false,0,1,-1);game.drop(false,0,1,1);
  tick();assert.equal(game.items.length,0);
  assert.ok(Math.abs(guard.cooldown-(16-(delay+1)/100-refund))<.00001);
 }
});
