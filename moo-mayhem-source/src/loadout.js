import {weapons} from './arsenal.js';
import {mainSlots,backups,validKit} from './duel.js';
import {weaponUnlocks} from './campaign.js';
export function setupKit(progress){
 const $=id=>document.getElementById(id);
 const key='moo.loadout.'+(progress.dev?'dev':'normal');
 let data={};
 try{data=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(data))}catch{}};
 const solo=()=>validKit([mainSlots.includes(data.special)&&data.special>=5?data.special:progress.data.preferred,data.back]);
 const net=()=>validKit(data.net);
 function draw(online){
  const root=$(online?'netKit':'kitList');
  root.replaceChildren();
  const pair=online?net():solo();
  function info(){
   const g=weapons[pair[0]];
   if(!online){
    $('kitInfo').textContent=g.name+'  •  '+g.max+' rounds  •  '+g.reload+'s reload — '+(g.tip||'Upgrade this weapon in the farm shop.');
    $('kitInfo').style.borderColor='#'+g.color.toString(16).padStart(6,'0');
   }
  }
  for(const [i,ids] of [mainSlots,backups].entries()){
   const label=document.createElement('label'),select=document.createElement('select');
   label.textContent=i?'Backup':'Main';
   select.id=(online?'online':'solo')+(i?'Backup':'Main');
   for(const slot of ids){
    const locked=!online&&!progress.dev&&weaponUnlocks[slot]>progress.data.cleared;
    const opt=new Option(weapons[slot].name+(locked?' • Clear '+weaponUnlocks[slot]:''),slot);
    opt.disabled=locked;select.add(opt);
   }
   select.value=pair[i];
   select.onchange=()=>{
    if(select.selectedOptions[0]?.disabled){select.value=pair[i];return}
    pair[i]=Number(select.value);
    if(online)data.net=pair;
    else if(i)data.back=pair[i];
    else{data.special=pair[0];if(pair[0]<5)progress.equip(pair[0])}
    save();info();
   };
   label.append(select);root.append(label);
  }
  info();
 }
 draw(true);
 return {solo,net,open:()=>draw(false),equip(slot){data.special=slot;save()}};
}
