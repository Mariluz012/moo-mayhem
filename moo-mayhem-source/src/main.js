import {supplies} from './bounty.js';
import {preferences} from './settings.js';
import {wardrobe} from './skins.js';
import {setupKit} from './loadout.js';
import {controller} from "./controller.js";
import {network} from './network.js';
import {campaign,regions,totalStages,stageStars,stageGoal,mastery} from './campaign.js';
import {weapons} from './arsenal.js';
import {renderShop} from './shop.js';
import {exportSave,readSave,MAX_SAVE_BYTES} from './backups.js';
import {Sound} from './sound.js';
import {Arena} from './arena.js';
import {maps,arenaStage} from './duel.js';
import {Hud} from './hud.js';

const $=id=>document.getElementById(id);
const canvas=$('world'), body=document.body;
const DEV = body.hasAttribute('data-dev')||new URLSearchParams(location.search).has('dev');
body.toggleAttribute('data-dev',DEV);
const progress=campaign(DEV), stats=progress.data;
const practice={safe:false,ammo:false};
const recordKey=DEV?'dev-record':'record';
let stage=DEV?1:progress.available,tab=1;
function refresh(){
  renderShop(tab,stage,progress,id=>{
    stage=id;sound.play('click');refresh();
  },i=>{
    if(progress.buy(i)){sound.play('heal');refresh()}
  },slot=>{
    if(progress.equip(slot)){gear.equip(slot);sound.play('click');refresh()}
  });
}
const sound=new Sound(), ui=new Hud();
let arena,state='menu',modal=null,muted=false,best=0,last=0,frames=0,slow=0,animationFrame;
const input={keys:new Set(),touch:matchMedia('(pointer: coarse)').matches,dx:0,dy:0,moveX:0,moveY:0};
const prefs=preferences(input,sound),options=input.options;
const fingers=new Map(),stick=$('stick'),knob=stick.firstElementChild;
const active=()=>state==='play'&&!modal;
body.classList.toggle('touch',input.touch);

function save(k,v){
  try{localStorage.setItem('bessie-'+k,String(v))}catch{}
}
try{
  best=Number(localStorage.getItem('bessie-'+recordKey))||0;
  muted=localStorage.getItem('bessie-mute')==='true';
}catch{}
function record(value){
  if(value>best){best=value;save(recordKey,best)}
  document.querySelectorAll('.best').forEach(el=>el.textContent=best.toLocaleString('en-US'));
}
function icon(id,name,label){
  const el=$(id);
  el.title=label; el.setAttribute('aria-label',label);
  el.querySelector('use').setAttribute('href','#i-'+name);
}
function updateSound(){
  sound.mute(muted);
  icon('sound',muted?'mute':'sound',muted?'Enable sound':'Mute sound');
}
function resetInput(){
  input.keys.clear();
  fingers.clear();
  Object.assign(input,{skill:false,jet:false,slide:false,aim:false,moveX:0,moveY:0,dx:0,dy:0,swap:undefined,pressed:false,fire:false,moo:false,dash:false,beacon:false,guard:false,jump:false,reload:false});
  knob.style.transform='';
}
function setState(next,dialog=null){
  state=body.dataset.state=next;
  modal=dialog;
  body.classList.toggle('dialogOpen',!!modal);
  body.classList.toggle('shopping',modal==='store');
  body.classList.toggle('inGame',['play','paused','over'].includes(next));
  $('loading').hidden=next!=='loading';
  for(const el of document.querySelectorAll('.dialog'))el.hidden=el.id!==modal;
  $('home').inert=!!modal||next!=='menu';
  $('home').style.visibility=modal?'hidden':'';
  document.activeElement?.blur();
  if(next!=='play'&&next!=='loading'){
    cancelAnimationFrame(animationFrame);
    if(document.pointerLockElement)document.exitPointerLock();
    resetInput();
  }
  captureStatus();
  sound.track(next==='menu'?'menu':next==='play'?(arena.rush?'rush':'play'):'off');
}

