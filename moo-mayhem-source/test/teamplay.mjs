import {io} from 'socket.io-client';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:'+(process.env.PORT||3000);
const players=[io(url),io(url),io(url)];
let reviving=false,revived=false,downs=0,playing=false;
const last=[0,0,0];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const timeout=setTimeout(()=>{throw Error('Campaign timed out')},125000);
try{
 const result=await new Promise(resolve=>{
  players[0].on('connect',()=>players[0].emit('join',{create:true,mode:0,name:'Daisy',stage:1}));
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
   for(const [i,s] of players.entries()){
    const p=v.players.find(t=>t.id===s.id);
    if(!p?.hp)continue;
    const down=v.players.find(t=>!t.hp);
    if(down){reviving=true;downs++}
    else if(reviving)revived=true;
    const target=[...v.bots].sort((a,b)=>distance(a,p)-distance(b,p))[0];
    if(!target)continue;
    const d=distance(target,p);
    const goal=down||target;
    const move=distance(goal,p)>2.3&&!!down;
    const yaw=Math.atan2(target.x-p.x,p.z-target.z);
    const dx=move?(goal.x-p.x)/distance(p,goal)*.27:0;
    const dz=move?(goal.z-p.z)/distance(p,goal)*.27:0;
    const fire=v.time>=last[i]&&reviving;
    if(fire)last[i]=v.time+.18;
    s.emit('move',{life:p.life,x:p.x+dx,z:p.z+dz,y:0,slot:0,yaw,pitch:0,fire,guard:!!down,moo:d<5&&reviving});
   }
  });
 });
 console.log(result.label,'revive',revived,'bonus',result.players.map(p=>p.bonus));
 assert.ok(revived);
 assert.equal(result.winners.length,3);
 assert.ok(result.players.every(p=>p.bonus===15));
}finally{clearTimeout(timeout);players.forEach(p=>p.disconnect())}
