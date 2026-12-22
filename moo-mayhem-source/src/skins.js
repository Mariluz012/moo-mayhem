export const coats=[0xfffcdf,0xff7898,0x68efbd,0xc6a1ff,0xd58a42];
const names=['Classic','Strawberry','Mint','Lavender','Caramel'];
const hats=['Bare','Rancher','Crown','Pilot'];
const accessories=['','<path fill="#a85c33" d="M4 9h24v3H4zM9 3h14v6H9z"/><path fill="#f29a40" d="M9 6h14v2H9z"/>','<path fill="#ffcb35" d="M8 10V3l4 3 4-5 4 5 4-3v7z"/><path fill="#ff546e" d="M15 6h2v2h-2z"/>','<path fill="#32507e" d="M2 12h4v8H2zM26 12h4v8h-4zM6 8h20v3H6z"/><path fill="#72faff" d="M2 14h3v4H2zM27 14h3v4h-3z"/>'];
function face(i,h){
 return '<svg viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true"><path fill="#15172e" d="M5 8h22v4h5v7h-5v9H5v-9H0v-7h5z"/><path fill="#ffdd91" d="M6 5h3v5H6zM23 5h3v5h-3z"/><path fill="#'+coats[i].toString(16)+'" d="M6 10h20v17H6zM1 13h30v5H1z"/><path fill="#28273e" d="M6 10h9v7H6zM21 22h5v5h-5z"/><path fill="white" d="M9 14h4v5H9zM19 14h4v5h-4z"/><path fill="#13192b" d="M10 15h3v4h-3zM19 15h3v4h-3z"/><path fill="#ff90a4" d="M8 20h16v7H8z"/><path fill="#9a455a" d="M11 22h2v2h-2zM19 22h2v2h-2z"/>'+accessories[h]+'</svg>';
}
export function wardrobe(){
 const $=id=>document.getElementById(id);
 let skin=0,hat=0;
 const price=[0,0,0,100,200];
 const xp=()=>Number(localStorage.getItem('bessie-online-xp'))||0;
 try{
  const v=JSON.parse(localStorage.getItem('moo.style'));
  if(names[v?.skin]&&price[v.skin]<=xp())skin=v.skin;
  if(hats[v?.hat])hat=v.hat;
 }catch{}
 function paint(){
  for(const id of ['outfit','styleNet'])$(id).innerHTML=face(skin,hat)+'Skins';
  $('portrait').innerHTML=face(skin,hat)+'<span>'+names[skin]+' · '+hats[hat]+'</span>';
  const badge=$('badge');
  badge.innerHTML=face(skin,hat);
  for(const [row,list] of [names,hats].entries()){
   const el=$(row?'hats':'coats');
   list.forEach((label,i)=>{
    let b=el.children[i];
    if(!b){b=document.createElement('button');el.append(b)}
    let locked=false;
    try{locked=!row&&price[i]>xp()}catch{locked=!row&&price[i]>0}
    b.disabled=locked;
    b.innerHTML=face(row?skin:i,row?i:hat)+label+(locked?'<small>'+price[i]+' XP</small>':'');
    b.setAttribute('aria-pressed',String((row?hat:skin)===i));
    b.onclick=()=>{
     if(row)hat=i;else skin=i;
     try{localStorage.setItem('moo.style',JSON.stringify({skin,hat}))}catch{}
     paint();
    };
   });
  }
 }
 paint();
 return {paint,get:()=>({skin,hat})};
}
