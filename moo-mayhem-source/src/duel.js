import {fields,fieldFor} from './fields.js';
export const maps=['Longshot Acres','Cider Spiral','Split Quarry','Glacier Grid','Moon Ring','Furnace Cross','Rocket Ranch',...fields.map(f=>f.name)];
export const arenaStage=id=>fieldFor(id)?.stage??(id===6?17:id*4+1);
// Each half is mirrored around the arena center. Last two columns set rotation and height.
export function layout(id){
 const half=[
 [[5,4,1,1],[5,8,1,1],[12,-4,0,1],[15,7,1,0],[9,14,0,0],[2,-12,1,0]],
 [[2,2,0,1],[5,4,1,1],[5,8,1,0],[-4,10,0,1],[-10,10,0,0],[-12,5,1,1],[-12,-3,1,0],[3,15,0,0]],
 [[0,2,0,1],[4,2,0,1],[8,2,0,0],[12,2,0,1],[15,9,1,1],[-6,10,1,0],[5,13,0,1]],
 [[4,4,1,1],[-4,4,0,1],[12,4,0,0],[-12,4,1,1],[4,12,0,0],[-4,12,1,1],[12,12,0,1],[-12,12,1,0]],
 [[0,8,0,0],[6,6,0,1],[-6,6,1,1],[8,0,1,0],[13,10,1,1],[-10,13,0,1],[3,15,1,0]],
 [[0,4,1,1],[0,8,1,0],[4,0,0,1],[8,0,0,0],[10,10,0,1],[-10,10,1,1],[15,-5,1,0],[-5,15,0,0]]
 ][id];
 return half.flatMap(([x,z,t,h])=>[[x,z,t,h],[-x,-z,t,h]]);
}
export const mainSlots=[0,1,2,3,4,5,6,7,8,12,13,14,17,18,19], backups=[9,10,11,15,16,20,21,22];
export function validKit(k){
 return [mainSlots.includes(k?.[0])?k[0]:0,backups.includes(k?.[1])?k[1]:9];
}
// Ray against each solid stack, including its top. Aerial shots can pass over cover.
export function blocked(boxes,p,dx,dz,slope,d){
 for(const b of boxes){
  let lo=0,hi=d;
  for(const [origin,v,min,max] of [[p.x,dx,b.left,b.right],[p.z,dz,b.near,b.far],[p.y+1.72,slope,b.bottom??0,b.h]]){
   if(Math.abs(v)<1e-7){if(origin<min||origin>max){hi=-1;break}continue}
   const a=(min-origin)/v,c=(max-origin)/v;
   lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));
  }
  if(lo<=hi)return true;
 }
 return false;
}
export const reach=[46,17,32,48,34,68,28,12,52,26,2.85,10,36,62,19,22,33,29,58,45,16,11,50];
// Base hits on an unshielded target. The axe has no precision bonus.
export const peak=[17,57,50,37,51,54,11,72,28,20,68,53,10,34,41,14,39,12,30,21,34,45,25];
export const headDamage=[38,88,80,76,92,125,26,115,62,44,68,85,21,72,67,29,83,25,62,44,64,74,57];
export const coopPower=[26,86,58,51,78,117,15,112,49,28,101,72,15,66,38,19,49,17,53,33,35,51,36];
export function coopHit(slot,d,height=0){
 if(slot===18&&height>=3)return 122;
 let damage=coopPower[slot];
 if(slot===13&&d>=20)damage+=20;
 if(slot===21&&d>5)damage*=.53;
 if(slot===14&&d>7)damage*=.6;
 if(slot===1&&d>=7)damage=39;
 if(slot===11)damage*=Math.max(.25,1-Math.max(0,d-3)*.115);
 if(slot===7&&d>=6)damage=55;
 if(slot===6&&d>12)damage=10;
 return Math.round(damage*1.65);
}
export const maxRange=(slot,wide)=>wide&&slot===18?98:wide&&slot===13?112:wide&&slot===5?145:wide&&slot===8?94:reach[slot];
export function duelHit(slot,p,t,boxes,travel=0,wide=false){
 const dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw),x=t.x-p.x,z=t.z-p.z;
 const d=x*dx+z*dz,off=Math.abs(x*dz-z*dx),s=Math.tan(p.pitch),y=p.y+1.72+d*s-t.y;
 const scatter=slot===21||slot===14||slot===7||slot===1||slot===11,melee=slot===10;
 const total=d+travel;
 // Keep pellet falloff and the central precision lane independent of aim tolerance.
 const boost=Math.max(0,Math.min(1,((t.speed||0)-9)/33));
 const base=scatter?.62+total*.098:.68;
 const width=melee?1.1:base*(1+.25*boost)+([6,12,17].includes(slot)?.035:0);
 if(d<=0||total*Math.hypot(1,s)>maxRange(slot,wide)||off>width||y<0||y>2.25||blocked(boxes,p,dx,dz,s,d))return;
 // Use the same central face area for every gun, even inside a wide pellet cone.
 const head=!melee&&off<=.38*(1+.1*boost)&&y>=1.58&&y<=2.12;
 let damage=head?headDamage[slot]:peak[slot];
 if(scatter)damage*=Math.max(.18,1-Math.max(0,total-3)*(slot===14?.05:slot===1?.043:slot===11?.115:.095)-off/base*.6-(head?0:Math.abs(y-1.26)*.16));
 if(slot===18&&p.y-t.y>=3)damage+=head?20:9;
 if(slot===17)damage*=Math.max(.6,1-Math.max(0,total-12)*.03);
 if(slot===13&&total>=20)damage+=head?22:16;
 if(slot===6)damage*=Math.max(.46,1-Math.max(0,total-9)*.046);
 if(slot===9)damage*=Math.max(.68,1-Math.max(0,total-10)*.03);
 return {head,amount:Math.round(damage)};
}
