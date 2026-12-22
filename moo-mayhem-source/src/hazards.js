import * as T from 'three';

export const specials=['Ground pound','Dynamite trail','Briar traps','Ice cross','Meteor shower','Lava vents'];
export const specialTips=[
  'Jump over the expanding ring.',
  'Step sideways out of the blast line.',
  'Leave the briars before they drain your health.',
  'Move diagonally out of the ice cross.',
  'Keep moving through the falling stars.',
  'Jump or leave the molten pools until they cool.'
];
const colors=[0xff832f,0xff4726,0xacff29,0x49e6ff,0xfe62ff,0xff560c];
const ring=new T.RingGeometry(.92,1,32);
const disk=new T.CircleGeometry(1,32);
const plane=(shape,color,opacity)=>{
  const m=new T.Mesh(shape,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}));
  m.rotation.x=-Math.PI/2;
  return m;
};
function marker(color){
  const root=new T.Group();
  const edge=plane(ring,color,.95), fill=plane(disk,color,.21), timer=plane(ring,0xffffff,.81);
  edge.position.y=.025;timer.position.y=.045;
  root.add(edge,fill,timer);
  return {root,edge,fill,timer};
}

// The same radii drive both the ground warnings and the damage test.
export class Hazards{
  constructor(scene){
    this.scene=scene;
    this.pool=[];
    this.reset();
  }
  reset(){
    this.active=[];
    this.warning='';
    for(const m of this.pool)m.root.visible=false;
  }
  cast(game,boss){
    if(this.active.length)return;
    const {hero:p,bossRegion:r}=game;
    const mark=(x,z,radius,delay)=>{
      if(Math.max(Math.abs(x),Math.abs(z))>24)return;
      const n=this.active.length;
      if(!this.pool[n]){
        const m=marker(colors[r]);
        this.pool.push(m);
        this.scene.add(m.root);
      }
      const m=this.pool[n];
      m.root.visible=true;
      m.root.position.set(x,.08,z);
      m.edge.material.color.setHex(colors[r]);
      m.fill.material.color.setHex(colors[r]);
      this.active.push({x,z,radius,delay,m,boss,t:0,spent:false});
    };
    if(r===0){
      mark(boss.x,boss.z,1.7,1.1);
    }else if(r===1){
      const angle=Math.atan2(p.x-boss.x,p.z-boss.z);
      for(let i=-2;i<=2;i++)mark(p.x+i*3.6*Math.sin(angle),p.z+i*3.6*Math.cos(angle),2.5,1.3+i*.13);
    }else if(r===2){
      mark(p.x,p.z,3.8,1.7);
      for(const enemy of game.enemies.filter(e=>e!==boss).slice(0,3))mark(enemy.x,enemy.z,2.5,1.7);
    }else if(r===3){
      mark(p.x,p.z,2.7,1.45);
      for(const s of [-1,1])for(const d of [4,8]){
        mark(p.x+d*s,p.z,2.45,1.45);
        mark(p.x,p.z+d*s,2.45,1.45);
      }
    }else if(r===4){
      mark(p.x,p.z,3.15,1.2);
      for(let i=0;i<7;i++){
        const angle=game.time+i*2*Math.PI/7;
        mark(p.x+6*Math.sin(angle),p.z+6*Math.cos(angle),2.4,1.46+i*.15);
      }
    }else{
      // The forge opens three vents across the hero's line of travel.
      const angle=Math.atan2(p.x-boss.x,p.z-boss.z);
      mark(p.x,p.z,3.9,1.42);
      for(const sign of [-1,1])mark(p.x+sign*7*Math.cos(angle),p.z-sign*7*Math.sin(angle),3.25,1.84);
    }
    game.ui.announce(specials[r]+'!',.9);
    game.sound.play('toss');
  }
  update(game,dt){
    const {bossRegion:r,hero:p}=game;
    this.warning='';
    for(let i=this.active.length-1;i>=0;i--){
      const zone=this.active[i],{x,z,m,delay,radius,boss}=zone;
      zone.t+=dt;
      const elapsed=zone.t-delay, wave=r===0;
      if(boss.hp<=0||elapsed>(wave?2.15:r===5?3.65:.28)){
        m.root.visible=false;
        this.active.splice(i,1);
        continue;
      }
      const dist=Math.hypot(p.x-x,p.z-z), reach=radius+(wave?Math.max(0,elapsed)*11:0);
      m.root.scale.setScalar(reach);
      m.timer.scale.setScalar(Math.min(1,zone.t/delay));
      m.fill.material.opacity=elapsed<0?.18+.1*Math.sin(zone.t*14):wave?0:.45*(1-elapsed/.28);
      if(elapsed<0){
        if(wave&&dist<25)this.warning='Jump the ring!';
        if(!wave&&dist<radius)this.warning='Dash out!';
        continue;
      }
      if(elapsed<dt){
        game.fx.burst(x,.24,z,colors[r],16,5);
        game.sound.play('blast');
      }
      if(r===5){
        m.fill.material.opacity=.64+.17*Math.sin(elapsed*13);
        m.timer.scale.setScalar(Math.max(0,1-elapsed/3.65));
        if(Math.floor(elapsed*5)!==Math.floor((elapsed-dt)*5))game.fx.burst(x,.16,z,0xffbc15,6,2.9);
        if(dist<radius+.38&&p.y<.36){
          this.warning='Lava! Move!';
          if(elapsed>=(zone.nextBurn||0)&&game.hurtPlayer(10))zone.nextBurn=elapsed+.95;
        }
        continue;
      }
      if(wave&&dist>reach&&dist-reach<5)this.warning='Jump!';
      if(zone.spent)continue;
      if(!wave||dist<=reach+.38){
        zone.spent=true;
        if(dist>reach+.38||wave&&p.y>.52)continue;
        if(game.hurtPlayer([14,16,12,12,18][r])){
          if(r===2)boss.hp=Math.min(boss.maxHp,boss.hp+70);
          if(r===3)p.chill=2;
        }
      }
    }
  }
}
