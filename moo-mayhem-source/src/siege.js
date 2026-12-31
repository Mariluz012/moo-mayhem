// Flag sites are inside the perimeter fence, near the existing spawn lanes.
const sites=[[0,10],[-15,-8],[14,12]];
export function flagSite(nav,wave){
 const [x,z]=sites[wave-1];
 for(let i=0;i<9;i++)for(let j=-i;j<=i;j++)for(const k of [-i,i]){
  for(const [dx,dz] of [[j,k],[k,j]]){
   const p={x:x+dx,z:z+dz,y:0};
   if(Math.abs(p.x)>20||Math.abs(p.z)>20)continue;
   nav.slide(p,0,0,1.6);
   if(p.x===x+dx&&p.z===z+dz)return {...p,value:0,contested:false};
  }
 }
 throw Error('Missing flag site');
}
export function defendFlag(site,enemy){
 if(!site||Math.hypot(enemy.x-site.x,enemy.z-site.z)>4)return;
 if(site.value<1){
  site.boost=3;
  return 'Flag boost ready';
 }
 if(site.aid<5&&(site.repairs||0)<2){
  site.repairs=(site.repairs||0)+1;site.aid++;
  return 'Infirmary +1 pulse';
 }
}
export function seeksInfirmary(medic,site,players){
 if(site?.value!==1||!site.aid||!(medic.bandages>=0&&medic.bandages<3)||medic.hp<=0||medic.stun)return false;
 return Math.hypot(medic.x-site.x,medic.z-site.z)<=18&&
  !players.some(p=>p.hp>0&&Math.hypot(p.x-site.x,p.z-site.z)<=4);
}
export function capture(site,players,bots,dt){

 const nearby=p=>p.hp>0&&Math.hypot(p.x-site.x,p.z-site.z)<=4;
 const allies=players.filter(nearby).length;
 site.contested=bots.some(nearby);
 if(site.value>=1){
  site.approaching=!allies&&bots.some(b=>seeksInfirmary(b,site,players));
  const raider=site.aid&&!allies&&bots.find(b=>nearby(b)&&b.bandages>=0&&b.bandages<3&&!b.stun);
  if(raider){
   site.raidTime=(site.raidTime||0)+dt;
   if(site.raidTime>=3){
    site.aid--;raider.bandages++;site.raidTime=0;
   }
  }else site.raidTime=0;
  if(!site.aid||site.contested||!players.some(p=>nearby(p)&&p.hp<100))return false;
  site.aidTime+=dt;
  if(site.aidTime>=1){
   site.aidTime-=1;
   site.aid--;
   for(const p of players)if(nearby(p))p.hp=Math.min(100,p.hp+8);
  }
  return false;
 }
 if(allies&&!site.contested){
  const boosted=Math.min(dt,site.boost||0);
  site.boost=(site.boost||0)-boosted;
  const previous=site.value;
  site.value=Math.min(1,site.value+(dt+boosted)*(1+.5*(allies-1))/8);
  const duration=site.value===1?4:previous<.5&&site.value>=.5?2:0;
  if(duration)for(const p of players){
   if(nearby(p))p.shield=Math.max(p.shield||0,duration);
  }
 }
 if(site.value===1){site.aid=5;site.aidTime=0}
 return site.value===1;
}
