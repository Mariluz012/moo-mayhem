const actions={
 KeyW:'Forward',KeyS:'Back',KeyA:'Left',KeyD:'Right',Space:'Jump / jet',ShiftLeft:'Dash',
 KeyF:'Fire',KeyC:'Aim',KeyR:'Reload',KeyQ:'Swap',Digit1:'Main',Digit2:'Backup',
 KeyV:'Ability',KeyE:'Power Moo',KeyG:'Guard',KeyB:'Beacon',KeyT:'Chat',KeyP:'Pause',KeyM:'Mute',
 ArrowUp:'Look up',ArrowDown:'Look down',ArrowLeft:'Look left',ArrowRight:'Look right'
};
const sliders=[
 ['mouse','Mouse sensitivity',10,300,100],['ads','Aim sensitivity',10,200,100],
 ['pad','Controller sensitivity',10,250,100],['touch','Touch sensitivity',10,250,100],
 ['dead','Stick dead zone',5,35,16],['fov','Field of view',55,100,65],
 ['music','Music',0,100,100],['effects','Effects',0,100,100]
];
const flags={invert:'Invert vertical aim',toggle:'Toggle aim',steady:'Reduce camera motion',wheel:'Wheel to swap'};
const defaults=Object.fromEntries(Object.keys(actions).map(k=>[k,k]));
const valid=k=>typeof k==='string'&&/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|ShiftLeft|Space|Backquote|Minus|Equal|BracketLeft|BracketRight|Semicolon|Quote|Comma|Period|Slash|Backslash|Numpad[0-9])$/.test(k);
const short=k=>k.replace(/^(Key|Digit)/,'').replace('ShiftLeft','Shift').replace('Arrow','');
const $=id=>document.getElementById(id);
export function preferences(input,sound){
 const storage='moo.preferences.1';
 let saved;
 try{saved=JSON.parse(localStorage.getItem(storage))}catch{}
 const opts=input.options={},keys={...defaults};
 let pending=null;
 function load(data){
  for(const [id,,lo,hi,value] of sliders)opts[id]=Number.isFinite(data?.[id])?Math.min(hi,Math.max(lo,data[id])):value;
  for(const id in flags)opts[id]=typeof data?.[id]==='boolean'?data[id]:id==='wheel';
  const next={};
  for(const k in actions)next[k]=data?.keys?.[k];
  // Preserve older remaps, including players who had already used V.
  if(!next.KeyV)next.KeyV=['KeyV','KeyX','KeyZ',...Object.keys(defaults)].find(v=>!Object.values(next).includes(v));
  const codes=Object.values(next);
  Object.assign(keys,codes.every(valid)&&new Set(codes).size===codes.length?next:defaults);
 }
 function apply(){
  sound.levels(opts);
  for(const [id,code] of Object.entries({skillMeter:'KeyV',dashMeter:'ShiftLeft',beaconMeter:'KeyB',guardMeter:'KeyG',power:'KeyE'}))
   $(id).querySelector('kbd').textContent=short(keys[code]);
  $('abilityKey').textContent=short(keys.KeyV);
  if(!input.pad){
   const names=['KeyW','KeyA','KeyS','KeyD'].map(k=>short(keys[k])).join(' ');
   $('controlsHint').textContent=names+' move • Mouse aim • Click fire • '+short(keys.KeyQ)+' swap • '+short(keys.ShiftLeft)+' dash';
   const guide=[names,'Mouse','Click',short(keys.Space),short(keys.KeyQ),short(keys.KeyR),short(keys.KeyE),'Esc',short(keys.ShiftLeft),short(keys.Digit1)+' / '+short(keys.Digit2)];
   document.querySelectorAll('#how .desktop.guide kbd').forEach((el,i)=>el.textContent=guide[i]);
   document.querySelector('#how .desktop.tip').textContent=short(keys.KeyV)+' ability · '+short(keys.KeyB)+' beacon · '+short(keys.KeyG)+' guard · Hold jump to fly.';
  }
  $('kit').querySelector('footer span').textContent=short(keys.KeyQ)+' swap · '+short(keys.KeyV)+' ability';
 }
 function save(){
  apply();
  try{localStorage.setItem(storage,JSON.stringify({...opts,keys}))}catch{$('prefMsg').textContent='Changes apply to this session only.'}
 }
 function refresh(){
  for(const [id] of sliders){
   $(id+'Slider').value=opts[id];
   $(id+'Value').textContent=opts[id]+(id==='fov'?'°':'%');
  }
  for(const id in flags)$(id+'Flag').setAttribute('aria-pressed',String(opts[id]));
  for(const k in actions){
   const b=$('bind'+k);
   b.querySelector('b').textContent=pending===k?'…':short(keys[k]);
   b.classList.toggle('waiting',pending===k);
  }
 }
 function cancel(){
  pending=null;
  $('prefMsg').textContent='Changes save automatically';
  refresh();
 }
 function tab(keys){
  cancel();$('tuning').hidden=keys;$('bindings').hidden=!keys;
  $('bindTab').setAttribute('aria-pressed',String(keys));
  $('tuneTab').setAttribute('aria-pressed',String(!keys));
  $('prefBody').scrollTop=0;
 }
 load(saved);
 for(const [id,label,min,max] of sliders){
  const row=document.createElement('label');
  row.innerHTML=label+'<output id="'+id+'Value"></output><input id="'+id+'Slider" type="range" min="'+min+'" max="'+max+'">';
  $('tuning').append(row);
  $(id+'Slider').oninput=e=>{opts[id]=Number(e.target.value);save();refresh()};
 }
 for(const id in flags){
  const b=document.createElement('button');b.id=id+'Flag';b.textContent=flags[id];
  b.onclick=()=>{opts[id]=!opts[id];save();refresh()};
  $('tuning').append(b);
 }
 for(const k in actions){
  const b=document.createElement('button');b.id='bind'+k;b.innerHTML=actions[k]+'<b></b>';
  b.onclick=()=>{pending=k;refresh();$('prefMsg').textContent='Press a key · Esc cancels · Conflicts swap'};
  $('bindings').append(b);
 }
 $('tuneTab').onclick=()=>tab(false);
 $('bindTab').onclick=()=>tab(true);
 $('defaults').onclick=()=>{load(null);save();cancel()};
 const code=key=>Object.keys(actions).find(k=>keys[k]===(key==='ShiftRight'?'ShiftLeft':key));
 function capture(e){
  if(!pending)return false;
  e.preventDefault();
  if(e.repeat)return true;
  if(e.code==='Escape'){cancel();return true}
  const key=e.code==='ShiftRight'?'ShiftLeft':e.code;
  if(!valid(key)||e.metaKey||e.ctrlKey||e.altKey){
   $('prefMsg').textContent='Try a letter, number, arrow, Shift or Space';return true;
  }
  const conflict=code(key),name=actions[pending];
  if(conflict)keys[conflict]=keys[pending];
  keys[pending]=key;save();cancel();
  $('prefMsg').textContent=name+' → '+short(key)+(conflict&&name!==actions[conflict]?' · '+actions[conflict]+' → '+short(keys[conflict]):'');
  return true;
 }
 apply();tab(false);
 return {apply,code,capture,open:()=>tab(false)};
}
