import {bounty,supplyHint} from './bounty.js';
import {bosses,regions,routes,mutators,ruleTips,upgrades,stageGoal,starCount,totalStages,weaponRankIndex,rushUnlock,mastery} from './campaign.js';
import {specials,specialTips} from './hazards.js';

const $=id=>document.getElementById(id);
const tint=['#91e555','#ef9465','#ffd34e','#86edff','#ca99ff','#ff8064'];
const accentColors=['#72eaff','#ff8eaf','#ffdd53','#7bc7ff','#ff926d','#ff7474','#ffbc18','#cc96ff','#68fbd0','#ff9ce0','#55ffe0','#95f7ec'];
const stars=mask=>[1,2,4].map(bit=>'<i class="star '+(bit&mask?'earned':'')+'"></i>').join('');
const tabs=['chooseStage','gear','skills','rushMode'];
const categories=[[],weaponRankIndex,[2,8,11,3,4,5,9]];

export function renderShop(tab,stage,progress,choose,purchase,equip){
  const stats=progress.data,dev=progress.dev;
  $('shop').textContent=dev?'Dev shop':'Shop • '+stats.coins;
  $('start').lastChild.textContent=stage===1?'Play':'Stage '+stage;
  $('wallet').innerHTML='<span class="coin"></span> '+(dev?'Free':stats.coins+' coins')+' <i class="star earned"></i> '+progress.stars+' / '+totalStages*3;
  $('hunt').textContent=(stats.bells[stage-1]?'Bells found':'Find 3 bells • +35 coins')+'  •  '+progress.hunts+'/'+totalStages+' hunts • Link all 3 in 18s to recharge skills';
  const rush=tab===3;
  const task=bounty(stage),done=stats.bounties[stage-1],card=$('bountyCard');
  card.hidden=rush;
  card.textContent=(done?'✓ '+task.name+' complete':task.need+' '+task.goal+'  +'+task.reward+' coins')+'\n'+supplyHint(progress.contracts);
  $('shopTitle').textContent=tab===0?'Stages':rush?'Boss Rush':'Farm shop';
  $('atlas').hidden=tab!==0;
  $('goods').hidden=tab===0||rush;
  $('goods').classList.toggle('guns',tab===1);
  $('roster').hidden=!rush;
  tabs.forEach((id,i)=>$(id).setAttribute('aria-pressed',String(i===tab)));
  $('atlas').replaceChildren();
  $('goods').replaceChildren();
  if(tab===0){
    regions.forEach((region,r)=>{
      const row=document.createElement('div');
      row.className='region';
      row.style.setProperty('--area',tint[r]);
      row.innerHTML='<span>'+region+'</span>';
      for(let j=1;j<=4;j++){
        const id=r*4+j, b=document.createElement('button');
        const marks=stats.stars[id-1];
        if(stats.bounties[id-1])b.classList.add('paid');
        b.disabled=id>progress.available;
        b.setAttribute('aria-pressed',String(id===stage));
        b.setAttribute('aria-label','Stage '+id+', '+region+', '+starCount(marks)+' stars'+(b.disabled?', locked':''));
        b.innerHTML=id+'<small>'+(b.disabled?'<i class="lock"></i>':stars(marks))+'</small>';
        if(stats.bells[id-1])b.className='gilded';
        b.onclick=()=>{choose(id);$('atlas').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
        row.append(b);
      }
      $('atlas').append(row);
    });
  }else if(rush){
    const roster=$('roster');
    roster.innerHTML=bosses.map((name,i)=>'<button style="--area:'+tint[i]+'" aria-pressed="false"><i></i><span>'+name+'</span><small>'+specials[i]+'</small></button>').join('');
    Array.from(roster.children).forEach((card,i)=>{
      card.onclick=()=>{
        for(const item of roster.children)item.setAttribute('aria-pressed',String(item===card));
        $('threat').innerHTML='<b>'+bosses[i]+' · '+specials[i]+'</b>'+specialTips[i];
      };
    });
  }else{
    categories[tab].forEach((i,n)=>{
      const [name,desc,,max,gate]=upgrades[i];
      const b=document.createElement('button'),full=stats.ranks[i]>=max;
      b.disabled=progress.locked(i)||full||stats.coins<progress.cost(i);
      b.style.setProperty('--accent',accentColors[i]);
      const cost=progress.locked(i)?'Clear S'+gate:full?'Max':dev?'Free':progress.cost(i)+' coins';
      const label=tab===1?(n+1)+' · ':'';
      b.innerHTML='<span>'+label+name+' <em>'+stats.ranks[i]+'/'+max+'</em><small>'+desc+'</small></span><strong>'+cost+'</strong>';
      b.dataset.upgrade=i;
      b.onclick=()=>{purchase(i);$('goods').querySelector('[data-upgrade="'+i+'"]').focus({preventScroll:true})};
      if(tab===1){
        const select=document.createElement('button');
        select.className='equip';
        select.dataset.weapon=n;
        select.disabled=progress.locked(i);
        select.setAttribute('aria-label','Start with '+name);
        select.setAttribute('aria-pressed',String(stats.preferred===n));
        select.textContent=select.disabled?'Locked':stats.preferred===n?'Starter':'Equip';
        select.onclick=()=>{equip(n);$('goods').querySelector('[data-weapon="'+n+'"]').focus({preventScroll:true})};
        $('goods').append(select);
        const m=mastery[n],earned=progress.mastered(n);
        const line=document.createElement('small');
        line.className='mastery';
        line.textContent=(earned?'Mastered':dev?'At max':'S'+m.stage+' • '+stats.kills[n]+'/'+m.kills+' KOs')+' · '+m.perk;
        b.firstElementChild.append(line);
      }
      $('goods').append(b);
    });
  }
  const area=Math.floor((stage-1)/4), rule=(stage-1)%mutators.length;
  $('vista').dataset.area=area;
  $('destination').innerHTML='<small>'+regions[area]+'</small>'+routes[(stage-1)%4];
  $('rule').innerHTML='<b>'+mutators[rule]+'</b>'+ruleTips[rule];
  $('threat').innerHTML='<b>'+bosses[area]+' · '+specials[area]+'</b>'+specialTips[area];
  const best=stats.times[stage-1], mask=stats.stars[stage-1];
  $('goals').innerHTML=['Clear'+(best?' · '+(best/1000).toFixed(1)+'s':''),stageGoal(stage)+'s or less','≤ 3 hits'].map((name,i)=>
    '<span><i class="star '+(mask&(1<<i)?'earned':'')+'"></i>'+name+'</span>').join('');
  if(tab===2)$('hunt').textContent=progress.canGuard||dev||stats.cleared>=3?
    'Beacon '+(dev||progress.hunts>=8?'III • Max power':progress.hunts>=3?'II • 8 hunts for III':'I • 3 hunts for II'):'Clear stage 3 for Herd Beacon';
  else if(mask||dev)$('hunt').textContent=(stats.bells[stage-1]?'Bells found':'3 bells +35')+' • Bonus flags on waves 1, 3, 5';
  $('prev').disabled=stage===1;
  $('next').disabled=stage>=progress.available;
  $('launch').textContent='Play stage '+stage;
  $('launch').disabled=rush&&!progress.canRush;
  if(rush){
    const r=stats.rush;
    $('rule').innerHTML='<b>Six bosses • One life</b>Choose an arena. Recover 10 HP per round.';
    $('threat').innerHTML='<b>Scout your rivals</b>Select a portrait for a survival tip.';
    $('goals').innerHTML='<span>Best '+r.waves+'/6</span><span>Wins '+r.won+'</span><span>'+(r.best?(r.best/1000).toFixed(1)+'s best':'Unranked')+'</span>';
    $('hunt').textContent=r.won?'Rush clear • +65 coins':'First clear • +150 coins';
    $('launch').textContent=progress.canRush?'Start rush':'Clear stage '+rushUnlock;
  }
  $('devTools').hidden=!dev;
  $('devBoss').hidden=rush;
  $('devSkip').disabled=stage===progress.available;
}
