// Layout coordinates are in metres. Decoration never enters the collision
// list, which is also used by the server, map previews and tactical display.
export const fields=[
 {name:'Windmill Valley',stage:1,r:72,accent:'#b2ed67',note:'Farm lanes and silo roofs',base:0x87bf42,path:0xdfab59,trim:0xffec91,ink:0x486b31},
 {name:'Copper Divide',stage:5,r:88,accent:'#ffac67',note:'Rail cuts and high mesas',base:0xcf7950,path:0xf1aa6a,trim:0xffcd59,ink:0x92483c},
 {name:'Midnight Metro',stage:17,r:104,accent:'#82dcff',note:'Wide boulevards and neon towers',base:0x47426d,path:0x2a3158,trim:0x68eeff,ink:0x242441},
 {name:'Hangar District',stage:9,r:84,accent:'#ffd36b',note:'Two hangars flank an open freight yard',base:0x647580,path:0x454f61,trim:0xffd45b,ink:0x293344},
 {name:'Skyline Atrium',stage:13,r:92,accent:'#eca6ff',note:'Ride the gold pads through the central skylight',base:0x493c68,path:0x756295,trim:0xff8ee8,ink:0x211c38},
 {name:'Citadel Rise',stage:21,r:112,accent:'#ffac7c',note:'Aim the inner gold pads at the 58 m summit',base:0x997153,path:0xe0ad71,trim:0xffbd65,ink:0x633d3b},
 {name:'Clover Spillway',stage:9,r:96,accent:'#76f4ca',note:'Race under the twin aqueducts or launch onto the waterworks',base:0x597b66,path:0x527b87,trim:0x80ffd4,ink:0x274b52},
 {name:'Hops Kiln Yard',stage:5,r:100,accent:'#ffc56e',note:'Cut under the drying deck or launch over the copper kilns',base:0x84794c,path:0xb89b65,trim:0xffca72,ink:0x553d37},
 {name:'Seed Exchange',stage:1,r:104,accent:'#ade7a4',note:'Race beneath the auction gallery or take the silo roofs',base:0x719667,path:0xccaa77,trim:0xffdc8a,ink:0x324c44}
];
export const fieldFor=id=>fields[id-7];
const plans=new Map();
export function fieldPlan(id){
 const spec=fieldFor(id);
 if(!spec)return;
 if(plans.has(id))return plans.get(id);
 const {r}=spec,outer=r-10,corner=r-16;
 const blocks=[],pads=[],spawns=[[0,outer],[0,-outer],[outer,0],[-outer,0],[corner,corner],[-corner,-corner],[-corner,corner],[corner,-corner]];
 function pair(x,z,w,d,h,kind,bottom=0){
  for(const s of [1,-1])blocks.push({x:x*s,z:z*s,w,d,h,kind,bottom});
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
 }else if(id===10){
  // Each mirrored hangar has two wide doors and two side exits.
  pair(0,36,56,40,15,'roof',14);
  pair(17,43,10,5,18,'vent',15);pair(-14,25,7,8,19,'vent',15);
  for(const s of [-1,1]){
   for(const z of [17,55])pair(s*17,z,20,2,14,'hangar');
   for(const z of [24,48])pair(s*27,z,2,12,14,'hangar');
  }
  pair(13,43,8,5,4,'cargo');pair(-15,28,12,5,3,'cargo');
  pair(-16,46,5,7,7,'cargo');pair(12,27,5,9,6,'cargo');
  pair(0,5,11,4,3,'cargo');pair(29,2,9,5,4,'cargo');
  pair(46,42,9,9,17,'silo');pair(-48,31,8,8,13,'silo');
  pair(43,14,14,5,4,'cargo');pair(-42,57,15,5,5,'cargo');
  pair(62,25,5,16,6,'cargo');pair(-59,12,12,4,4,'cargo');
  pair(-64,44,6,12,4,'cargo');pair(27,70,15,5,5,'cargo');
  pair(-35,70,9,4,3,'cargo');pair(54,62,5,10,4,'cargo');
 }else if(id===11){
  // One building. Four roof slabs frame a 56 m square light well.
  pair(0,90,182,2,24,'facade');pair(90,0,2,178,24,'facade');
  pair(0,60,184,64,25,'roof',24);pair(60,0,64,56,25,'roof',24);
  for(const s of [-1,1]){
   pair(31*s,31,6,6,24,'column');pair(62*s,62,6,6,24,'column');
   pair(31*s,57,7,19,9,'kiosk');pair(57*s,31,19,7,9,'kiosk');
   pair(15*s,74,14,4,5,'kiosk');pair(74*s,15,4,14,5,'kiosk');
   pair(47*s,49,9,8,4,'kiosk');pair(12*s,12,5,5,6,'column');
  }
  pair(0,31,56,6,12,'bridge',11);pair(31,0,6,56,12,'bridge',11);
  for(const s of [-1,1]){
   pair(16.75*s,57,21.5,7,9,'bridge',8);pair(57,16.75*s,7,21.5,9,'bridge',8);
   pair(51*s,52,14,12,32,'vent',25);
   pair(18*s,73,22,6,29,'vent',25);
   pair(74*s,26,7,22,30,'vent',25);
   pair(25*s,38,11,5,28,'vent',25);
   pair(39*s,15,6,10,28,'vent',25);
  }
  pair(15,44,13,4,3,'kiosk');pair(-44,15,4,13,3,'kiosk');
  pair(6,6,8,3,2.8,'kiosk');pair(-8,23,6,3,3,'kiosk');
  pair(68,47,4,12,4,'kiosk');pair(-45,71,12,4,4,'kiosk');
 }else if(id===12){
  blocks.push({x:0,z:0,w:26,d:26,h:58,kind:'spire'});
  for(const s of [-1,1]){
   pair(s*17,9,8,8,18,'keep');pair(s*9,17,8,8,32,'keep');
   pair(s*46,46,13,13,14,'keep');pair(s*76,76,11,11,10,'keep');
   pair(s*34,74,24,6,5,'rampart');pair(s*74,34,6,24,5,'rampart');
   pair(s*29,33,8,4,4,'rampart');pair(s*60,16,13,5,4,'rampart');
   pair(s*16,60,5,13,4,'rampart');pair(s*91,51,6,16,7,'rampart');
   pair(s*46,94,18,5,5,'rampart');
  }
  pair(0,48,11,6,4,'rampart');pair(65,0,6,11,4,'rampart');
  pair(21,88,6,9,8,'keep');pair(-91,13,9,6,8,'keep');
  pair(35,9,11,4,4,'rampart');pair(-10,38,4,9,5,'rampart');
 }else if(id===13){
  pair(0,36,96,10,18,'bridge',15);
  pair(0,60,14,10,7,'bridge',5);
  for(const x of [-40,-20,20,40])pair(x,36,4,8,15,'pier');
  pair(49,36,11,14,18,'pump');pair(-49,36,11,14,18,'pump');
  pair(28,12,11,8,7,'pump');pair(-30,15,8,14,9,'pump');
  pair(64,18,12,23,10,'pump');pair(-65,53,8,16,6,'pump');
  pair(25,66,14,6,4,'cargo');pair(-26,62,8,10,5,'cargo');
  pair(65,71,13,8,6,'cargo');pair(-52,78,18,5,4,'cargo');
  pair(9,7,9,4,3,'cargo');pair(45,0,8,8,11,'pump');
 }else if(id===15){
  // Two grain elevators flank a walk-through auction gallery.
  blocks.push({x:0,z:36,w:66,d:8,bottom:14,h:16,kind:'bridge'});
  blocks.push({x:0,z:-36,w:66,d:8,bottom:14,h:16,kind:'bridge'});
  for(const x of [-32,32]){
   pair(x,36,10,12,22,'silo');
   pair(x,64,19,13,7,'barn');
   pair(x,12,8,6,4,'hay');
  }
  pair(57,25,12,25,9,'barn');pair(-63,49,13,14,12,'silo');
  pair(18,55,6,9,4,'cargo');pair(-17,74,14,5,4,'hay');
  pair(72,69,15,6,5,'cargo');pair(-78,18,7,16,5,'hay');
  pair(12,-9,6,5,3,'hay');pair(-49,2,8,7,6,'cargo');
 }else if(id===14){
  // A walk-through drying deck connects the two kiln banks above the yard.
  blocks.push({x:0,z:0,w:64,d:14,bottom:18,h:20,kind:'bridge'});
  for(const x of [-32,32]){
   pair(x,10,9,12,24,'kiln');
   pair(x,37,13,16,13,'kiln');
   pair(x,63,10,10,7,'kiln');
   pair(x,51,5,16,12,'bridge',10);
  }
  pair(62,27,11,26,9,'kiln');pair(-61,45,17,12,7,'kiln');
  pair(57,72,18,5,4,'cargo');pair(-68,63,5,14,5,'cargo');
  pair(12,34,8,5,3,'cargo');pair(-15,68,16,6,4,'cargo');
  pair(76,11,5,17,4,'cargo');pair(45,0,7,5,3,'cargo');
  pair(14,53,6,8,5,'cargo');pair(-51,20,6,10,4,'cargo');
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
  pads.push(id===11?{x:s*18,z:0,high:true}:{x:s*(r-9),z:-s*27,high:true});
  if(id===15)pads.push({x:s*12,z:s*46,high:true});
  if(id===14)pads.push({x:s*18,z:s*25,high:true});
  if(id===13)pads.push({x:s*13,z:s*50,high:true});
  if(id===12)pads.push({x:s*43,z:0,high:true});
  for(const [x,z] of [[0,r-18],[r-18,0],[corner-5,corner-5],[-corner+5,corner-5],[0,18],id===11?[41,0]:[18,0]])
   pads.push({x:s*x,z:s*z});
 }
 // Keep a landing lane open through the first jump from every team base.
 const checkpoints=[
  [[0,46],[0,16],[-20,-6],[-30,-39],[13,28],[0,outer]],
  [[0,42],[0,-24],[31,-42],[36,10],[16,21],[0,outer]],
  [[0,48],[0,14],[35,-9],[57,10],[33,40],[0,outer]],
  [[0,42],[35,36],[48,-7],[0,-38],[0,36],[0,outer]],
  [[0,66],[0,42],[42,9],[22,0],[0,60],[0,outer]],
  [[0,70],[0,34],[45,19],[53,0],[0,0],[0,outer]],
  [[0,60],[0,36],[24,0],[13,50],[0,36],[0,outer]],
  [[0,66],[0,0],[48,-32],[18,25],[0,0],[0,outer]],
  [[0,70],[0,36],[40,20],[12,46],[0,36],[0,outer]]
 ][id-7];
 const plan={...spec,id,blocks,pads,spawns,checkpoints};
 plans.set(id,plan);return plan;
}
