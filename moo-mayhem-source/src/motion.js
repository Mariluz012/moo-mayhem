// All distances are metres. The server uses the same placement and crossing
// routines as solo. A client never supplies a grapple target or exit position.
import {flightCeiling,playerHeight} from './navigation.js';
const {hypot,sin,cos,abs,max,min,exp}=Math;
export const tactics=[
 {id:'hook',name:'Grapple',color:'#5be8ff',delay:4,tip:'Aim at cover or the perimeter. Tap to reel in, strafe to swing, tap again to let go.',trick:'Release before the anchor to carry speed over cover.'},
 {id:'wall',name:'Wall run',color:'#ffc257',delay:5,tip:'Activate beside cover or the arena edge. Look along the wall to run for up to 2.6 seconds.',trick:'Jump off the wall to launch sideways.'},
 {id:'cloak',name:'Cloak',color:'#cd9aff',delay:13,tip:'Disappear from rivals and farmers for 4 seconds. Firing or using Power Moo reveals you.',trick:'Incoming shots and hazards can still hurt you.'},
 {id:'leap',name:'Super jump',color:'#9aee73',delay:6,tip:'Launch upward from the ground or midair. Keep your horizontal speed.',trick:'Boost again with the jetpack as you fall.'},
 {id:'stim',name:'Stim',color:'#ff87ad',delay:10,tip:'Sprint at 1.8× speed for 4 seconds. Clears a freeze on activation.',trick:'Jump before it ends to carry your speed.'},
 {id:'rush',name:'Bull Rush',color:'#ff9868',delay:5,tip:'Launch at 37 m/s or faster. Steer through turns and carry your speed across landings for 1.6s.',trick:'Turn in midair and rush to round a corner at speed.'},
 {id:'glide',name:'Barn Owl',color:'#a2eaff',delay:11,tip:'Spread your wings for 6 seconds. Gain lift and use only a quarter of normal jet fuel.',trick:'Cast at the crest of a launch to float over cover.'},
 {id:'feed',name:'Feed Bag',color:'#ffdb6e',delay:14,tip:'Instantly fill both magazines and restore 70 jet fuel. Refresh your dash.',trick:'Use after emptying both guns to stay in the fight.'},
 {id:'skate',name:'Butter Slide',color:'#ffdf66',delay:12,tip:'Launch at 28 m/s or faster. Stack boosts up to 52 m/s for 6s. Release movement to coast.',trick:'Fire Soda Pop while skating to stack forward boosts.'},
 {id:'perch',name:'High Perch',color:'#a9e9ff',delay:7,tip:'Vault 16 m and hover for up to 5s. Strafe freely, hold jump to climb or tap again to dive.',trick:'Aim down with Sky Rooster while you have the height advantage.'},
 {id:'buck',name:'Buck Off',color:'#faa7ff',delay:4,tip:'Blast backward at 33 m/s. Reload your current weapon and swap instantly for 2s.',trick:'Back out of shotgun range, then use the Needle Rye scope.'},
 {id:'gate',name:'Portals',color:'#79afff',delay:3,tip:'Aim at ground, cover or fence. Tap once for blue, again for orange. Run into either opening.',trick:'Only your team sees through. Anyone can travel or shoot through for 20s. Fire again to move the oldest.'}
];
export const tactic=id=>tactics.find(t=>t.id===id)||tactics[0];
export const fresh=id=>({skill:tactic(id).id,crank:0,lastKernel:-1,twinReady:false,vx:0,vz:0,vy:0,cd:0,active:0,hook:null,wall:null,carry:0,hop:0,skid:0,buffer:0,coyote:0,plate:0,kickGrace:0,links:0,flow:0,gates:[],nextGate:0,gateTime:0,lockout:0});
export function cool(p,dt){
 for(const key of ['active','cd','carry','lockout','gateTime','buffer','hop','skid','coyote','plate','kickGrace','flow'])p[key]=max(0,p[key]-dt);
 if(!p.ground&&p.links&&hypot(p.vx,p.vz)>8)p.flow=max(p.flow,.4);
 if(!p.flow)p.links=0;
 if(!p.active){p.wall=null;p.hook=null}
 if(!p.gateTime&&p.gates.length){p.gates=[];p.nextGate=0}
}
// First surface along the view ray. Perimeter posts support high swings.
export function cast(p,nav){
 const x=p.x,y=p.y+1.72,z=p.z,dx=sin(p.yaw)*cos(p.pitch),dz=-cos(p.yaw)*cos(p.pitch),dy=sin(p.pitch);
 const edge=nav.edge;
 let best=nav.field?80:46,hit;
 function face(d,nx,nz,b,top=false){
  if(!(d>.001&&d<best))return;
  const X=x+dx*d,Y=y+dy*d,Z=z+dz*d;
  if(abs(X)>edge+.001||abs(Z)>edge+.001||Y<-.001||Y>(b?.h??(nav.field?12:6))+.001)return;
  if(b&&(Y<b.bottom-.001||X<b.left-.001||X>b.right+.001||Z<b.near-.001||Z>b.far+.001))return;
  best=d;hit={x:X,y:Y,z:Z,nx,nz,top,d,overhead:!!b?.bottom&&!top};
 }
 if(dy<0)face(-y/dy,-sin(p.yaw),cos(p.yaw),null,true);
 if(dx)face((Math.sign(dx)*edge-x)/dx,-Math.sign(dx),0);
 if(dz)face((Math.sign(dz)*edge-z)/dz,0,-Math.sign(dz));
 for(const b of nav.boxes){
  if(dx)face(((dx>0?b.left:b.right)-x)/dx,-Math.sign(dx),0,b);
  if(dz)face(((dz>0?b.near:b.far)-z)/dz,0,-Math.sign(dz),b);
  if(dy<0)face((b.h-y)/dy,-sin(p.yaw),cos(p.yaw),b,true);
  if(dy>0&&b.bottom)face((b.bottom-y)/dy,0,0,b);
 }
 return hit;
}
function clearPad(g,nav){
 const q={...g};
 nav.slide(q,0,0,.39);
 return hypot(q.x-g.x,q.z-g.z)<.001;
}
function place(p,nav,h){
 if(h.overhead)return false;
 const {nx,nz}=h, offset=h.top?0:.44;
 const g={x:h.x+nx*offset,z:h.z+nz*offset,y:h.top?max(0,h.y):0,nx,nz};
 if(!h.top&&nav.overhangs?.length)g.y=nav.floor({...g,y:h.y},.39);
 // Reserve a footprint and a clear landing strip on the outward side.
 const exit={...g,x:g.x+nx*.82,z:g.z+nz*.82};
 if(h.d<1.6||!clearPad(g,nav)||!clearPad(exit,nav)||p.gates.some((q,i)=>i!==p.nextGate&&hypot(q.x-g.x,q.z-g.z)<3))return false;
 p.gates[p.nextGate]=g;
 p.nextGate=1-p.nextGate;p.gateTime=20;
 return true;
}
// Sweep the opening so even a fast dash between network ticks is caught.
export function crossing(prev,p,gates,ceiling=flightCeiling){
 if(p.lockout>0||gates.length!==2)return;
 for(const [i,g] of gates.entries()){
  const a=(prev.x-g.x)*g.nx+(prev.z-g.z)*g.nz;
  const b=(p.x-g.x)*g.nx+(p.z-g.z)*g.nz;
  if(a<=.14||b>.14)continue;
  const u=(a-.14)/(a-b);
  const lateral=(prev.x+(p.x-prev.x)*u-g.x)*g.nz-(prev.z+(p.z-prev.z)*u-g.z)*g.nx;
  const height=prev.y+(p.y-prev.y)*u-g.y;
  if(abs(lateral)>.94||height<-.6||height>1.8)continue;
  const out=gates[1-i];
  const turn=Math.atan2(out.nx,-out.nz)-Math.atan2(-g.nx,g.nz);
  return {x:out.x+.82*out.nx,z:out.z+.82*out.nz,y:min(ceiling,out.y+max(0,height)),turn};
 }
}
export function warp(p,w){
 const c=cos(w.turn),s=sin(w.turn);
 [p.vx,p.vz]=[c*p.vx-s*p.vz,s*p.vx+c*p.vz];
 if(p.dashing)[p.dashX,p.dashZ]=[c*p.dashX-s*p.dashZ,s*p.dashX+c*p.dashZ];
 linkMove(p,'Portal');
 p.yaw+=w.turn;p.x=w.x;p.z=w.z;p.y=w.y;p.lockout=.45;
 if(p.hook||p.wall){p.active=0;p.wall=p.hook=null}
}
function adjacent(p,nav){
 let wall,near=.98;
 const check=(nx,nz,d)=>{if(d>=0&&d<near){near=d;wall={nx,nz}}};
 check(-1,0,nav.edge-p.x);check(1,0,nav.edge+p.x);check(0,-1,nav.edge-p.z);check(0,1,nav.edge+p.z);
 for(const b of nav.boxes){
  if(p.y>=b.h||p.y+playerHeight<=b.bottom)continue;
  if(abs(p.x-b.x)<b.hx+.22){check(0,-1,b.near-p.z);check(0,1,p.z-b.far)}
  if(abs(p.z-b.z)<b.hz+.22){check(-1,0,b.left-p.x);check(1,0,p.x-b.right)}
 }
 return wall;
}
export function activate(p,nav,side=0,forward=0){
 if(p.hook){p.active=0;p.hook=null;return}
 if(p.skill==='perch'&&p.active){p.active=0;p.vy=-25;p.buffer=0;return}
 if(p.cd>.001)return 'Recharging';
 const t=tactic(p.skill);
 if(p.skill==='hook'||p.skill==='gate'){
  const h=cast(p,nav);
  if(!h)return 'Aim at cover, ground or fence';
  if(p.skill==='gate'){
   if(!place(p,nav,h))return 'Find a clear spot farther away';
   p.cd=p.gates.length===1?.32:t.delay;
   return;
  }
  if(h.d<2)return 'Anchor too close';
  p.hook={x:h.x,y:h.y,z:h.z,length:h.d,rate:nav.field?26:17};
  p.active=nav.field?3.1:2.3;p.carry=1.25;
  if(p.ground||p.y===0){p.vy=max(5.9,p.vy);p.ground=false}
 }else if(p.skill==='wall'){
  const n=adjacent(p,nav);
  if(!n)return 'Move closer to a wall or fence';
  const sign=sin(p.yaw)*n.nz+cos(p.yaw)*n.nx>=0?1:-1;
  p.wall={...n,tx:n.nz*sign,tz:-n.nx*sign};
  p.active=2.6;p.vy=max(3.6,p.vy);p.ground=false;
 }else if(p.skill==='skate'){
  const heading=p.yaw+(hypot(side,forward)>.15?Math.atan2(side,forward):0);
  const speed=min(52,max(28,hypot(p.vx,p.vz)+6));
  p.vx=sin(heading)*speed;p.vz=-cos(heading)*speed;
  p.active=6;p.carry=1;p.kickGrace=0;
 }else if(p.skill==='perch'){
  p.active=5;p.vy=32;p.vx=p.vz=p.kickGrace=0;p.ground=false;
 }else if(p.skill==='buck'){
  const heading=p.yaw-.72*max(-1,min(1,side));
  p.vx=-33*sin(heading);p.vz=33*cos(heading);p.vy=14;p.active=2;
  p.carry=1.6;p.ground=false;p.kickGrace=.5;
 }else if(p.skill==='rush'){
  const speed=min(42,max(37,hypot(p.vx,p.vz)+10));
  p.vx=sin(p.yaw)*speed;p.vz=-cos(p.yaw)*speed;
  p.active=1.6;p.vy=max(6,p.vy);p.ground=false;p.carry=2;p.coyote=p.hop=p.skid=0;
 }else if(p.skill==='glide'){
  p.active=6;p.vy=max(9,p.vy);p.ground=false;
 }else if(p.skill==='feed'){
  p.fuel=min(100,(p.fuel??100)+70);p.dash=0;
 }else if(p.skill==='leap'){
  p.vy=max(17,p.vy);p.ground=false;p.carry=1;
 }else{
  p.active=4;
  if(p.skill==='stim')p.chill=0;
 }
 if(p.skill!=='cloak'){
  if(p.skill!=='stim')p.dashing=0;
  linkMove(p,t.name);
 }
 if(['leap','hook','wall','buck','perch'].includes(p.skill))p.coyote=p.hop=p.skid=0;
 p.cd=t.delay;
}
export function reveal(p){if(p.skill==='cloak')p.active=0}
export function popBoost(p){
 p.vx+=9*sin(p.yaw);p.vz-=9*cos(p.yaw);
 p.vy=max(2.8,p.vy);p.carry=1.25;p.ground=false;p.dashing=0;
 if(p.wall){p.wall=null;p.active=0}
 limit(p);linkMove(p,'Soda Pop');
}
export function kick(p){
 const force=14*cos(p.pitch);
 p.vx-=force*sin(p.yaw);p.vz+=force*cos(p.yaw);
 p.vy=min(20,max(0,p.vy*.72)+3.6-13*sin(p.pitch));
 p.hop=p.skid=p.coyote=p.dashing=0;p.ground=false;p.carry=1.15;p.kickGrace=.16;linkMove(p,"Kickback");
 if(p.wall){p.active=0;p.wall=null}
 limit(p);
}
const cap=p=>p.skill==='skate'&&p.active?52:42;
function limit(p){
 const k=min(1,cap(p)/(hypot(p.vx,p.vz)||1));
 p.vx*=k;p.vz*=k;
}
export function wallJump(p){
 const {nx,nz}=p.wall;
 p.vx+=nx*10;p.vz+=nz*10;p.vy=10.4;
 p.wall=null;p.active=0;p.carry=1;p.dashing=0;limit(p);
 linkMove(p,'Wall kick');
}
function reel(p,dt){
 const h=p.hook;
 const x=h.x-p.x,y=h.y-p.y-1.1,z=h.z-p.z,d=hypot(x,y,z);
 if(d<1.45){p.hook=null;p.active=0;return}
 // Shorten the line without replacing sideways velocity. Damp only radial
 // error, leaving tangential speed available to swing or slingshot.
 h.length=max(1.3,h.length-h.rate*dt);
 const radial=(x*p.vx+y*p.vy+z*p.vz)/d;
 const pull=min(84,max(0,39+27*(d-h.length)-2.3*radial))*dt/d;
 p.vx+=pull*x;p.vz+=pull*z;p.vy+=pull*y;
 p.carry=.95;
}
export function steer(p,nav,dt,x,z){
 const skate=p.skill==='skate'&&p.active,rushing=p.skill==='rush'&&p.active;
 if(skate||rushing)p.carry=max(1,p.carry);
 const speed=(skate?23:6.85)*(p.slot===17?1.23:1)*(p.chill?.58:1)*(p.skill==='stim'&&p.active?1.8:1);
 if(p.wall){
  const w=p.wall,n=adjacent(p,nav);
  if(!n||n.nx!==w.nx||n.nz!==w.nz){p.wall=null;p.active=0}
  else{
   const tangent=p.vx*w.tx+p.vz*w.tz;
   // Redirect part of the approach into the run, without gaining speed
   // every step from the small inward force that keeps us on the rail.
   const v=max(12,tangent,hypot(p.vx,p.vz)*.86);
   p.vx=w.tx*v-w.nx*2;p.vz=w.tz*v-w.nz*2;
   p.vy=max(-.65,p.vy);p.carry=.8;
  }
 }
 if(!p.wall){
  if(p.skill==='perch'&&p.active&&!p.kickGrace){
   // Tight lateral tracking and a fast stop for scoped shots.
   const response=1-exp(-dt*16);
   p.vx+=(x*15-p.vx)*response;p.vz+=(z*15-p.vz)*response;
  }else if(p.ground&&!p.hook&&!p.carry){
   p.vx=x*speed;p.vz=z*speed;
  }else{
   // Accelerate only along the requested heading. No speed clamp to walking
   // speed in mid-air, and counter-steering can bleed the extra momentum.
   const len=hypot(x,z);
   if(len>.01){
    // Bank toward a strafe at speed without replacing the velocity with
    // walk input. A reverse input still brakes after a brief recoil grace.
    const v=hypot(p.vx,p.vz);
    const dot=(p.vx*x+p.vz*z)/len;
    if(v>8&&dot>-.25*v&&!p.kickGrace){
     const a=Math.atan2(p.vx*z-p.vz*x,dot*len);
     const maxTurn=dt*(1-.24*min(1,max(0,(v-22)/20)))*(skate?8:rushing?3.4:p.hook?1.45:p.ground?2.4:2.05)*len;
     const turn=max(-maxTurn,min(maxTurn,a)),c=cos(turn),s=sin(turn);
     [p.vx,p.vz]=[p.vx*c-p.vz*s,p.vz*c+p.vx*s];
    }
    const along=(p.vx*x+p.vz*z)/len;
    const dv=p.kickGrace&&along<0?0:min(max(0,speed*len-along),dt*(skate?105:p.ground?40:along<0?30:19))/len;
    p.vx+=dv*x;p.vz+=dv*z;
   }
   const brake=min(1,max(0,(.95-p.carry)*3));
   const drag=exp(-dt*(skate||rushing?.015:p.skid ? .06 : p.hop ? .12 : p.ground&&!p.hook ? .5+brake*5 : .075));
   p.vx*=drag;p.vz*=drag;
   if(p.hook)reel(p,dt);
  }
 }
 limit(p);
 sweep(p,nav,dt);
}
function sweep(p,nav,dt){
 const tx=p.x+dt*p.vx,tz=p.z+dt*p.vz;
 nav.slide(p,dt*p.vx,dt*p.vz,.38);
 // Remove the blocked normal component, keep the slide along the surface.
 const dx=p.x-tx,dz=p.z-tz,den=dx*dx+dz*dz;
 if(den>1e-10){
  const loss=min(0,(p.vx*dx+p.vz*dz)/den);
  p.vx-=loss*dx;p.vz-=loss*dz;
  if(p.hook&&hypot(p.hook.x-p.x,p.hook.z-p.z)<.8){p.hook=null;p.active=0}
 }
}