let lockDenied=false;
function captureStatus(){
  const hint=$('lockHelp');
  hint.hidden=!active()||input.touch||document.pointerLockElement===canvas;
  hint.textContent=lockDenied?'Mouse lock blocked • Drag to aim':'Click to lock mouse';
}
function lockError(){
  lockDenied=true;
  captureStatus();
}
document.addEventListener('pointerlockerror',lockError);
function tryLock(){
  if(input.pad||input.touch||document.pointerLockElement)return;
  if(!canvas.requestPointerLock){lockError();return}
  try{canvas.requestPointerLock()?.catch(lockError)}catch{lockError()}
}
function start(bossOnly=false,rush=false,trial=false){
  setState('loading');
  tryLock();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    try{
      const renderer=arena?.renderer;
      if(arena&&(arena.stage!==stage||arena.course||trial)){arena.dispose(true);arena=null}
      const track=trial?+$('trialArena').value:-1;
      arena??=new Arena(canvas,sound,ui,trial?(track<=-2?1:arenaStage(track)):stage,progress,renderer,track);
      if(DEV)arena.practice=practice;
      arena.skill=gear.ability(false);arena.kit=gear.solo();arena.start(bossOnly,rush,trial);
      resetInput();
      setState('play');
      last=performance.now();slow=frames=0;
      animationFrame=requestAnimationFrame(frame);
    }catch(error){
      console.error(error);
      $('reason').textContent=/WebGL|context/i.test(error.message)?
        'This browser could not start WebGL 2. Try enabling hardware acceleration or using a recent browser.':
        'The pasture could not load. Reload the page to try again.';
      setState('error','error');
    }
  }));
}
function pause(){
  if(!active())return;
  if(!net.playing&&!arena.rush&&!arena.course)record(arena.score);
  $('summary').textContent=regions[arena.region]+' • '+(arena.rush?'Boss Rush':'Stage '+stage)+' • Wave '+arena.wave+' of '+arena.waveCount;
  $('editRun').hidden=!arena.course;
  $('pauseHome').textContent=net.playing?'Leave match':'Main menu';
  if(arena.course)$('summary').textContent=arena.course.name+' · Test run';
  if(net.playing)$('summary').textContent='Multiplayer • Match continues';
  setState('paused','pause');
}
function resume(){
  setState('play');
  tryLock();
  last=performance.now();
  animationFrame=requestAnimationFrame(frame);
}
function finish(win){
  $('rescue').hidden=win||arena.rush||arena.rescued;
  $('retry').classList.toggle('restart',$('rescue').hidden===false);
  $('rescueHint').hidden=$('rescue').hidden;
  if(arena.rush){
    const cleared=win?arena.waveCount:arena.wave-1;
    const bonus=progress.finishRush(cleared,arena.time,arena.score);
    $('result').textContent=win?'Rush clear!':'Rush over';
    $('message').textContent=cleared+'/'+arena.waveCount+' cleared • +'+(arena.earned+bonus)+' coins';
    $('medals').textContent=arena.time.toFixed(1)+'s • '+arena.hitsTaken+' hits';
    $('unlocks').hidden=!stats.rush.best;
    $('unlocks').textContent='Fastest rush • '+(stats.rush.best/1000).toFixed(1)+'s';
    $('retry').lastChild.textContent='Retry rush';
    $('finalScore').textContent=arena.score.toLocaleString('en-US');
    $('over').querySelector('.best').textContent=stats.rush.score.toLocaleString('en-US');
    refresh();
    setState('over','over');
    sound.play(win?'victory':'defeat');
    return;
  }
  record(arena.score);
  const previous=stats.cleared;
  const bonus=win?progress.win(stage,arena.time,arena.hitsTaken):0;
  $('result').textContent=win?(stage===totalStages?'You won!':'Stage clear!'):arena.rescued?'Game over':'Downed';
  $('message').textContent='Stage '+stage+' • Wave '+arena.wave+' • +'+(arena.earned+bonus)+' coins';
  const mask=win?stageStars(stage,arena.time,arena.hitsTaken):0;
  $('medals').innerHTML=['Clear',Math.ceil(arena.time)+'s / '+stageGoal(stage)+'s',arena.hitsTaken+' hits / 3'].map((text,i)=>
    '<span><i class="star '+(mask&(1<<i)?'earned':'')+'"></i>'+text+'</span>').join('');
  const reward={2:'Honeycomb • Equip in Loadout',3:'Herd Beacon unlocked • B to heal and attack',4:'Thunder Hooves now in the shop',6:'Storm Coil • Equip in Loadout',8:'Milk Guard unlocked • Reflect shots with G',12:'Frostbite and Boss Rush unlocked',20:'Ember Forge unlocked'}[stage];
  const mastered=mastery.findIndex((m,i)=>m.stage===stage&&progress.mastered(i));
  const prizes=win&&previous<stage&&!DEV?[reward,mastered<0?'':weapons[mastered].name+' mastered!'].filter(Boolean):[];
  if(arena.paidBounty){
    const supply=supplies.find(([n])=>n===progress.contracts);
    prizes.push(supply?supply[1]+' each wave':arena.paidBounty.name+' +'+arena.paidBounty.reward+' coins');
  }
  $('unlocks').hidden=!prizes.length;
  $('unlocks').textContent=prizes.join(' • ');
  $('retry').lastChild.textContent=win&&stage<totalStages?'Next stage':!win&&!arena.rescued?'Restart stage':'Play again';
  if(win&&stage<totalStages)stage++;
  refresh();
  $('finalScore').textContent=arena.score.toLocaleString('en-US');
  setState('over','over');
  sound.play(win?'victory':'defeat');
}
function frame(now){
  if(!active())return;
  const elapsed=Math.max(0,(now-last)/1000);
  if(elapsed<=0){animationFrame=requestAnimationFrame(frame);return}
  last=now;
  const dt=Math.min(.1,elapsed), steps=Math.ceil(dt*80);
  input.dx+=(input.lookX||0)*dt*options.pad/100;input.dy+=(input.lookY||0)*dt*options.pad/100;
  if(net.playing){net.frame(dt,input);animationFrame=requestAnimationFrame(frame);return}
  let result;
  for(let n=0;n<steps;n++){
    result=arena.tick(dt/steps,input);
    if(result)break;
  }
  arena.draw(dt);
  if(result){finish(result==='won');return}
  if(elapsed>.039)slow++;
  if(++frames>=90){
    if(slow>60&&arena.scale>.49){arena.scale=Math.max(.48,arena.scale*.83);arena.resize()}
    frames=slow=0;
  }
  animationFrame=requestAnimationFrame(frame);
}
function bind(id,fn){
  $(id).addEventListener('click',()=>{
    sound.unlock();fn();sound.play('click');
  });
}
bind('start',start);
bind('launch',()=>start(false,tab===3));
function openShop(index){tab=index;refresh();setState('menu','store')}
bind('shop',()=>openShop(1));
bind('spend',()=>openShop(1));
bind('stages',()=>openShop(0));
['chooseStage','gear','skills','rushMode'].forEach((id,i)=>bind(id,()=>{tab=i;refresh()}));
bind('leave',()=>setState('menu'));
bind('prev',()=>{stage--;refresh()});
bind('next',()=>{stage=Math.min(progress.available,stage+1);refresh()});
if(DEV){
  $('practice').hidden=false;
  for(const id of ['safe','ammo'])bind('dev-'+id,()=>{
    practice[id]=!practice[id];
    $('dev-'+id).setAttribute('aria-pressed',String(practice[id]));
  });
  bind('devSkip',()=>{stage=Math.min(totalStages,stage+1);refresh()});
  bind('devMax',()=>{progress.tune(true);refresh()});
  bind('devReset',()=>{progress.tune(false);refresh()});
  bind('devBoss',()=>start(true));
}
refresh();
bind('retry',()=>start(false,arena.rush));
bind('resume',resume);
bind('pauseBtn',pause);
for(const id of ['settingsBtn','pausePrefs'])bind(id,()=>{prefs.open();setState(state,'settings')});
bind('prefDone',back);
bind('guide',()=>setState('menu','how'));
bind('learn',()=>setState('paused','how'));
function back(){
  if(modal==='styles')return setState(state,styleFrom);
  if(modal==='kit'){
    if(state==='over')return setState('over','over');
    if(state==='paused'&&net.playing){net.respawn(false);return setState('paused','down')}
    if(gear.online())return setState('menu','online');
    refresh();
  }
  setState(state,state==='paused'?'pause':null);
}
bind('close',back);bind('gotit',back);
let incoming=null;
const backupHelp='Export a file to carry your progress between browsers or to the offline game.';
function showSave(message=backupHelp){
  $('saveType').textContent=DEV?'Dev progress':'Campaign progress';
  $('savedStages').textContent=stats.stars.filter(n=>n&1).length+'/'+totalStages;
  $('savedCoins').textContent=stats.coins.toLocaleString('en-US');
  $('savedStars').textContent=progress.stars+'/'+totalStages*3;
  $('saveStatus').textContent=message;
  $('restore').hidden=$('cancelRestore').hidden=!incoming;
  $('import').hidden=!!incoming;
}
bind('savesBtn',()=>{
  incoming=null;showSave();
  setState('menu','backups');
});
bind('leaveSaves',back);
bind('export',()=>{
  try{
    const blob=new Blob([exportSave(progress,best)],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='Moo Mayhem '+(DEV?'Dev ':'')+'Save.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),20000);
  }catch(error){showSave(error.message)}
});
bind('import',()=>{$('saveFile').value='';$('saveFile').click()});
$('saveFile').addEventListener('change',async()=>{
  const file=$('saveFile').files[0];
  if(!file)return;
  incoming=null;
  try{
    if(file.size>MAX_SAVE_BYTES)throw new Error('This file exceeds 64 KB.');
    const data=readSave(await file.text(),DEV);
    if(modal!=='backups')return;
    incoming=data;
    showSave('Replace your current progress with '+data.data.stars.filter(n=>n&1).length+' stages cleared and '+data.data.coins+' coins? Export first to keep a copy.');
  }catch(error){showSave(error.message)}
});
bind('cancelRestore',()=>{incoming=null;showSave()});
bind('restore',()=>{
  if(!incoming)return;
  const persisted=progress.restore(incoming.data);
  best=incoming.best;save(recordKey,best);record(best);
  stage=DEV?1:progress.available;
  incoming=null;refresh();gear.summary();
  showSave(persisted?'Save restored.':'Storage is unavailable. Restored for this session only. Export to keep your changes.');
});
document.querySelectorAll('.homeBtn').forEach(el=>el.addEventListener('click',()=>{
  sound.play('click');
  if(net.playing){net.leave();return}
  arena?.clear();refresh();
  setState('menu');
}));
bind('sound',()=>{
  muted=!muted;
  updateSound();
  save('mute',muted);
});
const full=$('fullscreen');
if(!document.fullscreenEnabled)full.hidden=true;
bind('fullscreen',async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{full.hidden=true}
});
document.addEventListener('fullscreenchange',()=>{
  const on=!!document.fullscreenElement;
  icon('fullscreen',on?'exit':'full',on?'Exit fullscreen':'Enter fullscreen');
});
let skipCaptureMove=false;
document.addEventListener('pointerlockchange',()=>{
  input.dx=input.dy=0;
  skipCaptureMove=true;
  if(document.pointerLockElement)lockDenied=false;
  captureStatus();
  if(!document.pointerLockElement&&active())pause();
  if(document.pointerLockElement&&!active()&&state!=='loading')document.exitPointerLock();
});
window.addEventListener('blur',pause);
window.addEventListener('resize',()=>{
  if(!arena)return;
  arena.resize();
  if(!active()&&arena.hero)arena.draw(0);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('keydown',ev=>{
  if(modal==='settings'&&prefs.capture(ev))return;
  if(modal==='down'||(modal==='over'&&!arena.hero.hp)){
    if(ev.code==='KeyR'&&!ev.ctrlKey&&!ev.altKey&&!ev.metaKey){
      if(!ev.repeat)$(modal==='down'?'respawn':$('rescue').hidden?'retry':'rescue').click();
      ev.preventDefault();return;
    }
  }
  const code=ev.code==='Escape'||ev.code==='Enter'?ev.code:prefs.code(ev.code);
  if(!code)return;
  if(ev.target.matches('input,select')&&code!=='Escape')return;
  if(code==='KeyT'&&active()&&net.playing){ev.preventDefault();pause();$('messageNet').focus();return}
  if(modal==='online'){if(code==='Escape')$('exitNet').click();return}
  if(ev.metaKey||ev.ctrlKey||ev.altKey)return;
  if(!ev.repeat&&code==='Escape'){
    if(modal==='how'||modal==='store'||modal==='backups'||modal==='kit'||modal==='styles'||modal==='settings')back();
    else if(active())pause();
    return;
  }
  if(!active()){
    if(code==='KeyP'&&modal==='pause'&&!ev.repeat){$('resume').click();return}
    if(code==='Enter'&&!ev.repeat&&document.activeElement===body){
      if(modal==='how')$('gotit').click();
      else if(modal==='store')$('launch').click();
      else if(modal==='kit')$('kitDone').click();
      else if(modal==='down')$('respawn').click();
      else if(modal==='settings')$('prefDone').click();
      else if(modal==='styles')$('styleDone').click();
      else if(state==='menu'&&!modal)$('start').click();
      else if(modal==='pause')$('resume').click();
      else if(modal==='over')$($('rescue').hidden?'retry':'rescue').click();
    }
    return;
  }
  if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Tab'].includes(code))ev.preventDefault();
  if(ev.repeat)return;
  if(code==='KeyC'&&options.toggle){input.aim=!input.aim;return}
  input.keys.add(code);
  switch(code){
    case 'Space':input.jump=true;break;
    case 'KeyQ':input.swap=-1;break;
    case 'Digit1':case 'Digit2':case 'Digit3':case 'Digit4':case 'Digit5':input.swap=Number(code.at(-1))-1;break;
    case 'ShiftLeft':case 'ShiftRight':input.dash=true;break;
    case 'KeyR':input.reload=true;break;
    case 'KeyV':input.skill=true;break;
    case 'KeyE':input.moo=true;break;
    case 'KeyB':input.beacon=true;break;
    case 'KeyG':input.guard=true;break;
    case 'KeyF':input.pressed=true;break;
    case 'KeyP':pause();break;
    case 'KeyM':$('sound').click();break;
  }
});
window.addEventListener('keyup',e=>input.keys.delete(prefs.code(e.code)));
canvas.addEventListener('wheel',e=>{
  if(!active())return;
  e.preventDefault();if(!options.wheel)return;input.swap=e.deltaY<0?-2:-1;
},{passive:false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('mousemove',ev=>{
  if(!active()||input.touch)return;
  if(document.pointerLockElement===canvas||ev.buttons){
    if(skipCaptureMove){skipCaptureMove=false;return}
    // Browsers occasionally report the cursor recenter as one huge relative move.
    if(!Number.isFinite(ev.movementX)||!Number.isFinite(ev.movementY)||
       Math.abs(ev.movementX)>Math.max(240,innerWidth*.38)||
       Math.abs(ev.movementY)>Math.max(180,innerHeight*.38))return;
    input.dx+=ev.movementX*.0026*options.mouse/100;
    input.dy+=ev.movementY*.0026*options.mouse/100;
  }
});
function moveStick(ev){
  const rect=stick.getBoundingClientRect(), r=rect.width*.31;
  const dx=ev.clientX-rect.x-rect.width/2,dy=ev.clientY-rect.y-rect.height/2;
  const d=Math.max(r,Math.hypot(dx,dy));
  input.moveX=dx/d;input.moveY=dy/d;
  knob.style.transform='translate('+r*input.moveX+'px,'+r*input.moveY+'px)';
}
// Pointer events only report the first button down and last button up.
canvas.addEventListener('mousedown',ev=>{
 if(!active())return;
 if(ev.button===2)input.aim=options.toggle?!input.aim:true;
 if(ev.button===0)input.fire=input.pressed=true;
});
window.addEventListener('mouseup',ev=>{
 if(ev.button===2&&!options.toggle)input.aim=false;
 if(ev.button===0)input.fire=false;
});
window.addEventListener('pointerdown',ev=>{
  if(ev.pointerType==='mouse'&&input.touch&&ev.target===canvas){
    input.touch=false;
    body.classList.remove('touch');
    captureStatus();
  }
  if(ev.pointerType==='touch'&&!input.touch){
    input.touch=true;
    body.classList.add('touch');
  }
  if(!active())return;
  const id=ev.target.id;
  if(ev.pointerType==='mouse'){
    if(ev.target!==canvas)return;
    tryLock();
    if(ev.button===2&&!options.toggle)input.aim=true;
    if(ev.button===0)input.fire=input.pressed=true;
    return;
  }
  if(ev.target!==canvas&&!$('touch').contains(ev.target))return;
  ev.preventDefault();
  const key=stick.contains(ev.target)?'stick':id;
  if(key==='zoom')input.aim=options.toggle?!input.aim:true;
  if(key==='jump')input.jet=input.jump=true;
  if(key==='dash')input.dash=input.slide=true;
  if(key==='skill')input.skill=true;
  if(key==='beacon')input.beacon=true;
  if(key==='guard')input.guard=true;
  if(key==='switch')input.swap=-1;
  if(key==='moo')input.moo=true;
  if(key==='shoot')input.fire=input.pressed=true;
  if(key==='stick')moveStick(ev);
  fingers.set(ev.pointerId,{key,x:ev.clientX,y:ev.clientY});
  ev.target.setPointerCapture(ev.pointerId);
},{passive:false});
window.addEventListener('pointermove',ev=>{
  const f=fingers.get(ev.pointerId);
  if(!f||!active())return;
  if(f.key==='stick')moveStick(ev);
  if(f.key==='world'||f.key==='shoot'){
    input.dx+=(ev.clientX-f.x)*3.58*options.touch/100/Math.max(530,innerWidth);
    input.dy+=(ev.clientY-f.y)*2.19*options.touch/100/Math.max(440,innerHeight);
  }
  f.x=ev.clientX;f.y=ev.clientY;
});
function release(ev){
  const f=fingers.get(ev.pointerId);
  if((ev.pointerType==='mouse'&&ev.button===0)||f?.key==='shoot')input.fire=false;
  if(f?.key==='jump')input.jet=false;
  if(f?.key==='dash')input.slide=false;
  if(!options.toggle&&(ev.button===2||f?.key==='zoom'))input.aim=false;
  if(f?.key==='stick'){knob.style.transform='';input.moveX=input.moveY=0}
  fingers.delete(ev.pointerId);
}
window.addEventListener('pointerup',release);
window.addEventListener('pointercancel',release);
updateSound();record(best);setState('menu');

let netRenderer;
const gear=setupKit(progress);
bind('loadout',()=>{gear.open();setState('menu','kit')});
bind('kitDone',back);
$('trialArena').add(new Option('Shooting range',-2));
$('trialArena').add(new Option('Milk Run · 45-second tracking challenge',-3));
for(let i=6;i<maps.length;i++)$('trialArena').add(new Option((i>6?'XL · ':'')+maps[i],i));
$('trialArena').value='6';
bind('tryKit',()=>start(false,false,true));
bind('editRun',()=>{gear.open();setState('menu','kit')});
bind('soloKit',()=>{gear.open();setState('over','kit')});
bind('changeKit',()=>{gear.open(true,net.matchMode);setState('paused','kit')});
bind('respawn',()=>{net.respawn(true);resume()});
bind('rescue',()=>{if(arena.rescue(gear.solo(),gear.ability(false)))resume()});
bind('netLoadout',()=>{gear.open(true);setState('menu','kit')});
canvas.addEventListener('contextmenu',ev=>ev.preventDefault());
const style=wardrobe();
let styleFrom;
for(const id of ['outfit','styleNet'])bind(id,()=>{styleFrom=modal;style.paint();setState(state,'styles')});
bind('styleDone',back);
const net=network({style,gear,sound,
 down(){gear.summary();setState('paused','down')},
 revived(){if(modal==='down'||modal==='kit')resume()},
 openMenu:()=>setState('menu','online'),
 enter(m){
  netRenderer=arena?.renderer;
  arena?.dispose(true);
  arena=new Arena(canvas,sound,ui,m.stage,undefined,netRenderer,m.arenaId);
  arena.start();
  resetInput();setState('play');last=performance.now();animationFrame=requestAnimationFrame(frame);
  return arena;
 },
 exit(close){
  if(body.classList.contains('inGame')){arena?.dispose();arena=null;netRenderer=null}
  setState('menu',close?null:'online');
 }
});
controller(input,active,pause,resume,back,()=>modal,prefs.apply);
