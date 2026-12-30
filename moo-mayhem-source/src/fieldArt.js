import * as T from 'three';
import {fieldPlan} from './fields.js';

// Reuse the pasture's batched voxel builder. One mesh per obstacle lets the
// renderer cull whole buildings outside the view, including portal views.
export function makeField(id,{box,at,beam,flush},random){
 const plan=fieldPlan(id),{r,blocks,pads,base,path,trim,ink}=plan;
 const farm=id===7,rail=id===8,city=id===9,hangar=id===10,atrium=id===11,citadel=id===12;
 const side=[-1,1],dark=0x252646,milk=0xfff1c7,cyan=0x55ffea;
 box(0,-.35,0,r*2+8,.68,r*2+8,base);
 for(let i=0;i<(atrium?0:1550);i++){
  const x=(random()*2-1)*r,z=(random()*2-1)*r;
  box(x,-.014,z,.4+random()*2,.014,.5+random(),random()<.5?ink:path);
 }
 flush('Terrain',false);
 for(let axis=0;axis<2;axis++)at(0,0,0,axis*Math.PI/2,()=>{
  for(const x of [0,r*.52,-r*.52]){
   box(x,.002+axis*.006,0,x?6:10,.01,r*2,path);
   for(const s of side)box(x+s*(x?3:5),.02,0,.17,.018,r*2,city?0x928cff:ink);
   if(!farm)for(let z=-r;z<r;z+=6)box(x,.03,z,.12,.014,2,trim);
  }
  if(city)for(const s of side)for(let i=-4;i<5;i++)box(i,.045,s*7,.59,.01,2,milk);
  if(rail&&axis===0)for(const x of [-6,6]){
   for(let z=-r;z<r;z+=1.6)box(x,.046,z,3.7,.07,.31,0x6b4338);
   for(const s of side)box(x+s*1.35,.1,0,.16,.13,2*r,0x554954);
  }
 });
 if(hangar){
  for(const s of side){
   box(0,.045,36*s,54,.022,38,0x576378);
   for(const x of [-6,6])box(x,.067,36*s,.23,.02,40,trim);
   for(let i=-18;i<19;i+=3)box(i,.07,36*s,1.6,.02,.18,milk);
   // Landing marks on the apron.
   for(const x of [-52,52]){
    box(x,.05,0,14,.02,14,0x344254);
    for(const t of side)box(x+t*2,.08,0,1,.025,8,trim);
    box(x,.08,0,5,.025,1,trim);
   }
  }
 }
 if(atrium){
  for(let i=-88;i<=88;i+=8){
   box(i,.05,0,.11,.02,180,ink);box(0,.05,i,180,.02,.11,ink);
  }
  for(const s of side)for(const k of [26,28,65]){
   box(s*k,.07,0,.16,.02,k*2,trim);box(0,.07,s*k,k*2,.02,.16,trim);
  }
 }
 if(id===13)for(const s of side){
  box(0,.047,s*36,94,.02,9,0x338e96);
  for(let x=-44;x<=44;x+=8)box(x,.066,s*36,3,.015,.28,0x95f4df);
 }
 if(citadel)for(let j=0;j<32;j++)at(0,0,0,j*Math.PI/16,()=>{
  for(const radius of [25,54,86])box(0,.055,radius,radius*.195,.025,.48,ink);
 });
 flush('Routes',false);
 // Landmark silhouettes sit beyond the playable perimeter.
 const rotors=[];
 for(let j=0;j<4;j++){
  at(0,0,0,j*Math.PI/2,()=>{
   for(let i=-r;i<=r;i+=8){
    const h=(city||atrium?18:rail?12:6)+random()*(city||atrium?48:17);
    const z=-r-18-random()*10;
    box(i,h*.5,z,11,h,13,city||atrium?0x383860:hangar?0x526074:citadel?0x9a5345:rail?0xad513c:0x66a341);
    if(city||atrium){
     for(let y=3;y<h;y+=5)box(i,y,z+6.55,8,.74,.18,random()<.55?0x8571f2:0x5496d2);
     box(i,h+2,z,1,4,1,0xff679b);
    }else if(rail||hangar||citadel){
     box(i,h,z,11.5,2,13.4,hangar?0x82969e:0xf19757);
     box(i,h*.66,z,11.2,1.4,13.2,hangar?trim:0x803a39);
    }else{
     box(i,4,-r-7,1.6,8,1.6,0x8d542f);
     box(i,9,-r-7,7,6,7,0x509539);
     box(i,13,-r-7,4,3,4,0x91c23e);
    }
   }
   for(let i=0;i<=16;i++){
    const x=-r+i*r/8;
    box(x,6,-r-.28,.46,12,.5,dark);
    box(x,12,-r-.28,.91,.62,.91,cyan);
    if(i<16)for(const y of [.55,1.6,12])box(x+r/16,y,-r-.28,r/8,y>2?.09:.4,.22,y>2?trim:farm?0x975431:dark);
   }
   if(farm){
    box(25,11,-r-9,5.8,22,6,milk);
    box(25,22,-r-9,7,3,7,0xb93d35);
    box(25,24,-r-9,4,1,4,0xe9603d);
   }
   if(rail){
    for(const x of [-15,15])box(x,10,-r-6,2,20,2,dark);
    box(0,21,-r-6,44,2,3,trim);
    box(12,16,-r-6,.4,9,.4,dark);
    box(12,12,-r-6,6,4,4,0xc34332);
   }
  });
  flush('Horizon',false);
  if(farm){
   for(let n=0;n<4;n++)at(0,0,0,0,()=>{
    box(0,5,0,.66,11,.56,dark);
    box(1.4,7,0,2.35,7,.28,milk);
    box(1.4,10,0,2.45,1,.33,0xe44739);
   },n*Math.PI/2);
   box(0,0,0,2,2,1.2,trim);
   const m=flush('Windmill',false);m.rotation.order='YXZ';m.rotation.y=j*Math.PI/2;
   m.position.set(25,20,-r-5).applyAxisAngle(new T.Vector3(0,1,0),m.rotation.y);
   rotors.push(m);
  }
 }
 for(const {x,z,w,d,h,kind,bottom=0} of blocks){
  const accent=atrium?((z||x)>0?0x47fff4:trim):hangar?((z||x)>0?trim:0xff7543):(x||z)>0?city?0x45f6ff:trim:city?0xff62a9:0xff7649;
  if(kind==='vent'){
   const height=h-bottom;
   box(x,bottom+height/2,z,w,height,d,0x343951);
   for(let i=.45;i<height-.4;i+=.55)box(x,bottom+i,z,w+.12,.13,d+.12,0x697a9c);
   box(x,h-.4,z,w+.18,.35,d+.18,accent);
   box(x,h,z,w-.7,.04,d-.7,0x858faa);
   flush('Roof equipment');continue;
  }
  if(bottom){
   const bridge=kind==='bridge';
   box(x,(h+bottom)/2,z,w,h-bottom,d,bridge?0x513d82:ink);
   box(x,h-.05,z,w-.4,.12,d-.4,hangar?0x788696:0x685699);
   for(const s of side){
    box(x+s*w/2,h-.4,z,.14,.3,d,accent);
    box(x,h-.4,z+s*d/2,w,.3,.14,accent);
    box(x+s*(w/2-.6),h,z,.22,.055,d,accent);
    box(x,h,z+s*(d/2-.6),w,.055,.22,accent);
   }
   // Recessed light strips and beams make the underside easy to read.
   for(let i=-w/2+2;i<w/2;i+=8){
    box(x+i,bottom,z,.4,.10,d,dark);
    for(let j=-d/2+3;j<d/2;j+=8)box(x+i,bottom-.06,z+j,.56,.05,4,bridge?accent:0xfffbd9);
   }
   flush(kind);continue;
  }
  box(x,.055,z,w+.68,.015,d+.68,ink);
  at(x,0,z,0,()=>{
   if(kind==='hangar'||kind==='cargo'){
    const wall=kind==='hangar',paint=wall?0x636f83:(x>0?0xb64432:0x216791);
    box(0,h/2,0,w,h,d,paint);
    for(let i=-w/2+.4;i<w/2;i+=wall?2:1)box(i,h/2,0,.18,h,d+.11,wall?0x435067:ink);
    for(let j=-d/2+.4;j<d/2;j+=wall?2:1)box(0,h/2,j,w+.11,h,.18,wall?0x435067:ink);
    for(const y of [.3,h-.3])box(0,y,0,w+.15,.45,d+.15,dark);
    box(0,h*.72,0,w+.18,wall?1:.24,d+.18,accent);
    if(wall){
     for(const s of side)box(s*(w/2-.25),h/2,0,.55,h,d+.25,accent);
     for(const s of side)for(let i=-w/2+2;i<w/2-1;i+=3){
      box(i,h*.53,s*d/2,2.55,2,.2,dark);
      box(i,h*.53,s*d/2,2.13,1.6,.23,0x8bd5de);
     }
    }
   }else if(kind==='kiln'){
    box(0,h/2,0,w,h,d,0x9e5033);
    for(let y=1;y<h;y+=3)box(0,y,0,w+.1,.24,d+.1,0x613b35);
    for(const s of side){
     box(0,2.1,s*d/2,w*.56,4,.16,ink);
     for(let i=-2;i<=2;i++)box(i*w*.09,2,s*d/2,.22,2.8,.22,trim);
    }
    box(0,h-.3,0,w+.25,.6,d+.25,0x72a499);
   }else if(id===13){
    box(0,h/2,0,w,h,d,kind==='pier'?0x4e6764:0x547879);
    for(const y of [.5,h-1])box(0,y,0,w+.12,.55,d+.12,trim);
    for(const s of side){
     box(s*(w/2-.4),h/2,0,.65,h,d+.08,ink);
     if(kind==='pump')for(let y=2;y<h-2;y+=3)box(0,y,s*d/2,w-3,.8,.2,0xffd462);
    }
   }else if(atrium){
    const pillar=kind==='column',outer=kind==='facade';
    box(0,h/2,0,w,h,d,pillar?0x423663:0x302554);
    for(const y of [.4,h-.4])box(0,y,0,w+.15,.45,d+.15,accent);
    if(pillar){
     for(const s of side)for(const t of side)box(s*w*.41,h/2,t*d*.41,.24,h,.24,accent);
     box(0,h*.5,0,w+.16,h*.66,d+.16,0x64659c);
    }else{
     for(let y=2;y<h-1;y+=5){
      box(0,y,0,w+.07,2,d+.07,0x527bb1);
      box(0,y+1,0,w+.16,.19,d+.16,accent);
     }
     for(let i=-w/2+.4;i<w/2;i+=4)box(i,h/2,0,.36,h,d+.1,ink);
     for(let j=-d/2+.4;j<d/2;j+=4)box(0,h/2,j,w+.1,h,.36,ink);
     if(!outer)box(0,h,0,w-.4,.04,d-.4,0xa38ebd);
    }
   }else if(citadel){
    const spire=kind==='spire';
    box(0,h/2,0,w,h,d,spire?0x402940:0x89423c);
    for(let y=1;y<h-1;y+=3)box(0,y,0,w+.1,.3,d+.1,0x63353d);
    for(const s of side)for(const t of side)box(s*(w/2-.6),h/2,t*(d/2-.6),1.4,h,1.4,0xc46d45);
    for(const y of [.6,h-1.4])box(0,y,0,w+.24,.7,d+.24,trim);
    if(spire)for(let j=0;j<4;j++)at(0,0,0,j*Math.PI/2,()=>{
     for(const s of side){
      box(8*s,h/2,13,2,h,.17,0xb34d37);
      box(8*s,h/2,13,.48,h-.65,.21,trim);
     }
     for(let k=0;k<4;k++){
      const y=8+12*k;
      for(const s of side)beam(0,y+3,4*s,y,13,.94,.29,k%2?0xff8146:trim);
     }
    });
    box(0,h,0,w-.4,.05,d-.4,0xc58051);
    if(spire)for(let j=0;j<4;j++)at(0,0,0,j*Math.PI/2,()=>{
     box(0,h+.045,9,18.5,.025,.64,trim);
     box(0,h+.045,5,10.5,.025,.64,ink);
    });
   }else if(kind==='barn'){
    box(0,h/2,0,w,h,d,0xc02d32);
    for(let i=-w/2+.4;i<w/2;i+=.8)box(i,h*.5,0,.2,h-.4,d+.06,0xec5038);
    for(const s of side){
     box(s*(w/2-.22),h*.5,0,.5,h,d+.16,milk);
     for(let k=-d/2+2;k<d/2;k+=4){
      box(s*w/2,h*.54,k,.1,2.5,2.6,milk);box(s*w/2,h*.54,k,.14,2,2,dark);
      box(s*w/2,h*.54,k,.18,2,.16,milk);
     }
     const zz=s*d/2;
     box(0,2.29,zz,5,4.6,.12,milk);box(0,2.2,zz,4.5,4.4,.18,0x843636);
     beam(-2, .22,2,4.2,zz,.24,.23,milk);beam(-2,4.2,2,.22,zz,.24,.23,milk);
     box(0,h-.5,zz,w,.48,.16,milk);
    }
    box(0,h-.13,0,w+.28,.31,d+.28,dark);
   }else if(kind==='silo'){
    box(0,h/2,0,w,h,d,0xa2c0c5);
    for(let i=1;i<h;i+=2)box(0,i,0,w+.07,.16,d+.07,0x526078);
    box(0,h-1,0,w+.14,1.7,d+.14,0xf0433c);
    box(0,h-.2,0,w+.22,.44,d+.22,milk);
    for(let i=1;i<h;i++)box(0,i,d/2,1.35,.13,.16,dark);
   }else if(kind==='hay'){
    box(0,h/2,0,w,h,d,0xffb225);
    for(let y=.5;y<h;y+=.7)box(0,y,0,w+.05,.18,d+.05,0xffd24b);
    for(const s of side)box(w*s*.32,h/2,0,.24,h+.04,d+.15,0x955038);
   }else if(kind==='mesa'||kind==='ore'){
    box(0,h/2,0,w,h,d,0xb14d3a);
    for(let i=0;i<h;i+=1.5)box(0,i+.35,0,w+.12,.6,d+.12,[0x95383a,0xe06e46,0xbe4938][Math.floor(i/1.5)%3]);
    box(0,h-.36,0,w+.18,.8,d+.18,0xfeae60);
    for(const s of side)box(w*.39*s,h/2,0,.72,h-.3,d+.19,0xe28046);
   }else if(kind==='car'){
    box(0,h/2,0,w,h,d,dark);
    for(let i=-d/2+.6;i<d/2;i+=1.2)box(0,h/2,i,w+.12,h-.88,1,accent);
    for(const s of side)box(0,2,d*s/2,w-.6,2.7,.06,accent);
    box(0,h-.08,0,w+.14,.2,d+.16,0x78819b);
   }else{
    box(0,h/2,0,w,h,d,kind==='tower'?0x26284e:0x514887);
    for(let y=1.65;y<h-.48;y+=2.5){
     box(0,y,0,w+.06,1.14,d+.06,0x455791);
     for(const s of side){
      for(let i=-w/2+.8;i<w/2-.4;i+=2)if(random()>.44)box(i,y,s*d/2,1.15,.75,.09,accent);
      for(let i=-d/2+.8;i<d/2-.4;i+=2)if(random()>.44)box(s*w/2,y,i,.09,.75,1.15,accent);
     }
    }
    for(const s of side)box(s*(w/2-.4),h/2,0,.4,h,d+.2,dark);
    box(0,h-.35,0,w+.19,.38,d+.19,accent);
    box(0,h,0,w-.5,.04,d-.5,0x69709e);
   }
   // Bright, short corner caps mark accessible grapple edges.
   for(const s of side)for(const t of side)box(s*(w/2-.5),h, t*(d/2-.5),1,.14,1,cyan);
  });
  flush(kind);
 }
 for(const {x,z,high} of pads)at(x,.16,z,0,()=>{
  const glow=high?0xffcf26:cyan;
  if(high)for(const s of side)for(const t of side){
   box(s*2.22,.6,t*2.22,.35,1.2,.35,dark);
   for(const y of [.38,.8,1.22])box(s*2.22,y,t*2.22,.38,.19,.38,glow);
  }
  box(0,-.05,0,4.8,.16,4.8,dark);
  for(const s of side){
   box(s*2.24,.06,0,.26,.08,4.75,glow);box(0,.06,s*2.24,4.75,.08,.26,glow);
   for(let k=0;k<4;k++)for(const t of side)box(s*(1.72-k*.28),.07,t*(k*.28+.2),.33,.1,.34,glow);
  }
  box(0,.08,0,1,.1,1,0xffffff);
 });
 flush('Spring plates',false);
 for(let i=0;i<34;i++){
  const angle=i*Math.PI/17,dist=(r+25+random()*18)/Math.max(Math.abs(Math.sin(angle)),Math.abs(Math.cos(angle)));
  const x=Math.cos(angle)*dist,z=Math.sin(angle)*dist;
  box(x,33,z,16,1.4,7,city?0x8f86df:milk);box(x+3,34,z,7,1.5,6,city?0x8884d9:milk);
 }
 const clouds=flush('Clouds',false);
 return {field:plan,obstacles:blocks,update(t){
  clouds.position.x=10*Math.sin(t*.04);
  for(const m of rotors)m.rotation.z=t*.38;
 }};
}
