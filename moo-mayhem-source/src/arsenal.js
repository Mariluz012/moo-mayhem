import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const weapons = [
  {name:'Milk blaster', max:18, interval:.156, reload:1.28, pellets:1, damage:27, color:0x70f8ff},
  {name:'Berry burst', max:6, interval:.55, reload:1.63, pellets:8, damage:18, color:0xff6597},
  {name:'Honeycomb', max:5, interval:.68, reload:1.9, pellets:1, damage:96, color:0xffb522},
  {name:'Storm Coil', max:8, interval:.42, reload:1.6, pellets:1, damage:81, color:0xbd79ff},
  {name:'Frostbite', max:4, interval:.84, reload:2.2, pellets:1, damage:139, color:0x55ffe0},
  {name:'Fencepost sniper',max:4,interval:1.12,reload:2.05,pellets:1,damage:175,color:0x62ffcb,tip:'Hold aim for 3× zoom. One precise headshot drops an unshielded rival.'},
  {name:'Hornet SMG',max:30,interval:.078,reload:1.42,pellets:1,damage:15,color:0xffc438,tip:'Rapid fire. Damage falls off beyond nine metres in duels.'},
  {name:'Barnstorm shotgun',max:2,interval:.39,reload:1.78,pellets:12,damage:16,color:0xff704e,range:13,tip:'Two barrels. Center a close hit for maximum damage.'},
  {name:'Orchard DMR',max:10,interval:.29,reload:1.55,pellets:1,damage:57,color:0xb99aff,tip:'2× zoom. Two headshots or four body hits in PvP.'},
  {name:'Trail pistol',max:9,interval:.235,reload:1.05,pellets:1,damage:34,color:0x68c5ff},
  {name:'Haymaker axe',max:1,interval:.36,reload:0,pellets:1,damage:145,color:0xff9955,range:2.85},
  {name:'Kickback',max:2,interval:.34,reload:1.64,pellets:9,damage:13,color:0xffbe56,range:10},
  {name:'Corn Crank',max:42,interval:.14,reload:2.35,pellets:1,damage:16,color:0xffdd47,range:36},
  {name:'Silo Driver',max:5,interval:.5,reload:1.8,pellets:1,damage:84,color:0x77eeff},
  {name:'Briar Broom',max:8,interval:.28,reload:1.95,pellets:5,damage:10,color:0xf77abc,range:19},
  {name:'Pea Whisper',max:14,interval:.15,reload:1.2,pellets:1,damage:22,color:0x94fa67,range:22},
  {name:'Bull Bell',max:3,interval:.48,reload:1.6,pellets:1,damage:72,color:0xff9856,range:33},
  {name:'Zip Cob',max:24,interval:.105,reload:1.45,pellets:1,damage:19,color:0x71ffaf,range:29},
  {name:'Sky Rooster',max:7,interval:.38,reload:1.76,pellets:1,damage:67,color:0xff6451},
  {name:'Twin Turnip',max:16,interval:.21,reload:1.68,pellets:1,damage:40,color:0xe28aff,range:45},
  {name:'Soda Pop',max:3,interval:.47,reload:1.72,pellets:1,damage:48,color:0x40eaff,range:16},
  {name:'Salt Shaker',max:4,interval:.34,reload:1.32,pellets:6,damage:12,color:0xffe6b4,range:11},
  {name:'Needle Rye',max:6,interval:.31,reload:1.23,pellets:1,damage:44,color:0xbbdb60,range:50}
];

// Assemble a colored voxel model in a single draw call.
export function model(build) {
  const pieces=[];
  function box(x,y,z,w,h,d,color) {
    const geo=new T.BoxGeometry(w,h,d).translate(x,y,z);
    const c=new T.Color(color), colors=[];
    for(let i=0;i<24;i++) colors.push(c.r,c.g,c.b);
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    pieces.push(geo);
  }
  build(box);
  const geometry=mergeGeometries(pieces);
  pieces.forEach(g=>g.dispose());
  return new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}));
}

const black=0x232338, barrel=0x343750, grey=0x6a7587, white=0xfffcf1, silver=0xbfc8da;
function hooves(b) {
  b(0,-14,9,12,17,13,black);
  b(0,-25,14,13,14,15,white);
  b(.3,-22,12,13,5,7,barrel);
  b(-10,-12,-14,12,10,14,black);
  b(-18,-18,-10,11,13,14,white);
  b(-20,-15,-10,7,5,9,black);
  b(-23,-23,-4,13,12,14,white);
  b(-23,-22,1,13.2,6,5,black);
}

