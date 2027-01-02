import {breakRally} from './bounty.js';
import * as T from 'three';
import {model} from './arsenal.js';

// Shared rules for solo and the room server. The caster pays once per placement.
export function plant(owner,level=0){
 return {x:owner.x,z:owner.z,left:8,next:0,pulses:0,level};
}
export function pulse(field,dt,players,enemies,nav,damage){
 field.next-=dt;
 if(field.next<=0&&field.left>0&&field.pulses<8){
  field.pulses++;
  field.next+=1;
  const within=e=>e.hp>0&&Math.hypot(e.x-field.x,e.z-field.z)<=6&&nav.clear(field,e,.01);
  for(const p of players)if(within(p))p.hp=Math.min(100,p.hp+5+field.level);
  for(const e of enemies)if(within(e))damage(e,24+field.level*6);
 }
 field.left=Math.max(0,field.left-dt);
}
export function primed(field){
 return field?.left>0&&field.pulses>=3;
}
export function reviveProgress(patient,allies,fields,nav,dt){
 if(!allies.some(p=>p.hp>0&&Math.hypot(p.x-patient.x,p.z-patient.z)<3&&nav.clear(p,patient,.01)))return 0;
 const boosted=fields.some(f=>primed(f)&&Math.hypot(f.x-patient.x,f.z-patient.z)<=6&&nav.clear(f,patient,.01));
 return patient.revive+dt*(boosted?2:1);
}
export function discharge(field,players,enemies,nav,damage,time){
 if(!primed(field))return false;
 field.left=0;
 const reaches=t=>t.hp>0&&Math.hypot(t.x-field.x,t.z-field.z)<=9&&nav.clear(field,t,.01);
 for(const p of players)if(reaches(p))p.hp=Math.min(100,p.hp+18+3*field.level);
 for(const enemy of enemies)if(reaches(enemy)){
  damage(enemy,60+12*field.level);
  if(enemy.hp>0&&breakRally(enemy,time))field.interrupted=true;
 }
 return true;
}
export function burstCovers(field,shot,nav){
 return Math.hypot(shot.x-field.x,shot.z-field.z)<=9&&nav.clear(field,shot,.01);
}
export class BeaconView{
 constructor(scene){
  const root=this.root=new T.Group();
  const tower=this.tower=model(b=>{
   b(0,.12,0,.95,.24,.95,0x24274a);
   b(0,.27,0,.78,.12,.78,0xffb528);
   b(0,.57,0,.35,.6,.35,0x4067ac);
   b(0,.96,0,.71,.29,.71,0x72ffe1);
   b(0,1.17,0,.58,.14,.58,0x23254a);
   for(let i=0;i<4;i++){
    const x=Math.sin(i*Math.PI/2),z=Math.cos(i*Math.PI/2);
    b(x*4.9,.055,z*4.9,.9,.08,.26,0x77ffb5);
    b(x*4.9,.055,z*4.9,.26,.08,.9,0x77ffb5);
   }
  });
  const ring=this.ring=new T.Mesh(new T.RingGeometry(5.84,6,48),new T.MeshBasicMaterial({color:0x62ffe3,transparent:true,side:T.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.07;
  const wave=this.wave=ring.clone();wave.material=ring.material.clone();wave.material.color.setHex(0xffe750);
  root.add(tower,ring,wave);scene.add(root);root.visible=false;
 }
 show(f){
  this.root.visible=!!f?.left;
  if(!this.root.visible)return;
  this.root.position.set(f.x,0,f.z);
  this.ring.material.color.setHex(primed(f)?0xffcd54:0x62ffe3);
  this.ring.scale.setScalar(primed(f)?1.5:1);
  this.wave.scale.setScalar(1-Math.max(0,f.next));
  this.ring.material.opacity=Math.min(1,f.left)*(.7+.25*Math.sin(f.left*6));
  this.tower.material.emissive.setRGB(.03,.21*f.next,.13*f.next);
 }
 dispose(){
  this.root.removeFromParent();
  for(const m of this.root.children){m.material.dispose();m.geometry.dispose()}
 }
}

export function harvestVolley(player,count){
 const gain=Math.min(100-player.energy,8*Math.min(count,3));
 player.energy+=gain;
 return gain;
}

export function dressWound(medic,farmers,nav,time){
 if(!medic.bandages||medic.hp<=0||time<medic.nextDressing)return;
 medic.nextDressing=time+.4;
 let patient;
 for(const farmer of farmers){
  if(farmer===medic||farmer.hp<=0||farmer.hp>=farmer.maxHp)continue;
  if(Math.hypot(farmer.x-medic.x,farmer.z-medic.z)>8||!nav.clear(medic,farmer,.01))continue;
  if(!patient||farmer.hp/farmer.maxHp<patient.hp/patient.maxHp)patient=farmer;
 }
 if(patient){
  patient.hp=Math.min(patient.maxHp,patient.hp+24);
  medic.bandages--;medic.nextDressing=time+4;
 }
 return patient;
}

function useDressings(player,pack){
 const spent=Math.min(pack.bandages,Math.ceil((100-player.hp)/12));
 pack.bandages-=spent;
 player.hp=Math.min(100,player.hp+12*spent);
}
export function takeDressings(player,pack){
 if(player.hp<=0||player.hp>=100||player.y>=1.4||Math.hypot(player.x-pack.x,player.z-pack.z)>=1.42)return false;
 useDressings(player,pack);
 return true;
}

// A single call spends at most one pack, even when several overlap.
function nearestPack(player,packs,nav){
 let nearest,range=10;
 for(const pack of packs){
  if(!pack.bandages||pack.life<=0)continue;
  const d=Math.hypot(player.x-pack.x,player.z-pack.z,player.y||0);
  if(d>range||!nav.clear(player,pack,.01))continue;
  nearest=pack;range=d;
 }
 return nearest;
}
export function restockFlag(player,site,packs,nav){
 if(player.hp!==100||site?.value!==1||site.aid>=5||Math.hypot(player.x-site.x,player.z-site.z)>4)return;
 const pack=nearestPack(player,packs,nav);
 if(pack){pack.bandages--;site.aid++}
 return pack;
}
export function callDressings(player,packs,nav){
 if(player.hp<=0||player.hp>=100)return;
 const nearest=nearestPack(player,packs,nav);
 if(nearest)useDressings(player,nearest);
 return nearest;
}
export function spillDressings(medic,count){
 const bandages=Math.min(medic.bandages||0,count);
 if(!bandages)return;
 medic.bandages-=bandages;
 return {x:medic.x,z:medic.z,bandages};
}
