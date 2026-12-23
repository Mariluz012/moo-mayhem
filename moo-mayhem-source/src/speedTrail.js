import {Mesh,BoxGeometry,MeshBasicMaterial,Vector3} from 'three';
// Short, depth-tested wake. No abandoned particles when a player cloaks.
export class SpeedTrail{
 constructor(scene,color){
  this.tail=new Mesh(new BoxGeometry(1,1,1),new MeshBasicMaterial({color,transparent:true,depthWrite:false}));
  this.tail.visible=false;
  this.last=new Vector3();
  scene.add(this.tail);
 }
 update(p,dt,visible=true){
  const t=this.tail,d=this.last.distanceTo(p);
  t.visible=!!(visible&&this.ready&&p.speed>12&&d>.001&&d<Math.max(4,dt*65));
  if(t.visible){
   const strength=Math.min(1,(p.speed-12)/30);
   const len=Math.min(d*0.14/Math.max(dt,.01),1+strength*4);
   t.position.copy(p);t.lookAt(this.last);t.translateZ(.32+len/2);t.position.y+=.93;
   t.scale.set(.16,.13+strength*.14,len);
   t.material.opacity=.32+strength*.42;
  }
  this.last.copy(p);this.ready=visible;
 }
 dispose(){this.tail.removeFromParent();this.tail.geometry.dispose();this.tail.material.dispose()}
}
