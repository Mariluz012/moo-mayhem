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
for(let mode=0;mode<6;mode++){
 const sockets=Array.from({length:mode===3?8:mode===0?4:2},()=>io(url,{forceNew:true,reconnection:false}));
 const [a,b]=sockets;
 try{
  await Promise.all(sockets.map(s=>wait(s,'connect')));
  const room=wait(a,'room');
  a.emit('join',{name:'A',mode,kit:mode===2?[5,10]:[0,9],stage:mode===2?25:1,create:true,public:mode===3});
  const {code}=await room;
  assert.equal(code.length,6);
  const listed=wait(b,'rooms');b.emit('list');
  assert.equal((await listed).some(row=>row[0]===code),mode===3);
  const full=wait(a,'room',r=>r.players.length===sockets.length);
  for(const s of sockets.slice(1))s.emit('join',{code,name:'Friend'});
  await full;
  const ready=wait(a,'room',r=>r.players.every(p=>p.ready));
  sockets.forEach(s=>s.emit('ready'));await ready;
  const started=wait(b,'state');a.emit('start');
  const state=await started;
  assert.equal(state.players.length,sockets.length);
  if(mode===5){const raised=await wait(b,'state',v=>v.flag.value>0);assert.equal(raised.wave,1)}
  if(mode<2||mode===5){
   const p=state.players[0];a.emit("move",{...p,beacon:true});
   const shared=await wait(b,"state",v=>v.fields.length===1);
   assert.equal(shared.fields[0].owner,a.id);assert.equal(shared.fields[0].x,p.x);
   a.emit("move",{...p,beacon:true});
   const after=await wait(a,"state",v=>v.time>shared.time+.1);
   assert.equal(after.fields.length,1);assert.ok(after.players[0].energy<5);
   await wait(b,'state',v=>v.fields[0]?.pulses>=3);
   const burst=wait(b,'beaconBurst');
   a.emit('move',{...p,beacon:true});
   const feedback=await burst;assert.equal(feedback.x,p.x);assert.equal(feedback.owner,a.id);assert.ok(feedback.gain>=0&&feedback.gain<=24);
   await wait(b,'state',v=>!v.fields.length);
  }
  if(mode===1)assert.equal(state.bots[0].type,'boss');
  if(mode===3)assert.equal(state.players.filter(p=>p.team===1).length,4);
  if(mode===2||mode===3){
   const target=state.players[1],p=state.players[0];
   const hurt=wait(b,'state',v=>v.players[1].hp<100);
   const feedback=wait(a,"impact",v=>v.direct);
   if(mode===2){
    assert.deepEqual(p.kit,[5,10]);
    assert.equal(p.slot,5);
   }
   const timer=setInterval(()=>a.emit('move',{...p,life:p.life,yaw:Math.atan2(target.x-p.x,p.z-target.z),pitch:mode===3?Math.atan(-.46/36):0,slot:3,fire:true}),150);
   try{
    const snapshot=await hurt;
    const report=await feedback;
    assert.equal(report.head,mode===2);
    assert.equal(report.damage,mode===2?125:17);
    if(mode===3)assert.equal(snapshot.players[1].hp,83);
    if(mode===2){
     assert.deepEqual(report.medal,{label:'Longshot + Sharpshooter',xp:20});
     assert.equal(snapshot.players[0].medalXP,20);
     assert.equal(snapshot.players[0].score,1);
     assert.equal(snapshot.players[0].slot,5); // forged third weapon rejected
     assert.equal(snapshot.players[1].hp,0);
    }
   }finally{clearInterval(timer)}
  }
  if(mode===4){
   const host=state.players[0];a.emit('move',{...host,x:3,fire:true});
   const after=await wait(b,'state',v=>v.time>.35);assert.equal(after.players[0].x,host.x);
  }
  const result=wait(a,'result');sockets.slice(1).forEach(s=>s.disconnect());await result;
  console.log('Mode',mode,sockets.length,'clients passed');
 }finally{sockets.forEach(s=>s.disconnect())}
}
// Both peers see the selected tactics and the same long-range hit.
{
 const a=io(url),b=io(url);
 try{
  await Promise.all([a,b].map(s=>wait(s,'connect')));
  const room=wait(a,'room');
  a.emit('join',{mode:2,stage:25,name:'Lookout',kit:[13,15],skill:'glide',create:true});
  const {code}=await room,full=wait(a,'room',r=>r.players.length===2);
  b.emit('join',{name:'Harvester',kit:[12,16],skill:'feed',code});
  await full;
  const ready=wait(a,'room',r=>r.players.every(p=>p.ready));
  a.emit('ready');b.emit('ready');await ready;
  const start=wait(a,'state',r=>r.time>2.1);
  a.emit('start');
  const [p,q]=(await start).players;
  assert.deepEqual(p.kit,[13,15]);assert.deepEqual(q.kit,[12,16]);
  const hit=wait(b,'state',r=>r.players[1].hp<100&&r.players[1].cd>0);
  b.emit('move',{...q,skillPress:true});
  a.emit('move',{...p,skillPress:true,yaw:0,pitch:Math.atan(-.46/36),fire:true});
  const result=await hit;
  assert.equal(result.players[1].hp,50);
  assert.ok(result.players[0].active>0);
  console.log('Harvest kits and 36 m Silo body shot passed');
 }finally{a.disconnect();b.disconnect()}
}
{
 const a=io(url),b=io(url);
 try{
  await Promise.all([a,b].map(s=>wait(s,'connect')));
  const room=wait(a,'room');
  a.emit('join',{mode:2,stage:25,name:'Sky Ace',kit:[18,21],skill:'perch',create:true});
  const {code}=await room,full=wait(a,'room',r=>r.players.length===2);
  b.emit('join',{name:'Speedster',kit:[17,20],skill:'skate',code});
  await full;
  const ready=wait(a,'room',r=>r.players.every(p=>p.ready));
  a.emit('ready');b.emit('ready');await ready;
  const start=wait(a,'state',r=>r.time>2.1);
  a.emit('start');
  const [p,q]=(await start).players;
  assert.deepEqual(p.kit,[18,21]);assert.deepEqual(q.kit,[17,20]);
  const hit=wait(b,'state',r=>r.players[1].hp<100&&r.players[1].active>0);
  b.emit('move',{...q,skillPress:true});
  a.emit('move',{...p,y:6,skillPress:true,yaw:0,pitch:Math.atan(-6.46/36),fire:true});
  const result=await hit;
  assert.equal(result.players[1].hp,61);
  assert.ok(result.players[0].active>4&&result.players[0].cd<=7);
  assert.ok(result.players[1].active>5&&result.players[1].cd>11&&result.players[1].cd<=12);
  console.log('Perch high ground and Butter Slide passed');
 }finally{a.disconnect();b.disconnect()}
}
// Shoot a previous frame after the runner has already crossed the sightline.
{
 const a=io(url),b=io(url);
 try{
  await Promise.all([a,b].map(s=>wait(s,'connect')));
  const room=wait(a,'room');
  a.emit('join',{mode:2,stage:25,name:'Spotter',kit:[5,9],create:true});
  const {code}=await room,full=wait(a,'room',r=>r.players.length===2);
  b.emit('join',{name:'Runner',code});await full;
  const ready=wait(a,'room',r=>r.players.every(p=>p.ready));
  a.emit('ready');b.emit('ready');await ready;
  const start=wait(a,'state',r=>r.time>2.1);a.emit('start');
  const [p,q]=(await start).players;
  let viewed;
  for(const x of [-3.4,-1.3,.8,2.9,5]){
   const moved=wait(a,'state',r=>Math.abs(r.players[1].x-x)<.001);
   b.emit('move',{...q,x});const frame=await moved;
   if(x===.8)viewed=frame.time;
  }
  const result=wait(a,'impact',v=>v.direct);
  a.emit('move',{...p,fire:true,yaw:0,pitch:0,viewTime:viewed});
  assert.equal((await result).damage,54);
  console.log('Rewound fast body hit across two clients passed');
 }finally{a.disconnect();b.disconnect()}
}
