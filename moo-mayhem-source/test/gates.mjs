import {io} from 'socket.io-client';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:'+(process.env.PORT||3000);
function wait(s,event,condition=()=>true){
 return new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>{s.off(event,fn);reject(new Error('Timed out '+event))},8000);
  function fn(v){if(condition(v)){clearTimeout(timeout);s.off(event,fn);resolve(v)}}
  s.on(event,fn);
 });
}
// Two real clients on the training map. The server casts each gate, checks
// cooldown/life and transports the runner even if a packet skips the plane.
const a=io(url,{forceNew:true}),b=io(url,{forceNew:true});
try{
 await Promise.all([a,b].map(s=>wait(s,'connect')));
 const room=wait(a,'room');
 a.emit('join',{create:true,mode:2,stage:31,skill:'gate',kit:[5,11]});
 const {code}=await room;
 const joined=wait(b,'room');
 b.emit('join',{code,skill:'hook'});await joined;
 const ready=wait(a,'room',r=>r.players.every(p=>p.ready));
 a.emit('ready');b.emit('ready');await ready;
 const start=wait(a,'begin');a.emit('start');
 assert.equal((await start).arenaId,6);
 const {players}=await wait(a,'state');
 const [p,q]=players;
 assert.equal(p.skill,'gate');assert.equal(p.slot,5);
 a.emit('respawn',{life:p.life,skill:'cloak',kit:[7,9],queue:true});
 b.emit('move',{...q,skillPress:true});
 a.emit('move',{...p,skillPress:true,pitch:-Math.atan(1.72/4)});
 const blue=await wait(b,'state',v=>v.players[0].gates.length===1);
 assert.ok(blue.players[1].hook);
 assert.equal(blue.players[0].skill,'gate');assert.deepEqual(blue.players[0].kit,[5,11]);
 assert.ok(Math.abs(blue.players[0].gates[0].z-14)<.01);
 await wait(a,'state',v=>v.players[0].cd===0);
 a.emit('move',{...p,yaw:Math.PI/2,pitch:-Math.atan(1.72/5),skillPress:true});
 await wait(b,'state',v=>v.players[0].gates.length===2);
 const error=wait(a,'skillError');
 a.emit('move',{...p,skillPress:true});
 assert.equal((await error).error,'Recharging');
 for(const z of [-10,-2,6,12,18]){
  b.emit('move',{...q,z,x:z===18?-3:0,release:true});
  await wait(a,'state',v=>Math.abs(v.players[1].z-z)<.01);
 }
 await wait(a,'state',v=>v.time>2.2);
 // 4 m to the entrance plus 8 m beyond. A secondary cannot reach.
 a.emit('move',{...p,slot:11,fire:true});
 const miss=await wait(b,'state',v=>v.players[0].slot===11);
 assert.equal(miss.players[1].hp,100);
 await wait(a,'state',v=>v.time>miss.time+.45);
 const head=wait(b,'impact');
 a.emit('move',{...p,slot:5,fire:true});
 const report=await head;
 assert.ok(report.head&&report.kill);
 const through=wait(a,'warp');
 a.emit('move',{...p,z:13,fire:true});
 const w=await through;
 assert.equal(w.serial,1);assert.ok(Math.abs(w.x-4.18)<.01&&Math.abs(w.z-18)<.01);
 a.emit('move',{...p,fire:true});
 const observed=await wait(b,'state',v=>v.players[0].serial===1);
 assert.equal(observed.players[0].x,w.x);
 assert.equal(observed.players[0].z,w.z);
 console.log('Rocket Ranch, online grapple, gates, cooldown, live kit lock and stale packet rejection passed');
}finally{a.disconnect();b.disconnect()}
