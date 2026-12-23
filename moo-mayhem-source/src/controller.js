// Standard Gamepad API indices are shared by Xbox and PlayStation.
function stick(dead,x=0,y=0){
 const r=Math.hypot(x,y);
 const scale=r<=dead?0:Math.min(1,(r-dead)/(1-dead))/r;
 return [x*scale,y*scale];
}
export function controller(input,active,pause,resume,back,modal,restore){
 let previous=[],index=-1,dir=0,repeat=0,selected;
 const hint=document.getElementById('controlsHint'),original=hint.textContent;
 const guide=document.querySelector('#how .desktop.guide'),keys=guide.innerHTML;
 const tip=document.querySelector('#how .desktop.tip'),defaultTip=tip.textContent;
 const pauseTip=document.querySelector('#pause .desktop.tip'),defaultPause=pauseTip.textContent;
 function mode(on){
  if(input.pad===on)return;
  input.pad=on;
  document.body.classList.toggle('pad',on);
  hint.textContent=on?'D-pad browse  •  A / Cross select  •  B / Circle back  •  How to play for controls':original;
  guide.innerHTML=on?['LS|Move','RS|Aim','RT / R2|Fire','LT / L2|Fine aim','A / Cross|Jump','B / Circle|Dash','X / Square|Reload','Y / Triangle|Swap','LB / L1|Guard','RB / R1|Moo'].map(item=>{
   const [key,label]=item.split('|');
   return '<div><kbd>'+key+'</kbd> '+label+'</div>';
  }).join(''):keys;
  tip.textContent=on?'L3 uses your ability. D-pad up plants a beacon. Menu / Options pauses.':defaultTip;
  pauseTip.textContent=on?'Menu / Options to resume':defaultPause;
  for(const id of ['respawn','rescue'])document.getElementById(id).textContent=on?'X / □ · Respawn':'R · Respawn';
  if(on){
   document.getElementById('abilityKey').textContent='L3';
   document.querySelector('#kit footer span').textContent='Y / Triangle swap · L3 ability';
   for(const [id,k] of Object.entries({skillMeter:'L3',guardMeter:'LB',power:'RB',dashMeter:'B',beaconMeter:'↑'}))
    document.querySelector('#'+id+' kbd').textContent=k;
  }else restore();
  if(!on)selected?.classList.remove('padFocus');
 }
 for(const evt of ['pointerdown','keydown'])window.addEventListener(evt,()=>mode(false),true);
 function clear(){
  input.padX=input.padY=input.lookX=input.lookY=0;
  input.padSlide=input.padJet=input.padAim=input.padFire=false;
 }
 function poll(now){
  requestAnimationFrame(poll);
  let pads;
  try{pads=navigator.getGamepads?.()}catch{return}
  if(!pads)return;
  const pad=Array.from(pads).find(p=>p?.connected&&p.mapping==='standard'&&p.index===index)
    ||Array.from(pads).find(p=>p?.connected&&p.mapping==='standard');
  clear();
  if(index!==-1&&pad?.index!==index){
   if(input.pad)pause();
   mode(false);previous=[];index=-1;
  }
  if(!pad)return;
  index=pad.index;
  const down=pad.buttons.map(b=>b.pressed||b.value>.45);
  const press=down.map((v,i)=>v&&!previous[i]);
  previous=down;
  if(document.hidden||!document.hasFocus())return;
  const dead=input.options.dead/100;
  const [x,y]=stick(dead,...pad.axes),[u,v]=stick(dead,...pad.axes.slice(2));
  if(!(x||y||u||v||down.some(Boolean))){dir=0;return}
  mode(true);
  if(active()){
   if(press[9])return pause();
   if(input.options.toggle&&press[6])input.aim=!input.aim;
   const rate=((input.options.toggle?input.aim:down[6])?.95:3.35)*Math.hypot(u,v);
   Object.assign(input,{padJet:down[0],padSlide:down[1],padAim:!input.options.toggle&&down[6],padX:x,padY:y,lookX:u*rate,lookY:v*rate*.69,padFire:down[7]});
   for(const [i,key] of [[0,'jump'],[1,'dash'],[2,'reload'],[4,'guard'],[5,'moo'],[7,'pressed'],[12,'beacon'],[10,'skill']])
    if(press[i])input[key]=true;
   if(press[3]||press[15])input.swap=-1;
   if(press[14])input.swap=-2;
   return;
  }
  const panel=modal();
  if(press[2]&&['down','over'].includes(panel)){
   const id=panel==='down'?'respawn':document.getElementById('rescue').hidden?'retry':'rescue';
   return document.getElementById(id).click();
  }
  if(press[9]&&panel==='pause')return resume();
  if(press[1]){
   if(panel==='pause')return resume();
   if(panel==='online')return document.getElementById('exitNet').click();
   if(['how','store','backups','kit','styles','settings'].includes(panel))return back();
  }
  const root=document.getElementById(panel||'home');
  if(!root||root.inert)return;
  const items=[...root.querySelectorAll('button:enabled,select:enabled,input:enabled')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility==='visible');
  if(!panel&&document.getElementById('settingsBtn').getClientRects().length)items.push(document.getElementById('settingsBtn'));
  if(!items.length)return;
  let el=items.includes(document.activeElement)?document.activeElement:
    items.find(i=>['start','resume','respawn','rescue','retry','launch','gotit'].includes(i.id))||items[0];
  const d=down[12]||y<-.55?-1:down[13]||y>.55?1:down[14]||x<-.55?-2:down[15]||x>.55?2:0;
  if(d&&(dir!==d||now>=repeat)){
   repeat=now+(d===dir?155:370);
   const step=Math.sign(d);
   if(Math.abs(d)===2&&el.type==='range'){
    el.value=Number(el.value)+step*(el.id==='deadSlider'||el.id==='fovSlider'?1:5);
    el.dispatchEvent(new Event('input'));
   }else if(Math.abs(d)===2&&el.tagName==='SELECT'){
    for(let n=0;n<el.length;n++){
     el.selectedIndex=(el.selectedIndex+step+el.length)%el.length;
     if(!el.options[el.selectedIndex].disabled)break;
    }
    el.dispatchEvent(new Event('change',{bubbles:true}));
   }else el=items[(items.indexOf(el)+step+items.length)%items.length];
  }
  dir=d;
  if(el!==selected||!el.classList.contains('padFocus')||el!==document.activeElement){
   selected?.classList.remove('padFocus');selected=el;
   el.classList.add('padFocus');el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});
  }
  if(press[0]&&el.tagName!=='SELECT')el.click();
 }
 requestAnimationFrame(poll);
}
