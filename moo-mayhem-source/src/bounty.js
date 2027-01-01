import {backups} from './duel.js';

// Overlapping feats can be earned on the same knockout.
export const feats=[
 {name:'Sidekick',goal:'Secondary KOs',test:(p,t,slot)=>backups.includes(slot)},
 {name:'Longshot',goal:'KOs from 14 m+',test:(p,t)=>Math.hypot(p.x-t.x,p.z-t.z)>=14},
 {name:'Barnstormer',goal:'KOs within 5 m',test:(p,t)=>Math.hypot(p.x-t.x,p.z-t.z)<=5},
 {name:'Sky High',goal:'KOs from 3 m above',test:(p,t)=>p.y-(t.y||0)>=3}
];
export function bounty(stage){
 const region=Math.floor((stage-1)/4);
 return {...feats[(stage-1+region)%4],need:3+region,reward:20+region*5,count:0};
}
export const supplies=[[4,'Full fuel'],[8,'Reload both guns'],[16,'Ability ready'],[24,'Heal 15 HP']];
export function supplyHint(n){
 const next=supplies.find(([goal])=>n<goal);
 return next?n+'/'+next[0]+' • '+next[1]+' each wave':'24/24 • All supplies earned';
}
export function medals(p,t,head=false,targetSpeed=0,portal=false,shooterSpeed=0){
 const names=[];
 for(const [i,f] of feats.entries()){
  if(!(p.medals&(1<<i))&&f.test(p,t,p.slot)){
   p.medals|=1<<i;
   p.medalXP+=10;
   names.push(f.name);
  }
 }
 if(head&&!(p.medals&16)){
  p.medals|=16;p.medalXP+=10;names.push('Sharpshooter');
 }
 if(targetSpeed>=24&&!(p.medals&32)){
  p.medals|=32;p.medalXP+=10;names.push('Pacesetter');
 }
 if(portal&&!(p.medals&64)){
  p.medals|=64;p.medalXP+=10;names.push('Through the Gate');
 }
 if(shooterSpeed>=24&&!(p.medals&256)){
  p.medals|=256;p.medalXP+=10;names.push('Run and Gun');
 }
 return names.length?{label:names.join(' + '),xp:names.length*10}:null;
}

// Marks live on enemy instances and disappear with the encounter.
const crossfeedMarks=new WeakMap();
export function crossfeed(target,slot,time){
 const secondary=backups.includes(slot);
 const mark=crossfeedMarks.get(target);
 if(mark&&time<mark.ready)return false;
 if(mark&&time<=mark.expires&&mark.secondary!==secondary){
  crossfeedMarks.set(target,{ready:time+4,expires:-1});
  return true;
 }
 crossfeedMarks.set(target,{secondary,expires:time+3,ready:time});
 return false;
}

// Both simulations use encounter time, so pausing solo freezes the rally clock.
export function rallyPaused(boss,time){
 if(boss.type!=='boss'||boss.hp<=0)return false;
 if(!boss.rallied&&boss.hp<=boss.maxHp/2){
  boss.rallied=true;boss.rallyEnd=time+3;
  crossfeedMarks.delete(boss);
 }
 if(boss.rallyEnd&&time>=boss.rallyEnd){
  boss.rallyEnd=0;
  boss.hp=Math.min(boss.maxHp,boss.hp+Math.ceil(boss.maxHp*.08));
 }
 return boss.rallyEnd>time||boss.staggerEnd>time;
}
export function breakRally(boss,time){
 if(boss.type!=='boss'||!(boss.rallyEnd>time))return false;
 boss.rallyEnd=0;boss.staggerEnd=time+1.5;
 return true;
}

export function cleanReward(streak){
 return 3*Math.min(3,streak);
}

export function lifeline(player,slot){
 if(player.lifelineUsed||player.hp<=0||player.hp>30||!backups.includes(slot))return false;
 player.lifelineUsed=true;
 player.hp+=20;
 return true;
}

export function claimOpening(boss,time){
 if(boss.type!=='boss'||!(boss.staggerEnd>time)||boss.openingClaimed)return false;
 boss.openingClaimed=true;
 return true;
}