function honeycomb() {
  const gold=0xffb522,light=0xffe04d,honey=0xff8417,amber=0xb94910;
  const gun=model(b=>{
    hooves(b);
    // Stepped, striped barrel with a heavy reinforcing collar.
    b(0,-1,-3,21,20,42,black);
    b(0,-1,3,22,15,26,gold);
    b(0,-1,3,18,20.6,26,light);
    b(0,-1,16,22,16,5,barrel);
    b(0,9.9,-5,13,1.5,15,black);
    b(0,10.8,-5,9,1,11,honey);
    for(const s of [-1,1]){
      b(11.3*s,-1,1,1,13,22,black);
      for(let row=0;row<2;row++)for(let i=0;i<3;i++){
        const z=-7+i*6.1+row*2.9, y=2.4-row*5.7;
        b(12*s,y,z,1,3.7,5.1,light);
        b(12*s,y,z,1,5.4,3.1,gold);
        b(12.6*s,y,z,.4,3.2,3.2,honey);
        b(12.86*s,y+.76,z,.18,1.5,2,0xffef80);
      }
      b(s*9,7.8,7,3,3,12,black);
      b(s*9,9.6,7,2,1,7,light);
    }
    const sleeve=(z,r,d,c)=>{
      b(0,-.5,z,r*2,1.24*r,d,c);
      b(0,-.5,z,1.24*r,r*2,d,c);
      b(0,-.5,z,1.67*r,1.67*r,d,c);
    };
    sleeve(-23,11,22,honey);
    sleeve(-14,12.5,6,barrel);
    sleeve(-19,11.6,4,light);
    sleeve(-23,11.7,4,black);
    sleeve(-27,11.6,4,gold);
    sleeve(-31,11.7,4,black);
    sleeve(-36,12,6,amber);
    sleeve(-36,12.3,5,light);
    sleeve(-42,13.1,6,black);
    sleeve(-42,13.5,2,grey);
    for(const s of [-1,1]){
      b(12.5*s,1,-13,1.2,5,3,gold);
      b(4*s,12.2,-34,2,1.6,12,amber);
      b(4*s,13.1,-34,2,.7,9,light);
    }
    b(0,13.9,-41,3,4,3,black);
    b(0,14.4,-39.4,1.6,2,.3,light);
  });
  // A little mechanical scout floats above the dispenser and flaps its wings.
  const bee=model(b=>{
    b(0,0,-1,11,9,12,black);
    b(0,.2,3.1,11.4,9.6,5.3,light);
    b(0,.2,-3,11.4,9.6,3.1,gold);
    b(0,-3.8,3,9.2,1.9,6,honey);
    b(0,-1.5,5.81,2.1,.78,.45,black);
    for(const s of [-1,1]){
      b(s*3.35,.7,5.8,1.8,3,.5,black);
      b(s*3.56,1.45,6.1,.6,.6,.14,white);
      b(s*4,-1.57,5.9,1.5,1,.4,0xff6942);
      b(s*3.6,5.8,1.7,.8,3,1,black);
      b(s*4.1,7.2,1.7,1.8,1.4,1.5,black);
    }
  });
  const wings=[-1,1].map(s=>{
    const wing=model(b=>{
      b(s*4,0,0,8,.78,4,0x87dfff);
      b(s*4.6,0,0,4.8,.86,6.3,0xacf7ff);
      b(s*5.5,.46,.37,2.4,.18,3.6,white);
    });
    wing.position.set(s*5.5,2.3,-2.4);
    bee.add(wing);
    return wing;
  });
  gun.add(bee);
  gun.userData.update=(clock,p)=>{
    bee.position.set(-1.4,18+.62*Math.sin(clock*4.7)+1.8*p.recoil,-6);
    bee.rotation.set(-.14,-.39+.09*Math.sin(clock*2.7),.036*Math.sin(clock*5));
    wings[1].rotation.z=.69+.38*Math.sin(clock*32);
    wings[0].rotation.z=-wings[1].rotation.z;
    bee.rotation.x-=p.recoil*.3;
  };
  return gun;
}

