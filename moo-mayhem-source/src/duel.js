export const maps=['Longshot Acres','Cider Spiral','Split Quarry','Glacier Grid','Moon Ring','Furnace Cross'];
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
export const mainSlots=[0,1,2,3,4,5,6,7,8], backups=[9,10];
export function validKit(k){
 return [mainSlots.includes(k?.[0])?k[0]:0,backups.includes(k?.[1])?k[1]:9];
}
// Ray against each solid stack, including its top. Aerial shots can pass over cover.
export function blocked(boxes,p,dx,dz,slope,d){
 for(const b of boxes){
  let lo=0,hi=d;
  for(const [origin,v,min,max] of [[p.x,dx,b.left,b.right],[p.z,dz,b.near,b.far],[p.y+1.72,slope,0,b.h]]){
   if(Math.abs(v)<1e-7){if(origin<min||origin>max){hi=-1;break}continue}
   const a=(min-origin)/v,c=(max-origin)/v;
   lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));
  }
  if(lo<=hi)return true;
 }
 return false;
}
export function duelHit(slot,p,t,boxes){
 const dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw),x=t.x-p.x,z=t.z-p.z;
 const d=x*dx+z*dz,off=Math.abs(x*dz-z*dx),s=Math.tan(p.pitch),y=p.y+1.72+d*s-t.y;
 const scatter=slot===7||slot===1,melee=slot===10;
 const width=melee?1.1:scatter?.56+d*.098:.58;
 if(d<=0||d*Math.hypot(1,s)>[50,15,40,54,36,68,30,13,48,40,2.85][slot]||off>width||y<0||y>2.25||blocked(boxes,p,dx,dz,s,d))return;
 const head=!scatter&&!melee&&off<.38&&y>=1.64&&y<=2.16;
 let damage=[22,84,44,43,59,74,14,112,35,28,68][slot];
 if(scatter)damage*=Math.max(.18,1-Math.max(0,d-3)*.073-off/width*.6-Math.abs(y-1.26)*.16);
 if(slot===6)damage*=Math.max(.52,1-Math.max(0,d-9)*.033);
 return {head,amount:Math.round(damage*(head?1.5:1))};
}
