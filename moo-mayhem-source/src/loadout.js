import {optics} from './sights.js';
import {weapons} from './arsenal.js';
import {mainSlots,backups,validKit,peak,reach,coopHit} from './duel.js';
import {weaponUnlocks,fieldPerks} from './campaign.js';
export function setupKit(progress){
 const $=id=>document.getElementById(id);
 const key='moo.loadout.'+(progress.dev?'dev':'normal');
 let data={};
 try{data=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(data))}catch{}};
 const solo=()=>validKit([mainSlots.includes(data.special)&&data.special>=5?data.special:progress.data.preferred,data.back]);
 const net=()=>validKit(data.net);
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
  'Dash into reach and swing. No ammo required.'
 ];
 const roles=['All-rounder','Scattergun','Splash','Piercing','Slow','Sniper','Rapid fire','Double barrel','Marksman','Sidearm','Melee'];
 const tint=i=>'#'+weapons[i].color.toString(16).padStart(6,'0');
 const picture=i=>'<i class="gunArt" data-art="'+i+'"></i>';
 let online=false;
 const lobby=document.createElement('button');
 lobby.id='netLoadout';
 $('netKit').append(lobby);
 function summary(){
  lobby.innerHTML=net().map(i=>'<span>'+picture(i)+weapons[i].name+'</span>').join('')+'<b>Edit ›</b>';
 }
 summary();
 function draw(isOnline=false){
  online=isOnline;
  const pair=online?net():solo();
  const root=$('kitList'),info=$('kitInfo');
  const mode=$('mode').selectedIndex;
  const coop=online&&[0,1,5].includes(mode);
  const pvp=online&&!coop;
  $('kitMode').textContent=online?(coop?'Co-op · Base gear':'PvP · No upgrades'):'Campaign';
  root.replaceChildren();
  function preview(i){
   const g=weapons[i],melee=i===10,locked=!online&&!progress.dev&&weaponUnlocks[i]>progress.data.cleared;
   info.style.setProperty('--accent',tint(i));
   const damage=pvp?peak[i]:coop?coopHit(i,2):g.damage*g.pellets;
   const perk=fieldPerks[i];
   const bonus=perk?((progress.dev?progress.data.masterAll:progress.data.cleared>=perk[0])?"Active":"Stage "+perk[0])+" · "+perk[1]:"Base damage before upgrades";
   const head=pvp&&![1,7,10].includes(i);
   const bars=[['Damage',damage,online?190:200],['Rate',+(1/g.interval).toFixed(1),13],['Reach',pvp?reach[i]:(g.range||80),80]];
   info.innerHTML='<div class="gunStage"><small>'+optics[i].join(' ')+'×</small><strong>'+roles[i]+'</strong>'+picture(i)+'</div><h3>'+g.name+'</h3><p>'+tips[i]+'</p>'+
    bars.map(([label,value,max],j)=>'<div class="gunStat">'+label+'<em style="--fill:'+Math.min(100,value/max*100)+'%"></em><span>'+value+['','/s',' m'][j]+'</span></div>').join('')+
    '<div class="gunMeta">'+(melee?'Unlimited swings':g.max+' rounds · '+g.reload+'s reload')+'</div><small>'+
    (locked?'Unlock after stage '+weaponUnlocks[i]:head?'Headshot · '+Math.round(damage*1.5)+' damage':pvp?'Peak damage · No headshot bonus':coop?'Close-range damage':bonus)+'</small>';
  }
  function paint(){
   for(const el of root.querySelectorAll('button'))el.setAttribute('aria-pressed',String(pair.includes(+el.dataset.slot)));
  }
  for(const [n,slots] of [mainSlots,backups].entries()){
   const row=document.createElement('div');
   row.className=n?'backupGrid':'mainGrid';
   root.insertAdjacentHTML('beforeend','<h4>'+(n?'02 &nbsp; Backup':'01 &nbsp; Main weapon')+'</h4>');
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
     if(online){data.net=pair;summary()}
     else if(n)data.back=i;
     else{data.special=i;if(i<5)progress.equip(i)}
     save();paint();
    };
    row.append(b);
   }
  }
  root.onpointerleave=()=>preview(pair[0]);
  paint();preview(pair[0]);
 }
 return {solo,net,online:()=>online,open:draw,equip(slot){data.special=slot;save()}};
}
