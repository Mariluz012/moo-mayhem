import * as T from 'three';
import {model} from './arsenal.js';

const cube=new T.BoxGeometry(1,1,1);
const flat=new T.MeshBasicMaterial();
const blob=new T.Mesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({transparent:true,opacity:.27,color:0x3e251a,depthWrite:false}));
blob.rotation.x=-Math.PI/2;
blob.position.y=.018;
const tomato=model(b=>{
  b(0,0,0,.45,.4,.44,0xf1381c);
  b(.04,.22,.01,.27,.09,.27,0x528c1d);
  b(-.1,.06,.224,.09,.08,.015,0xffad69);
});
const apple=model(b=>{
  b(0,0,0,.56,.54,.54,0xff3127);
  b(0,.297,0,.062,.19,.073,0x7e3a25);
  b(.114,.34,0,.21,.084,.12,0x95ef1f);
  for(const s of [-1,1]){
    b(0,0,s*.28,.33,.103,.024,0xffffff);
    b(0,0,s*.28,.104,.34,.024,0xffffff);
  }
});
const satchel=model(b=>{
 b(0,0,0,.84,.56,.44,0x83da49);
 b(0,.32,0,.36,.12,.14,0x365741);
 for(const s of [-1,1]){
  b(0,0,s*.23,.36,.1,.03,0xfff4bd);
  b(0,0,s*.23,.11,.34,.03,0xfff4bd);
 }
});
export function dropModel(food) {return (food==='satchel'?satchel:food?apple:tomato).clone()}
export function shadow(size){
  const m=blob.clone();
  m.scale.set(size,size*.78,1);
  return m;
}

export class Effects {
  constructor(scene){
    this.pool=new T.InstancedMesh(cube,flat,440);
    this.pool.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.pool.frustumCulled=false;
    this.temp=new T.Object3D();
    this.color=new T.Color();
    this.ring=new T.Mesh(new T.RingGeometry(.946,1,48),new T.MeshBasicMaterial({
      color:0xffefb1,side:T.DoubleSide,transparent:true,depthWrite:false
    }));
    this.ring.rotation.x=Math.PI/2;
    scene.add(this.pool,this.ring);
    this.splashes=Array.from({length:2},()=>{
      const mesh=new T.Mesh(new T.SphereGeometry(1,14,8),new T.MeshBasicMaterial({
        color:0xffc122,transparent:true,depthWrite:false,wireframe:true
      }));
      scene.add(mesh);
      return mesh;
    });
    this.rings=Array.from({length:5},()=>{
      const ring=new T.Mesh(new T.RingGeometry(.90,1,12),new T.MeshBasicMaterial({
        transparent:true,side:T.DoubleSide,depthWrite:false
      }));
      ring.rotation.x=-Math.PI/2;scene.add(ring);
      return ring;
    });
    this.reset();
  }
  reset(){
    this.bits=[];
    this.traces=[];
    this.pool.count=0;
    this.ring.visible=false;
    this.ripple=0;
    this.rings.forEach(m=>m.visible=false);
    this.splashes.forEach(mesh=>mesh.visible=false);
  }
  splash(center,radius,color){
    const mesh=this.splashes.find(m=>!m.visible)||this.splashes[0];
    mesh.material.color.setHex(color);
    mesh.userData.radius=radius;
    mesh.visible=true;
    mesh.position.copy(center);
    mesh.userData.age=0;
    this.burst(center.x,center.y,center.z,color,28,5);
  }
  lightning(from,end){
    const count=Math.min(28,Math.ceil(from.distanceTo(end)*1.8));
    let prev=from;
    for(let i=1;i<=count;i++){
      const node=from.clone().lerp(end,i/count);
      if(i<count)node.add(new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(.48));
      this.trail(prev,node,0xffdaff,false);
      prev=node;
    }
  }
  wave(p){
    this.ring.position.set(p.x,.09,p.z);
    this.ripple=.46;
    this.burst(p.x,p.y+.65,p.z,0xffd222,30,8);
  }
  knockout(x,y,z,head=false){
    const color=head?0xffdc42:0x60ffef;
    const ring=this.rings.find(m=>!m.visible)||this.rings.reduce((a,b)=>a.userData.age>b.userData.age?a:b);
    ring.visible=true;ring.position.set(x,y-.5,z);ring.userData.age=0;
    ring.material.color.setHex(color);
    this.burst(x,y,z,color,20,4.6);
    this.burst(x,y,z,head?0xff793f:0x9678ff,12,3.4);
  }
  burst(x,y,z,color,count=10,strength=3.8){
    for(let i=0;i<count;i++){
      const vx=(2*Math.random()-1)*strength, vy=Math.random()*strength*1.9, vz=(2*Math.random()-1)*strength;
      this.bits.push({x,y,z,vx,vy,vz,life:.23+Math.random()*.31,
        color:i%4?color:0xffffff,size:.04+Math.random()*strength*.036});
    }
    if(this.bits.length>355) this.bits.splice(0,this.bits.length-355);
  }
  trail(from,to,color,wide=false){
    const length=from.distanceTo(to);
    this.traces.push({from,to,length,color,wide,life:.093});
  }
  update(dt){
    for(const ring of this.rings)if(ring.visible){
      const t=Math.min(1,(ring.userData.age+=dt)/.52);
      ring.visible=t<1;ring.scale.setScalar(.32+2.4*(1-(1-t)**3));
      ring.material.opacity=(1-t)**1.5;
      ring.position.y+=dt*2.4;ring.rotation.z+=dt*3;
    }
    for(const mesh of this.splashes)if(mesh.visible){
      const t=(mesh.userData.age+=dt)/.34;
      mesh.visible=t<1;
      mesh.scale.setScalar(mesh.userData.radius*(1-(1-t)**3));
      mesh.material.opacity=.54*(1-t);
    }
    let count=0;
    const m=this.temp, pool=this.pool;
    const emit=color=>{
      if(count>=pool.instanceMatrix.count)return;
      m.updateMatrix();
      pool.setMatrixAt(count,m.matrix);
      pool.setColorAt(count++,this.color.setHex(color));
    };
    for(let i=this.bits.length-1;i>=0;i--){
      const b=this.bits[i];
      b.life-=dt;
      if(b.life<=0){this.bits.splice(i,1);continue}
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy-=17*dt;b.z+=b.vz*dt;
      if(b.y<.048){b.y=.048;b.vy=Math.abs(b.vy)*.36}
      m.position.set(b.x,b.y,b.z);
      m.rotation.set(b.life*b.vx,b.life*b.vz,b.life*7);
      m.scale.setScalar(b.size*Math.min(1,b.life*5));
      emit(b.color);
    }
    for(let i=this.traces.length-1;i>=0;i--){
      const t=this.traces[i];
      if(t.life<=0){this.traces.splice(i,1);continue}
      const a=t.life/.093,w=(t.wide?.047:.028)*a;
      m.position.lerpVectors(t.from,t.to,1-a*.5);
      m.lookAt(t.to);
      m.scale.set(w,w,t.length*a);
      emit(t.color);
      t.life-=dt;
    }
    pool.count=count;
    pool.instanceMatrix.needsUpdate=true;
    if(pool.instanceColor) pool.instanceColor.needsUpdate=true;
    this.ripple=Math.max(0,this.ripple-dt);
    this.ring.visible=this.ripple>0;
    this.ring.scale.setScalar(9.4*(1-this.ripple/.46));
    this.ring.material.opacity=this.ripple*2;
  }
}
