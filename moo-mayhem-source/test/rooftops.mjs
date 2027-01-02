import {io} from 'socket.io-client';
import assert from 'node:assert/strict';
import {fieldPlan} from '../src/fields.js';
const url='http://127.0.0.1:'+(process.env.PORT||3000);
function wait(socket,event,accept=()=>true){
 return new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>{socket.off(event,receive);reject(Error('Timed out waiting for '+event))},6000);
  function receive(value){
   if(!accept(value))return;
   clearTimeout(timeout);socket.off(event,receive);resolve(value);
  }
  socket.on(event,receive);
 });
}
for(const mode of [2,3])for(const id of [10,11,12,13,14,15]){
 const f=fieldPlan(id),a=io(url,{forceNew:true}),b=io(url,{forceNew:true});
 try{
  await Promise.all([wait(a,'connect'),wait(b,'connect')]);
  const room=wait(a,'room');
  a.emit('join',{mode,create:true,stage:25,public:mode===3,skill:'hook'});
  const {code}=await room,joined=wait(b,'room');
  b.emit('join',{code});await joined;
  const picked=wait(b,'room',r=>r.stage===25+id);
  a.emit('configure',{key:'stage',value:25+id});await picked;
  const ready=wait(a,'room',r=>r.players.every(p=>p.ready));
  a.emit('ready');b.emit('ready');await ready;
  const begin=wait(b,'begin');a.emit('start');assert.equal((await begin).arenaId,id);
  const {players}=await wait(b,'state');
  assert.deepEqual(players.map(p=>[p.x,p.z]),f.spawns.slice(0,2));
  const p=players[0];
  async function move(z,y,expected){
   const moved=wait(b,'state',v=>Math.abs(v.players[0].z-z)<.001&&Math.abs(v.players[0].y-expected)<.001);
   a.emit('move',{...p,z,y,release:true});await moved;
  }
  if(id===10){
   for(const z of [66,58,50])await move(z,0,0);
   await move(50,20,11.75);
   await move(50,0,0);await move(58,0,0);
   await move(58,20,20);await move(50,20,20);
   await move(50,0,15);
  }else if(id===11){
   await move(82,45,21.75);
   await move(82,0,0);
   for(let z=74;z>=26;z-=8)await move(z,0,0);
   await move(26,40,40);
  }else if(id===15){
   for(let z=86;z>=38;z-=8)await move(z,0,0);
   await move(38,20,11.75);
   await move(46,0,0);await move(46,20,20);
   await move(38,20,20);await move(38,0,16);
  }else if(id===14){
   for(let z=82;z>=2;z-=8)await move(z,0,0);
   await move(2,24,15.75);
   await move(10,0,0);await move(10,24,24);
   await move(2,24,24);await move(2,0,20);
  }else if(id===13){
   for(const z of [78,70,62,54,46,38])await move(z,0,0);
   await move(38,24,12.75);
   await move(46,0,0);await move(46,24,24);
   await move(38,24,24);await move(38,0,18);
  }else{
   await move(102,65,65);
   for(let z=94;z>=6;z-=8)await move(z,65,65);
   await move(0,0,58);
  }
  console.log(f.name,mode===2?'FFA':'Team Battle','host selection and two-client collision passed');
 }finally{a.disconnect();b.disconnect()}
}
