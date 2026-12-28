import assert from 'node:assert/strict';
import {io} from 'socket.io-client';
import {coopHit} from '../src/duel.js';

const url='http://127.0.0.1:'+(process.env.PORT||3000);
const [main,secondary]=[io(url,{autoConnect:false}),io(url,{autoConnect:false})];
let started=false,joined=false,primed=false;
try{
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('Two-player Crossfeed timed out')),30000);
  main.on('connect',()=>main.emit('join',{create:true,mode:1,name:'Main',kit:[0,9]}));
  main.on('room',room=>{
   if(!joined){joined=true;secondary.emit('join',{code:room.code,name:'Secondary',kit:[0,9]})}
   if(room.players.length===2&&!started){
    started=true;main.emit('ready');secondary.emit('ready');
   }
   if(room.players.length===2&&room.players.every(p=>p.ready))main.emit('start');
  });
  main.on('state',state=>{
   const shooter=primed?secondary:main;
   const p=state.players.find(p=>p.id===shooter.id);
   const target=state.bots.find(b=>b.type==='boss');
   if(!p?.hp||!target?.hp)return;
   shooter.emit('move',{life:p.life,x:p.x,z:p.z,y:p.y,
    yaw:Math.atan2(target.x-p.x,p.z-target.z),pitch:0,slot:primed?9:0,fire:true});
  });
  main.on('impact',hit=>{
   if(!hit.direct)return;
   if(hit.id===main.id)primed=true;
   if(hit.id===secondary.id&&hit.combo){
    clearTimeout(timer);
    try{assert.equal(hit.finisher,9);assert.ok(hit.life>0);assert.equal(hit.damage,coopHit(9,0)+24);resolve()}catch(error){reject(error)}
   }
  });
  secondary.connect();main.connect();
 });
 console.log('Two co-op clients completed a main-to-secondary Crossfeed');
}finally{main.disconnect();secondary.disconnect()}
