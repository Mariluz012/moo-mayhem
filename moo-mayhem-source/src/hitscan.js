// The renderer and server evaluate the same timestamp on the same segment.
export const rewind=.25;
const same=(a,b)=>a&&a.life===b.life&&a.serial===b.serial;
export function remember(r){
 const positions=new Map(),last=r.history.at(-1);
 for(const actor of r.coop?r.bots:r.players){
  const {id,x,y,z,life,serial,hp}=actor;
  if(!hp)continue;
  const prev=last?.positions.get(id);
  let speed=0;
  if(same(prev,actor)&&r.time>last.time){
   // Average two ticks to handle a skipped packet followed by a double step.
   const old=r.history.at(-2),start=old?.positions.get(id);
   const [a,dt]=same(start,actor)?[start,r.time-old.time]:[prev,r.time-last.time];
   speed=Math.min(42,Math.hypot(x-a.x,y-a.y,z-a.z)/dt);
  }
  positions.set(id,{x,y,z,life,serial,speed});
 }
 r.history.push({time:r.time,positions});
 if(r.history.length>7)r.history.shift();
}
export function atShot(r,target,time){
 const latest=r.history.at(-1)?.positions.get(target.id);
 const current=()=>same(latest,target)?{...target,speed:latest.speed}:target;
 if(!Number.isFinite(time)||time<r.time-rewind-1e-6||time>r.time)return current();
 let prev;
 for(const frame of r.history){
  const point=frame.positions.get(target.id);
  if(!same(point,target)){prev=null;continue}
  if(frame.time>=time){
   if(!prev)return frame.time===time?point:current();
   const f=(time-prev.time)/(frame.time-prev.time),a=prev.point;
   return {x:a.x+(point.x-a.x)*f,y:a.y+(point.y-a.y)*f,z:a.z+(point.z-a.z)*f,speed:a.speed+(point.speed-a.speed)*f};
  }
  prev={time:frame.time,point};
 }
 return current();
}
