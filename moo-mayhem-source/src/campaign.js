export const bosses=['Big Earl','Red Ryder','The Reaper','Frost Jack','King Cob','Cinder Smith'];
export const regions=['Green Acres','Dust Valley','Amber Orchard','Frost Fields','Moon Ranch','Ember Forge'];
export const mutators=['Open pasture','Heavy hay','Moonlight surge','Rich harvest','Stampede'];
export const ruleTips=[
  'Wide lanes and fewer places to hide.',
  'Double stacks block shots. Dash around them.',
  'Low gravity lets you jump over tall bales.',
  'Every knockout pays double coins.',
  'Farmers arrive faster and rush in packs.'
];
export const totalStages=regions.length*4;
export const rushUnlock=12;
export const guardUnlock=8;
export const weaponRankIndex=[0,1,6,7,10];
export const stageGoal=stage=>85+5*Math.floor((stage-1)/4);
export const stageStars=(stage,seconds,hits)=>1|(seconds<=stageGoal(stage)?2:0)|(hits<=3?4:0);
export const starCount=mask=>(mask&1)+((mask>>1)&1)+((mask>>2)&1);
export const routes=['Barn Run','Hay Maze','Tomato Rush','Last Stand'];
export const skyColors=[0xffffff,0xffc495,0xffabc3,0xc1e9ff,0x685597,0xff774c];
export const upgrades=[
 ['Milk Blaster','+20% damage per rank',30,10],
 ['Berry Burst','+25% pellet damage per rank',30,10],
 ['Power Moo','+15 damage and −0.6s cooldown',45,5],
 ['Shell Bell','Block damage for 4s at each wave start',90,1],
 ['Quick Draw','Reload 35% faster • Rank 2: volley reload',105,2],
 ['Life Bloom','Heal 5 HP per KO • Rank 2: Moo collects a medic pack',180,2],
 ['Honeycomb','Honey blasts slow groups. +18% damage.',55,6,2],
 ['Storm Coil','Pierces enemies in a line. +20% damage.',70,6,6],
 ['Hoof Dash','Cut dash cooldown by 0.5 seconds.',40,4],
 ['Thunder Hooves','Dash strikes nearby farmers for 55 HP.',135,1,4],
 ['Frostbite','Freezes groups. +15% damage.',90,6,12],
 ['Milk Guard','Reflect shots for 2.5s. −1s cooldown.',75,4,guardUnlock]
];
export const weaponUnlocks=weaponRankIndex.map(i=>upgrades[i][4]||0);
// Mastery follows actual use, independent of how coins are spent.
export const mastery=[
  {stage:10,kills:70,perk:'KOs refund 3 shots'},
  {stage:12,kills:55,perk:'10 pellets per shot'},
  {stage:14,kills:50,perk:'Extra damage to sticky targets'},
  {stage:16,kills:45,perk:'Lightning chains to a neighbor'},
  {stage:18,kills:40,perk:'Frozen targets take +100 damage'}
];

