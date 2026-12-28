import {Vector3,CanvasTexture,Sprite,SpriteMaterial,SRGBColorSpace} from 'three';
import {cow} from './cow.js';
import {model} from './arsenal.js';
import {SpeedTrail} from './speedTrail.js';
import {duelHit,maxRange} from './duel.js';
import {gateRay} from './motion.js';

function speedLabel(speed,color){
 const canvas=document.createElement('canvas');
 canvas.width=256;canvas.height=64;
 const g=canvas.getContext('2d');
 g.fillStyle='#11182d';g.fillRect(0,0,256,64);
 g.fillStyle='#'+color.toString(16).padStart(6,'0');
 g.fillRect(0,0,8,64);g.font='bold 44px monospace';g.textAlign='center';
 g.fillText(speed+' m/s',130,47);
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;
 const marker=new Sprite(new SpriteMaterial({map,depthWrite:false}));
 marker.scale.set(2.1,.525,1);marker.position.y=3.15;
 return marker;
}

export class Range {
 constructor(scene,timed=false,dev=false){
  this.recordKey='moo.milkrun.'+(dev?'dev':'normal');
  this.best=0;
  if(timed)try{
   const saved=Number(localStorage.getItem(this.recordKey));
   if(Number.isFinite(saved)&&saved>0)this.best=saved;
  }catch{}
  this.timed=timed;this.remaining=45;this.started=false;this.points=0;
  this.name='Shooting range';
  this.shots=this.hits=this.heads=this.kos=0;
  this.targets=[7,22,42,52].map((speed,i)=>{
   const z=10-i*9,color=[0x80ff96,0x55ddff,0xff8351,0xff60c8][i];
   const {root}=cow([2,3,4,1][i],false,(i+1)%4);
   const bar=model(b=>b(0,2.65,0,1.5,.11,.12,color));
   root.add(bar);
   if(typeof document!=='undefined')root.add(speedLabel(speed,color));
   const lane=model(b=>{
    for(const s of [-1,1]){
     b(0,.035,z+s*.93,38,.05,.09,color);
     b(19*s,1,z,.21,2,.21,color);
     for(let n=0;n<=i;n++)b(19*s,2.2+n*.4,z,.72,.23,.4,color);
    }
    for(let x=-18;x<=18;x+=3)b(x,.04,z,.12,.05,.54,color);
   });
   scene.add(root,lane);
   return {root,bar,speed,z,x:[0,-9,13,-16][i],y:0,dir:i===1?-1:1,hp:100,wait:0,trail:new SpeedTrail(scene,color)};
  });
  this.step(0);
 }
 get bountyLane(){return Math.floor((45-this.remaining)/10)%4}
 update(game,dt){
  if(this.timed&&this.started){
   if(!this.remaining)return;
   this.remaining=Math.max(0,this.remaining-dt);
   if(!this.remaining){
    const record=this.points>this.best;
    if(record){
     this.best=this.points;
     try{localStorage.setItem(this.recordKey,String(this.best))}catch{}
    }
    game.ui.announce((record?'New best! ':'Time! ')+this.points+' points',4);return;
   }
  }
  this.step(dt);
 }
 step(dt){
  for(const t of this.targets){
   if(this.timed)t.bar.material.emissive.setHex(t===this.targets[this.bountyLane]?0xffbf35:0);
   t.x+=t.dir*t.speed*dt;
   if(Math.abs(t.x)>18){t.x=Math.sign(t.x)*36-t.x;t.dir*=-1}
   if(!t.hp&&(t.wait-=dt)<=0)t.hp=100;
   t.root.visible=t.hp>0;t.root.position.copy(t);t.bar.scale.x=t.hp/100;
   t.trail.update(t,dt,t.root.visible);
  }
 }
 fire(a,gun){
  if(this.timed&&!this.remaining)return;
  this.started=true;
  const p=a.hero,slot=p.slot,slope=Math.tan(p.pitch);
  const limit=maxRange(slot,false)/Math.hypot(1,slope),struck=new Set();
  let head=false;
  this.shots++;
  const segment=(o,travel,allow)=>{
   const origin=new Vector3(o.x,o.y+1.72,o.z);
   const dir=new Vector3(Math.sin(o.yaw),slope,-Math.cos(o.yaw));
   const gate=allow&&gateRay([p],origin,dir,limit-travel);
   let length=gate?gate.d:limit-travel,stop=false;
   const depth=t=>(t.x-o.x)*dir.x+(t.z-o.z)*dir.z;
   for(const t of [...this.targets].sort((x,y)=>depth(x)-depth(y))){
    if(!t.hp||struck.has(t)||depth(t)>length)continue;
    const result=duelHit(slot,o,t,a.nav.boxes,travel,false);
    if(!result)continue;
    if(this.timed)this.points+=Math.min(result.amount,t.hp)+(result.head?20:0)+(result.amount>=t.hp?t.speed:0);
    if(this.timed&&result.amount>=t.hp){
     if(t===this.targets[this.bountyLane])this.points+=60;
     if(travel>0)this.points+=40;
    }
    struck.add(t);head||=result.head;
    t.hp=Math.max(0,t.hp-result.amount);t.bar.scale.x=t.hp/100;
    a.ui.points(t.x,t.z,result.amount,a.cam);
    a.fx.burst(t.x,result.head?1.85:1,t.z,gun.color,8,3);
    if(!t.hp){
     t.wait=.85;this.kos++;a.fx.knockout(t.x,1,t.z,result.head);
    }
    if(slot!==3){length=depth(t);stop=true;break}
   }
   const end=origin.clone().addScaledVector(dir,length);
   if(!travel)origin.y-=.21;
   a.fx.trail(origin,end,gun.color,true);
   if(gate&&!stop)segment({...gate.exit,y:gate.exit.y-1.72,yaw:p.yaw+gate.turn},gate.d,false);
  };
  segment(p,0,slot!==10);
  if(struck.size){
   this.hits++;if(head)this.heads++;
   a.hit=.15;a.hitHead=head;a.hitKill=[...struck].some(t=>!t.hp);
   a.sound.play(a.hitKill?'pop':'hit');
  }
 }
}
