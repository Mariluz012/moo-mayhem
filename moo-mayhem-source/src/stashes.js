import * as T from 'three';
import {model} from './arsenal.js';

// The first bell teaches the hunt in view of spawn. The next two take
// Bessie into the opposite corner of the farm and back past the south fence.
function locations(stage,boxes){
  const obstacles=boxes.map(b=>b.min?b:new T.Box3(
    new T.Vector3(b.x-b.w/2,0,b.z-b.d/2),
    new T.Vector3(b.x+b.w/2,b.h,b.z+b.d/2)
  ));
  const origin=new T.Vector3(0,1.72,10), ray=new T.Ray(), hit=new T.Vector3();
  const p=new T.Vector3(), found=[];
  const sign=stage%2?1:-1;
  const goals=[
    [sign*(4+stage%4),1+stage%3],
    [-sign*(6+stage*7%12),-12-stage*3%7],
    [sign*(5+stage*3%13),13+stage*5%7]
  ];
  for(const [tx,tz] of goals){
    let best=Infinity, point;
    for(let x=-19;x<=19;x++)for(let z=-19;z<=19;z++){
      const cost=(x-tx)**2+(z-tz)**2;
      if(cost>=best || Math.hypot(x,z-10)<5)continue;
      p.set(x,0,z);
      if(obstacles.some(b=>b.distanceToPoint(p)<1.7))continue;
      if(found.some(q=>Math.hypot(q.x-x,q.z-z)<11))continue;
      if(!found.length){
        if(Math.abs(x)<3 || Math.abs(x)>(10-z)*.78)continue;
        p.y=1.1;
        ray.origin.copy(origin);
        ray.direction.subVectors(p,origin).normalize();
        if(obstacles.some(b=>ray.intersectBox(b,hit)&&hit.distanceTo(origin)<p.distanceTo(origin)))continue;
      }
      best=cost;
      point={x,z};
    }
    if(point)found.push(point);
  }
  return found;
}

function bellModel(){
  const gold=0xffba15, light=0xffe853, amber=0xd6650b, shadow=0x70300e;
  const mesh=model(b=>{
    // Copper clapper, flared gold lip, polished slopes, red leather loop.
    b(0,-.44,0,.17,.33,.17,shadow);
    b(0,-.55,0,.29,.21,.27,amber);
    b(0,-.275,0,1.08,.14,.83,amber);
    b(0,-.205,0,1.11,.085,.85,light);
    for(let i=0;i<4;i++)
      b(0,-.088+.133*i,0,.97-.095*i,.138,.76-.065*i,gold);
    b(0,.397,0,.58,.087,.46,light);
    for(const s of [-1,1]){
      b(.19*s,.54,0,.12,.25,.17,0xab3419);
      b(-.31*s,.04,.355*s,.09,.122,.035,0xfff7b0);
      b(-.22*s,.18,.318*s,.096,.124,.038,light);
      b(0,-.098,.386*s,.14,.13,.052,amber);
    }
    b(0,.7,0,.5,.11,.17,0xf94b31);
    b(0,.706,.01,.24,.13,.19,light);
  });
  mesh.material.emissive.setHex(0x542506);
  return mesh;
}

function batch(geometry,material,capacity){
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  return mesh;
}

export class Stashes {
  constructor(scene,stage,boxes){
    this.scene=scene;
    this.points=locations(stage,boxes);
    this.pose=new T.Object3D();
    const bell=bellModel();
    const flare=model(b=>{
      b(0,0,0,.07,.34,.07,0xffffff);
      b(0,0,0,.24,.081,.24,0xffed6f);
    });
    flare.material.dispose();
    this.bells=batch(bell.geometry,bell.material,3);
    this.stars=batch(flare.geometry,new T.MeshBasicMaterial({vertexColors:true}),12);
    this.halos=batch(new T.RingGeometry(.69,.8,12),new T.MeshBasicMaterial({
      color:0xffc429,side:T.DoubleSide,transparent:true,opacity:.9,depthWrite:false
    }),3);
    this.meshes=[this.bells,this.halos,this.stars];
    this.count=0;
    this.active=false;
  }
  reset(){
    this.clear();
    this.active=true;
    this.elapsed=0;
    for(const point of this.points)point.taken=false;
    this.scene.add(...this.meshes);
    this.update(0);
  }
  update(dt,p){
    if(!this.active||this.count===this.points.length)return 0;
    const t=this.elapsed+=dt,m=this.pose;
    const before=this.count;
    let live=0;
    const place=(mesh,n,x,y,z,s,pitch,yaw,roll)=>{
      m.position.set(x,y,z);
      m.rotation.set(pitch,yaw,roll);
      m.scale.setScalar(s);
      m.updateMatrix();
      mesh.setMatrixAt(n,m.matrix);
    };
    for(let i=0;i<this.points.length;i++){
      const q=this.points[i],{x,z}=q;
      if(q.taken)continue;
      if(p && Math.hypot(p.x-x,p.z-z)<1.35){
        q.taken=true;
        this.count++;
        continue;
      }
      const a=t+2.67*i,y=1.11+.12*Math.sin(a*2.7);
      place(this.bells,live,x,y,z,1,.07*Math.cos(a*1.8),a*1.27,.16*Math.sin(a*3.5));
      place(this.halos,live,x,.042,z,1+.08*Math.sin(a*2.7),-Math.PI/2,0,a*.71);
      for(let j=0;j<4;j++){
        const theta=a+j*Math.PI/2;
        const scale=.18+.82*Math.pow(Math.cos(2.07*a+j*1.2),4);
        place(this.stars,live*4+j,x+.73*Math.cos(theta),y+.31+.57*Math.sin(theta*3),z+.73*Math.sin(theta),scale,0,a,0);
      }
      live++;
    }
    this.bells.count=this.halos.count=live;
    this.stars.count=live*4;
    for(const m of this.meshes)m.instanceMatrix.needsUpdate=true;
    return this.count-before;
  }
  clear(){
    this.active=false;
    this.count=0;
    this.scene.remove(...this.meshes);
  }
  dispose(){
    this.clear();
    for(const mesh of this.meshes){
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
