import {cow} from './cow.js';
import {remember,atShot} from './hitscan.js';
import {SpeedTrail} from './speedTrail.js';
import {fresh} from './motion.js';
import {Flag,flagHint} from './flag.js';
import {BeaconView,primed} from './beacon.js';
import {io} from 'socket.io-client';
import {Vector3} from 'three';
import {makeFarmer} from './farmers.js';
import {weapons,reloadPartner} from './arsenal.js';
import {dropModel} from './effects.js';
import {regions} from './campaign.js';

const $=id=>document.getElementById(id);
const modes=['Campaign','Boss Rush','Free for All','Team Battle','Hide and Seek','Flag Siege'];
const rules=['2–4 • Clear five waves together. Mix main and secondary hits for Crossfeed. At 30 HP or less, a secondary KO heals 20 once per wave. Stand near friends to revive. A primed beacon doubles revive speed within six metres. Press Beacon again after three pulses for a nine-metre burst.','2–4 • Beat six bosses on one map. Stay close to revive friends.','2–8 • First to 10 KOs. Hold jump to fly. Edit gear after a KO, then press R.','2–8 • Cows vs farmers. 15 team KOs. Edit gear after a KO, then press R.','2–8 • Host seeks after 15 seconds. Cows look like hay bales. Survive 100 seconds.','2–4 • Secure three flags and clear each wave. Stand in the purple circle together to raise flags faster.'];
import {maps} from './duel.js';
import {fields,fieldPlan} from './fields.js';
import {mapImage} from './radar.js';
import {scored,roundTimes,scores,timeLabel} from './roomRules.js';
export function network({style,gear,openMenu,enter,exit,down,revived,sound}){
 let wasDown=false,serial=0;
 let flag;const beacons=[],packs=[];
 let socket,room,match,a,state,life,sendAt,noticeTimer,actors=new Map(),shots=[],xp=0;
 const key='bessie-online-xp';
 try{xp=Number(localStorage.getItem(key))||0;$('nick').value=localStorage.getItem('bessie-nick')||''}catch{}
 const rank=()=>{
  $('rank').textContent='Herd level '+(1+Math.floor(xp/100))+' • '+xp+' XP';
 };
 const notice=m=>$('netNotice').textContent=m;
 for(let i=0;i<24;i++)$('map').add(new Option((i+1)+' · '+regions[Math.floor(i/4)],i+1));
 for(const s of scores)$('hostScore').add(new Option(String(s),s));
 for(const t of roundTimes)$('hostTime').add(new Option(timeLabel(t),t));
 for(const [id,key] of [['hostMap','stage'],['hostScore','goal'],['hostTime','seconds']]){
  $(id).onchange=()=>socket.emit('configure',{key,value:+$(id).value});
 }
 for(const [i,f] of fields.entries()){
  const button=document.createElement('button');
  button.style.setProperty('--tint',f.accent);
  button.innerHTML='<b>'+f.name+'</b><small>XL · '+(f.r*2)+' × '+(f.r*2)+' m</small>';
  button.prepend(mapImage(fieldPlan(i+7),160));
  button.onclick=()=>{$('map').value=32+i;$('map').onchange()};
  $('xlPicker').append(button);
 }
 $('map').onchange=()=>{
  const m=$('mode').selectedIndex,selected=+$('map').value-32;
  const field=fields[selected];
  for(const [i,b] of Array.from($('xlPicker').children).entries())b.setAttribute('aria-pressed',i===selected);
  $('rules').textContent=rules[m]+(field?' '+field.note+'. Cyan pads boost speed. Gold pads launch high. Red dots mark shots.':'');
 };
 $('mode').onchange=()=>{
  const m=$('mode').selectedIndex;
  $('xlPicker').hidden=m!==2&&m!==3;
  while($('map').options.length>24)$('map').remove(24);
  if(m===2||m===3){
   maps.forEach((name,i)=>$('map').add(new Option((i>=7?'XL · ':'★ ')+name,25+i)));
   $('map').value=25;
  }else $('map').value=1;
  $('map').onchange();
 };
 $('mode').onchange();
 const browse=()=>{
  room=null;$('browse').hidden=false;$('lobby').hidden=true;$('netTitle').textContent='Multiplayer';
  $('messages').textContent='';notice('');rank();socket?.emit('list');
 };
 function cleanup(){
  for(const obj of actors.values()){a.scene.remove(obj.root);obj.tag?.remove();obj.trail?.dispose();obj.dispose()}
  flag?.dispose();flag=null;actors.clear();for(const view of beacons.splice(0))view.dispose();
  for(const pack of packs.splice(0))a.scene.remove(pack);
  for(const m of shots)a.scene.remove(m);
  shots=[];match=null;state=null;a=null;
  for(const id of ['power','moo','weapon','shoot'])$(id).hidden=false;document.body.classList.remove('network');$('scores').hidden=true;
  $('say').textContent=$('netHint').textContent='';
  $('lobby').insertBefore($('chat'),$('leaveRoom'));exit();
 }
 function connect(){
  if(socket?.connected)return;
  socket?.disconnect();
  socket=io({reconnection:false,timeout:6000});
  socket.on('connect',()=>{notice('');socket.emit('list')});
  socket.on('connect_error',()=>notice('Server unavailable. Use the hosted game or run npm start.'));
  socket.on('disconnect',()=>{if(match)cleanup();browse();notice('Disconnected. Reopen multiplayer to reconnect.')});
  socket.on('notice',notice);
  socket.on('rooms',list=>{
   $('publicList').replaceChildren();
   for(const [code,mode,n,max] of list){
    const b=document.createElement('button');b.textContent=mode+' • '+n+'/'+max;
    b.onclick=()=>join(false,code);$('publicList').append(b);
   }
   if(!list.length)$('publicList').textContent='No public rooms';
  });
  socket.on('room',r=>{
   room=r;$('browse').hidden=true;$('lobby').hidden=false;
   $('netTitle').textContent=r.code;
   const versus=scored(r.mode);
   const mapName=maps[r.stage-25]||'Stage '+r.stage;
   $('details').textContent=modes[r.mode]+' • '+mapName+' • '+(r.public?'Public':'Private')+
    ' • '+timeLabel(r.seconds)+(versus?' • First to '+r.goal+' KOs':'');
   $('hostRules').hidden=r.players[0].id!==socket.id;
   if(!$('hostRules').hidden){
    const picker=$('hostMap');
    if(picker.dataset.mode!==String(r.mode)){
     picker.dataset.mode=r.mode;picker.replaceChildren();
     for(let i=0;i<24;i++)picker.add(new Option((i+1)+' · '+regions[Math.floor(i/4)],i+1));
     if(versus)maps.forEach((name,i)=>picker.add(new Option((i>=7?'XL · ':'★ ')+name,i+25)));
    }
    picker.value=r.stage;
    $('hostScore').parentElement.hidden=!versus;
    $('hostScore').value=r.goal;$('hostTime').value=r.seconds;
   }
   const mine=r.players.find(p=>p.id===socket.id);
   $('ready').setAttribute('aria-pressed',String(mine.ready));
   $('ready').textContent=mine.ready?'Ready ✓':'Ready up';
   $('begin').hidden=mine!==r.players[0];
   $('begin').disabled=r.players.length<2||!r.players.every(p=>p.ready);
   $('rosterNet').replaceChildren(...r.players.map((p,i)=>{
    const b=document.createElement('span');
    b.textContent=(i?'':'Host • ')+p.name+(p.ready?' ✓':' …');return b;
   }));
  });
  socket.on('chat',line=>{
   $('messages').textContent=($('messages').textContent+'\n'+line).trim().split('\n').slice(-12).join('\n');
   $('messages').scrollTop=9999;
   if(match){$('say').textContent=line;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('say').textContent='',4500)}
  });
  socket.on('begin',m=>{
   $('map').dataset.match=m.arenaId+25;
   match=m;match.history=[];wasDown=false;life=serial=sendAt=0;notice('');
   document.body.classList.add('network');$('scores').hidden=false;
   $('pause').append($('chat'));
   a=enter(m);
   a.clear();a.mutator='';a.dueling=m.mode===2||m.mode===3;a.pending=[];a.kit=gear.net();a.hero.slot=a.kit[0];a.noJet=m.mode===4;a.guardUnlocked=m.mode!==4;
   a.online=true;
   a.sendSkill=release=>send(release?{release:true}:{skillPress:true});
   a.fire=()=>send({fire:true,viewTime:a.viewTime});
   a.moo=()=>{if(m.mode===4)return;a.hero.moo=9;a.fx.wave(a.hero);sound.play('moo');send({moo:true})};
  });
  socket.on('state',v=>{
   if(!match)return;
   state=v;
   if(a.dueling){
    match.time=v.time;match.players=v.players;match.received=performance.now();
    remember(match);
   }
   const me=v.players.find(p=>p.id===socket.id);
   if(!me||match.mode===4)return;
   if(!me.hp){
    const coop=!a.dueling;
    $('downMode').textContent=modes[match.mode]+' · '+v.left+'s left';
    $('downTitle').textContent=coop?'Downed':'Knocked out';
    $('returnTime').textContent=(coop?'Ally revive '+Math.round(me.revive*50)+'% · ':'')+(me.respawn?'Ready in '+Math.ceil(me.respawn)+'s':'Ready to return');
    if(!wasDown){wasDown=true;down()}
   }else if(wasDown){wasDown=false;revived()}
  });
  socket.on('warp',w=>{
   if(a&&w.life===life&&w.serial>serial){serial=w.serial;a.travel(w)}
  });
  socket.on('skillError',({life:l,error,...data})=>{
   if(!a||l!==life)return;
   Object.assign(a.hero,data);a.ui.announce(error,.65);
  });
  socket.on('parry',v=>{
   if(!a||v.life!==life)return;
   a.guard.cooldown=Math.max(0,a.guard.cooldown-3);
   a.hero.moo=0;sound.play('reflect');a.ui.announce('Perfect Guard • Counter with Power Moo!',2);
  });
  socket.on('deadeye',()=>{if(a)a.ui.announce('Deadeye • 6 hits • +10 XP',1.5)});
  socket.on('impact',v=>{
   if(!a)return;
   if(v.combo)a.fx.burst(v.x,v.y,v.z,0x80ffd4,14,4);
   if(v.kill)a.fx.knockout(v.x,v.y,v.z,v.head);
   else a.fx.burst(v.x,v.y??1,v.z,v.head?0xffe556:0xffae22,8);
   if(v.id===socket.id){
    a.ui.points(v.x,v.z,v.damage,a.cam);
    const rounds=v.combo&&v.life===life?reloadPartner(a.hero,a.kit,v.finisher):0;
    if(v.rescued)a.ui.announce('Lifeline • +20 HP',1.3);
    else if(v.combo)a.ui.announce((v.spilled?'Crossfeed • Dressing dropped':v.interrupted?'Rally broken • Boss staggered':'Crossfeed • +24 damage')+(rounds?' • +'+rounds+' reserve rounds':''),1.2);
    else if(v.medal)a.ui.announce((v.head?'Headshot KO! ':'')+v.medal.label+' • +'+v.medal.xp+' XP',1.4);
    else if(v.kill&&a.dueling)a.ui.announce((v.head?'Headshot KO!':'KO!')+' · '+v.victim,1.1);
    else if(v.head)a.ui.announce((v.kill?'Headshot KO!':'Headshot')+' · '+v.damage,.65);
    else if(v.direct&&a.dueling)a.ui.announce((v.melee?'Melee':'Body')+' · '+v.damage,.34);
    a.hit=.15;a.hitKill=v.kill;a.hitHead=v.head;
    sound.play(v.kill?'pop':'hit');
   }
  });
  socket.on('rallyPrize',({x,z})=>{
   if(a){a.fx.burst(x,1.8,z,0xffca4e,18,4);a.ui.announce('Rally follow-up • +50 damage • +10 team XP',1.5)}
  });
  socket.on('packTaken',({id,x,z})=>{
   if(!a)return;
   a.fx.burst(x,.7,z,0x83da49,14,3);
   if(id===socket.id){sound.play('heal');a.ui.announce('Medic supplies recovered',1)}
  });
  socket.on('dressing',({x,z})=>{if(a)a.fx.burst(x,1.5,z,0x8bff63,10,3)});
  socket.on('flagDefense',message=>{if(a)a.ui.announce(message,1.2)});
  socket.on('volley',({cleared,gain,slot,life:castLife})=>{
   if(!a||castLife!==life)return;
   const rounds=cleared>=2?reloadPartner(a.hero,a.kit,slot):0;
   a.ui.announce('Volley cleared ×'+cleared+(gain?' • Beacon +'+Math.round(gain)+'%':'')+
    (rounds?' • +'+rounds+' reserve rounds':''),1.2);
  });
  socket.on('beaconBurst',({x,z,owner,gain,interrupted})=>{
   if(a&&interrupted)a.ui.announce('Rally broken • Shoot the boss!',1.2);
   else if(a&&owner===socket.id&&gain)a.ui.announce('Burst intercept • +'+Math.round(gain)+'% charge',1);
   if(a){a.fx.burst(x,1,z,0xffcd54,32,7);sound.play('moo')}
  });
  socket.on('trace',v=>{
   if(!a)return;
   const from=new Vector3(v.x,v.y,v.z);
   a.fx.trail(from,from.clone().add(new Vector3(v.dx,v.dy,v.dz)),v.color,true);
  });
  socket.on('result',v=>{
   if(!match)return;
   const win=v.winners.includes(socket.id),me=v.players.find(p=>p.id===socket.id);
   const earned=(win?50:0)+5*me.score+me.bonus+(me.medalXP||0)+(me.cleanXP||0);
   xp+=earned;try{localStorage.setItem(key,String(xp))}catch{}
   cleanup();rank();sound.play(win?'victory':'defeat');
   notice(v.label+' • +'+earned+' XP'+(me.cleanXP?' • '+me.cleanXP+' from clean sweeps':'')+(me.medalXP?' • '+me.medalXP+' from medals':'')+'\n'+v.players.map(p=>p.name+' '+p.score).join(' • '));
  });
 }
 function join(create,code){
  if(!socket?.connected)return notice('Waiting for the game server');
  notice('');
  try{localStorage.setItem('bessie-nick',$('nick').value)}catch{}
  socket.emit('join',{skill:gear.ability(true),kit:gear.net(),create,code,name:$('nick').value,mode:$('mode').selectedIndex,stage:+$('map').value,...style.get(),public:$('visibility').selectedIndex===1});
 }
 $('multi').onclick=()=>{
  sound.unlock();openMenu();browse();
  if(location.protocol==='file:')return notice('Multiplayer needs a game server. Open the web version.');
  connect();
 };
 $('create').onclick=()=>join(true);
 $('join').onclick=()=>join(false,$('code').value);
 $('refreshRooms').onclick=()=>socket?.emit('list');
 $('ready').onclick=()=>socket.emit('ready');
 $('begin').onclick=()=>socket.emit('start');
 $('leaveRoom').onclick=()=>{socket.emit('leave');browse()};
 $('exitNet').onclick=()=>{socket?.disconnect();exit(true)};
 $('invite').onclick=async()=>{
  const url=new URL(location.href);url.search='?room='+room.code;
  try{await navigator.clipboard.writeText(url.href);notice('Invite copied')}catch{notice('Share room code '+room.code)}
 };
 $('send').onsubmit=e=>{e.preventDefault();socket.emit('chat',$('messageNet').value);$('messageNet').value=''};
 const code=new URLSearchParams(location.search).get('room');
 if(code){$('code').value=code.slice(0,6);$('multi').click()}
 let moveSeq=0,lastAck=0;
 const sent=new Map();
 function send(extra={}){
  if(!a||!life)return;
  const {x,y,z,yaw,pitch,slot}=a.hero;
  const seq=++moveSeq;
  sent.set(seq,{x,y,z,life,serial});
  if(sent.size>160)sent.delete(sent.keys().next().value);
  socket.emit('move',{x,y,z,yaw,pitch,slot,life,serial,seq,...extra});
 }
 function frame(dt,input){
  if(!state)return;
  const me=state.players.find(p=>p.id===socket.id),p=a.hero,m=match.mode;
  if(!me)return;
  const blind=m===4&&me.team&&state.time<15;
  if(life!==me.life){
   life=me.life;serial=me.serial;a.kit=me.kit;a.guard.reset();
   Object.assign(p,fresh(me.skill),{slot:a.kit[0],fuel:100,loading:0,x:me.x,y:me.y,z:me.z,yaw:me.yaw,pitch:0,
    ground:!me.y,moo:Math.max(0,me.moo-state.time),shoot:0,swap:0,zoom:1,chill:0,dash:0,dashing:0,recoil:0,ammo:weapons.map(w=>w.max)});
   a.guard.cooldown=Math.max(0,me.guard-state.time);
  }else if(serial===me.serial&&me.moveSeq>lastAck){
   lastAck=me.moveSeq;
   const sample=sent.get(lastAck);
   if(sample&&sample.life===life&&sample.serial===serial&&Math.hypot(me.x-sample.x,me.y-sample.y,me.z-sample.z)>1){
    // Correct a rejected position once. Subsequent packets predict from here.
    Object.assign(p,{x:me.x,y:me.y,z:me.z});
    sent.clear();
   }
  }
  const coop=m<2||m===5;
  a.team=me.team;a.sharedVision=coop||m===3;
  a.others=state.players.filter(q=>q!==me);
  if(me.hp<p.hp){a.hurt=.4;sound.play('ouch')}
  p.hp=me.hp;p.shield=me.shield;a.score=me.score;a.time=state.time;
  a.hurt=Math.max(0,a.hurt-dt);a.hit=Math.max(0,a.hit-dt);
  if(state.flag){
   flag??=new Flag(a.scene);
   flag.update(state.flag,state.time,p);
  }
  a.beaconEnabled=coop;a.energy=me.energy;a.onlineField=state.fields.find(f=>f.owner===me.id);
  while(beacons.length<state.fields.length)beacons.push(new BeaconView(a.scene));
  beacons.forEach((view,i)=>view.show(state.fields[i]));
  if(input.beacon){
   if(coop&&me.hp&&(primed(a.onlineField)||(!a.onlineField&&p.y<.1&&me.energy>=100))){send({beacon:true});sound.play('heal')}
   input.beacon=false;
  }
  if(me.hp&&!blind){
   if(m===4&&!me.team){input.padFire=input.fire=input.pressed=false;input.keys.delete('KeyF')}
   if(m===4)input.guard=false;
   if(input.guard&&!a.guard.cooldown)send({guard:true});
   if(me.slow>state.time)p.chill=.15;
   const tether=p.hook;
   for(let n=Math.ceil(dt*80);n>0;n--)a.controls(dt/Math.ceil(dt*80),input);
   if(tether&&!p.hook)send({release:true});
   a.guard.update(a,dt);
   if(performance.now()>sendAt){send();sendAt=performance.now()+42}
  }
  // Track the presentation time of the same smoothed targets the shooter saw.
  const blend=Math.min(1,dt*16);
  if(a.dueling){
   const delayed=state.time-.05+(performance.now()-match.received)/1000;
   a.viewTime=Math.min(state.time,Math.max(a.viewTime||match.history[0].time,delayed));
  }else a.viewTime=a.viewTime===undefined?state.time:a.viewTime+(state.time-a.viewTime)*blend;
  const entities=[...state.bots,...state.players.filter(q=>q!==me)];
  for(const [id,obj] of actors)if(!entities.some(q=>q.id===id)){
   a.scene.remove(obj.root);obj.tag?.remove();obj.trail?.dispose();obj.dispose();actors.delete(id);
  }
  for(const q of entities){
   let obj=actors.get(q.id);
   if(!obj){
    obj=q.type?makeFarmer(q.type,q.region,q.medic):(m===3||m===4)&&q.team?makeFarmer('fork'):cow(q.skin,m===4,q.hat);
    if(a.dueling)obj.trail=new SpeedTrail(a.scene,q.team===me.team?0x35eeff:0xff8844);
    if(!q.type&&m!==4){
     obj.tag=document.createElement('div');obj.tag.className='nameTag';
     obj.tag.textContent=q.name;
     obj.tag.style.color=q.team===me.team?'#83ffaf':'#ff9e92';
     $('hud').append(obj.tag);
    }
    actors.set(q.id,obj);a.scene.add(obj.root);obj.root.position.set(q.x,q.y,q.z);
   }
   const cloaked=q.skill==='cloak'&&q.active>0;
   obj.root.visible=!blind&&(!!q.hp||coop)&&(!cloaked||q.team===me.team);
   if(obj.life!==q.life||obj.serial!==q.serial)obj.root.position.set(q.x,q.y,q.z);
   obj.life=q.life;obj.serial=q.serial;
   if(a.dueling){
    const pose=atShot(match,q,a.viewTime);
    obj.root.position.copy(pose);
    obj.trail.update(pose,dt,obj.root.visible&&!cloaked&&obj.lastLife===q.life&&obj.lastWarp===q.serial);
    obj.lastLife=q.life;obj.lastWarp=q.serial;
   }else obj.root.position.lerp(new Vector3(q.x,q.y,q.z),blend);
   obj.root.rotation.y=q.type?q.yaw:Math.PI-q.yaw;
   obj.root.scale.y=q.hp?1:.32;
   obj.animate?.(a.time,.6,0,0);
   if(obj.tag){
    const v=obj.root.position.clone();v.y+=q.hp?2.65:1.15;v.project(a.cam);
    obj.tag.hidden=!obj.root.visible||v.z>1||v.z<0||!a.nav.clear(p,q,.01);
    obj.tag.style.left=(50+v.x*50)+'%';obj.tag.style.top=(50-v.y*50)+'%';
    obj.tag.style.setProperty('--hp',q.hp+'%');
    obj.tag.textContent=q.hp?q.name:q.name+' • '+Math.round(q.revive*50)+'%';
   }
  }
  const supplies=state.packs||[];
  while(packs.length<supplies.length){const mesh=dropModel('satchel');packs.push(mesh);a.scene.add(mesh)}
  packs.forEach((mesh,i)=>{
   const pack=supplies[i];mesh.visible=!!pack;
   if(pack){mesh.position.set(pack.x,.63+.11*Math.sin(state.time*3.4+pack.x),pack.z);mesh.rotation.y+=dt*2.1}
  });
  while(shots.length<state.shots.length){const mesh=dropModel(false);shots.push(mesh);a.scene.add(mesh)}
  shots.forEach((mesh,i)=>{const q=state.shots[i];mesh.visible=!!q;if(q)mesh.position.set(q.x,q.y,q.z)});
  a.bossRegion=state.bots.find(b=>b.type==='boss')?.region||0;
  a.enemies=coop?state.bots:[];
  a.draw(dt);a.enemies=[];
  if(m===4){
   $('power').hidden=$('guardMeter').hidden=$('moo').hidden=true;
   $('weapon').hidden=!me.team;$('shoot').hidden=!me.team;
  }
  $('wave').textContent=modes[m]+' • '+state.left+'s';
  $('left').textContent=coop?'Wave '+state.wave+'/'+(m===1?6:5)+' • '+state.bots.length+' left':m===3?(me.team?'Farmers':'Cows'):m===4?(me.team?'Seeker':'Disguised as hay'):'First to '+match.goal;
  $('bells').textContent=(m===4?'':'Medals '+me.medalXP/10+(coop?'/5 • ':'/9 • '))+room.code;
  if(m===3){
   const score=[0,0];for(const q of state.players)score[q.team]+=q.score;
   $('left').textContent='Cows '+score[0]+' • Farmers '+score[1]+' • Goal '+match.goal+' • You '+(me.team?'farm':'moo');
  }
  if(coop&&me.waveClean&&me.waveHit)$('bells').textContent='Clean sweep • '+room.code;
  $('scores').textContent=state.players.map(q=>(q===me?'› ':'')+(m===3?(q.team?'F ':'C '):'')+q.name+'  '+q.score+(coop?' • '+(q.hp?q.hp+' HP':'DOWN'):'')).join('\n');
  $('netHint').textContent=blind?'Seek in '+Math.ceil(15-state.time):!p.hp?m===4?'Caught!':'Respawning in '+Math.ceil(me.respawn):coop&&state.players.some(q=>!q.hp)?'Stand close to revive':'';
  if(state.flag){
   $('left').textContent='Flag '+state.wave+'/3 • '+Math.floor(state.flag.value*100)+'% • '+state.bots.length+' left';
   if(!$('netHint').textContent)$('netHint').textContent=flagHint(state.flag,p);
  }
 }
 function respawn(queue){
  if(match&&wasDown)socket.emit('respawn',{life:state.players.find(p=>p.id===socket.id).life,kit:gear.net(),skill:gear.ability(true),queue});
 }
 return {frame,respawn,get matchMode(){return match?.mode},get playing(){return !!match},leave(){socket.emit('leave');cleanup();browse()}};
}
