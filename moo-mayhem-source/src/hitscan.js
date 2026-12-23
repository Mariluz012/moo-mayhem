// Retain five server snapshots. Never accept positions or damage from the shooter.
export function remember(r){
 const positions=new Map();
 for(const {id,x,y,z,life,serial,hp} of r.coop?r.bots:r.players){
  if(hp)positions.set(id,{x,y,z,life,serial});
 }
 r.history.push({time:r.time,positions});
 if(r.history.length>5)r.history.shift();
}
export function atShot(r,target,time){
 if(!Number.isFinite(time)||time<r.time-.20001||time>r.time)return target;
 let prev;
 for(const frame of r.history){
  const point=frame.positions.get(target.id);
  if(!point||point.life!==target.life||point.serial!==target.serial){prev=null;continue}
  if(frame.time>=time){
   if(!prev)return frame.time===time?point:target;
   const f=(time-prev.time)/(frame.time-prev.time),a=prev.point;
   return {x:a.x+(point.x-a.x)*f,y:a.y+(point.y-a.y)*f,z:a.z+(point.z-a.z)*f};
  }
  prev={time:frame.time,point};
 }
 return target;
}
