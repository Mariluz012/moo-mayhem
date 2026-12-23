import {tactic,tactics} from './motion.js';
import {badge} from './insignia.js';
import {optics} from './sights.js';
import {weapons} from './arsenal.js';
import {mainSlots,backups,validKit,peak,headDamage,maxRange,coopHit} from './duel.js';
import {weaponUnlocks,fieldPerks} from './campaign.js';
export function setupKit(progress){
 const $=id=>document.getElementById(id);
 const key='moo.loadout.'+(progress.dev?'dev':'normal');
 let data={};
 try{data=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(data))}catch{}};
 const solo=()=>validKit([mainSlots.includes(data.special)&&data.special>=5?data.special:progress.data.preferred,data.back]);
 const net=()=>validKit(data.net);
 const ability=net=>tactic(data[net?'netSkill':'skill']);
 const tips=[
  'Track moving targets with steady automatic fire.',
  'A wider spread and six shells give you room to miss.',
  'Hit a clustered group to splash nearby enemies.',
  'Line up enemies and fire through the entire row.',
  'Slow a target, then follow up as they try to escape.',
  'Hold aim for 3× zoom. Take your time between shots.',
  'Chase at close range. Damage drops after 9 m in PvP.',
  'Aim center mass up close. Swap after the second shot.',
  'Hold aim for 2× zoom and chain precise hits.',
  'Finish a wounded rival while your main gun is empty.',
  'Dash into reach and swing. No ammo required.',
  'A double-barrel secondary. Shoot down to launch upward or behind you for speed.',
  'Hold fire to spin up from 7 to 15 shots per second. Keep firing to stay hot.',
  'Hits harder at 20 m or more. Two distant body hits drop a rival.',
  'Sweep doorways with five thorns per shell. Keep moving between shots.',
  'Suppressed shots leave no firing ping on XL radar. Flank and finish.',
  'Three heavy shots. Land a headshot and finish with a body hit.',
  'Run 23% faster while equipped. Keep fights inside 12 m.',
  'Shoot from 3 m above your target to boost damage. Try High Perch.',
  'Hold fire for fast pairs. Track through the pause between pairs.',
  'Fire to boost forward. Stack three shots while skating.',
  'Six grains per shell. Punish a chase at point-blank range.',
  'A scoped pocket rifle. Land two headshots from up to 50 m in PvP.'
 ];
 const roles=['All-rounder','Scattergun','Splash','Piercing','Slow','Sniper','Rapid fire','Double barrel','Marksman','Sidearm','Melee','Double barrel','Flywheel','Long range','Scattergun','Suppressed','Hand cannon','Light SMG','High ground','Paired fire','Booster','Scattergun','Pocket rifle'];
 const tint=i=>'#'+weapons[i].color.toString(16).padStart(6,'0');
 const picture=i=>'<i class="gunArt" data-art="'+i+'"></i>';
 let online=false;
 const lobby=document.createElement('button');
 lobby.id='netLoadout';
 $('netKit').append(lobby);
 function summary(){
  $('loadout').querySelector('i').dataset.art=solo()[0];
  $('loadout').querySelector('b').innerHTML=badge(ability(false))+ability(false).name;
  $('returnKit').innerHTML=net().map(i=>'<span>'+picture(i)+weapons[i].name+'</span>').join('')+'<span>'+badge(ability(true))+ability(true).name+'</span>';
  lobby.innerHTML=net().map(i=>'<span>'+picture(i)+weapons[i].name+'</span>').join('')+'<span>'+badge(ability(true))+ability(true).name+'</span><b>Edit ›</b>';
 }
 summary();
 function draw(isOnline=false,matchMode){
  online=isOnline;
  const pair=online?net():solo();
  const root=$('kitList'),info=$('kitInfo');
  const mode=matchMode??$('mode').selectedIndex;
  $('outfit').hidden=matchMode!==undefined;
  $('trialArena').hidden=$('tryKit').hidden=online||document.body.dataset.state==='over';
  const coop=online&&[0,1,5].includes(mode);
  const pvp=online&&!coop;
  const wide=pvp&&+(matchMode===undefined?$('map').value:$('map').dataset.match)>=32;
  $('kitMode').textContent=online?(coop?'Co-op · Base gear':'PvP · No upgrades'):'Campaign';
  root.replaceChildren();
  $('tactics').replaceChildren();
  const abilityPreview=t=>{
   info.style.setProperty('--accent',t.color);
   info.innerHTML='<div class="gunStage skillStage"><strong>Ability</strong>'+badge(t)+'<small>'+t.delay+'s cooldown</small></div><h3>'+t.name+'</h3><p>'+t.tip+'</p><div class="gunMeta">'+t.trick+'</div><small>'+(mode===4&&online?'Disabled in Hide and Seek':'One ability per loadout')+'</small>';
  };
  function preview(i){
   const g=weapons[i],melee=i===10,locked=!online&&!progress.dev&&weaponUnlocks[i]>progress.data.cleared;
   info.style.setProperty('--accent',tint(i));
   const damage=pvp?peak[i]:coop?coopHit(i,2):g.damage*g.pellets;
   const perk=fieldPerks[i];
   const bonus=perk?((progress.dev?progress.data.masterAll:progress.data.cleared>=perk[0])?"Active":"Stage "+perk[0])+" · "+perk[1]:"Base damage before upgrades";
   const head=pvp&&!melee;
   const bars=[[head?'Body':'Damage',damage,online?190:200],['Rate',+(1/g.interval).toFixed(1),13],['Reach',pvp?maxRange(i,wide):(g.range||80),wide?145:80]];
   info.innerHTML='<div class="gunStage"><small>'+optics[i].join(' ')+'×</small><strong>'+roles[i]+'</strong>'+picture(i)+'</div><h3>'+g.name+'</h3><p>'+tips[i]+'</p>'+
    bars.map(([label,value,max],j)=>'<div class="gunStat">'+label+'<em style="--fill:'+Math.min(100,value/max*100)+'%"></em><span>'+value+['','/s',' m'][j]+'</span></div>').join('')+
    '<div class="gunMeta">'+(melee?'Unlimited swings':g.max+' rounds · '+g.reload+'s reload')+'</div><small>'+
    (locked?'Unlock after stage '+weaponUnlocks[i]:head?'Headshot · '+headDamage[i]+' damage':pvp?'Peak damage · No headshot bonus':coop?'Close-range damage':bonus)+'</small>';
  }
  function paint(){
   const t=ability(online);
   for(const el of $('tactics').children)el.setAttribute('aria-pressed',String(t.id===el.dataset.skill));
   $('equipped').textContent=pair.map(i=>weapons[i].name).join('  +  ')+'  /  '+t.name;
   summary();
   for(const el of root.querySelectorAll('button'))el.setAttribute('aria-pressed',String(pair.includes(+el.dataset.slot)));
  }
  for(const [n,slots] of [mainSlots,backups].entries()){
   const row=document.createElement('div');
   row.className=n?'backupGrid':'mainGrid';
   root.insertAdjacentHTML('beforeend','<h4>'+(n?'02 &nbsp; Secondary':'01 &nbsp; Main weapon')+'</h4>');
   root.append(row);
   for(const i of slots){
    const locked=!online&&!progress.dev&&weaponUnlocks[i]>progress.data.cleared;
    const b=document.createElement('button');
    b.dataset.slot=i;b.style.setProperty('--accent',tint(i));
    b.setAttribute('aria-disabled',String(!!locked));
    b.innerHTML=picture(i)+'<span>'+weapons[i].name+'</span>'+(locked?'<small>Stage '+weaponUnlocks[i]+'</small>':'');
    b.onfocus=b.onpointerenter=()=>preview(i);
    b.onclick=()=>{
     preview(i);
     if(locked)return;
     pair[n]=i;
     if(online)data.net=pair;
     else if(n)data.back=i;
     else{data.special=i;if(i<5)progress.equip(i)}
     save();paint();
    };
    row.append(b);
   }
  }
  for(const t of tactics){
   const b=document.createElement('button');
   b.dataset.skill=t.id;b.style.setProperty('--accent',t.color);
   b.innerHTML=badge(t)+'<span>'+t.name+'</span>';
   b.onfocus=b.onpointerenter=()=>abilityPreview(t);
   b.onclick=()=>{
    data[online?'netSkill':'skill']=t.id;save();paint();abilityPreview(t);
   };
   $('tactics').append(b);
  }
  $('kit').scrollTop=0;
  const presets=$('presets');
  presets.replaceChildren();
  for(const [title,main,back,skill] of [['Harvester',12,16,'feed'],['Lookout',13,15,'glide'],['Stampede',14,11,'rush'],['Speedster',17,20,'skate'],['Sky Ace',18,21,'perch'],['Outlaw',19,22,'buck']]){
   const button=document.createElement('button');
   button.textContent=title;
   button.title=[weapons[main].name,weapons[back].name,tactic(skill).name].join(' + ');
   button.onclick=()=>{
    pair[0]=main;pair[1]=back;
    if(online)data.net=pair;
    else{data.special=main;data.back=back}
    data[online?'netSkill':'skill']=skill;
    save();paint();preview(main);
   };
   presets.append(button);
  }
  paint();preview(pair[0]);
 }
 return {solo,net,summary,ability:n=>ability(n).id,online:()=>online,open:draw,equip(slot){data.special=slot;save();summary()}};
}