const integer=(n,max)=>Number.isSafeInteger(n)?Math.min(max,Math.max(0,n)):0;
export function campaign(dev=false){
  const key=dev?'bessie-dev-campaign':'bessie-campaign';
  let old={};
  try{old=JSON.parse(localStorage.getItem(key))||{}}catch{}
  const cleared=integer(old.cleared,totalStages);
  // Preserve the original six rank indices and give old clears their first star.
  const data={
    coins:integer(old.coins,Number.MAX_SAFE_INTEGER),cleared,
    ranks:upgrades.map((u,i)=>integer(old.ranks?.[i],u[3])),
    preferred:integer(old.preferred,weaponUnlocks.length-1),
    kills:mastery.map((m,i)=>integer(old.kills?.[i],m.kills)),
    ...(dev?{masterAll:old.masterAll===true}:{}),
    stars:Array.from({length:totalStages},(_,i)=>i<cleared||dev&&old.stars?.[i]?integer(old.stars?.[i],7)|1:0),
    rush:{best:integer(old.rush?.best,86400000),won:integer(old.rush?.won,999999),
      waves:integer(old.rush?.waves,bosses.length),score:integer(old.rush?.score,Number.MAX_SAFE_INTEGER)},
    times:Array.from({length:totalStages},(_,i)=>integer(old.times?.[i],86400000)),
    bounties:Array.from({length:totalStages},(_,i)=>(dev||i<=cleared)&&old.bounties?.[i]===true),
    bells:Array.from({length:totalStages},(_,i)=>old.bells?.[i]===true)
  };
  if(!dev&&weaponUnlocks[data.preferred]>cleared)data.preferred=0;
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}};
  return {
    dev,data,
    restore(backup){Object.assign(data,backup);return save()},
    get available(){return dev?totalStages:Math.min(totalStages,data.cleared+1)},
    get stars(){return data.stars.reduce((sum,n)=>sum+starCount(n),0)},
    get contracts(){return data.bounties.filter(Boolean).length},
    get hunts(){return data.bells.filter(Boolean).length},
    get canRush(){return dev||data.cleared>=rushUnlock},
    get canGuard(){return dev||data.cleared>=guardUnlock},
    equip(slot){
      if(!Number.isInteger(slot)||slot<0||slot>=weaponUnlocks.length||(!dev&&data.cleared<weaponUnlocks[slot]))return false;
      data.preferred=slot;
      save();
      return true;
    },
    mastered(slot){
      if(!mastery[slot])return false;
      if(dev)return data.masterAll;
      const m=mastery[slot];
      return data.cleared>=m.stage&&data.kills[slot]>=m.kills;
    },
    // KO coins are saved immediately after the counter changes.
    credit(slot){
      if(!mastery[slot])return false;
      if(dev||data.kills[slot]>=mastery[slot].kills)return false;
      data.kills[slot]++;
      return this.mastered(slot);
    },
    finishRush(waves,seconds,score){
      if(!this.canRush)return 0;
      const r=data.rush;
      r.waves=Math.max(r.waves,waves);
      r.score=Math.max(r.score,score);
      let prize=0;
      if(waves===bosses.length){
        prize=r.won?65:150;
        r.won++;
        r.best=Math.min(r.best||Infinity,Math.ceil(seconds*1000));
      }
      this.earn(prize);
      return prize;
    },
    hunt(stage){
      if(data.bells[stage-1])return 0;
      data.bells[stage-1]=true;
      this.earn(35);
      return 35;
    },
    earn(n){data.coins+=n;save()},
    win(stage,seconds=Infinity,hits=Infinity){
      const index=stage-1, fresh=!(data.stars[index]&1);
      const mask=stageStars(stage,seconds,hits);
      const bonus=(fresh?50:15)+20*starCount(mask&~data.stars[index]&6);
      data.stars[index]|=mask;
      const ms=Math.ceil(seconds*1000);
      if(Number.isFinite(ms))data.times[index]=Math.min(ms,data.times[index]||Infinity);
      if(!dev)data.cleared=Math.max(data.cleared,stage);
      this.earn(bonus);
      return bonus;
    },
    cost(i){return dev?0:upgrades[i][2]+data.ranks[i]*12},
    locked(i){return !dev&&data.cleared<(upgrades[i][4]||0)},
    buy(i){
      const cost=this.cost(i);
      if(this.locked(i)||data.coins<cost||data.ranks[i]>=upgrades[i][3])return false;
      data.coins-=cost;data.ranks[i]++;save();return true;
    },
    tune(max){
      if(!dev)return;
      data.ranks=upgrades.map(u=>max?u[3]:0);
      data.masterAll=max;
      save();
    }
  };
}

// Earned only in campaign. Online arenas are constructed without progress.
export const fieldPerks={
 5:[10,'KOs refund a sniper round'],
 6:[6,'KOs restore 6 SMG rounds'],
 7:[12,'KOs refresh dash'],
 8:[8,'KOs restore 25 jet fuel'],
 9:[2,'KOs charge Power Moo by 2s'],
 10:[4,'KOs heal 12 HP'],
 17:[6,'KOs refresh dash'],
 18:[10,'KOs restore 35 fuel'],
 19:[8,'KOs return a pair'],
 20:[4,'KOs refill a can'],
 21:[7,'KOs heal 8 HP'],
 22:[9,'KOs recharge ability by 2s'],
 12:[7,'KOs return 8 kernels'],
 13:[14,'KOs recharge ability by 3s'],
 14:[9,'KOs heal 6 HP'],
 15:[3,'KOs restore 20 fuel'],
 16:[11,'KOs reload one shell'],
 11:[5,'KOs recharge ability by 2s']
};
export function fieldBonus(progress,slot,hero){
 if(!progress||!fieldPerks[slot])return;
 if(!(progress.dev?progress.data.masterAll:progress.data.cleared>=fieldPerks[slot][0]))return;
 switch(slot){
  case 5:hero.ammo[5]=Math.min(4,hero.ammo[5]+1);break;
  case 6:hero.ammo[6]=Math.min(30,hero.ammo[6]+6);break;
  case 7:hero.dash=0;break;
  case 8:hero.fuel=Math.min(100,(hero.fuel??100)+25);break;
  case 9:hero.moo=Math.max(0,hero.moo-2);break;
  case 17:hero.dash=0;break;
  case 18:hero.fuel=Math.min(100,hero.fuel+35);break;
  case 19:hero.ammo[19]=Math.min(16,hero.ammo[19]+2);break;
  case 20:hero.ammo[20]=Math.min(3,hero.ammo[20]+1);break;
  case 21:hero.hp=Math.min(100,hero.hp+8);break;
  case 22:hero.cd=Math.max(0,hero.cd-2);break;
  case 12:hero.ammo[12]=Math.min(42,hero.ammo[12]+8);break;
  case 13:hero.cd=Math.max(0,hero.cd-3);break;
  case 14:hero.hp=Math.min(100,hero.hp+6);break;
  case 15:hero.fuel=Math.min(100,hero.fuel+20);break;
  case 16:hero.ammo[16]=Math.min(3,hero.ammo[16]+1);break;
  case 11:hero.cd=Math.max(0,(hero.cd||0)-2);break;
  case 10:hero.hp=Math.min(100,hero.hp+12);break;
 }
}
