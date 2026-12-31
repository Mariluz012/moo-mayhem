import * as T from 'three';
import {model} from './arsenal.js';

export class Flag{
 constructor(scene){
  const root=this.root=new T.Group();
  root.add(model(b=>{
   b(0,.18,0,.8,.36,.8,0x333b60);
   b(0,2.9,0,.12,5.8,.12,0xffedc2);
   b(0,5.85,0,.3,.3,.3,0xffd74e);
  }));
  this.banner=model(b=>{
   b(1,0,0,2,1.28,.14,0xb04eff);
   b(2.19,-.23,0,.38,.82,.13,0x7743e6);
   b(1,0,0,.83,.28,.19,0xffffff);
   b(1,0,0,.28,.81,.19,0xffffff);
  });
  this.circle=new T.Mesh(new T.RingGeometry(3.78,4,40),new T.MeshBasicMaterial({side:T.DoubleSide}));
  this.circle.rotation.x=-Math.PI/2;this.circle.position.y=.09;
  root.add(this.circle,this.banner);scene.add(root);
 }
 update(site,time,p){
  this.root.position.set(site.x,0,site.z);
  this.circle.material.color.setHex(site.raidTime>0?0xffac32:site.contested?0xff4c35:site.value===1?0x65ff8e:site.value>=.5?0x69dcff:0xce78ff);
  this.banner.position.y=1.6+site.value*3.45;
  this.banner.rotation.y=-p.yaw+Math.sin(time*5)*.15;
 }
 dispose(){
  this.root.removeFromParent();
  this.root.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});
 }
}
export function flagHint(f,p){
 if(f.raidTime>0)return 'Medic raiding • '+Math.ceil(3-f.raidTime)+'s • Return to flag';
 if(f.approaching)return 'Medic approaching • Defend the infirmary';
 if(f.value===1)return f.aid?(f.contested?'Infirmary contested':'Infirmary • '+f.aid+' pulses • '+Math.ceil(Math.hypot(f.x-p.x,f.z-p.z))+' m'):'Flag secured • Finish the wave';
 const d=Math.hypot(f.x-p.x,f.z-p.z);
 if(d<=4)return f.contested?'Contested • Clear the circle':f.boost>0?'Double capture • '+f.boost.toFixed(1)+'s':f.value<.5?'Raising flag • Shield at 50%':'Raising flag • Shield at 100%';
 const a=Math.atan2(f.x-p.x,p.z-f.z)-p.yaw;
 return ['Ahead','Ahead right','Right','Behind right','Behind','Behind left','Left','Ahead left'][(Math.round(a*4/Math.PI)%8+8)%8]+' • '+Math.ceil(d)+' m';
}