function stormCoil() {
  const amethyst=0x6d3fc5, violet=0xbd79ff, core=0xc9fcff, steel=0x454c75;
  const gun=model(b=>{
    hooves(b);
    // Twin magnet rails with a recessed energy channel.
    b(0,-1,3,19,13,33,black);
    b(0,1,4,15,15,28,amethyst);
    b(0,0,-21,13,8,33,steel);
    b(0,4.5,-25,6,1.6,34,black);
    b(0,5.4,-26,1.8,.3,38,core);
    for(const s of [-1,1]){
      b(s*7,1,-30,5,9,43,black);
      b(s*7,4.8,-28,4.2,4,37,amethyst);
      b(s*7,6.9,-30,1.7,.6,40,violet);
      b(s*7,7.3,-29,.67,.2,36,core);
      b(s*7,2,-49,6,13,7,steel);
      b(s*7,2,-47.3,6.4,13.4,1.25,core);
      b(s*7,9.4,-49,3,4,3,silver);
      b(s*7,9.5,-47.4,1.6,2,.45,core);
      for(let i=0;i<4;i++){
        const z=-15-i*7;
        b(s*7,.9,z,5.6,12,3,steel);
        b(s*7,5.5,z,6,4.2,1.3,silver);
      }
      b(s*10.2,2,1,3,10,24,silver);
      b(s*11.6,1,2,2.4,8,18,black);
      for(let k=0;k<5;k++)b(13*s,1,8-k*3.2,1,5.5,1.8,violet);
      b(s*9,5,9,3.8,6,9,steel);
    }
    b(0,9,1,24,3,14,black);
    b(0,10.7,1,12,1.2,10,steel);
    // Two high-voltage terminals, each with insulated windings and a steel cap.
    for(const s of [-1,1]){
      const x=s*9.5;
      b(x,16.6,-.8,3.2,12.8,4,core);
      for(let j=0;j<4;j++) b(x,11.4+j*2.6,-.8,5.3,1.3,6.1,amethyst);
      b(x,21.6,-.8,5.9,2,6.4,black);
      b(x,22.6,-.8,5,1.1,5.3,silver);
      b(x,23.6,-.8,3.6,1,3.6,steel);
      b(s*6,21.2,-.8,2.5,1.6,2,violet);
    }
  });
  // Three stepped paths alternate between the terminals as charge builds.
  const sparks=[[0,1,2,3,1,0,-1,-2,0,1,0],[0,-1,-2,0,1,3,2,1,-1,0,0],[0,-1,0,1,2,1,-1,-2,-1,1,0]].map(path=>{
    const spark=model(b=>{
      path.forEach((offset,i)=>{
        const prev=path[i-1]??0;
        b(i-5,21.2+(offset+prev)/2,-.8,1,Math.abs(offset-prev)+.8,.83,core);
      });
    });
    spark.material.emissive.setHex(violet);
    gun.add(spark);
    return spark;
  });
  const charge=model(b=>{
    for(const s of [-1,1])b(s*7,7.85,0,2.3,.58,3.8,core);
  });
  charge.material.emissive.setHex(violet);
  gun.add(charge);
  gun.userData.update=(clock,p)=>{
    const energised=!p.loading&&p.ammo[3]>0;
    const phase=Math.floor(clock*12)%3;
    sparks.forEach((spark,i)=>spark.visible=energised&&phase===i);
    charge.visible=energised;
    charge.position.z=-11-33*((clock*1.85)%1);
    gun.material.emissive.setRGB(.036*p.recoil,0,.1*p.recoil);
  };
  return gun;
}

