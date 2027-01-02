import * as T from 'three';
// The same collision layout is used in solo training and competitive rooms.
export function circuit({obstacles,box,at,flush,shade}){
 const navy=0x24274d,metal=0x475790;
 function rail(x,z,w,d,h,accent){
  obstacles.push({x,z,w,d,h});shade(x,z,w,d,.36,.45);
  at(x,0,z,w>d?Math.PI*.5:0,()=>{
   const a=Math.min(w,d),b=Math.max(w,d);
   box(0,h*.5,0,a,h,b,navy);
   for(const s of [-1,1]){
    for(let j=0;j<b;j+=2){
     box(s*a/2,h*.51,j-b/2+1,.06,h*.75,1.92,metal);
     box(s*a/2,h*.6,j-b/2+1,.08,.11,1.47,accent);
    }
    box(0,h*.5,s*b/2,a*.87,h*.9,.1,metal);
    for(let i=0;i<3;i++){
     box(0,h*(.5+i*.1),s*b/2,a*(.68-i*.16),.13,.14,accent);
    }
   }
   for(const y of [.2,h-.2])box(0,y,0,a+.08,.19,b+.08,accent);
   for(let j=0;j<b;j+=2)box(0,h,j-b/2+1,a*.88,.02,1.9,metal);
  });
  flush('Circuit rail');
 }
 for(const s of [-1,1]){
  const c=s>0?0x5dffff:0xff8b43;
  rail(s*5,s*3,2,18,5.4,c);
  rail(s*14,-s*5,2,16,4.3,c);
  rail(s*10,s*15,8,2,2.7,c);
  rail(s*19,s*9,4,4,6.1,c);
  rail(-s*2,s*7,2,4,2.2,c);
 }
}
export const checks=[[0,4],[0,-15],[10,-11],[10,6],[5,10],[0,18]];
export class Course{
 constructor(scene,skill,dev,field){
  this.name=field?.name??'Rocket Ranch';
  this.route=field?.checkpoints??checks;
  this.roof=field?.blocks.find(b=>b.x===this.route[4][0]&&b.z===this.route[4][1])?.h??5.4;
  this.wide=!!field;
  this.key='moo.circuit.'+(dev?'dev.':'normal.')+skill+(field?'.'+field.id:'');
  this.best=0;this.index=0;this.start=null;this.laps=0;
  try{this.best=Number(localStorage.getItem(this.key))||0}catch{}
  this.flowBest=0;
  try{
   const best=Number(localStorage.getItem(this.key+'.flow'));
   if(Number.isFinite(best)&&best>0)this.flowBest=best;
  }catch{}
  this.splits=[];this.bestSplits=[];this.fastGates=0;this.fastChain=0;this.pace='';
  try{
   const times=JSON.parse(localStorage.getItem(this.key+'.splits'));
   if(Array.isArray(times)&&times.length===this.route.length&&times.at(-1)===this.best&&times.every(Number.isFinite))this.bestSplits=times;
  }catch{}
  const m=new T.MeshBasicMaterial({color:0x5effc1,side:T.DoubleSide});
  this.root=new T.Group();
  this.pad=new T.Mesh(new T.RingGeometry(1.7,1.95,24),m);
  this.pad.rotation.x=-Math.PI/2;
  this.arrow=new T.Mesh(new T.ConeGeometry(.5,.76,4),m);
  this.arrow.rotation.x=Math.PI;
  this.beam=new T.Mesh(new T.CylinderGeometry(1.85,1.85,4,24,1,true),new T.MeshBasicMaterial({color:0x3dffc5,transparent:true,opacity:.17,depthWrite:false}));
  this.beam.position.y=2;
  if(this.wide)this.root.scale.set(1.55,2.4,1.55);
  this.root.add(this.pad,this.arrow,this.beam);scene.add(this.root);
 }
 update(a){
  const p=a.hero;
  const [x,z]=this.route[this.index],y=this.index===4?this.roof:0;
  if(this.start===null&&(Math.hypot(p.x,p.z-this.route.at(-1)[1])>.1||p.y>.1))this.start=a.time;
  this.root.position.set(x,y+.06,z);this.arrow.position.y=2.8+.21*Math.sin(a.time*5);
  this.arrow.rotation.y=a.time*2;
  const d=Math.hypot(p.x-x,p.z-z);
  const angle=Math.atan2(x-p.x,p.z-z)-p.yaw;
  const bearing=['Ahead','Ahead right','Right','Behind right','Behind','Behind left','Left','Ahead left'][(Math.round(angle*4/Math.PI)%8+8)%8];
  this.elapsed=this.start===null?0:a.time-this.start;
  this.hint=bearing+' · '+Math.ceil(d)+' m'+(y?' · Rooftop':'');
  if(d>(this.wide?3:1.95)||p.y<y-.2||p.y>y+(this.wide?16:5))return;
  if(this.wide&&a.nav.overhangs.some(b=>b.h>y&&b.h<=p.y&&x>b.left&&x<b.right&&z>b.near&&z<b.far))return;
  const fast=Math.hypot(p.vx,p.vz)>=24;
  if(fast){this.fastGates++;p.fuel=Math.min(100,(p.fuel??100)+25)}
  this.fastChain=fast?this.fastChain+1:0;
  const dashReady=this.fastChain===2;
  if(dashReady){p.dash=0;this.fastChain=0}
  this.splits.push(this.elapsed);
  const previous=this.bestSplits[this.index];
  this.pace=previous===undefined?'':(this.elapsed<=previous?'Ahead ':'Behind ')+Math.abs(this.elapsed-previous).toFixed(2)+'s';
  a.fx.burst(x,y+1,z,fast?0xffcf54:0x72ffcb,18,4);
  if(++this.index===this.route.length){
   this.laps++;this.index=0;this.start=a.time;
   const record=!this.best||this.elapsed<this.best;
   if(record){
    this.best=this.elapsed;
    this.bestSplits=this.splits.slice();
    try{
     localStorage.setItem(this.key,String(this.best));
     localStorage.setItem(this.key+'.splits',JSON.stringify(this.bestSplits));
    }catch{}
   }
   const fullFlow=this.fastGates===this.route.length;
   const flowRecord=fullFlow&&(!this.flowBest||this.elapsed<this.flowBest);
   if(flowRecord){
    this.flowBest=this.elapsed;
    try{localStorage.setItem(this.key+'.flow',String(this.flowBest))}catch{}
   }
   a.ui.announce((flowRecord?'Full flow record! ':fullFlow?'Full flow! ':record?'New best! ':'Lap! ')+this.elapsed.toFixed(2)+'s • '+this.fastGates+'/6 speed gates',2.4);
   this.fastGates=0;this.fastChain=0;this.splits=[];
   a.sound.play('victory');
  }else{
   a.sound.play('heal');
   if(dashReady)a.ui.announce('Speed pair • Dash ready',1.4);
   else if(this.index===4)a.ui.announce(this.roof>20?'Use a gold pad for height':'Hold jump to fly up',1.7);
  }
 }
}
