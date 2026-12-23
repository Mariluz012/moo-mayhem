// North is -Z. Use the same layout for the lobby diagrams and in-game map.
export function mapImage(field,size){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.width=canvas.height=size;
 const scale=size/(2*field.r);
 ctx.translate(size/2,size/2);ctx.scale(scale,scale);
 ctx.fillStyle='#0d1631';
 ctx.fillRect(-field.r,-field.r,field.r*2,field.r*2);
 ctx.fillStyle='#1d2d4a';
 for(const axis of [0,1]){
  for(const x of [0,field.r*.52,-field.r*.52])ctx.fillRect(x-3,-field.r,6,field.r*2);
  ctx.rotate(Math.PI/2);
 }
 ctx.rotate(-Math.PI);
 ctx.fillStyle=field.accent;
 for(const b of field.blocks){
  ctx.globalAlpha=.26+b.h*.043;
  ctx.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
 }
 ctx.globalAlpha=1;
 const r=Math.max(2.1,1.8/scale);
 for(const {x,z,high} of field.pads){
  ctx.fillStyle=high?'#ffb338':'#5bffef';
  ctx.save();ctx.translate(x,z);ctx.rotate(Math.PI/4);ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
 }
 return canvas;
}
let terrain,lastField,next=0;
const blue='#5dbfff',orange='#ffac51';
export function drawRadar(canvas,game){
 const f=game.nav.field;
 canvas.hidden=!f;
 if(!f)return;
 const now=performance.now();
 if(lastField===f&&now<next)return;
 if(lastField!==f){terrain=mapImage(f,canvas.width);lastField=f}
 next=now+50;
 const ctx=canvas.getContext('2d'),p=game.hero,center=canvas.width/2,scale=center/f.r;
 ctx.drawImage(terrain,0,0);
 ctx.save();
 ctx.translate(center,center);
 ctx.lineWidth=3;
 function disc(x,z,r,color,ring=false){
  ctx.beginPath();ctx.arc(x*scale,z*scale,r,0,2*Math.PI);
  if(!ring){ctx.fillStyle=color;ctx.fill()}
  ctx.strokeStyle=ring?color:'#08132a';ctx.stroke();
 }
 function portals(owner){
  owner.gates?.forEach(({x,z},i)=>disc(x,z,7,i?orange:blue,true));
 }
 portals(p);
 for(const q of game.others||[]){
  if(!q.hp)continue;
  if(game.sharedVision&&q.team===game.team){
   portals(q);disc(q.x,q.z,7,'#81ff96');
  }else if(q.ping&&game.time-q.ping.time<1.6&&!(q.skill==='cloak'&&q.active)){
   ctx.globalAlpha=Math.min(1,(1.6-game.time+q.ping.time)*1.8);
   disc(q.ping.x,q.ping.z,8,'#ff525d');
   ctx.globalAlpha=1;
  }
 }
 if(game.course){
  const [x,z]=game.course.route[game.course.index];
  disc(x,z,10+Math.sin(game.time*5)*2,'#ffdb4d',true);
 }
 ctx.translate(p.x*scale,p.z*scale);ctx.rotate(p.yaw);
 ctx.fillStyle='#ffffff';ctx.strokeStyle='#08132a';
 ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(12,12);ctx.lineTo(0,7);ctx.lineTo(-12,12);ctx.closePath();
 ctx.fill();ctx.stroke();ctx.restore();
}
