// Layout coordinates are in metres. Decoration never enters the collision
// list, which is also used by the server, map previews and tactical display.
export const fields=[
 {name:'Windmill Valley',stage:1,r:72,accent:'#b2ed67',note:'Farm lanes and silo roofs',base:0x87bf42,path:0xdfab59,trim:0xffec91,ink:0x486b31},
 {name:'Copper Divide',stage:5,r:88,accent:'#ffac67',note:'Rail cuts and high mesas',base:0xcf7950,path:0xf1aa6a,trim:0xffcd59,ink:0x92483c},
 {name:'Midnight Metro',stage:17,r:104,accent:'#82dcff',note:'Wide boulevards and neon towers',base:0x47426d,path:0x2a3158,trim:0x68eeff,ink:0x242441}
];
export const fieldFor=id=>fields[id-7];
const plans=new Map();
export function fieldPlan(id){
 const spec=fieldFor(id);
 if(!spec)return;
 if(plans.has(id))return plans.get(id);
 const {r}=spec,outer=r-10,corner=r-16;
 const blocks=[],pads=[],spawns=[[0,outer],[0,-outer],[outer,0],[-outer,0],[corner,corner],[-corner,-corner],[-corner,corner],[corner,-corner]];
 function pair(x,z,w,d,h,kind){
  for(const s of [1,-1])blocks.push({x:x*s,z:z*s,w,d,h,kind});
 }
 // Lanes connect opposite edges. Break long sightlines with offset cover.
 if(id===7){
  pair(13,28,12,23,8,'barn');pair(-29,14,20,10,7,'barn');
  pair(24,34,7,7,13,'silo');pair(-35,24,7,7,12,'silo');
  pair(-14,49,6,6,11,'silo');pair(51,15,6,6,10,'silo');
  pair(41,43,14,9,5,'barn');pair(-45,39,12,16,7,'barn');
  pair(-11,12,6,12,3,'hay');pair(12,5,9,5,2.6,'hay');
  pair(0,39,7,4,3,'hay');pair(-40,0,5,10,3,'hay');
  pair(34,29,5,4,2.2,'hay');pair(-24,31,5,5,3,'hay');
  pair(-6,30,4,14,2,'hay');pair(32,7,15,3,2,'hay');
  pair(25,53,18,3,3,'hay');pair(-55,20,3,14,3,'hay');
  pair(60,33,4,8,3,'hay');pair(-36,58,12,4,3,'hay');
 }else if(id===8){
  pair(16,21,14,30,11,'mesa');pair(22,-24,22,16,8,'mesa');
  pair(37,32,9,17,6,'mesa');pair(52,-26,11,42,13,'mesa');
  pair(59,45,16,24,11,'mesa');pair(-25,59,25,9,6,'mesa');
  pair(18,64,8,20,7,'mesa');pair(72,-52,11,15,8,'mesa');
  pair(-6,33,4,16,4,'car');pair(6,54,4,15,4,'car');
  pair(6,-11,4,16,4,'car');pair(-6,68,4,13,4,'car');
  pair(47,10,16,5,4,'car');pair(-29,8,12,5,4,'car');
  pair(-17,40,6,6,5,'ore');pair(-39,42,6,9,3,'ore');
  pair(40,60,10,7,5,'ore');pair(42,0,4,8,4,'ore');
  pair(-36,68,10,5,3,'ore');pair(63,17,6,11,3,'ore');
  pair(-25,-2,6,5,2,'ore');pair(74,30,7,10,5,'ore');
 }else{
  pair(17,10,18,6,9,'tower');pair(22,-22,24,14,12,'tower');
  pair(-14,-33,12,22,6,'tower');pair(33,40,10,27,13,'tower');
  pair(-44,21,10,34,10,'tower');pair(62,26,16,17,7,'tower');
  pair(60,-29,10,30,13,'tower');pair(-24,63,26,15,11,'tower');
  pair(24,68,10,25,8,'tower');pair(55,64,24,15,12,'tower');
  pair(77,-71,13,19,6,'tower');pair(-54,56,14,13,9,'tower');
  pair(78,35,6,40,10,'tower');pair(72,-19,7,18,4,'tower');
  pair(9,83,8,6,4,'transit');pair(0,30,8,5,3,'transit');
  pair(-28,4,15,4,3,'transit');pair(54,0,5,10,4,'transit');
  pair(-7,47,4,14,3,'transit');pair(42,-61,6,17,4,'transit');
  pair(77,78,6,13,4,'transit');pair(-76,51,14,4,3,'transit');
  pair(-50,82,19,5,3,'transit');pair(16,-45,12,5,3,'transit');
  pair(46,43,5,12,4,'transit');pair(89,17,4,11,4,'transit');
 }
 for(const s of [-1,1]){
  pads.push({x:s*(r-9),z:-s*27,high:true});
  for(const [x,z] of [[0,r-18],[r-18,0],[corner-5,corner-5],[-corner+5,corner-5],[0,18],[18,0]])
   pads.push({x:s*x,z:s*z});
 }
 // Keep a landing lane open through the first jump from every team base.
 const checkpoints=[
  [[0,46],[0,16],[-20,-6],[-30,-39],[13,28],[0,outer]],
  [[0,42],[0,-24],[31,-42],[36,10],[16,21],[0,outer]],
  [[0,48],[0,14],[35,-9],[57,10],[33,40],[0,outer]]
 ][id-7];
 const plan={...spec,id,blocks,pads,spawns,checkpoints};
 plans.set(id,plan);return plan;
}
