import {projectGate} from './motion.js';
import * as T from 'three';
const up=new T.Vector3(0,1,0);
function portal(){
 const geo=new T.PlaneGeometry(2.25,2.91);
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{time:{value:0},tint:{value:new T.Color()},linked:{value:0},sealed:{value:0},viewMap:{value:null},size:{value:new T.Vector2()},live:{value:0}},
  vertexShader:`varying vec2 v;
  void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v; uniform vec3 tint; uniform float time,linked,live,sealed; uniform sampler2D viewMap; uniform vec2 size;
  void main(){
   float r=length(v);if(r>1.)discard;
   float a=atan(v.y,v.x+0.0001);
   float wave=.5+.5*sin(5.*a-6.*time+14.*r);
   float edge=1.-smoothstep(.02,.055,abs(r-.867));
   float trail=pow(wave,6.)*smoothstep(.48,.86,r);
   float spark=step(.77,r)*step(.81,fract(a*3.82-time*.38));
   vec3 c=mix(vec3(.012,.016,.085),tint,r*r*.5+wave*.07+trail*.6);
   c=mix(c,tint,edge)+vec3(.86*edge+spark*.42);
   if(sealed>.5 && r<.8){
    // Opaque interference across a hostile aperture, from either side.
    float stripes=step(.83,fract((v.x+v.y)*5.-time*.5));
    c+=tint*.08*stripes;
   }
   if(live>.5 && r<.87){
    vec3 viewColor=texture2D(viewMap,gl_FragCoord.xy/size).rgb;
    c=mix(viewColor,c,smoothstep(.74,.87,r));
   }
   gl_FragColor=vec4(c,(1.-smoothstep(.91,1.,r))*max(max(sealed,live),max(edge,.28+linked*.52+trail)));
   #include <colorspace_fragment>
  }`
 });
 return new T.Mesh(geo,mat);
}
function line(){
 const m=new T.Mesh(new T.CylinderGeometry(.035,.014,1,6),new T.MeshBasicMaterial({color:0x60fcff}));
 const hook=new T.Mesh(new T.OctahedronGeometry(.23),new T.MeshBasicMaterial({color:0xffc048}));
 return {m,hook};
}
// Allocate once per simultaneous effect and reuse across matches on this map.
export class MotionView{
 constructor(scene){this.scene=scene;this.rings=[];this.lines=[];this.views=[]}
 dispose(){for(const target of this.views)target.dispose()}
 // Only render the two closest visible windows. Hide every aperture during
 // the offscreen passes so a pair can never recurse or sample itself.
 windows(game,n){
  if(!n)return;
  const {cam,renderer,sky}=game;
  const candidates=[];
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  for(let j=0;j<n;j++){
   const m=this.rings[j],{g,out}=m.userData;
   m.material.uniforms.live.value=0;
   if(!out||!frustum.intersectsObject(m))continue;
   if((cam.position.x-g.x)*g.nx+(cam.position.z-g.z)*g.nz<=0)continue;
   m.userData.distance=m.position.distanceTo(cam.position);
   candidates.push(m);
  }
  if(!candidates.length)return;
  candidates.sort((a,b)=>a.userData.distance-b.userData.distance);
  const clip=renderer.clippingPlanes,shadows=renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate=false;
  for(const m of this.rings)m.visible=false;
  try{
   for(const [i,m] of candidates.slice(0,2).entries()){
    const target=this.views[i]??=new T.WebGLRenderTarget(game.soft?320:640,game.soft?200:400);
    const {g,out}=m.userData,view=cam.clone(),eye=projectGate(cam.position,g,out);
    view.position.copy(eye);view.rotation.y-=eye.turn;
    sky.position.copy(eye);
    renderer.clippingPlanes=[new T.Plane(new T.Vector3(out.nx,0,out.nz),-out.x*out.nx-out.z*out.nz-.001)];
    renderer.setRenderTarget(target);renderer.clear();renderer.render(this.scene,view);
    const u=m.material.uniforms;
    u.live.value=1;u.viewMap.value=target.texture;renderer.getDrawingBufferSize(u.size.value);
   }
  }finally{
   sky.position.copy(cam.position);
   renderer.clippingPlanes=clip;renderer.shadowMap.autoUpdate=shadows;
   renderer.setRenderTarget(null);
   for(let j=0;j<n;j++)this.rings[j].visible=true;
  }
 }
 update(game){
  const {hero:p,time,cam}=game;
  let n=0,k=0;
  for(const q of [p,...(game.others||[])]){
   if(!q.hp)continue;
   for(const [i,g] of q.gates.entries()){
    if(!this.rings[n])this.scene.add(this.rings[n]=portal());
    const m=this.rings[n++],u=m.material.uniforms;
    // Never schedule a rival's exit camera. Clear pooled textures even when
    // the former owner was friendly and the new gate occupies the same slot.
    const friendly=q===p||(game.sharedVision&&game.team!=null&&game.team===q.team);
    u.sealed.value=friendly?0:1;u.viewMap.value=null;
    m.userData.g=g;m.userData.out=friendly?q.gates[1-i]:null;
    m.visible=true;m.position.set(g.x,g.y+1.27,g.z);m.rotation.y=Math.atan2(g.nx,g.nz);
    u.time.value=time;u.tint.value.setHex(i?0xff7726:0x13bfff);u.linked.value=+(q.gates.length===2);
   }
   if(!q.hook)continue;
   if(!this.lines[k]){
    const pair=this.lines[k]=line();this.scene.add(pair.m,pair.hook);
   }
   const {m,hook}=this.lines[k++];
   m.visible=hook.visible=true;
   const from=q===p?new T.Vector3(-.29,-.21,-.48).applyQuaternion(cam.quaternion).add(cam.position):new T.Vector3(q.x,q.y+1.35,q.z);
   hook.position.copy(q.hook);hook.rotation.y=time*6;
   const delta=hook.position.clone().sub(from);
   m.position.copy(from).addScaledVector(delta,.5);m.scale.y=delta.length();
   m.quaternion.setFromUnitVectors(up,delta.normalize());
  }
  this.windows(game,n);
  for(;n<this.rings.length;n++)this.rings[n].visible=false;
  for(;k<this.lines.length;k++)this.lines[k].m.visible=this.lines[k].hook.visible=false;
 }
}
