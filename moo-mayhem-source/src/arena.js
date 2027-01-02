import {bounty,lifeline,cleanReward,crossfeed,rallyPaused,breakRally,claimOpening} from './bounty.js';
import {Range} from './range.js';
import {Course} from './circuit.js';
import {gateRay,fresh,activate,cool,steer,reveal,kick,popBoost,jump,beginDash,dashStep,landing,launch,crossing,warp} from './motion.js';
import {MotionView} from './motionView.js';
import {fieldBonus} from './campaign.js';
import {capture,flagSite,defendFlag,seeksInfirmary} from './siege.js';
import {Flag} from './flag.js';
import {bosses,skyColors,mutators,weaponRankIndex,weaponUnlocks,upgrades} from './campaign.js';
import {Hazards} from './hazards.js';
import {plant,pulse,primed,discharge,burstCovers,dressWound,restockFlag,callDressings,spillDressings,takeDressings,harvestVolley,BeaconView} from './beacon.js';
import {optics} from './sights.js';
import {Guard} from './guard.js';
import {Stashes} from './stashes.js';
import {makeBeekeeper,makeBeeShot,steerBee} from './beekeeper.js';
import * as T from 'three';
import {makePasture} from './pasture.js';
import {makeFarmer} from './farmers.js';
import {makeForeman} from './foreman.js';
import {Navigation} from './navigation.js';
import {weapons,cadence,makeHands,reloadPartner} from './arsenal.js';
import {Effects,dropModel,shadow} from './effects.js';
const {sin,cos,max,min,hypot,abs}=Math;
const clamp=T.MathUtils.clamp;
const V=T.Vector3;
const vec=new V();
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const radius=.38;
const waves=['ffff','fftftf','ffttffft','fffttfttfff','bftffttff'];
const gates=[[-4,-21],[6,-21],[21,-10],[-21,-8],[20,12],[-20,14],[0,21],[12,21],[-13,21],[-12,-21],[15,-21]];
const states={
  fork:{hp:72,speed:2.31,r:.43,range:1.74,damage:12,cycle:1.02,points:100},
  foreman:{hp:87,speed:2.04,r:.45,range:1.86,damage:17,cycle:1.16,points:250},
  tomato:{hp:56,speed:2.07,r:.43,range:14,damage:10,cycle:1.25,points:150},
  beekeeper:{hp:68,speed:2.04,r:.43,range:15,damage:10,cycle:1.5,points:200},
  boss:{hp:1120,speed:2.68,r:.66,range:2.83,damage:24,cycle:1.28,points:1000}
};

function sky(scene){
  const tex=document.createElement('canvas');
  tex.width=2;tex.height=512;
  const ctx=tex.getContext('2d'), gradient=ctx.createLinearGradient(0,0,0,512);
  gradient.addColorStop(0,'#0f73e0');
  gradient.addColorStop(.3,'#319efa');
  gradient.addColorStop(.43,'#74ceff');
  gradient.addColorStop(.52,'#d5f4ff');
  gradient.addColorStop(1,'#fff0c0');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,2,512);
  const map=new T.CanvasTexture(tex);
  map.colorSpace=T.SRGBColorSpace;
  const dome=new T.Mesh(new T.SphereGeometry(140,36,32),new T.MeshBasicMaterial({map,side:T.BackSide,fog:false,depthWrite:false}));
  dome.renderOrder=-1;
  scene.add(dome);
  return dome;
}