// A chain is earned by linking actions, never by holding a button. The
// counter is feedback only. Bonuses come from timing and direction.
function linkMove(p,label){
 p.links=p.flow>0?p.links+1:1;
 p.lastLink=label;p.flow=1.6;
}
export function jump(p,pressed,dt){
 if(pressed)p.buffer=.16;
 if(!p.buffer)return false;
 if(p.wall)wallJump(p);
 else if(p.ground||p.coyote){
  const speed=hypot(p.vx,p.vz);
  if((p.hop||p.skid)&&speed>8){
   // A quick rebound beats a long slide, but holding dash buys time
   // to line up the exit while carrying almost all of the approach.
   const gain=min(cap(p),speed+(p.hop?2.8:1))/speed;
   p.vx*=gain;p.vz*=gain;
   p.carry=1;linkMove(p,p.hop?'Rebound':'Slide jump');
  }
  p.vy=9.18;p.ground=false;
 }else return false;
 p.coyote=p.buffer=p.hop=p.skid=0;
 return true;
}
export function landing(p,wasGround,holdDash){
 if(!p.ground&&wasGround&&p.vy<=0)p.coyote=.1;
 if(p.ground&&!wasGround&&hypot(p.vx,p.vz)>8){
  p.hop=.26;p.carry=max(p.carry,1.05);p.flow=max(p.flow,.32);
 }
 if(p.ground&&holdDash&&p.hop&&!p.skid){
  p.skid=.72;p.flow=max(p.flow,.82);
 }
 if(!holdDash||!p.ground||hypot(p.vx,p.vz)<8)p.skid=0;
 if(!p.ground)p.hop=0;
}
export function beginDash(p,heading,moving){
 const x=sin(heading),z=-cos(heading);
 const along=p.vx*x+p.vz*z,across=(p.vx*z-p.vz*x)*.65;
 // Spend a dash to turn a line or add speed to it, never to reset a fast
 // swing back to 19 m/s. A standing dash still stops after five metres.
 const boost=max(24,along+8);
 const vx=x*boost+z*across,vz=z*boost-x*across;
 const v=hypot(vx,vz);
 p.dashX=vx/v;p.dashZ=vz/v;p.dashSpeed=min(cap(p),v);
 p.keepDash=moving||!p.ground||hypot(p.vx,p.vz)>8;
 p.dash=p.dashCooldown;p.dashing=.21;p.chill=0;
 linkMove(p,'Dash');
}
export function dashStep(p,nav,dt){
 const step=min(p.dashing,dt);
 p.dashing=max(0,p.dashing-dt);
 p.dashSpeed=min(cap(p),p.dashSpeed);
 p.vx=p.dashSpeed*p.dashX;p.vz=p.dashSpeed*p.dashZ;
 sweep(p,nav,step);
 const v=hypot(p.vx,p.vz);
 if(v<p.dashSpeed-.1)p.dashing=0;
 if(!p.dashing){
  if(p.keepDash||!p.ground)p.carry=1.08;
  else p.vx=p.vz=0;
 }
}
export function launch(p,field){
 if(!field||p.plate||p.y>.65||p.vy>0)return false;
 const plate=field.pads.find(q=>abs(p.x-q.x)<2.4&&abs(p.z-q.z)<2.4);
 if(!plate)return false;
 const v=hypot(p.vx,p.vz),speed=min(cap(p),max(27,v+5));
 const dx=v>1?p.vx/v:sin(p.yaw),dz=v>1?p.vz/v:-cos(p.yaw);
 p.vx=dx*speed;p.vz=dz*speed;
 p.vy=plate.high?62:19;p.plate=.9;p.carry=1.3;p.ground=false;p.dashing=0;
 p.hop=p.skid=p.coyote=p.buffer=0;
 linkMove(p,plate.high?'Sky launch':'Launch');
 return true;
}

