import {Navigation} from '../src/navigation.js';
import {makePasture} from '../src/pasture.js';
import {Scene} from 'three';
const nav=new Navigation(makePasture(new Scene(),1).obstacles);
const waves=new Set();
import {io} from 'socket.io-client';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:'+(process.env.PORT||3000);
const players=[io(url),io(url),io(url)];
let playing=false,midpointShield=false;
const last=[0,0,0];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const timeout=setTimeout(()=>{throw Error('Campaign timed out')},125000);
try{
 const result=await new Promise(resolve=>{
  players[0].on('connect',()=>players[0].emit('join',{create:true,mode:5,name:'Daisy',stage:1}));
  let joined=false;
  players[0].on('room',r=>{
   if(!joined){joined=true;players.slice(1).forEach((s,i)=>s.emit('join',{name:'Friend'+i,code:r.code}))}
   if(!playing&&r.players.length===3){
    playing=true;players.forEach(p=>p.emit('ready'));
   }
   if(r.players.length===3&&r.players.every(p=>p.ready))players[0].emit('start');
  });
  players[0].on('result',resolve);
  players[0].on('state',v=>{
   if(v.flag.value>=.5&&v.flag.value<1&&v.players.some(p=>distance(p,v.flag)<=4&&p.shield>0))midpointShield=true;
   for(const [i,s] of players.entries()){
    const p=v.players.find(t=>t.id===s.id);
    if(!p?.hp)continue;
    const down=v.players.find(t=>!t.hp);
    waves.add(v.wave);
    const enemies=v.bots.filter(t=>t.hp).sort((a,b)=>distance(a,p)-distance(b,p));
    const target=enemies.find(t=>nav.clear(p,t,.01))||enemies[0];
    const goal=down||(v.flag.value===1&&target?target:v.flag);
    const step=distance(goal,p)>1.6?nav.steer(p,goal,.38):{x:0,z:0};
    const yaw=target?Math.atan2(target.x-p.x,p.z-target.z):0;
    const fire=!!target&&v.time>=last[i];
    if(fire)last[i]=v.time+.18;
    s.emit('move',{life:p.life,x:p.x+step.x*.29,z:p.z+step.z*.29,y:0,slot:0,yaw,pitch:0,fire,guard:p.hp<80,beacon:p.energy>=100&&distance(p,v.flag)<3,moo:!!target&&distance(p,target)<5});
   }
  });
 });
 console.log(result.label,'flags',waves.size,'bonus',result.players.map(p=>p.bonus));
 assert.ok(midpointShield);
 assert.equal(waves.size,3);
 assert.equal(result.winners.length,3);
 assert.ok(result.players.every(p=>p.bonus===45));
}finally{clearTimeout(timeout);players.forEach(p=>p.disconnect())}
