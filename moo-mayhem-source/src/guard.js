import * as T from 'three';

const radius=2.1, duration=2.5, foam=0x81f7ff;
const ray=new T.Ray();
const countdown=(remaining,dt)=>remaining<=dt+1e-9?0:remaining-dt;

// A double row of milk-white tiles orbits at the edges of the player's view.
// All 72 tiles share a single draw call.
function field(){
  const bands=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false
  }),72);
  const pose=new T.Object3D(),color=new T.Color();
  let n=0;
  for(const side of [-1,1])for(let i=0;i<24;i++){
    const angle=i*Math.PI/12;
    pose.position.set(radius*Math.sin(angle),side*.96,radius*Math.cos(angle));
    pose.rotation.y=angle;
    pose.scale.set(.43,.048,.042);
    pose.updateMatrix();
    bands.setMatrixAt(n,pose.matrix);
    bands.setColorAt(n++,color.setHex(i%2?foam:0xfffdf0));
    if(i%2)continue;
    pose.position.y=side*.83;
    pose.rotation.z=Math.PI/4;
    pose.scale.set(.092,.092,.05);
    pose.updateMatrix();
    bands.setMatrixAt(n,pose.matrix);
    bands.setColorAt(n++,color.setHex(0xc0fff1));
    pose.rotation.z=0;
  }
  return bands;
}

// Use the same 3D cover test as the player's guns. Low crates may still
// permit a return from a jumping player, while a tall bale blocks the shot.
function visible(game,origin,x,y,z){
  ray.origin.copy(origin);
  ray.direction.set(x,y,z).sub(origin);
  const d=ray.direction.length();
  ray.direction.normalize();
  return game.wall(ray,d)>=d-.001;
}
const chest=enemy=>enemy.type==='boss'?1.86:1.19;
function findTarget(game,origin,owner){
  let nearest=null, best=Infinity;
  for(const enemy of game.enemies){
    if(enemy.hp<=0)continue;
    const d=(enemy.x-origin.x)**2+(enemy.z-origin.z)**2;
    if(enemy!==owner&&d>=best)continue;
    if(!visible(game,origin,enemy.x,chest(enemy),enemy.z))continue;
    if(enemy===owner)return owner;
    nearest=enemy;
    best=d;
  }
  return nearest;
}

export class Guard{
  constructor(scene){
    this.scene=scene;
    this.field=field();
    this.returns=[];
    this.reset();
    scene.add(this.field);
  }
  reset(){
    this.active=this.cooldown=this.flash=0;
    this.field.visible=false;
    for(const shot of this.returns)this.scene.remove(shot.mesh);
    this.returns.length=0;
  }
  activate(game){
    if(this.cooldown>0)return false;
    this.active=duration;this.parried=false;
    this.cooldown=16-(game.ranks[11]||0);
    game.sound.play('guard');
    game.ui.announce('Milk Guard!',.7);
    return true;
  }
  intercept(game){
    const {hero:p,items}=game;
    for(let i=items.length-1;i>=0;i--){
      const b=items[i];
      if(b.apple||b.life<=0||b.y<p.y-.25||b.y>p.y+2.6)continue;
      const dx=b.x-p.x,dz=b.z-p.z;
      if(dx*dx+dz*dz>radius*radius)continue;
      if(!visible(game,b.mesh.position,p.x,p.y+1.1,p.z))continue;
      // Transfer ownership before the arena's hostile collision pass.
      items.splice(i,1);
      if(!this.parried&&this.active>=duration-.4){
        this.parried=true;this.cooldown=Math.max(0,this.cooldown-3);
        p.moo=0;p.counterUntil=game.time+2;
        game.ui.announce('Perfect Guard • Counter with Power Moo!',2);
      }
      const pos=b.mesh.position, target=findTarget(game,pos,b.owner);
      game.fx.burst(b.x,b.y,b.z,foam,10,2.3);
      if(!this.flash)game.sound.play('reflect');
      this.flash=.12;
      if(!target){this.scene.remove(b.mesh);continue}
      this.returns.push({mesh:b.mesh,target,life:2,bee:b.bee,trail:pos.clone(),age:0});
    }
  }
  update(game,dt){
    if(this.active>0){
      this.intercept(game);
      const f=this.field,p=game.hero;
      f.position.set(p.x,p.y+1.69,p.z);
      f.rotation.y+=dt*1.6;
      f.scale.y=.98+.05*Math.sin(11*this.active);
      f.material.opacity=Math.min(1,.67+this.flash*3)*Math.min(1,this.active*5);
      this.flash=countdown(this.flash,dt);
      this.active=countdown(this.active,dt);
      f.visible=this.active>0;
    }
    this.cooldown=countdown(this.cooldown,dt);
    // Reflections in flight finish even if the ability just wore off.
    for(let i=this.returns.length-1;i>=0;i--){
      const shot=this.returns[i], {mesh,target}=shot, pos=mesh.position;
      shot.life-=dt;
      if(target.hp>0&&shot.life>0){
        ray.origin.copy(pos);
        ray.direction.set(target.x,chest(target),target.z).sub(pos);
        const distance=ray.direction.length(), travel=Math.min(distance,26*dt);
        ray.direction.normalize();
        const clear=game.wall(ray,travel);
        pos.addScaledVector(ray.direction,clear);
        if(shot.bee)mesh.rotation.y=Math.atan2(ray.direction.x,ray.direction.z);
        else mesh.rotation.x-=dt*16;
        shot.age+=dt;
        if(shot.age>.045){
          const front=pos.clone();
          game.fx.trail(shot.trail,front,foam,true);
          shot.trail=front;
          shot.age=0;
        }
        if(clear>=travel){
          if(distance>travel)continue;
          game.damage(target,110);
        }
      }
      game.fx.burst(pos.x,pos.y,pos.z,foam,9,3);
      this.scene.remove(mesh);
      this.returns.splice(i,1);
    }
  }
  dispose(){
    this.reset();
    this.scene.remove(this.field);
    this.field.dispose();
    this.field.material.dispose();
    this.field.geometry.dispose();
  }
}