// Rotate a point into the exit frame, preserving its offset from the aperture.
// Shared by the virtual camera, pellets and authoritative multiplayer hits.
export function projectGate(point,g,out){
 const turn=Math.atan2(out.nx,-out.nz)-Math.atan2(-g.nx,g.nz);
 const x=point.x-g.x,z=point.z-g.z,c=cos(turn),s=sin(turn);
 return {x:out.x+x*c-z*s,y:out.y+point.y-g.y,z:out.z+x*s+z*c,turn};
}
export function gateRay(owners,eye,dir,limit){
 let hit;
 for(const {gates} of owners){
  if(gates.length!==2)continue;
  for(const [i,g] of gates.entries()){
   const dot=dir.x*g.nx+dir.z*g.nz;
   if(dot>=-.0001)continue;
   const d=((g.x-eye.x)*g.nx+(g.z-eye.z)*g.nz)/dot;
   if(d<.001||d>=limit)continue;
   const a={x:eye.x+dir.x*d,y:eye.y+dir.y*d,z:eye.z+dir.z*d};
   const across=(a.x-g.x)*g.nz-(a.z-g.z)*g.nx;
   if((across/.975)**2+((a.y-g.y-1.27)/1.26)**2>1)continue;
   const exit=projectGate(a,g,gates[1-i]);
   const c=cos(exit.turn),s=sin(exit.turn);
   hit={d,exit,dir:{x:c*dir.x-s*dir.z,y:dir.y,z:s*dir.x+c*dir.z}};
   limit=d;
  }
 }
 return hit;
}