export class Arena {
  constructor(canvas, sound, ui,stage=1,progress,sharedRenderer,arenaId=-1){
    this.stage=stage;this.progress=progress;this.region=Math.floor((stage-1)/4);this.mutator=mutators[(stage-1)%mutators.length];
    this.sound=sound;
    this.ui=ui;
    this.renderer=sharedRenderer??new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
    const renderer=this.renderer, gl=renderer.getContext();
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    this.soft=info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    renderer.autoClear=false;
    this.scale=this.soft?.67:1;
    this.cam=new T.PerspectiveCamera(65,1,.055,540);
    this.scene=new T.Scene();
    const scene=this.scene;
    scene.fog=new T.Fog(0xc4ecff,29,95);
    this.sky=sky(scene);this.sky.scale.setScalar(3.4);
    const sun=new T.DirectionalLight(0xfff1dc,2.05);
    sun.position.set(25,38,18);
    scene.add(sun,new T.HemisphereLight(0xfffaff,0xffd6c1,2));
    if(!this.soft){
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=T.PCFShadowMap;
      sun.castShadow=true;
      Object.assign(sun.shadow.camera,{left:-35,right:35,top:35,bottom:-35,near:.5,far:102});
      sun.shadow.mapSize.set(1536,1536);
      sun.shadow.normalBias=.044;
      sun.shadow.bias=-.00023;
      sun.shadow.camera.updateProjectionMatrix();
    }
    this.sky.material.color.setHex(skyColors[this.region]);
    sun.color.setHex([0xfff1dc,0xffc786,0xff9785,0xc6edff,0xb0a3ff,0xffb470][this.region]);
    scene.fog.color.setHex([0xc4ecff,0xffdeb7,0xffbac2,0xd8ffff,0x867ab0,0xc65938][this.region]);
    this.rangeMode=arenaId<=-2;
    this.timedRange=arenaId===-3;
    this.pasture=makePasture(scene,stage,this.rangeMode?-2:arenaId);
    this.nav=new Navigation(this.pasture.obstacles,this.pasture.field);
    if(this.nav.field){
      scene.fog.near=58;scene.fog.far=this.nav.edge*2.28;
      sun.castShadow=false;
    }
    this.blocks=this.pasture.obstacles.map(({x,z,w,d,h,bottom=0})=>new T.Box3(new V(x-w/2,bottom,z-d/2),new V(x+w/2,h,z+d/2)));
    this.fx=new Effects(scene);
    this.hands=makeHands();this.motionView=new MotionView(scene);
    this.enemies=[];this.items=[];
    this.resize();
  }
  resize(){
    const w=innerWidth,h=innerHeight;
    this.aspect=this.cam.aspect=w/h;
    this.cam.fov=this.aspect<1?78:65;
    this.cam.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.scale*min(devicePixelRatio,1.5,Math.sqrt((this.soft?670000:2350000)/(w*h))));
    this.renderer.setSize(w,h,false);
  }
  clear(){
    for(const e of this.enemies){ this.scene.remove(e.root);e.dispose() }
    for(const item of this.items)this.scene.remove(item.mesh);
    this.enemies=[];this.items=[];
    this.fx.reset();
    this.hazards?.reset();
    this.flag=null;this.flagView?.dispose();this.flagView=null;
    this.guard?.reset();this.field=null;this.beaconView?.show(null);
    this.stashes?.clear();
    this.ui.clear();
  }
  dispose(keepRenderer=false){
    this.clear();
    this.stashes?.dispose();
    this.guard?.dispose();this.beaconView?.dispose();
    this.motionView.dispose();
    this.fx.pool.dispose();
    for(const group of [this.scene,this.hands.scene])group.traverse(m=>{
      m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose();m.shadow?.dispose();
    });
    if(keepRenderer)this.renderer.renderLists.dispose();
    else this.renderer.dispose();
  }
  start(bossOnly=false,rush=false,trial=false){
    this.stage??=1;this.region??=0;
    this.rush=rush&&this.progress?.canRush;
    this.waveCount=this.rush?bosses.length:waves.length;
    this.mutator=this.rush?'':mutators[(this.stage-1)%mutators.length];
    if(this.hazards?.scene!==this.scene)this.hazards=new Hazards(this.scene);
    if(this.guard?.scene!==this.scene)this.guard=new Guard(this.scene);
    this.beaconEnabled=!!(this.progress?.dev||this.progress?.data.cleared>=3);
    this.beaconLevel=this.progress?.dev?2:Number(this.progress?.hunts>=3)+Number(this.progress?.hunts>=8);
    this.energy=100;
    this.flagRun=!this.rush&&!bossOnly&&!!(this.progress?.dev||this.progress?.data.stars?.[this.stage-1]);
    this.flags=0;
    this.guardUnlocked=!!this.progress?.canGuard;
    if(this.stashes?.scene!==this.scene)this.stashes=new Stashes(this.scene,this.stage,this.blocks);
    this.ranks=upgrades.map((_,i)=>this.progress?.data.ranks[i]||0);
    this.weaponCount=weaponUnlocks.filter(n=>this.progress?.dev||n<=(this.progress?.data.cleared||0)).length;
    this.relayUntil=0;
    this.paidBounty=null;
    this.contract=this.progress&&!this.rush&&!bossOnly&&!trial&&!this.progress.data.bounties[this.stage-1]?bounty(this.stage):null;
    this.cleanStreak=this.earned=this.hitsTaken=0;
    this.warnedArmor=false;this.armorTip=0;
    this.clear();
    if(!this.rush)this.stashes.reset();
    this.time=this.wave=this.score=this.kills=this.breakTime=this.hurt=this.hit=this.streak=0;
    if(bossOnly&&this.progress?.dev&&!this.rush)this.wave=4;
    this.rescued=false;this.grace=0;this.hero={...fresh(this.skill),x:0,y:0,z:10,vy:0,yaw:0,pitch:0,hp:100,shield:0,chill:0,ground:true,slot:this.kit?.[0]??this.progress?.data.preferred??0,
      dash:0,dashing:0,dashCooldown:5-this.ranks[8]*.5,
      ammo:weapons.map(w=>w.max),reload:0,loading:0,step:0,running:0,swap:0,recoil:0,moo:0,mooing:0,shoot:0};
    if(trial){
      this.stashes.clear();this.pending=[];this.guardUnlocked=this.beaconEnabled=false;this.hero.z=this.nav.field?.spawns[0][1]??18;
      this.mutator='';
      if(this.rangeMode){
        this.dueling=true;this.ranks.fill(0);this.hero.dashCooldown=5;
        this.course=new Range(this.scene,this.timedRange,this.progress?.dev);
        this.ui.announce(this.timedRange?'Milk Run • Shoot to start the clock':'Near to far • 7 / 22 / 42 / 52 m/s',2);
      }else{
        this.course=new Course(this.scene,this.hero.skill,this.progress?.dev,this.nav.field);
        this.ui.announce(this.course.name+' • Chase the rings',2);
      }
    }else this.nextWave();
    this.view();
    this.draw(0);
  }
  rescue(kit,skill){
    if(this.rush||this.rescued||this.hero.hp)return false;
    const anchor=primed(this.field)?this.field:null;
    this.rescued=true;this.kit=kit;
    // Preserve wave, pickups, score, elapsed time and earned coins.
    Object.assign(this.hero,fresh(skill),{counterUntil:0,x:anchor?.x??0,z:anchor?.z??10,y:0,yaw:0,pitch:0,ground:true,hp:100,shield:3,
      chill:0,fuel:100,dash:0,dashing:0,slot:kit[0],ammo:weapons.map(g=>g.max),loading:0,shoot:0,swap:0,recoil:0,zoom:1});
    this.nav.slide(this.hero,0,0,radius);
    this.hurt=0;this.guard.reset();this.ui.announce(anchor?'Rescued at Herd Beacon!':'Back in the fight!',1);
    this.sound.play('heal');return true;
  }
  travel(w){
    const p=this.hero;
    warp(p,w);this.fx.burst(p.x,p.y+1,p.z,0xffaa34,14,4);this.sound.play('warp');
  }
  nextWave(){
    this.wave++;this.medicPending=this.wave>=2&&(this.stage>=5||this.rush);this.hero.lifelineUsed=false;this.chain=0;this.waveStartHits=this.hitsTaken;this.wavePaid=false;
    if(this.wave>1&&this.progress&&!this.rush){
      const n=this.progress.contracts,p=this.hero;
      if(n>=4)p.fuel=100;
      if(n>=8){p.loading=0;p.ammo=weapons.map(g=>g.max)}
      if(n>=16)p.cd=0;
      if(n>=24)p.hp=min(100,p.hp+15);
    }
    this.flag=this.flagRun&&this.wave%2?flagSite(this.nav,(this.wave+1)/2):null;
    this.bossRegion=this.rush?this.wave-1:this.region;
    const variant=(this.stage-1)%4;
    const extra=['','ff','tt','ftf'][variant]+'ftftk'.slice(0,this.region);
    this.pending=(waves[this.wave-1]+extra).split('');
    if(this.rush){
      this.pending=['bf','bft','bkf','bttf','bktt','bfktf'][this.bossRegion].split('');
    }else if(this.region>=2&&this.wave>=2){
      // Replace some throwers, keeping the same wave length. The orchard introduces bees.
      let n=0;
      this.pending=this.pending.map(type=>type==='t'&&n++%(this.region===2?2:3)===0?'k':type);
    }
    if(this.region>=3&&!this.rush&&this.wave>1){
      let count=this.region===3?1:2;
      this.pending=this.pending.map(type=>type==='f'&&count-- > 0?'a':type);
    }
    this.hero.shield=max(this.hero.shield,this.ranks[3]?4:0);
    this.hero.chill=0;
    this.breakTime=0;
    this.spawnTime=2.15;
    this.hero.moo=0;
    this.hero.dash=0;
    if(this.wave===1&&!this.rush){
      this.spawn(0,-2);this.spawn(-6,-2.7);this.spawn(6,-4.5);
    }else{
      this.ui.announce(this.rush||this.wave===5?bosses[this.bossRegion]+' is here!':'Wave '+this.wave,1.42);
      for(let i=0;i<min(this.wave+1,5);i++)this.spawn();
    }
    this.sound.play('wave');
  }
  spawn(x,z){
    if(!this.pending.length)return;
    const key=this.pending.shift();
    const type=key==='f'?'fork':key==='b'?'boss':key==='k'?'beekeeper':key==='a'?'foreman':'tomato';
    if(x===undefined){
      let best=-1;
      for(const [gx,gz] of gates){
        const here={x:gx,z:gz}, d=distance(this.hero,here);
        if(d<10||this.enemies.some(a=>distance(a,here)<3))continue;
        const dx=gx-this.hero.x,dz=gz-this.hero.z;
        const facing=(sin(this.hero.yaw)*dx-cos(this.hero.yaw)*dz)/d;
        const goodness=Math.random()*11-abs(d-19)*.37+facing*(type==='boss'?25:3);
        if(goodness>best||x===undefined){best=goodness;x=gx;z=gz}
      }
      if(x===undefined)[x,z]=gates.reduce((a,b)=>hypot(this.hero.x-b[0],this.hero.z-b[1])>hypot(this.hero.x-a[0],this.hero.z-a[1])?b:a);
    }
    const medic=type==='tomato'&&this.medicPending;
    if(medic)this.medicPending=false;
    const model=type==='beekeeper'?makeBeekeeper():type==='foreman'?makeForeman():makeFarmer(type,this.bossRegion,medic);
    const e={...model,...states[type],type,x,y:0,z,flash:0,stun:0,sticky:0,frozen:0,vx:0,vz:0,cool:.9,attack:0,walking:1};
    e.speed+=.21*(this.rush?4:this.wave-1)+.095*this.bossRegion;
    if(this.mutator==='Stampede'&&type==='fork')e.speed*=1.24;
    // Ease players into dodging the first ring before the shop opens up.
    if(type==='boss'&&this.stage<=2&&!this.rush){
      e.hp=this.stage===1?720:925;
      e.damage=this.stage===1?16:20;
    }
    e.hp=Math.round(e.hp*(this.rush?1.45+this.bossRegion*.2:1+(this.stage-1)*.052));
    e.maxHp=e.hp;
    if(medic){e.bandages=3;e.nextDressing=this.time+2}
    if(type==='foreman'){
      e.armor=90;
      if(!this.warnedArmor){
        this.warnedArmor=true;
        this.armorTip=1.65;
      }
    }
    if(type==='boss'){
      e.special=4;
      e.cast=2.25;
    }
    e.root.position.set(e.x,0,e.z);
    e.root.rotation.y=Math.atan2(this.hero.x-e.x,this.hero.z-e.z);
    e.root.add(shadow(e.r*1.42));
    this.scene.add(e.root);
    this.enemies.push(e);
    if(this.wave>1)this.fx.burst(x,.35,z,0xffce61,13);
  }
  view(){
    const p=this.hero, cam=this.cam;
    // PvP server rays start at eye height and use the unmodified look angles.
    const bob=this.dueling||this.steady?0:.031*p.running*cos(2*p.step);
    cam.position.set(p.x,p.y+1.72+bob,p.z);
    cam.rotation.set(this.dueling||this.steady?p.pitch:p.pitch+p.recoil*(p.slot?.029:.011)+this.hurt*.033,-p.yaw,this.steady?0:sin(this.time*43)*this.hurt*.014+(p.lean||0),'YXZ');
    this.sky.position.copy(cam.position);
    if(this.scene.fog){
      const lift=max(0,p.y-10);
      this.scene.fog.near=(this.nav.field?58:29)+lift;
      this.scene.fog.far=(this.nav.field?this.nav.edge*2.28:95)+lift*1.12;
    }
    cam.updateMatrixWorld();
  }
  controls(dt,input){
    const p=this.hero;
    const {keys,moveX,moveY}=input;
    const key=code=>keys.has(code)?1:0;
    const options=input.options;
    this.steady=options?.steady;
    const aim=input.aim||input.padAim||key('KeyC');
    const zoom=p.zoom=aim?optics[p.slot][1]:1;
    if(this.cam.isPerspectiveCamera&&this.aspect){
      // Ease the peripheral view open at speed. Keep ADS magnification
      // and the reduced-motion setting independent of velocity.
      const widen=clamp((hypot(p.vx,p.vz)-12)*.23,0,6);
      p.speedFov=(p.speedFov||0)*Math.exp(-dt*7)+widen*(1-Math.exp(-dt*7));
      const fov=((options?.fov??65)+(this.aspect<1?13:0)+(aim||this.steady?0:Math.round(p.speedFov*10)/10))/zoom;
      if(this.cam.fov!==fov){this.cam.fov=fov;this.cam.updateProjectionMatrix()}
    }
    const gain=aim?(options?.ads??100)/100:1;
    p.yaw+=gain*(input.dx/zoom+dt*2.43*(key('ArrowRight')-key('ArrowLeft')));
    p.pitch=clamp(p.pitch+gain*(options?.invert?-1:1)*(-input.dy/zoom+dt*1.42*(key('ArrowUp')-key('ArrowDown'))),-1.52,1.52);
    input.dx=input.dy=0;
    let x=key('KeyD')-key('KeyA')+moveX+(input.padX||0), z=key('KeyW')-key('KeyS')-moveY-(input.padY||0);
    p.shield=max(0,p.shield-dt);p.chill=max(0,p.chill-dt);
    const len=hypot(x,z),norm=max(1,len);
    const prev=!this.online&&p.gates.length===2?{x:p.x,y:p.y,z:p.z}:null;
    cool(p,dt);
    if(input.skill&&!this.noJet){
      const wasHook=!!p.hook,error=activate(p,this.nav,x,z);
      if(error)this.ui.announce(error,.65);
      else{
        this.sendSkill?.(wasHook);
        this.sound.play(wasHook?'click':({hook:'hook',gate:'warp',wall:'dash',stim:'heal',cloak:'frost',leap:'jump',rush:'charge',skate:'dash',perch:'jump',buck:'kickback',feed:'heal',glide:'jump'})[p.skill]);
        if(p.skill==='buck'){
          p.ammo[p.slot]=weapons[p.slot].max;p.loading=p.swap=0;
          this.ui.announce('Loaded • Quick draw',.85);
        }
        if(p.skill==='feed'){
          for(const i of this.kit||[p.slot])p.ammo[i]=weapons[i].max;
          p.loading=0;this.ui.announce('Loaded • Dash ready',.85);
        }
        if(['rush','feed','glide','perch','buck','skate'].includes(p.skill))this.fx.burst(p.x,p.y+.45,p.z,p.skill==='rush'?0xff9868:p.skill==='feed'?0xffdb6e:0xa2eaff,16,4);
        if(p.skill==='gate'){
          const g=p.gates[1-p.nextGate];
          this.fx.trail(new V(p.x,p.y+1.47,p.z),new V(g.x,g.y+1.25,g.z),p.nextGate?0x35cfff:0xff9432,true);
          this.ui.announce(p.gates.length===1?'Blue set • Place orange':'Portals linked',.9);
        }
      }
    }
    input.skill=false;
    p.running+=(min(1,len)-p.running)*(1-Math.exp(-13*dt));
    p.step+=dt*p.running*9.8;
    if(jump(p,input.jump,dt))this.sound.play('jump');
    input.jump=false;
    p.dash=max(0,p.dash-dt);
    if(input.dash&&!p.dash){
      const heading=p.yaw+(len>.15?Math.atan2(x,z):0);
      beginDash(p,heading,len>.15);
      this.grace=max(this.grace,.29);
      this.sound.play('dash');
      this.fx.burst(p.x,p.y+.45,p.z,0x6beaff,12,3);
      this.dashHits=new Set();
    }
    input.dash=false;
    if(this.course)input.beacon=input.guard=false;
    if(input.beacon){
      input.beacon=false;
      if(this.beaconEnabled&&discharge(this.field,[p],this.enemies,this.nav,(e,n)=>this.damage(e,n),this.time)){
        this.fx.burst(this.field.x,1,this.field.z,0xffcd54,32,7);
        let intercepted=0;
        for(const shot of this.items){
          if(shot.apple||shot.life<=0||!burstCovers(this.field,shot,this.nav))continue;
          shot.life=0;intercepted++;
        }
        const gain=harvestVolley(this,intercepted);
        this.sound.play('moo');this.ui.announce(this.field.interrupted?'Rally broken • Shoot the boss!':gain?'Burst intercept • +'+Math.round(gain)+'% charge':'Beacon burst!',1);
      }else if(this.beaconEnabled&&this.energy>=100&&!this.field?.left&&p.ground&&p.y<.1){
        this.field=plant(p,this.beaconLevel);this.energy=0;
        this.sound.play('heal');this.ui.announce('Herd Beacon • Burst after 3 pulses',1.5);
      }else if(this.beaconEnabled)this.ui.announce(this.energy<100?'Charging…':'Place on open ground',.8);
      else this.ui.announce('Beacon • Clear stage 3',.9);
    }
    if(input.guard){
      if(this.guardUnlocked)this.guard.activate(this);
      else this.ui.announce('Milk Guard • Clear stage 8',1);
      input.guard=false;
    }
    if(p.dashing>0){
      dashStep(p,this.nav,dt);
      if(this.ranks[9])for(const e of this.enemies){
        if(distance(e,p)>1.85||this.dashHits.has(e)||!this.nav.clear(p,e,.02))continue;
        this.dashHits.add(e);
        this.damage(e,55);
      }
    }else steer(p,this.nav,dt,(x*cos(p.yaw)+z*sin(p.yaw))/norm,(x*sin(p.yaw)-z*cos(p.yaw))/norm);
    const roll=p.wall?.085*(p.wall.nx*cos(p.yaw)+p.wall.nz*sin(p.yaw)):0;
    p.lean=(p.lean||0)+(roll-(p.lean||0))*(1-Math.exp(-11*dt));
    const floor=this.nav.floor(p,radius);
    const wasGround=p.ground;
    const thrust=(key('Space')||input.padJet||input.jet)&&!p.ground&&!this.noJet&&!(p.buffer&&p.vy<0&&p.y-floor<2);
    p.fuel??=100;
    const glide=p.skill==='glide'&&p.active;
    const perched=p.skill==='perch'&&p.active;
    if(thrust&&!perched&&p.fuel>0){
      p.fuel=max(0,p.fuel-dt*(glide?13.5:54));
      if(p.vy<8)p.vy=min(8,p.vy+dt*42);
    }else if(p.ground)p.fuel=min(100,p.fuel+dt*38);
    p.vy-=(p.wall?5:p.hook?11:this.mutator==='Moonlight surge'?16:22)*dt;
    if(glide)p.vy=max(-1.4,p.vy);
    if(perched)p.vy=p.active>4.5?32:thrust?12:0;
    const ceiling=this.nav.headroom(p,radius);
    p.y+=dt*p.vy;if(p.y>ceiling){p.y=ceiling;p.vy=min(0,p.vy)}
    p.ground=p.y<=floor;
    if(p.ground){p.y=floor;p.vy=0}
    landing(p,wasGround,key('ShiftLeft')||input.slide||input.padSlide);
    if(launch(p,this.nav.field)){
      this.sound.play('dash');this.fx.burst(p.x,p.y+.24,p.z,0x66ffed,12,4);
    }
    if(prev){const w=crossing(prev,p,p.gates,this.nav.ceiling);if(w)this.travel(w)}
    p.recoil*=Math.exp(-dt*17);
    p.mooing=max(0,p.mooing-dt*2.9);
    p.swap=max(0,p.swap-dt*5.8);
    p.shoot=max(0,p.shoot-dt);
    p.moo=max(0,p.moo-dt);
    this.view();
    if(input.swap!==undefined){
      const slot=this.kit?(input.swap<0?this.kit[1-this.kit.indexOf(p.slot)]:this.kit[input.swap]):input.swap<0?(p.slot+(input.swap===-2?-1:1)+this.weaponCount)%this.weaponCount:input.swap;
      if(slot===undefined){this.ui.announce('Two slots • Q to swap',1)}
      else if(!this.kit&&slot>=this.weaponCount){
        this.ui.announce('Clear stage '+weaponUnlocks[slot]+' first',1);
      }else if(slot!==p.slot){
        p.slot=slot;
        p.loading=0;
        if(p.skill==='buck'&&p.active)p.swap=0;
        else{p.swap=1;p.shoot=max(p.shoot,.18)}
        this.sound.play('click');
      }
      input.swap=undefined;
    }
    if(input.moo&&!p.moo){reveal(p);this.moo()}
    input.moo=false;
    const gun=weapons[p.slot];
    if(this.progress?.dev&&this.practice?.ammo){
      p.ammo[p.slot]=gun.max;
      p.loading=0;
    }
    if(p.loading){
      p.loading=max(0,p.loading-dt);
      if(!p.loading)p.ammo[p.slot]=gun.max;
    }else if((input.reload||!p.ammo[p.slot])&&p.ammo[p.slot]<gun.max&&!p.swap){
      p.loading=gun.reload*(this.ranks[4]?.65:1);
      this.sound.play('reload');
    }else if((input.pressed||input.fire||input.padFire||key('KeyF'))&& !p.shoot && !p.swap){
      if(p.slot!==10&&!(this.progress?.dev&&this.practice?.ammo))p.ammo[p.slot]--;
      p.shoot=cadence(p,performance.now()/1000);
      p.recoil=1;
      reveal(p);
      this.fire(gun,input.touch||key('KeyF'));
      if(p.slot===11&&!this.noJet)kick(p);
      if(p.slot===20&&!this.noJet)popBoost(p);
      const pitch=p.slot===12?.84+p.crank*.06:p.slot===19&&p.twinReady?1.24:1;
      this.sound.play('shot'+p.slot,pitch);
    }
    input.pressed=input.reload=false;
  }
  // Shot occlusion and thrown tomatoes use the same cover as movement.
  wall(ray,limit=80){
    for(const block of this.blocks)if(ray.intersectBox(block,vec))limit=min(limit,ray.origin.distanceTo(vec));
    if(ray.direction.y<0)limit=min(limit,-ray.origin.y/ray.direction.y);
    return limit;
  }
  fire(gun,aid){
    if(this.rangeMode)return this.course.fire(this,gun);
    const cam=this.cam,origin=cam.position,direction=cam.getWorldDirection(new V());
    const from=new V(.17,-.144,-.85).applyQuaternion(cam.quaternion).add(origin);
    const slot=this.hero.slot;
    const mastered=this.progress?.mastered(slot);
    const power=slot>=5?gun.damage:gun.damage*(1+this.ranks[weaponRankIndex[slot]]*[.2,.25,.18,.2,.15][slot]);
    const boosted=(e,value)=>!mastered?value:slot===2&&e.sticky?value*1.45:slot===4&&e.frozen?value+100:value;
    const count=gun.pellets+(mastered&&slot===1?2:0);
    let direct=false;
    for(let i=0;i<count;i++){
      const pierced=slot===3&&(mastered||this.hero.gates.length===2)?[]:null;
      const dir=direction.clone();
      if(i){
        const theta=i*2.39996323, r=.032+i*.009;
        dir.add(new V(sin(theta)*r,cos(theta)*r,0).applyQuaternion(cam.quaternion)).normalize();
      }
      const ray=new T.Ray(origin.clone(),dir);
      let dist=this.wall(ray,gun.range||80), target,source=from;
      const portal=slot!==10&&this.hero.gates.length===2?gateRay([this.hero],origin,dir,dist):null;
      // One linked hop per ray. Test actors before the entrance first.
      if(portal)dist=portal.d;
      const trace=()=>{
        for(const e of this.enemies){
          if(e.hp<=0||pierced?.includes(e))continue;
          const scale=e.type==='boss'?1.57:1;
          const assist=min(aid?.76:.21,distance(this.hero,e)*(aid?.045:.008));
          const w=.49*scale+assist;
          const bounds=new T.Box3(new V(e.x-w,0,e.z-w),new V(e.x+w,2.17*scale+assist,e.z+w));
          if(ray.intersectBox(bounds,vec)){
            const d=vec.distanceTo(ray.origin);
            if(d<dist){
              if(!i)direct=true;
              if(slot===3){
                pierced?.push(e);
                this.damage(e,power,slot);
                this.fx.burst(vec.x,vec.y,vec.z,gun.color,8,3);
              }else{dist=d;target=e}
            }
          }
        }
      };
      trace();
      if(portal&&!target){
        if(i<4)this.fx.trail(from,ray.at(dist,new V()),gun.color,!i);
        source=new V().copy(portal.exit);
        dir.copy(portal.dir);ray.set(source,dir);
        dist=this.wall(ray,(gun.range||80)-portal.d);
        trace();
      }
      const end=ray.at(dist,new V());
      if(target)this.damage(target,boosted(target,slot===13&&dist>=20?power+40:slot===18&&this.hero.y-(target.y||0)>=3?power+29:power),slot);
      if((slot===2||slot===4)&&dist<78){
        const ice=slot===4, reach=ice?3.35:4.3;
        const center=end.clone().addScaledVector(dir,-.055);
        this.fx.splash(center,reach,gun.color);
        for(const enemy of this.enemies){
          if(enemy.hp<=0)continue;
          const delta=new V(enemy.x,enemy.type==='boss'?1.7:1,enemy.z).sub(center);
          const d=delta.length();
          if(d>reach||this.wall(new T.Ray(center,delta.normalize()),d)<d-.01)continue;
          const splash=boosted(enemy,power*(ice?.39:.88-.115*d));
          if(ice){
            if(enemy.type==='boss')enemy.sticky=1.15;
            else{
              enemy.frozen=1.45;enemy.stun=max(enemy.stun,enemy.frozen);
              enemy.vx=enemy.vz=enemy.attack=0;enemy.cool=.65;
            }
          }else enemy.sticky=2.4;
          if(enemy!==target)this.damage(enemy,splash,slot);
        }
      }
      if(slot===3)this.fx.lightning(source,end);
      if(mastered&&pierced?.length){
        const first=pierced.sort((a,b)=>distance(a,this.hero)-distance(b,this.hero))[0];
        const start=new V(first.x,1.3,first.z);
        let next, reach=5.2;
        for(const other of this.enemies){
          if(other.hp<=0||pierced.includes(other))continue;
          const d=distance(first,other);
          if(d>=reach)continue;
          const dir=new V(other.x-first.x,0,other.z-first.z).normalize();
          if(this.wall(new T.Ray(start,dir),d)<d-.01)continue;
          reach=d;next=other;
        }
        if(next){
          this.fx.lightning(start,new V(next.x,1.3,next.z));
          this.damage(next,power*.55,slot);
        }
      }
      if(dist<78)this.fx.burst(end.x,end.y,end.z,gun.color,i?2:6,2.15);
      if(i<4)this.fx.trail(source,end,gun.color,!i);
    }
    // One center hit per trigger, regardless of pellet count or splash.
    if(this.progress&&!this.rush&&this.chain<6&&!this.breakTime){
      this.chain=direct?this.chain+1:0;
      if(this.chain===6){
        this.progress.earn(8);this.earned+=8;
        this.hero.dash=0;
        const rounds=slot===10?0:min(Math.ceil(gun.max/3),gun.max-this.hero.ammo[slot]);
        this.hero.ammo[slot]+=rounds;
        this.ui.announce('Deadeye • +8 coins • Dash ready'+(rounds?' • +'+rounds+' rounds':''),1.6);
      }
    }
  }
  dropDressings(medic,count){
    const pack=spillDressings(medic,count);
    if(!pack)return false;
    this.drop('satchel',pack.x,.64,pack.z);
    this.items.at(-1).bandages=pack.bandages;
    return true;
  }
  damage(e,amount,slot){
    if(e.hp<=0)return;
    if(e.armor>0){
      // Shockwaves, reflections and Thunder Hooves knock the shield away.
      // A Storm Coil shot passes through it without destroying it.
      if(slot===undefined)e.armor=0;
      else if(slot!==3){
        const absorbed=min(amount,e.armor);
        amount-=absorbed;
        e.armor-=absorbed;
      }
      e.setShield(e.armor/90);
      if(!e.armor){
        this.fx.burst(e.x,1.28,e.z,0x62b8ff,18,3.6);
        this.sound.play('reflect');
      }
    }
    if(amount>0&&slot!==undefined&&claimOpening(e,this.time)){
      amount+=50;this.progress?.earn(12);this.earned+=12;
      this.fx.burst(e.x,1.8,e.z,0xffca4e,18,4);
      this.ui.announce('Rally follow-up • +50 damage • +12 coins',1.5);
    }
    if(amount>0&&slot!==undefined&&crossfeed(e,slot,this.time)){
      amount+=24;
      this.fx.burst(e.x,1.4,e.z,0x80ffd4,14,4);
      const rounds=this.ranks[4]?reloadPartner(this.hero,this.kit,slot):0;
      const spilled=this.dropDressings(e,1);
      const label=spilled?'Crossfeed • Dressing dropped':breakRally(e,this.time)?'Rally broken • Boss staggered':'Crossfeed • +24 damage';
      this.ui.announce(label+(rounds?' • +'+rounds+' reserve rounds':''),1.2);
    }
    e.hp-=amount;
    e.flash=.14;
    this.hit=.14;
    this.hitKill=e.hp<=0;
    if(e.hp>0){this.sound.play('hit');return}
    const defense=defendFlag(this.flag,e);
    if(defense)this.ui.announce(defense,1.2);
    this.kills++;this.energy=min(100,this.energy+6);
    if(slot!==undefined&&this.progress){
      const task=this.contract;
      if(task&&task.test(this.hero,e,slot)&&++task.count===task.need){
        this.paidBounty=task;this.contract=null;
        this.hero.cd=0;this.hero.dash=0;
        this.progress.data.bounties[this.stage-1]=true;
        this.progress.earn(task.reward);this.earned+=task.reward;
        this.ui.announce(task.name+' • +'+task.reward+' coins',1.8);
        this.sound.play('heal');
      }
      fieldBonus(this.progress,slot,this.hero);
      if(this.progress.credit(slot))this.ui.announce(weapons[slot].name+' mastered!',1.6);
      if(slot===0&&this.progress.mastered(0))this.hero.ammo[0]=min(weapons[0].max,this.hero.ammo[0]+3);
    }
    this.dropDressings(e,Infinity);
    const coins=(e.type==='boss'?20:e.type==='foreman'?6:e.type==='beekeeper'?4:e.type==='tomato'?3:2)*(this.mutator==='Rich harvest'?2:1);
    this.progress?.earn(coins);this.earned+=coins;
    if(this.ranks[5]){
      if(lifeline(this.hero,slot)){
        this.ui.announce('Lifeline • +20 HP',1.3);
        this.fx.burst(this.hero.x,this.hero.y+.6,this.hero.z,0x91ffa4,16,3);
      }
      this.hero.hp=min(100,this.hero.hp+5);
    }
    this.sound.play('pop');
    this.score+=e.points;
    this.ui.points(e.x,e.z,e.points,this.cam);
    this.fx.knockout(e.x,1,e.z,e.type==='boss');
    if(this.kills%3===0||this.hero.hp<40&&Math.random()<.4){
      this.drop(true,e.x,.64,e.z);
    }
  }
  moo(){
    const p=this.hero;
    this.sound.play('moo');
    p.moo=9-this.ranks[2]*.6;p.mooing=1;
    this.fx.wave(p);
    const counter=p.counterUntil>this.time;p.counterUntil=0;
    this.ui.announce(counter?'Counter Moo!':'MOOO!',.69);
    for(const e of this.enemies){
      const d=distance(e,p);
      if(d>(counter?12.5:9.5))continue;
      const k=(e.type==='boss'?8:23)/max(.04,d);
      e.vx=(e.x-p.x)*k;e.vz=(e.z-p.z)*k;
      e.stun=e.type==='boss'?.82:1.6;e.attack=0;e.cool=.95;
      this.damage(e,65+15*this.ranks[2]+(counter?30:0));
    }
    const donated=restockFlag(p,this.flag,this.items,this.nav);
    if(donated){
      if(!donated.bandages)donated.life=0;
      this.fx.burst(this.flag.x,.7,this.flag.z,0x83da49,14,3);
      this.ui.announce('Infirmary restocked • +1 pulse',1.2);
    }
    if(this.ranks[5]>=2){
      const pack=callDressings(p,this.items,this.nav);
      if(pack){
        if(!pack.bandages)pack.life=0;
        this.fx.burst(pack.x,.7,pack.z,0x83da49,14,3);
        this.sound.play('heal');this.ui.announce('Life Bloom • Dressings received',1.2);
      }
    }
    let cleared=0;
    for(const shot of this.items){
      if(shot.apple||shot.life<=0||distance(p,shot)>=10)continue;
      shot.life=0;cleared++;
    }
    if(cleared){
      const rounds=cleared>=2&&this.ranks[4]>=2?reloadPartner(p,this.kit,p.slot):0;
      const gain=this.beaconEnabled?harvestVolley(this,cleared):0;
      if(this.beaconEnabled||rounds)this.ui.announce('Volley cleared ×'+cleared+
        (gain?' • Beacon +'+Math.round(gain)+'%':'')+(rounds?' • +'+rounds+' reserve rounds':''),1.2);
    }
  }
  hurtPlayer(n){
    if(this.grace>0||this.hero.shield>0||this.progress?.dev&&this.practice?.safe)return false;
    this.hitsTaken++;
    this.hero.hp=max(0,this.hero.hp-n);
    this.grace=.57;this.hurt=.47;
    this.sound.play('ouch');
    return true;
  }
  drop(apple,x,y,z,vx=0,vy=0,vz=0){
    const mesh=dropModel(apple);
    this.scene.add(mesh);
    mesh.position.set(x,y,z);
    this.items.push({apple,x,y,z,vx,vy,vz,mesh,life:apple?23:3});
  }
  toss(e,angle=0){
    const p=this.hero;
    const yaw=Math.atan2(p.x-e.x,p.z-e.z);
    if(e.type==='beekeeper'){
      const x=e.x+sin(yaw)*.743-cos(yaw)*.517,z=e.z+cos(yaw)*.743+sin(yaw)*.517;
      const mesh=makeBeeShot();
      mesh.position.set(x,1.39,z);
      this.scene.add(mesh);
      this.items.push({bee:true,owner:e,x,y:1.39,z,vx:7.2*sin(yaw),vy:0,vz:7.2*cos(yaw),mesh,life:3.2});
      this.sound.play('toss');
      return;
    }
    const x=e.x+sin(yaw)*.73-cos(yaw)*.4,z=e.z+cos(yaw)*.73+sin(yaw)*.4;
    const y=e.type==='boss'?2.32:1.48;
    const dir=Math.atan2(p.x-x,p.z-z)+angle, time=max(.22,hypot(x-p.x,z-p.z)/11.5);
    this.drop(false,x,y,z,11.5*sin(dir),(p.y+1.05-y)/time+2.5*time,11.5*cos(dir));
    this.items.at(-1).owner=e;
    if(e.type==='boss'&&this.bossRegion===3)this.items.at(-1).ice=true;
    if(!angle)this.sound.play('toss');
  }
  updateItems(dt){
    const p=this.hero;
    for(let i=this.items.length-1;i>=0;i--){
      const b=this.items[i];
      b.life-=dt;
      if(b.apple){
        b.y=.63+.11*sin(this.time*3.4+b.x);
        b.mesh.rotation.y+=dt*2.1;
        const satchel=b.bandages!==undefined;
        if(b.life>0&&(satchel?takeDressings(p,b):distance(p,b)<1.42&&p.hp<100&&p.y<1.4)){
          if(!satchel)p.hp=min(100,p.hp+25);
          if(!b.bandages)b.life=0;
          this.sound.play('heal');
          this.fx.burst(b.x,b.y,b.z,0x83f738,14);
        }
      }else if(b.life>0){
        if(b.bee)steerBee(b,p,dt);
        else{b.vy-=5*dt;b.mesh.rotation.x+=dt*6.1}
        b.y+=b.vy*dt;b.x+=b.vx*dt;b.z+=b.vz*dt;
        if(distance(p,b)<.75 && b.y>p.y-.2 && b.y<p.y+2.14){if(this.hurtPlayer(10)&&b.ice)p.chill=1.6;b.life=0}
        vec.set(b.x,b.y,b.z);
        if(b.y<.2||this.blocks.some(box=>box.containsPoint(vec)))b.life=0;
      }
      if(b.life<=0){
        if(!b.apple)this.fx.burst(b.x,b.y,b.z,b.bee?0xffbd23:0xf34129,9,2.54);
        this.scene.remove(b.mesh);
        this.items.splice(i,1);
      }else b.mesh.position.set(b.x,b.y,b.z);
    }
  }
  updateEnemies(dt){
    const p=this.hero;
    for(let i=this.enemies.length-1;i>=0;i--){
      const e=this.enemies[i];
      if(e.hp<=0){
        this.scene.remove(e.root);e.dispose();
        this.enemies.splice(i,1);
        continue;
      }
      const d=distance(e,p);
      const boss=e.type==='boss', pitcher=e.type==='tomato'||e.type==='beekeeper';
      if(e.bandages&&!e.stun){
        const patient=dressWound(e,this.enemies,this.nav,this.time);
        if(patient)this.fx.burst(patient.x,1.5,patient.z,0x8bff63,10,3);
      }
      const raid=seeksInfirmary(e,this.flag,[p]);
      const goal=raid?this.flag:p;
      const yaw=Math.atan2(goal.x-e.x,goal.z-e.z);
      e.cool=max(0,e.cool-dt);
      e.stun=max(0,e.stun-dt);
      e.flash=max(0,e.flash-dt);
      e.sticky=max(0,e.sticky-dt);
      e.frozen=max(0,e.frozen-dt);
      if(boss&&e.hasCast&&rallyPaused(e,this.time)){
        e.attack=0;e.animate(this.time,0,0,e.flash/.14);
        continue;
      }
      if(!raid&&p.skill==='cloak'&&p.active){
        e.attack=0;e.animate(this.time,0,0,e.flash/.14);
        continue;
      }
      if(boss&&!e.stun){
        e.cast-=dt;
        if(e.cast<=0){
          this.hazards.cast(this,e);e.hasCast=true;
          e.cast=e.hp<.5*e.maxHp?5.2:6.8;
        }
      }
      if(boss&&(this.bossRegion===2||this.bossRegion===4)&&!e.stun){
        e.special-=dt;
        if(e.special<=0&&this.enemies.length<6){
          this.pending.push(this.bossRegion===4?'t':'f');this.spawnTime=0;e.special=5;
          this.ui.announce('Reinforcements!',.9);
        }
      }
      const inSight=d<=e.range&&(p.y>1.2||this.nav.clear(e,p,.003));
      if(raid)e.attack=0;
      const walk=!e.stun&&!e.attack&&(raid?distance(e,goal)>3:!inSight||d>e.range*.78);
      let dx=0,dz=0;
      if(e.stun){
        dx=e.vx;dz=e.vz;
        e.vx*=Math.exp(-5*dt);e.vz*=Math.exp(-5*dt);
      }else if(e.attack){
        const prev=e.attack;
        e.attack+=dt/e.cycle;
        if(prev<.5&&e.attack>=.5){
          if(e.throw){
            this.toss(e);
            if(boss){this.toss(e,.18);this.toss(e,-.18);if(this.bossRegion===1||this.bossRegion===4){this.toss(e,.36);this.toss(e,-.36)}}
          }else if(d<e.range+.49&&(p.y>1.2||this.nav.clear(e,p,.003))&&(boss||p.y<1.77)){
            this.hurtPlayer(e.damage);
          }
        }
        if(e.attack>=1){e.attack=0;e.cool=e.throw?1.12:.53}
      }else if(!raid&&!e.cool&&(inSight||boss&&d<20)){
        e.throw=pitcher||boss&&!inSight;
        e.attack=.0001;
      }else if(walk){
        const v=this.nav.steer(e,goal,e.r);
        const speed=e.speed*(boss&&e.hp<e.maxHp*.4464?1.4:1)*(e.sticky?(boss?.71:.41):1);
        dx=v.x*speed;dz=v.z*speed;
      }
      // Separate crowds without letting actors clip through hay.
      for(const b of this.enemies){
        if(e===b||b.hp<=0)continue;
        const span=distance(e,b), gap=e.r+b.r+.16-span;
        if(gap>0&&span>0){dx+=gap*(e.x-b.x)/span*5;dz+=gap*(e.z-b.z)/span*5}
      }
      if(d<e.r+.64){
        dx-=sin(yaw)*(e.r+.64-d)*10;
        dz-=cos(yaw)*(e.r+.64-d)*10;
      }
      this.nav.slide(e,dx*dt,dz*dt,e.r);
      e.walking+=(Number(walk)-e.walking)*min(1,9*dt);
      e.root.position.set(e.x,0,e.z);
      e.root.rotation.y=yaw;
      e.animate(this.time,e.walking,e.attack,e.flash/.14);
      if((e.sticky||e.frozen)&&e.flash===0)e.root.children[0].traverse(m=>{
        if(m.material?.emissive)m.material.emissive.setHex(e.frozen?0x1cdaff:0xb7770c);
      });
    }
  }
  tick(dt,input){
    this.time+=dt;this.grace-=dt;
    if(this.armorTip>0&&(this.armorTip-=dt)<=0)this.ui.announce('Power Moo breaks shields!',1.6);
    this.hurt=max(0,this.hurt-dt);
    this.hit=max(0,this.hit-dt);
    this.energy=min(100,this.energy+dt*3);
    this.controls(dt,input);
    if(this.course){this.course.update(this,dt);this.guard.update(this,dt);return}
    if(this.field?.left)pulse(this.field,dt,[this.hero],this.enemies,this.nav,(e,n)=>this.damage(e,n));
    if(this.stashes.update(dt,this.hero)){
      const p=this.hero;
      const prize=this.stashes.count===3?this.progress?.hunt(this.stage)||0:0;
      if(this.stashes.count===1)this.relayUntil=this.time+18;
      const relay=this.stashes.count===3&&this.time<=this.relayUntil;
      if(relay){
        p.cd=p.dash=p.moo=0;
        p.fuel=100;
        this.score+=600;
      }
      this.earned+=prize;
      this.score+=100;
      p.shield=max(p.shield,2.5);
      this.sound.play('heal');
      this.fx.burst(p.x,p.y+.5,p.z,0xffeb43,22,4);
      this.ui.announce(relay?'Bell relay • +600 score • Skills ready'+(prize?' • +35 coins':''):prize?'Bell hunt • +35 coins':'Bell '+this.stashes.count+'/3 • Shield!',1.8);
    }
    this.updateEnemies(dt);
    this.guard.update(this,dt);
    this.updateItems(dt);
    this.hazards.update(this,dt);
    if(!this.hero.hp)return 'lost';
    if(this.flag&&!this.breakTime&&capture(this.flag,[this.hero],this.enemies,dt)){
      this.flags++;
      const prize=this.flags===3?40:15;
      this.progress.earn(prize);this.earned+=prize;
      this.energy=min(100,this.energy+25);
      this.sound.play('heal');
      this.ui.announce('Flag secured • +'+prize+' coins',1.65);
    }
    if(this.pending.length){
      this.spawnTime-=dt;
      if(this.spawnTime<=0||!this.enemies.length){
        this.spawn();
        if(this.mutator==='Stampede'&&this.pending.length&&this.enemies.length<9)this.spawn();
        this.spawnTime=(1.8-this.wave*.16)*(this.mutator==='Stampede'?.78:1);
      }
    }else if(!this.enemies.length){
      if(!this.breakTime){
        let cleanCoins=0;
        if(!this.wavePaid){
          this.wavePaid=true;
          this.cleanStreak=this.waveStartHits===this.hitsTaken?this.cleanStreak+1:0;
          cleanCoins=cleanReward(this.cleanStreak);
          if(cleanCoins){this.progress?.earn(cleanCoins);this.earned+=cleanCoins}
        }
        if(this.wave===this.waveCount){this.score+=this.hero.hp*10;return 'won'}
        this.breakTime=this.rush?2.4:3.25;
        this.ui.announce(cleanCoins?'Clean sweep ×'+this.cleanStreak+' • +'+cleanCoins+' coins':'Wave clear!',1.4);
        this.sound.play('heal');
        this.hero.hp=min(100,this.hero.hp+(this.rush?10:18));
        this.hero.ammo=weapons.map(g=>g.max);
        this.hero.loading=0;
      }else{
        this.breakTime-=dt;
        if(this.breakTime<=0)this.nextWave();
      }
    }
  }
  draw(dt){
    const renderer=this.renderer;
    if(this.flagView)this.flagView.root.visible=!!this.flag;
    if(this.flag){
      this.flagView??=new Flag(this.scene);
      this.flagView.update(this.flag,this.time,this.hero);
    }
    if(this.field?.left)this.beaconView??=new BeaconView(this.scene);
    this.beaconView?.show(this.field);
    this.pasture.update(this.time);
    this.fx.update(dt);
    this.view();
    this.motionView.update(this);
    renderer.clear();
    renderer.render(this.scene,this.cam);
    if(!(this.hero.zoom>1))this.hands.draw(renderer,this.hero,this.time,this.aspect);
    this.ui.update(this,dt);
  }
}