function frostbite(){
  const navy=0x102a52,steel=0x24508a,blue=0x0a91d4,ice=0x55ffe0,frost=0xbafff5,snow=0xf2fdff;
  const gun=model(b=>{
    hooves(b);
    b(0,-1,3,20,17,36,navy);
    b(0,-1,2,23,12,29,steel);
    b(0,7.6,1,19,3,27,snow);
    b(0,8.9,-3,15,1.6,14,blue);
    b(0,10,-3,11,1,11,navy);
    b(0,10.7,-3,8,.6,8,ice);
    // Armoured breech, inset coolant pipes and a stepped ice nozzle.
    b(0,0,-24,18,14,21,blue);
    b(0,0,-26,13,18,20,ice);
    for(let j=0;j<3;j++){
      const z=-14-j*5;
      b(0,0,z,23,14,3,navy);
      b(0,0,z,16,20,3,navy);
      b(0,9.4,z,13,2.8,2.1,j===1?ice:snow);
    }
    for(const s of [-1,1]){
      b(s*10,6.2,2,3.6,3.6,24,steel);
      b(s*10,8,2,3.2,1.1,24,frost);
      b(s*12,-.8,2,2.1,9.8,21,navy);
      for(let i=0;i<4;i++){
        b(s*13.21,-.5,9-4.7*i,.66,7,3.21,blue);
        b(s*13.59,.5,9-4.7*i,.21,4.8,1.2,ice);
      }
      b(s*8,11.4,-3,4,6.1,10.4,navy);
      b(s*9,14.8,-3,4.2,3.4,8.6,blue);
      b(s*10,17,-3,3.5,3.5,6.8,ice);
      b(s*10.5,19.5,-3,2.15,2.4,3.8,frost);
      b(s*11,21.3,-3,1.35,1.3,1.6,snow);
      b(s*8,11.3,2.29,1.5,3,.33,ice);
      b(s*10,5.4,-27.7,3.2,7.1,11.2,navy);
      // Twin fangs framing the exit of the barrel.
      b(s*8,0,-37,5.45,17,12,steel);
      b(s*8,0,-43,5,13,5,blue);
      b(s*8,0,-47,3.7,9,4.3,ice);
      b(s*8,0,-50,2.11,5,3.2,frost);
      b(s*8,0,-52,1.23,2.31,1.9,snow);
    }
    b(0,0,-36,14,21,8,navy);
    b(0,0,-39,15,22,2,ice);
    b(0,0,-41,15.6,22.4,2.2,steel);
    b(0,0,-43,14,20,2.2,navy);
    b(0,12.3,-40,3.1,2.3,4,snow);
  });
  // The suspended snowflake shrinks as the magazine empties.
  const flake=model(b=>{
    b(0,0,0,2.6,2.6,2.6,blue);
    b(0,0,1.55,1.76,1.76,.83,snow);
    for(const s of [-1,1]){
      b(0,3.4*s,0,1.3,5.6,1.5,ice);
      b(3.4*s,0,0,5.6,1.3,1.5,ice);
      for(const t of [-1,1]){
        b(s*1.25,t*4.2,0,1.3,1.17,1.6,frost);
        b(s*4.2,t*1.25,0,1.17,1.3,1.6,frost);
        for(let i=1;i<=3;i++)b(i*s,i*t,0,1.1,1.1,1.21,i===3?snow:ice);
      }
    }
  });
  flake.rotation.order='YXZ';
  flake.rotation.y=-.51;
  flake.rotation.x=-.19;
  gun.add(flake);
  // Four bright barrel vents match the four shots in a full chamber.
  const cells=Array.from({length:4},(_,i)=>{
    const cell=model(b=>{
      b(0,0,0,12,1,1.7,frost);
      for(const s of [-1,1]){
        b(s*7,0,0,2.2,2,1.7,ice);
        b(s*10.95,-4.1,0,1.5,5.3,1.7,blue);
        b(s*11.82,-4.1,0,.42,3.5,1.28,ice);
      }
    });
    cell.position.set(0,10.15,-31.5+i*2.64);
    gun.add(cell);
    return cell;
  });
  gun.userData.update=(clock,p)=>{
    const charge=p.ammo[4]/4;
    flake.position.set(0,19.2+.79*Math.sin(clock*3.5)+2.2*p.recoil,-3);
    flake.rotation.z=clock*.64+p.recoil*1.32;
    flake.scale.setScalar(.65+.35*charge);
    flake.material.emissive.setRGB(0,.36*charge,.54*charge);
    cells.forEach((c,i)=>c.visible=i<p.ammo[4]);
  };
  return gun;
}

