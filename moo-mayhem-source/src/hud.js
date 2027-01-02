import {drawRadar} from './radar.js';
import {tactic} from './motion.js';
import {primed} from './beacon.js';
import {badge} from './insignia.js';
import {sight} from './sights.js';
import {flagHint} from './flag.js';
import {bosses} from './campaign.js';
import {Vector3} from 'three';
import {weapons} from './arsenal.js';
const $=id=>document.getElementById(id);
const set=(id,value)=>{
  const el=$(id), text=String(value);
  if(el.textContent!==text)el.textContent=text;
};
const pos=new Vector3();

export class Hud {
  constructor(){
    this.hints=Array.from({length:12},()=>$('edgeHints').appendChild(document.createElement('i')));
    this.cells=Array.from({length:18},()=>$('clips').appendChild(document.createElement('i')));
  }
  clear(){
    $('numbers').replaceChildren();
    this.announce('',0);
  }
  announce(message,seconds){
    set('feed',message);
    this.timer=seconds;
  }
  points(x,z,score,camera){
    pos.set(x,1.97,z).project(camera);
    const point=document.createElement('div');
    point.textContent='+'+score;
    const onScreen=Math.abs(pos.x)<.9&&Math.abs(pos.y)<.88&&pos.z<1;
    point.style.left=(onScreen?50+pos.x*50:50)+'%';
    point.style.top=(onScreen?50-pos.y*50:42)+'%';
    $('numbers').appendChild(point);
    point.addEventListener('animationend',()=>point.remove(),{once:true});
  }
  update(game,dt){
    const {wave,hero:p,cam,score,hurt,hit,hitKill,pending,enemies,breakTime}=game;
    const gun=weapons[p.slot], ammo=p.ammo[p.slot];
    $('beaconMeter').hidden=$('beacon').hidden=!game.beaconEnabled;
    if(game.beaconEnabled){
      const field=game.onlineField||game.field;
      const seconds=Math.ceil(field?.left||0);
      set('beaconText',primed(field)?'Burst • '+seconds+'s':seconds?'Arming '+field.pulses+'/3':game.energy>=100?'Beacon':'Beacon '+Math.floor(game.energy)+'%');
      $('beacon').style.opacity=primed(field)||game.energy>=100?1:.56;
      set('beaconIcon',primed(field)?'Burst':seconds|| (game.energy>=100?'+':Math.floor(game.energy)+'%'));
    }
    set('objective',game.flag&&!game.breakTime?(game.flag.value<1?'Bonus flag '+Math.floor(game.flag.value*100)+'% • ':'')+flagHint(game.flag,p):'');
    set('hp',p.hp);
    $('life').style.width=p.hp+'%';
    set('score',score.toLocaleString('en-US'));
    const task=game.contract;
    $('bountyMeter').hidden=!task;
    if(task)set('bountyMeter',task.goal+'  '+task.count+'/'+task.need+' • +'+task.reward);
    set('runStats',Math.floor(game.time)+'s • +'+game.earned+' coins • '+game.hitsTaken+' hits'+(game.waveStartHits===game.hitsTaken&&!game.course?' • Clean sweep':' '));
    set('bells',(game.practice?.safe?'Invincible • ':'')+(game.rush?'Boss Rush':'Bells '+game.stashes.count+'/3'+(game.stashes.count<3&&game.relayUntil>game.time?' • Relay '+Math.ceil(game.relayUntil-game.time)+'s':'')+(game.chain?' • '+(game.chain===6?'Deadeye ✓':'Aim '+game.chain+'/6'):'')));
    set('danger',game.hazards.warning);
    set('dashState',p.dash?'Dash '+p.dash.toFixed(1)+'s':'Dash');
    $('rush').style.opacity=Math.min(1,p.dashing*6);
    $('dash').style.opacity=p.dash?.48:1;
    $('dashMeter').style.opacity=p.dash?.75:1;
    const {active,cooldown}=game.guard;
    $('guard').hidden=$('guardMeter').hidden=!game.guardUnlocked;
    if(game.guardUnlocked){
      set('guardState',active?'Reflect '+active.toFixed(1):cooldown?'Guard '+Math.ceil(cooldown)+'s':'Guard');
      $('guard').style.opacity=$('guardMeter').style.opacity=active||!cooldown?1:.53;
    }
    set('wave',(game.rush?'Rush • Boss ':'S'+game.stage+' • Wave ')+wave+'/'+game.waveCount);
    const left=enemies.length+pending.length;
    set('left',breakTime?'Next in '+Math.ceil(breakTime):left+' left');
    $('hurt').style.opacity=Math.min(1,hurt*2);
    $('hit').style.opacity=Math.min(1,hit*12);
    $('hit').style.color=game.hitHead?'#ffdf44':hitKill?'#ffb028':'white';
    const spread=1+(p.slot===1?.31:0)+p.recoil*.36;
    $('reticle').style.transform='translate(-50%,-50%) scale('+spread+')';
    this.timer-=dt;
    $('feed').style.opacity=Math.min(1,Math.max(0,this.timer*3));
    $('controlsHint').style.opacity=game.time>6?0:1;
    set('prompt',active?'Reflecting!':p.loading?'Reloading...':p.shield?'Shield '+Math.ceil(p.shield):p.chill?'Frozen!':'');
    set('ammo',p.slot===10?'∞':ammo);
    const scope=$('scope');
    scope.hidden=!(p.zoom>1);
    $('reticle').hidden=!scope.hidden||p.slot===5;
    $('world').classList.toggle('noSight',p.slot===5);
    if(!scope.hidden&&scope.dataset.slot!==String(p.slot)){
      scope.dataset.slot=p.slot;
      scope.innerHTML=sight(p.slot,gun.color);
    }
    set('jetMeter',game.noJet?'':'JET '+Math.round(p.fuel??100)+'%');
    const speed=Math.hypot(p.vx,p.vz);
    set('height',p.y>=10?'↑ '+Math.round(p.y)+' M':'');
    set('speed',!game.noJet&&speed>7?Math.round(speed)+' M/S':'');
    set('combo',game.noJet?'':p.hop&&speed>8?'Jump!':p.skid?'Slide':p.links>1&&p.flow?'×'+p.links+' '+p.lastLink:'');
    drawRadar($('radar'),game);
    const meter=$('skillMeter'),button=$('skill'),t=tactic(p.skill);
    meter.hidden=button.hidden=game.noJet===true;
    if(meter.dataset.skill!==p.skill){
      meter.dataset.skill=p.skill;meter.style.setProperty('--accent',t.color);
      meter.querySelector('i').innerHTML=button.innerHTML=badge(t);
      meter.querySelector('span').textContent=t.name;
      button.setAttribute('aria-label',t.name);
    }
    const status=p.hook?'Release':p.wall?'Jump off':p.active?(({perch:'Dive',buck:'Quick draw',skate:'Skating'})[p.skill]||'Active')+' '+p.active.toFixed(1)+'s':
      p.cd?Math.ceil(p.cd)+'s':p.skill==='gate'?(p.nextGate?'Fire orange':'Fire blue'):'Ready';
    const detail=p.skill==='gate'&&p.gates.length===2?status+' · '+Math.ceil(p.gateTime)+'s left':status;
    const caption=meter.querySelector('small');
    if(caption.textContent!==detail)caption.textContent=detail;
    meter.style.setProperty('--fill',Math.min(100,100*(1-p.cd/t.delay))+'%');
    meter.classList.toggle('live',!!p.active);
    button.style.opacity=p.cd&&!p.active?.58:1;
    const countText=String(p.active?Math.ceil(p.active):p.cd?Math.ceil(p.cd):p.skill==='gate'?(p.nextGate?'B':'A'):'');
    if(button.dataset.time!==countText)button.dataset.time=countText;
    if(p.skill==='cloak'&&p.active)set('prompt','Invisible · '+p.active.toFixed(1)+'s');
    set('gun',gun.name+(p.slot===12&&performance.now()/1000-p.lastKernel<.32?'  '+Math.round(100*p.crank/6)+'%':''));
    $('gun').classList.toggle('mastered',!!game.progress?.mastered(p.slot));
    const gunColor='#'+gun.color.toString(16).padStart(6,'0');
    $('ammo').style.color=gunColor;
    for(let i=0;i<this.cells.length;i++){
      const cell=this.cells[i];
      cell.hidden=i>=gun.max||p.slot===10;
      cell.classList.toggle('empty',i>=Math.ceil(ammo*Math.min(1,this.cells.length/gun.max)));
      cell.style.backgroundColor=i<ammo?gunColor:'';
    }
    $('power').querySelector('span').textContent=p.moo?'Moo • '+Math.ceil(p.moo)+'s':'Power moo';
    $('power').querySelector('kbd').style.opacity=p.moo?.43:1;
    $('moo').style.opacity=p.moo?.5:1;
    $('charge').style.width=100*(1-p.moo/(9-game.ranks[2]*.6))+'%';
    const earl=enemies.find(e=>e.type==='boss');
    $('boss').hidden=!earl;
    if(earl){
      const status=earl.rallyEnd>game.time?' • Crossfeed or burst to stop heal '+(earl.rallyEnd-game.time).toFixed(1)+'s':earl.staggerEnd>game.time?(earl.openingClaimed?' • Staggered':' • Shoot for +50!'):'';
      $('boss').firstChild.nodeValue=bosses[game.bossRegion]+status;
    }
    if(earl)$('boss').querySelector('.bar div').style.width=(100*earl.hp/earl.maxHp)+'%';
    if(game.rangeMode){
      const {shots,hits,heads,kos}=game.course;
      const drill=game.course;
      set('wave',drill.timed?'Milk Run • '+Math.ceil(drill.remaining)+'s':'Shooting range');
      set('left',hits+' / '+shots+' hits • '+(shots?Math.round(100*hits/shots):0)+'%');
      set('score',drill.timed?drill.points+' pts • '+kos+' KOs':kos+' KOs');
      set('bells',heads+' headshots');
      set('runStats',drill.timed?(drill.remaining?'Gold lane '+(drill.bountyLane+1)+' • KO +60 • Best '+drill.best:'Finished • Best '+drill.best+' • Re-enter to retry'):'Lanes • 7 / 22 / 42 / 52 m/s');
    }else if(game.course){
      const run=game.course;
      set('wave',run.name+' · '+(run.index+1)+'/6');
      set('left',run.hint||'Chase the rings');
      set('score',run.laps+' laps · '+(run.flowBest?'Full flow '+run.flowBest.toFixed(2)+'s':'Full flow goal: 6 fast gates'));
      set('bells',run.best?'Best '+run.best.toFixed(2)+'s':'Test run');
      set('runStats',(run.elapsed||0).toFixed(2)+'s • '+(run.pace||'24 m/s gates refill fuel')+' • '+run.fastGates+'/6');
    }
    let count=0;
    for(const e of enemies){
      pos.set(e.x,1.3,e.z).project(cam);
      if(pos.z<1&&Math.abs(pos.x)<.98&&Math.abs(pos.y)<.99)continue;
      const angle=Math.atan2(e.x-p.x,p.z-e.z)-p.yaw;
      if(count===this.hints.length)this.hints.push($('edgeHints').appendChild(document.createElement('i')));
      const hint=this.hints[count++];
      hint.hidden=false;
      const x=Math.sin(angle),y=-Math.cos(angle);
      const limit=Math.min(.467/Math.abs(x),.36/Math.abs(y));
      hint.style.left=(50+100*x*limit)+'%';
      hint.style.top=(50+100*y*limit)+'%';
      hint.style.transform='translate(-50%,-50%) rotate('+angle+'rad)';
    }
    for(let i=count;i<this.hints.length;i++)this.hints[i].hidden=true;
  }
}