function blaster(index) {
  const glow=weapons[index].color, neon=index?0xff306d:0x04c3ed, cap=index?0xcf174e:0x127bc7;
  const gun=model(b=>{
    hooves(b);
    // Stock, trigger, casing and sights.
    b(0,-1,2,18,15,40,black);
    b(0,-6,1,19,5,41,grey);
    b(0,.6,2,21,13,32,white);
    b(0,7.7,2,18,2,29,silver);
    b(0,9,11,13,2,14,black);
    b(0,3,19,19,13,5,barrel);
    b(0,3,22,16,9,1,black);
    b(0,3,22.6,11,3,.4,glow);
    b(0,0,-16,21,17,6,barrel);
    b(0,0,-20,17,14,4,black);
    b(0,0,-21,17.2,14.2,1.5,glow);
    for(const s of [-1,1]){
      b(s*6,11,13,3,4,4,barrel);
      b(s*6,11.5,15.1,1.7,1.8,.3,glow);
      b(s*10,0,1,2,10,24,black);
      b(s*11,0,1,1,6.8,21,cap);
      for(let k=0;k<5;k++){
        b(s*11.6,0,k*4.1-7.3,1,6,2.9,neon);
        b(s*12.15,.6,k*4.1-7.3,.15,4.7,1.7,glow);
        b(s*12.3,1.9,k*4.1-7.3,.15,2,.8,0xffffff);
      }
      for(const z of [-12,14]) b(s*10.65,3,z,.42,1.4,1.5,grey);
    }
    if(index===0) {
      b(0,0,-29,15,14,14,barrel);
      b(0,0,-26,16,15,4,white);
      b(0,.5,-34,18,17,8,black);
      b(0,.5,-34,18.4,17.4,1.6,neon);
      b(0,.5,-39,19,18,5,barrel);
      b(0,.5,-39,16,18.25,3,grey);
      b(0,10,-37,3,4,3,black);
      b(0,10,-35.4,1.6,2,.45,glow);
    } else {
      for(const s of [-1,1]){
        b(s*6,0,-27,11,12,18,barrel);
        b(s*6,0,-33,11.5,12.6,2,neon);
        b(s*6,0,-38,12,14,7,black);
        b(s*6,0,-39,12.2,14.3,3,grey);
        b(s*6,7,-37,3,3,4,cap);
      }
      b(0,-6,-25,25,7,11,cap);
      for(let i=0;i<3;i++) b(0,-6,-22-i*3,26,8,1.5,black);
    }
    // Milk reservoir and refill cap.
    b(0,9,-5,15,3,16,barrel);
    b(0,10.7,-5,13,1,13,grey);
    b(0,15.5,-5,11,10,11,index?0xff93b3:0xffebca);
    b(0,20.8,-5,11,2,11,index?0xffdfe5:0xfff9ea);
    b(0,22.3,-5,9,1.5,9,silver);
    b(0,23.5,-5,7,1,7,white);
    b(0,25,-5,8.5,2.3,8.5,cap);
    b(0,26.4,-5,8.5,.8,8.5,neon);
    b(-3,17.5,.6,1.45,6,.24,0xffffff);
    b(-3,13,.6,1.45,1.45,.24,0xffffff);
    for(let i=0;i<3;i++) b(-5.6,14+i*2.5,-6.2,.4,.65,i===2?4:2.5,index?0xd84b76:0xd6b990);
  });
  return gun;
}

// Release the trigger for a moment and the flywheel winds down.
export function reloadPartner(hero,kit,finisher){
 const slot=kit?.find(id=>id!==finisher);
 if(slot===undefined||slot===10||!kit.includes(finisher))return 0;
 const capacity=weapons[slot].max;
 const rounds=Math.min(Math.ceil(capacity/3),capacity-hero.ammo[slot]);
 hero.ammo[slot]+=rounds;
 return rounds;
}
export function cadence(p,now){
  if(p.slot===19){
    // A short first gap, then a recovery. Tapping cannot skip the recovery.
    const second=p.twinReady&&now-p.twinAt<.34;
    p.twinReady=!second;p.twinAt=now;
    return second?.34:.08;
  }
  p.twinReady=false;
  if(p.slot!==12){p.crank=0;return weapons[p.slot].interval}
  p.crank=now-(p.lastKernel??-1)<.32?Math.min(6,(p.crank||0)+1):0;
  p.lastKernel=now;
  return weapons[12].interval-.012*p.crank;
}
function fieldGun(i){
 const c=weapons[i].color;
 return model(b=>{
  hooves(b);
  if(i===10){
   b(0,4,1,5,44,5,0x985534);b(0,18,-3,7,10,15,barrel);
   b(0,17,-14,5,16,10,c);b(0,17,-20,3,19,3,silver);return;
  }
  if(i===11){
   // Brass break-action, twin bores, ribbed walnut grip and flip sight.
   b(0,-2,5,13,10,18,0x823a29);b(0,-2,10,14,11,4,0xc56e39);
   b(0,1,-3,19,11,14,black);b(0,1,-3,20,8,10,c);
   b(0,-5,-17,16,6,13,0xa45426);
   for(let z=-12;z>-24;z-=3)b(0,-6,z,17,5,1,0x6c3525);
   for(const s of [-1,1]){
    b(s*4.6,3,-19,8,8,27,barrel);b(s*4.6,7,-19,5,.65,26,grey);
    b(s*4.6,3,-30,9,9,4,c);b(s*4.6,3,-33,7,7,3,black);
    b(s*5,8,0,2,4,3,silver);b(s*5,10,0,2,1,3,0xff5537);
    b(s*10,1,-3,1,4,4,black);
   }
   b(0,8,-27,2,3,3,c);return;
  }
  if(i>=12){
   const wood=0x86442f, brass=0xffca62;
   b(0,0,2,13,13,24,black);b(0,1,2,14,8,21,c);
   b(0,-6,6,11,6,14,wood);b(0,7,0,9,2,16,barrel);
   for(const s of [-1,1]){
    b(s*4,9,6,2,4,3,black);b(s*4,11,6,2,1,3,c);
    for(let j=0;j<3;j++)b(s*7.2,1,6-j*4,1,5,2,barrel);
   }
   if(i>=17){
    const len=[31,53,41,24,22,36][i-17];
    for(const x of i===19?[-4,4]:[0]){
     b(x,1,-len/2,6,7,len,barrel);
     b(x,1,-len+3,8,9,4,c);b(x,1,-len,5,6,3,black);
    }
    if(i===17){
     for(let j=0;j<4;j++)b(0,2,-12-4*j,11,11,2,j%2?c:brass);
     for(const s of [-1,1])for(let j=0;j<3;j++)b(8*s,4+j*2,5+j*3,2,3,7,c);
    }else if(i===18){
     b(0,10,-4,6,5,12,grey);b(0,14,-4,9,8,22,black);b(0,14,8,6,6,2,brass);
     for(let j=0;j<5;j++)b(0,6+j%2*2,-23-j*5,5,9,4,c);
     b(0,-4,-23,11,6,27,wood);
    }else if(i===19){
     for(const s of [-1,1]){
      b(s*8,0,-12,8,13,17,0x883c9a);b(s*8,0,-12,9,9,19,c);
      b(s*9,8,-10,4,5,5,0x85da62);b(s*11,11,-10,4,4,3,0x59a949);
     }
    }else if(i===20){
     b(0,1,-16,12,12,10,0x287389);b(0,1,-16,13,13,6,white);
     for(const s of [-1,1]){
      b(9*s,0,1,6,17,8,c);b(9*s,0,1,7,9,9,0xe33452);b(9*s,10,1,5,3,5,silver);
     }
    }else if(i===21){
     b(0,0,-14,15,14,13,grey);b(0,0,-19,16,15,3,c);
     b(0,11,-6,10,9,9,white);b(0,16,-6,11,3,10,grey);
     for(let j=-1;j<2;j++)b(j*3,18,-6,1,1,2,black);
    }else{
     b(0,11,-3,6,7,15,black);b(0,11,5,4,4,2,c);
     for(const s of [-1,1])for(let j=0;j<4;j++)b(s*(4+j),5,-26+j*4,3,3,6,j%2?c:brass);
    }
   }else if(i===12){
    for(const x of [-4,4])for(const y of [-3,4])b(x,y,-25,6,6,39,barrel);
    for(const z of [-37,-17])b(0,0,z,17,17,4,0x408957);
    for(let j=0;j<6;j++)for(let k=-1;k<=1;k++)b(k*5,7,-12-j*4,4,3,3,k?c:brass);
    b(-12,-3,0,10,19,18,0x397149);b(-17,-3,0,2,13,12,c);
   }else if(i===13){
    b(0,0,-31,7,8,51,grey);b(0,0,-53,10,10,8,black);
    for(let j=0;j<6;j++)b(0,0,-17-j*5,10,11,2,c);
    b(0,10,-3,4,6,15,black);b(0,14,-3,10,9,25,barrel);b(0,14,10,7,6,2,c);
    b(0,-4,-14,13,6,25,wood);
   }else if(i===14){
    for(let k=-1;k<=1;k++){
     b(k*6,1,-21,5,8,31,barrel);b(k*6,1,-34,6,9,3,c);
     for(let j=0;j<3;j++)b(k*6,6,-16-j*6,3,4+j,3,0x68ba81);
    }
    b(0,-5,-19,19,5,17,wood);
   }else if(i===15){
    b(0,1,-16,5,6,20,silver);b(0,1,-24,8,9,15,0x234e40);
    for(let j=0;j<4;j++)b(0,1,-18-j*4,9,10,1,c);
    for(let j=0;j<3;j++)b(0,10,-1-j*6,5,5,5,c);
   }else{
    b(0,1,-15,8,9,15,grey);
    for(let j=0;j<4;j++)b(0,1,-20-j*3,10+j*2,10+j*2,3,j===3?brass:wood);
    b(0,11,-27,2,5,3,c);
    for(const s of [-1,1])b(8*s,0,-2,4,12,12,brass);
   }
   return;
  }
  const len=[60,34,44,50,23][i-5];
  b(0,0,0,12,11,23,black);b(0,3,0,13,6,21,c);
  b(0,7,6,4,3,6,grey);
  for(const x of i===7?[-4,4]:[0]){
   b(x,1,-len/2,6,6,len,barrel);b(x,1,-len+3,7,7,5,c);
  }
  if(i===5||i===8){
   b(0,9,0,4,6,9,black);b(0,13,-2,8,8,21,grey);
   b(0,13,9,9,9,4,black);b(0,13,11,6,6,1,c);
  }
  if(i===6)b(0,-10,-8,6,18,8,grey);
  if(i!==9)b(0,-2,-18,13,6,13,c);
 });
}
export function makeHands() {
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,1,.01,3);
  const sun=new T.DirectionalLight(0xfff6da,2.16);
  sun.position.set(-2,4,1.4);
  scene.add(sun,new T.HemisphereLight(0xf8f9ff,0xffd0ac,2.18));
  const pivot=new T.Group(), guns=[blaster(0),blaster(1),honeycomb(),stormCoil(),frostbite(),...weapons.slice(5).map((_,i)=>fieldGun(i+5))];
  for(const gun of guns)gun.scale.setScalar(.008);
  const pulse=new T.PointLight(0x86eaff,0,.74,1.2);
  pulse.position.set(-.17,.084,-.34);
  scene.add(pivot);
  pivot.add(...guns,pulse);
  const flash=new T.Mesh(new T.BoxGeometry(.084,.084,.12),new T.MeshBasicMaterial({color:0xeeffff}));
  pivot.add(flash);
  const whiteLight=new T.Color(0xffffff);
  const muzzleZ=[-.375,-.375,-.402,-.46,-.45,-.49,-.28,-.36,-.41,-.2,-.16,-.285,-.37,-.48,-.31,-.27,-.26,-.27,-.45,-.35,-.21,-.2,-.31],kick=[.064,.105,.118,.079,.121,.14,.038,.15,.069,.057,.12,.18,.044,.108,.078,.042,.133,.042,.104,.059,.115,.096,.069];

  function draw(renderer,player,clock,aspect) {
    const f=Math.min(1,Math.max(.55,aspect/1.55));
    camera.aspect=aspect;
    camera.fov=54+(1-f)*43;
    camera.updateProjectionMatrix();
    const {slot,recoil,step,running,loading,swap,mooing}=player;
    const lower=loading ? Math.sin(Math.PI*loading/weapons[slot].reload) : 0;
    const walk=running*.012, k=recoil*kick[slot];
    pivot.position.set(.327*f+Math.sin(step)*walk+lower*.054,-.264-(1-f)*.18+Math.sin(clock*2)*.004+Math.cos(2*step)*walk*.65-.17*lower-.36*swap-.14*mooing+k*.15,-.535+k);
    pivot.rotation.set(.135+k*1.05+.29*lower, .369*f+lower*.26,-.06-lower*.69+Math.sin(step)*walk*1.3);
    guns.forEach((g,i)=>g.visible=i===slot);
    guns[slot].userData.update?.(clock,player);
    pulse.color.setHex(weapons[slot].color);
    pulse.intensity=recoil*.48;
    if(slot===10)pivot.rotation.x-=recoil*1.35;flash.visible=slot!==10&&recoil>.49;
    flash.position.z=muzzleZ[slot];
    flash.material.color.setHex(weapons[slot].color).lerp(whiteLight,.55);
    flash.rotation.z=clock*93;
    renderer.clearDepth();
    renderer.render(scene,camera);
  }
  return {draw,scene};
}
