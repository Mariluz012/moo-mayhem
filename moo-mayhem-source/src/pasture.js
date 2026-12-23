import * as THREE from 'three'

// Deterministic, so that landmarks and cover are the same on each run.
function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Bake colored blocks directly into a mesh per area. No per-block scene nodes.
function builder(scene) {
  const unit = new THREE.BoxGeometry()
  const {position, normal} = unit.attributes
  const palette = new Map()
  let model = new THREE.Matrix4()
  let points = [], normals = [], colors = [], indices = []
  const material = new THREE.MeshLambertMaterial({vertexColors: true})

  function at(x, y, z, yaw, build, roll = 0, pitch = 0) {
    const parent = model
    model = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'))
    model.setPosition(x, y, z).premultiply(parent)
    build()
    model = parent
  }

  function box(x, y, z, w, h, d, color) {
    if (!palette.has(color)) palette.set(color, new THREE.Color(color))
    const {r,g,b} = palette.get(color)
    const m = model.elements, base = points.length / 3
    for (let i = 0; i < 24; ++i) {
      const a = x + position.getX(i)*w
      const l = y + position.getY(i)*h
      const c = z + position.getZ(i)*d
      points.push(a*m[0]+l*m[4]+c*m[8]+m[12], a*m[1]+l*m[5]+c*m[9]+m[13], a*m[2]+l*m[6]+c*m[10]+m[14])
      const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i)
      normals.push(nx*m[0]+ny*m[4]+nz*m[8], nx*m[1]+ny*m[5]+nz*m[9], nx*m[2]+ny*m[6]+nz*m[10])
      const light = position.getY(i) < 0 ? .83 : 1
      colors.push(r*light, g*light, b*light)
    }
    for (const idx of unit.index.array) indices.push(base + idx)
  }

  function flush(name, shadows = true, mat = material) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geometry.setIndex(indices)
    const mesh = new THREE.Mesh(geometry, mat)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = shadows
    scene.add(mesh)
    points = []; normals = []; colors = []; indices = []
    return mesh
  }

  // Segment endpoints are in the local X/Y plane.
  function beam(x1,y1,x2,y2,z,width,depth,color) {
    at((x1+x2)/2, (y1+y2)/2, z, 0, () =>
      box(0,0,0, Math.hypot(x2-x1,y2-y1)+.02, width,depth,color), Math.atan2(y2-y1,x2-x1))
  }

  return {box,at,beam,flush}
}

// Each arena has its own ground, paths, vegetation and distant horizon.
const terrain = [
  {grass:[0x99cf42,0x93cc40,0x92cb3f,0x9bd344,0x8dc741,0x8bc643,0x9acf42],
   soil:[0xeeb766,0xebb263,0xe9af61,0xf0ba6b,0xe5a75e,0xf5bf72],
   flecks:[0x7db43a,0xb6df52,0xd49a54,0xfcd283], hills:[0x64ac40,0x68b331,0x85ba39,0x95ce40]},
  {grass:[0xe99c60,0xea9758,0xe88e52,0xed9a54,0xe79a55],
   soil:[0xffcc77,0xffbe6d,0xffc77a,0xf9be78],
   flecks:[0xbd5a39,0xffb65a,0xe89b54,0xffdb9a], hills:[0x9c3a2c,0xbe5031,0xdc6635,0xf89345]},
  {grass:[0xb9bc36,0xb0b73f,0xb7b842,0xb6be36,0xc1bf46],
   soil:[0xd99d59,0xda9451,0xe09a52,0xd2924e],
   flecks:[0xff7539,0xffc334,0xb47648,0xffca63], hills:[0x816a33,0x909932,0xa3b62a,0xd7be32]},
  {grass:[0xe6f9ff,0xeefbff,0xe0f4ff,0xdaf2ff,0xe6f8ff],
   soil:[0x91d7f2,0x99dcff,0x93daff,0x9be1ff],
   flecks:[0xc1e6ff,0xffffff,0x78c6e9,0xe6f8ff], hills:[0x4975a8,0x5f96c8,0xb1d5ff,0xf5ffff]},
  {grass:[0x68608e,0x696296,0x6b6694,0x6f679d,0x70659a],
   soil:[0x9786bd,0x9585bd,0x9e8dc2,0xa092cb],
   flecks:[0x48416f,0x9782c1,0x766da4,0xb5adfa], hills:[0x352557,0x4b3974,0x6c54a1,0x946bcc]},
  {grass:[0x544a58,0x544858,0x554c5b,0x514854,0x504552],
   soil:[0x95705f,0x976e5b,0x9c7462,0x926757],
   flecks:[0x352f45,0x827081,0x6d4c47,0xd58e57], hills:[0x292235,0x3c3046,0x594053,0x754958]}
]

function makeGround(scene,region,open) {
  const size = 96, n = 768, res = n / size
  const pixels = new Uint8Array(n*n*4)
  const random = randomSource(111)
  const {grass:meadow,soil,flecks}=terrain[region]
  const road = [
    (x,z) => Math.min(
    Math.abs(x + Math.sin(z*.19+2.5)*2.5 - 1.35 + 2.6*Math.sin(z*.1+.54)) - (1.65 + Math.sin(z*.44)*.28),
    Math.abs(z - Math.sin(x*.22)*3.1 - 1.45) - 1.04,
    Math.abs(z + Math.sin(x*.32)*1.4 + 18.5) - 1.24,
    Math.abs(x - Math.sin(z*.28)*1.7 - 14.5) - .92 + Math.max(0, -22-z, z-23),
    Math.abs(x - Math.sin(z*.34)*1.9 + 14) - 1.15 + Math.max(0, -21-z, z-18)
    ),
    // A dry wash, straight fruit rows, a frozen creek and two lunar orbits.
    (x,z)=>Math.min(Math.abs(x+3*Math.sin(.21*z))-2,Math.abs(z-.43*x-4)-1.35,Math.abs(z+12)-1.4),
    (x,z)=>Math.min(Math.abs(x-Math.round(x/11)*11)-1.36,Math.abs(z-10)-1.28,Math.abs(z+10)-1.28),
    (x,z)=>Math.min(Math.abs(z-6*Math.sin(.16*x))-2.35,Math.abs(x+.42*z)-1.75,Math.hypot(x+6,z+10)-5.7),
    (x,z)=>Math.min(Math.abs(Math.hypot(x,z)-10)-1.22,Math.abs(Math.hypot(x,z)-19)-1.45,Math.min(Math.abs(x),Math.abs(z))-1.4),
    (x,z)=>Math.min(Math.abs(Math.abs(x)+Math.abs(z)-18)-1.82,Math.abs(x)-1.6,Math.abs(z)-1.25)
  ][region]
  const lane=(x,z)=>road(x,z)-(open?.64:0)
  for (let j=0; j<n; j++) {
    const z = size/2 - (j+.5)/res
    for (let i=0; i<n; i++) {
      const x = (i+.5)/res - size/2
      const k = 4*(j*n+i)
      const patch = Math.sin(Math.floor(x*2)*.72+z) + Math.sin(Math.floor(z*1.4)*.82-x*.28)
      const edge = lane(x,z) + patch*.17 + .23*(random()-.5)
      const dirt = edge<0 || (edge<.6 && random() < .06)
      const colors = dirt ? soil : meadow
      let color = colors[Math.floor(random()*colors.length)]
      if (random()<.027) color = flecks[dirt?2:0]
      if (random()<.012) color = flecks[dirt?3:1]
      const shade = 1 + patch*.022 + Math.sin(Math.floor(x)*.44 - Math.floor(z)*.48)*.024
      pixels[k]   = Math.min(255,(color>>16)*shade)
      pixels[k+1] = ((color>>8)&255)*shade
      pixels[k+2] = (color&255)*shade
      pixels[k+3] = 255
    }
  }

  // Contact shading is visible even when hardware shadows are off.
  function shade(x,z,w,d,power=.32,falloff=.6) {
    const u=(size/2+x)*res, v=(size/2-z)*res
    const a=(w*.5+falloff)*res, b=(d*.5+falloff)*res
    for (let j=Math.max(0,Math.floor(v-b)); j<Math.min(n,v+b); ++j) {
      for (let i=Math.max(0,Math.floor(u-a)); i<Math.min(n,u+a); ++i) {
        const dx=Math.max(0,Math.abs(i+.5-u)/res-w*.5)
        const dz=Math.max(0,Math.abs(j+.5-v)/res-d*.5)
        const opacity=power*Math.max(0, 1 - Math.hypot(dx,dz)/falloff)
        const k=(j*n+i)*4
        pixels[k]*=1-opacity
        pixels[k+1]*=1-opacity*.9
        pixels[k+2]*=1-opacity*.33
      }
    }
  }

  const map = new THREE.DataTexture(pixels,n,n)
  map.colorSpace = THREE.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = THREE.NearestMipmapLinearFilter
  map.magFilter = THREE.NearestFilter
  map.anisotropy = 4
  map.needsUpdate = true
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshLambertMaterial({map}))
  lawn.rotation.x = -Math.PI/2
  lawn.receiveShadow = true
  lawn.name = 'Pasture paths'
  scene.add(lawn)
  return {shade, lane}
}

import {makeField} from './fieldArt.js';
import {circuit} from './circuit.js';
import {layout} from './duel.js';
export function makePasture(scene,stage=1,arenaId=-1) {
  if(arenaId>=7)return makeField(arenaId,builder(scene),randomSource(652+arenaId))
  const {box,at,beam,flush} = builder(scene)
  const region=Math.floor((stage-1)/4), route=(stage-1)%4
  const open=stage%5===1, heavy=stage%5===2
  const {shade,lane} = makeGround(scene,region,open)
  const {hills,flecks}=terrain[region]
  const obstacles = []
  const random = randomSource(8059)
  const pick = list => list[Math.floor(random()*list.length)]
  const range = (lo,hi) => lo + (hi-lo)*random()
  const both = [-1,1]
  const quarter = Math.PI/2
  const white = 0xfff8db, lumber = 0xb46934, darkWood = 0x6e3828
  const iron = 0x424153, slate = 0x344057, ruby = 0xe23d36

  function barn() {
    const red = [0xdf3a31,0xf04336,0xdc342f,0xd73232,0xea3e30]
    // Two roof pitches and a tall central hay loft.
    box(0,3.65,0,16,7.3,12,0xba2826)
    box(0,.33,0,16.2,.66,12.15,0x998575)
    for (let i=0; i<8; i++) {
      const w = i<5 ? 15.95-i*1.04 : 10.8-(i-5)*3.55
      box(0,7.15+i*.62,0,w,.68,12,pick(red))
    }
    for (let i=0;i<32;i++) {
      const x = -7.75+i*.5
      const top = Math.min(12.22-Math.abs(x)*.37, 7.12+(8-Math.abs(x))*1.195)
      box(x,(top+.45)/2,6.02,.487,top-.45,.12,pick(red))
    }
    for (const s of both) {
      box(s*7.85,3.8,6,.38,7.6,.42,white)
      box(s*7.86,3.83,-6,.38,7.66,.24,white)
      for (let i=0;i<24;i++) box(s*8,3.83,i*.5-5.75,.14,6.65,.48,pick(red))
      for (const z of [-3.8,0,3.8]) {
        box(8.12*s,4.4,z,.22,2.5,2.1,white)
        box(8.24*s,4.4,z,.14,2.1,1.74,0x26384c)
        box(8.32*s,4.4,z,.09,.14,1.74,white)
        box(8.32*s,4.4,z,.09,2.1,.14,white)
      }
      box(5.35*s,4.1,6.14,2.12,2.3,.21,white)
      box(5.35*s,4.1,6.26,1.68,1.9,.07,0x25394a)
      box(5.35*s,4.1,6.33,1.68,.13,.1,white)
      box(5.35*s,4.1,6.33,.13,1.93,.1,white)
      box(5.35*s,2.98,6.27,2.33,.19,.56,darkWood)

      for (const [x1,y1,x2,y2] of [[8.4,6.66,5.42,10.22],[5.5,10.16,-.07,12.26]]) {
        beam(x1*s,y1,x2*s,y2,0,.64,13.9,slate)
        beam(x1*s,y1,x2*s,y2,7,.42,.23,white)
        for (let i=0;i<13;i++) beam(x1*s,y1+.31,x2*s,y2+.31,i-6,.12,.09,iron)
      }
    }
    box(0,12.29,0,.62,.53,14.22,0x233143)
    box(0,7.12,6.21,16,.36,.26,white)
    box(0,2.95,6.2,6.92,5.9,.35,darkWood)
    for(let i=0;i<12;i++) box(-2.92+i*.53,2.8,6.44,.5,5.54,.15,pick([0xba2b25,0xa52023,0xc83227]))
    for (const x of [-3.27,0,3.27]) box(x,2.87,6.53,.3,5.74,.27,white)
    for (const y of [.28,5.52,5.94]) box(0,y,6.53,6.9,.29,.26,white)
    for (const s of both) {
      beam(0,.3,s*3.18,5.48,6.57,.25,.17,white)
      beam(0,5.48,s*3.18,.3,6.57,.25,.17,white)
      for (const y of [.64,4.97]) box(3.23*s,y,6.72,.58,.23,.17,iron)
    }
    box(0,9,6.27,3.08,3,.24,white)
    box(0,9,6.4,2.55,2.52,.15,0x3e3035)
    for (let i=0;i<3;i++) box(i*.78-.78,8.25,6.5,.73,.92,.18,0xfbb72f)
    box(0,7.6,6.52,3.4,.29,.86,darkWood)
    // Roof lantern
    box(0,12.57,-1.9,2.6,2.24,2.6,white)
    for (let i=0;i<3;i++) box(0,12.8+.32*i,-.56,1.9,.18,.12,slate)
    for (let i=0;i<4;i++) box(0,13.8+.33*i,-1.9,3.7-i*.86,.38,3.7-i*.86,ruby)
    box(0,15.7,-1.9,.09,1.9,.09,iron)
    box(.1,16.32,-1.9,1.9,.11,.14,iron)
    box(-.9,16.32,-1.9,.4,.54,.16,0xffb129)
    box(-1.18,16.32,-1.9,.26,.23,.16,0xffb129)
    box(.85,16.32,-1.9,.59,.67,.16,0xffb129)
  }

  function silo() {
    function octagon(y,h,r,color) {
      for (let i=0;i<4;i++) at(0,y,0,i*Math.PI/4,()=>box(0,0,0,r*.828,h,r*2,color))
    }
    octagon(7.1,14.2,3.23,0xc7d0d7)
    for (let i=0;i<7;i++) octagon(i*2.25+.53,.19,3.3,0x8690a1)
    octagon(14.1,.61,3.56,0x992c29)
    for (let i=0;i<5;i++) octagon(14.6+i*.6,.63,3.34-.18*i*i,ruby)
    octagon(17.33,.98,.64,slate)
    octagon(17.83,.28,.86,iron)
    for (const s of both) box(.56*s,7.2,3.46,.11,14.4,.13,iron)
    for (let i=0;i<24;i++) box(0,.6*i,3.44,1.12,.095,.14,iron)
  }

  function mesa(x,z,size,height) {
    for(let i=0;i<6;i++){
      const w=size*(1-i*.084)+(i===5?1.2:0)
      box(x,(i+.5)*height/6,z,w,height/6+.01,w*.79,[0xb64929,0xcd522e,0xe57640,0xeb8143,0xc55138,0xffaa56][i])
    }
  }

  function mine() {
    mesa(0,-37,22,12)
    mesa(4,-38,14,17)
    mesa(-6,-36,11,15)
    // Tunnel with a timber portal, crossed pickaxes, and an ore cart.
    box(0,3.65,-28.2,8,7.3,3.4,0x29192c)
    box(0,7.75,-27.35,6,1.4,1.72,0x29192c)
    for(const s of both){
      box(4.28*s,4,-26.46,.98,8,1.3,darkWood)
      box(4.28*s,1,-26.46,1.23,2,1.5,slate)
      beam(2*s,8.6,4.5*s,5.4,-25.7,.61,.62,lumber)
      box(3.6*s,4.8,-25.97,.5,1,.62,0xffbd29)
      box(3.6*s,5.37,-25.97,.66,.25,.79,iron)
      box(s,.13,-25.49,.16,.15,3.9,iron)
      beam(-s*1.25,8.8,s*1.25,11.3,-26,.35,.28,0xffbf55)
      beam(s*.52,12,s*1.96,10.61,-25.9,.43,.44,white)
    }
    box(0,8.1,-26.5,10.5,1,1.36,lumber)
    for(let k=0;k<6;k++) box(0,.05,-24-k*.55,3.3,.13,.26,darkWood)
    at(-1.7,0,-25,.3,()=>{
      box(0,1.24,0,2.92,1.56,1.76,slate)
      box(0,1.9,0,3.12,.23,1.94,0x78828c)
      for(const s of both)box(s,.45,.86,.87,.87,.27,iron)
      for(let k=0;k<7;k++)box(range(-1.25,1.25),2.02,range(-.7,.7),.6,range(.6,1.2),.57,0xffb91e)
    })
    at(15,0,-29,-.2,()=>{
      for(const s of both)for(const t of both){
        box(s*2,4,t*2,.54,8,.54,darkWood)
        beam(s*2,1,-s*2,7,t*2,.36,.24,lumber)
      }
      box(0,7.8,0,7,.58,7,iron)
      box(0,10.58,0,5.8,5.4,5.8,0xc68040)
      for(let i=0;i<4;i++)box(0,8.44+i*1.48,0,6,.29,6,slate)
      for(let i=0;i<4;i++)box(0,13.62+i*.61,0,7.3-i*1.8,.64,7.3-i*1.8,0x347685)
      box(0,16,0,.32,1,.32,slate)
    })
    mesa(-17,-32,10,18)
    mesa(-23,-34,8,11)
    flush('Prospector mine and water tower')
  }

  function appleStand(){
    for(const s of both)box(s*5.6,2.9,0,.38,5.8,.42,darkWood)
    box(0,1.12,0,12,2.24,2.04,lumber)
    for(let i=0;i<13;i++) {
      const x=i-6
      at(x,5.5,0,0,()=>box(0,0,0,1, .32,5.24,i%2?white:ruby),0,.29)
      box(x,4.4,2.5,1,.81,.23,i%2?white:ruby)
      box(x*.8,2.42,.22,.76,.73,.76,i<7?0xdf3228:0xb2d23b)
      box(x*.8,2.84,.22,.11,.27,.11,darkWood)
    }
    box(0,6.35,0,8,.39,.36,darkWood)
    for(const s of both){
      box(s*1.4,9.4,0,3.6,5.45,2.4,ruby)
      box(s*3.54,9.52,0,1.03,3.48,2.23,0xc62828)
      box(s*1.52,12.4,0,2.1,.73,2.16,ruby)
    }
    box(-2.5,10.49,1.24,.75,1.38,.13,0xffafa0)
    beam(-.06,12.1,.73,14.31,0,.61,1,darkWood)
    beam(.45,13.2,3.19,14.72,0,1.32,1.43,0x6dd72b)
  }

  function lodge(){
    for(let i=0;i<11;i++)box(0,.36+i*.69,0,16+i%2*.5,.71,10,i%2?0x783d2d:0x884f38)
    for(let i=0;i<9;i++)box(0,7.9+i*.61,0,15-i*1.7,.64,10,0x783d2d)
    for(const s of both){
      beam(9*s,7,0,13.6,0,.9,12.8,0x2b4572)
      beam(9*s,7.62,0,14.22,0,.77,13.15,0xe4f8ff)
      for(let i=0;i<12;i++) {
        const x=(i+.5)*.72*s
        box(x,13.68-Math.abs(x)*.735,6.49,.23,range(.54,1.68),.23,0xb0e7fa)
      }
      for(const y of [3.4,6.1]){
        box(4.74*s,y,5.05,3.17,2.3,.4,0x462d31)
        box(4.74*s,y,5.33,2.89,2,.23,0xffb638)
        box(4.74*s,y,5.53,.19,2.24,.21,darkWood)
        box(4.74*s,y,5.53,3.16,.16,.21,darkWood)
        box(4.74*s,y-1.14,5.5,3.45,.34,1,0xe4f8ff)
      }
    }
    box(0,2.5,5.22,4,5,.6,0x272d49)
    box(0,5.25,5.9,5.4,.64,2.6,0xdeefff)
    box(0,10,5.3,2.8,2.8,.35,0x2c485b)
    box(0,10,5.57,2.35,2.35,.31,0xffb638)
    for(let i=0;i<2;i++)at(0,10,5.81,0,()=>box(0,0,0,2.6,.24,.16,darkWood),i*quarter)
    box(5,12,1,1.8,6,2.05,0x5c5765)
    box(5,15,1,2.41,.41,2.64,0xf7ffff)
    for(let i=0;i<4;i++)box(5+i*.69,16.8+i*1.51,1,1.48+i*.47,1.32,1.66,0xceecfe)
  }

  function spaceport(){
    const neon=0x58ebfe
    for(let i=0;i<3;i++) box(1,.4+i*.8,-30,18-i*1.2,.8,10-i*.67,0x484269)
    at(1,2.4,-30,0,()=>{
      box(0,5.5,0,5,11,5,0xe4e5ff)
      for(const s of both){
        box(3.15*s,2.4,0,1.5,4.8,3.32,0xf54a74)
        box(4.4*s,1.1,0,1.1,2.2,2.9,0xff629b)
        box(3*s,9,0,.72,1.1,1.1,0xffeb7e)
      }
      for(const y of [1.76,9.94]) box(0,y,0,5.1,.86,5.1,0x393455)
      box(0,6.88,2.59,3.35,3.35,.38,0x312c52)
      box(0,6.88,2.84,2.61,2.61,.22,neon)
      box(-.55,7.43,3,.8,.8,.12,0xffffff)
      for(let i=0;i<5;i++)box(0,11.53+i*1.1,0,5-i*1.02,1.12,5-i*1.02,0xf44272)
      box(0,17,0,.15,1.42,.15,white)
    })
    for(const s of both)at(15*s,0,-30,-.32*s,()=>{
      box(0,2,0,10,4,6,0x473969)
      for(let i=0;i<3;i++)box(0,4.5+i*1.13,0,10-i*2.34,1.14,6-i*1.2,0xbbb4ee)
      for(let i=0;i<5;i++) box(i*1.88-3.76,2.64,3.05,1.4,.84,.24,neon)
      box(0,9.45,0,.42,3.94,.42,0x9277d9)
      box(0,11.44,0,.91,.91,.91,0xff4485)
    })
    flush('Moon ranch launchpad')
    // A ringed planet and pixel stars are visible through atmospheric haze.
    at(-26,24,-73,0,()=>{
      for(let i=-5;i<=5;i++){
        const size=Math.sqrt(31-i*i)*3.6
        box(0,i*1.8,0,size,1.82,size*.6,[0xeb70c3,0xff98bc,0xffbf9e,0xff82bb][(i+5)%4])
      }
      for(let i=0;i<44;i++){
        const a=Math.PI*2*i/44
        box(Math.cos(a)*16,Math.sin(a)*1.66,Math.sin(a)*10,3.7,1.13,2.2,0xffdd9f)
      }
    },.34)
    for(let i=0;i<240;i++){
      const angle=range(0,2*Math.PI),size=range(.15,.53)
      box(Math.sin(angle)*83,range(8,69),Math.cos(angle)*83,size,size,size,pick([0xfeecff,neon,0xffd89c]))
    }
    flush('Rings of Moon Ranch',false,new THREE.MeshBasicMaterial({vertexColors:true,fog:false}))
  }

  const basalt=0x292433, steel=0x5a5263, brass=0xffb134
  let liftSparks
  function forge(){
    // A stepped volcano. The front lava streams are separate from the
    // basalt mesh so their incandescent colors survive the sunset lighting.
    const lava=[]
    for(let k=0;k<13;k++){
      const size=36-2.3*k, y=1+k*2
      box(-21,y,-54,size,2.04,size,hills[k%3])
      for(const side of both){
        const x=-21+side*(size*.22+Math.sin(k*1.34)*.87)
        lava.push([x,y,-54+size/2,side])
      }
    }
    for(let i=0;i<9;i++){
      const w=range(2,5), x=-21+range(-2,2)+i*.74
      box(x,28+i*1.38,-54,w,range(2.1,3),w,pick([0x463748,0x6c5062,0x473946]))
    }
    flush('Cinder peak',false)
    // Blacksmith's furnace and gilded anvil sign framed by two chimneys.
    at(2,0,-32,0,()=>{
      box(0,4.22,0,17,8.44,10,basalt)
      for(let i=0;i<7;i++){
        box(0,8.5+i*.6,0,18.4-i*2,.63,11.5,steel)
        box(0,8.5+i*.6,5.8,18.4-i*2,.27,.3,brass)
      }
      for(const s of both){
        box(7.6*s,8.15,1,3,16.3,3,basalt)
        for(let i=0;i<4;i++)box(7.6*s,9.8+i*2.05,1,3.48,.59,3.48,i===3?brass:steel)
        box(s*5.05,4.3,5.4,1.8,8.6,1.51,steel)
        for(const y of [1,7.85])box(s*5.05,y,5.4,2.17,.62,1.85,brass)
        for(let i=0;i<5;i++)box(s*5.05,2+i*1.18,6.24,.33,.33,.22,0xc6b6ad)
        beam(2.72*s,6.5,4.5*s,4.3,5.41,.81,.82,brass)
      }
      box(0,6.95,5.3,8.69,.61,.9,brass)
      box(0,10.28,6,8,4.2,.9,basalt)
      box(0,9,6.52,4.5,.62,.42,brass)
      box(0,10,6.55,2.3,1.41,.4,brass)
      box(0,10.81,6.55,4.8,.72,.4,brass)
      box(-.64,11.4,6.55,6.15,.55,.4,0xffdf71)
      for(let i=-3;i<=3;i++)box(i,1.22,6.2,.26,2.44,.44,basalt)
    })
    flush('Anvil foundry')
    for(const [x,y,z,s] of lava){
      box(x,y,z+.02,2.63,2.05,.22,0xff481a)
      box(x,y,z+.15,.94,2.05,.1,0xffb22d)
      box(x+s*.26,y+1.05,z-.56,3.13,.15,1.41,0xff6918)
    }
    box(-21,26.23,-54,6,.61,6,0xffbf21)
    for(const sign of both)box(2+sign*7.6,16.5,-31,2.53,.55,2.51,0xff701a)
    box(2,3.23,-26.85,8,6.44,.21,0xe83a15)
    for(let i=-4;i<=4;i++){
      const h=range(2.6,5.4)
      box(2+i*.83,h/2,-26.67,.84,h,.22,0xff821b)
      box(2+i*.83,h*.25,-26.47,.83,h*.5,.23,0xffdf50)
    }
    // Outside the boundary only. Players can traverse every tile inside.
    for(let side=0;side<4;side++)at(0,0,0,side*quarter,()=>{
      box(0,.17,-25.48,51,.31,3.16,0xff4b0a)
      for(let i=0;i<46;i++){
        box(range(-24,24),.34,-25.5+range(-1.28,1.28),range(.28,2.14),.04,range(.19,.6),pick([0xff8011,0xffc438,0xff6421]))
      }
    })
    flush('Molten iron',false,new THREE.MeshBasicMaterial({vertexColors:true}))
    // Split sparks into small groups that rise and fade out of phase.
    const sparks=[]
    for(let j=0;j<4;j++){
      for(let i=0;i<47;i++){
        const side=i%4
        const x=range(-23,23), z=range(24,26), r=range(.06,.17)
        box(side%2?x:(side===0?z:-z),range(.12,1.2),side%2?(side===1?z:-z):x,r,r*1.5,r,pick([0xff751d,0xffce4b,0xffeba6]))
      }
      sparks.push(flush('Sparks '+j,false,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})))
    }
    liftSparks=t=>sparks.forEach((m,i)=>{
      const progress=(.24*t+.25*i)%1
      m.position.set(.44*Math.sin(t*2+i),progress*7,0)
      m.material.opacity=Math.sin(Math.PI*progress)
    })
  }

  if(region===5)forge()
  else if(region===1)mine()
  else if(region===4)spaceport()
  else if(region===3){
    at(0,0,-31.75,0,lodge)
    flush('Alpine lodge')
  } else if(region===2){
    at(0,0,-26.7,0,appleStand)
    at(14.8,0,-35,-.46,barn)
    flush('Cider market')
  } else {
    at(.5,0,-32.6,0,barn)
    at(13,0,-32.2,-.44,silo)
    shade(.5,-32.6,16,12.5,.4,2)
    flush('Hay barn and silo')
  }

  function windmill() {
    box(0,3.7,0,4.4,7.4,4.4,0xd4a678)
    for (let i=0;i<6;i++) box(0,2*i+1,0,6-.5*i,2.05,6-.5*i, i===0?0xaf8770:white)
    box(0,5.7,0,5.6,.42,5.6,lumber)
    box(0,1.7,3.07,2.3,3.4,.18,darkWood)
    for (const s of both) box(1.17*s,1.7,3.13,.24,3.4,.16,lumber)
    box(0,3.42,3.13,2.55,.31,.16,lumber)
    for (let i=0;i<5;i++) box(0,12.18+i*.54,0,5.3-i*1.05,.56,5.3-i*1.05, i===0?0xa22a2b:ruby)
    box(0,10.7,2.59,.78,.78,2,darkWood)
  }
  function mill(){
  const windPos = new THREE.Vector3(-16.7,10.7,-30.2)
  at(windPos.x,0,windPos.z,.37,windmill)
  flush('Mill')
  for (let i=0;i<4;i++) {
    at(0,0,0,0,()=>{
      box(0,3.48,0,.33,7,.26,darkWood)
      box(.82,4.3,-.095,1.53,5.19,.13,white)
      box(1.6,4.3,0,.16,5.34,.15,lumber)
      for(let k=0;k<=5;k++) box(.82,1.7+k*1.04,0,1.7,.135,.19,lumber)
    }, i*quarter)
  }
  box(0,0,.26,1.49,1.49,.65,lumber)
  box(0,0,.66,.87,.87,.26,0xffbb2e)
  const blades = flush('Mill sails',false)
  blades.position.copy(windPos)
  blades.rotation.order = 'YXZ'
  blades.rotation.y = .37
  blades.translateZ(3.63)
  return blades
  }
  const blades=(region===0||region===2)?mill():null

  function farmhouse() {
    box(0,3.55,0,13,7.1,9,0xffd76a)
    for (let i=0;i<14;i++) box(0,i*.5+.2,4.53,12.97,.09,.16,0xe8ae51)
    for (const s of both) {
      box(s*6.33,3.6,4.56,.38,7.2,.32,white)
      beam(s*7.3,6.7,0,10.5,0,.46,10.6,0x356774)
      beam(s*7.3,6.7,0,10.5,5.35,.42,.29,white)
      for (const y of [2.21,5.62]) {
        box(4.24*s,y,4.6,2.09,2.51,.23,white)
        box(4.24*s,y,4.73,1.69,2.09,.16,0x426382)
        box(4.24*s,y,4.87,.15,2.09,.14,white)
        box(4.24*s,y,4.87,1.69,.15,.14,white)
        for (const t of both) box(4.24*s+t*1.37,y,4.66,.58,2.4,.28,0x307181)
      }
      box(s*2.31,2.12,6.8,.36,4.24,.36,white)
    }
    for (let i=0;i<7;i++) box(0,7.24+i*.45,0,12.3-i*1.78,.5,9,white)
    box(0,1.91,4.7,2.26,3.61,.25,0xb1402e)
    box(-.79,1.75,4.97,.23,.23,.21,0xe1a531)
    box(0,2.7,4.86,1.5,1.1,.15,0x486c83)
    box(0,4.2,5.92,5.8,.51,3.34,0x386576)
    box(0,.22,5.94,5.45,.44,3.21,lumber)
    box(0,.11,7.8,4.15,.22,.84,darkWood)
    box(4.22,8.34,0,1.35,5.2,1.44,0xc45435)
    box(4.22,10.89,0,1.57,.39,1.66,0x903828)
  }
  if(region===1){
    mesa(8,34,12,14)
    mesa(-13,32,10,15)
    at(-2,0,32,Math.PI,silo)
  }else if(region===3)at(-7,0,33,Math.PI,lodge)
  else if(region===4){
    for(let i=-1;i<=1;i++) at(i*12,0,29,Math.PI,()=>{
      box(0,3,0,.72,6,.72,0x716697)
      at(0,6,0,0,()=>{
        box(0,0,0,9,.41,4,0xb1a2db)
        for(let k=-3;k<=3;k++)box(k*1.24,-.3,0,1.16,.23,3.8,0x4746ae)
      },.19,1.04)
    })
  }else if(region===5){
    for(let i=-1;i<=1;i++){
      const x=i*12
      box(x,5.7,31,4.11,11.4,4.11,steel)
      for(let j=0;j<4;j++)box(x,1.33+j*3.13,31,4.73,.69,4.73,basalt)
      box(x,12,31,4.55,1.27,4.55,brass)
      for(let a=-1;a<=1;a++)box(x+a*1.1,5.8,28.91,.48,1.55,.2,0xff6419)
    }
    for(const y of [3.33,8.81])box(0,y,31,25,1.13,1.38,steel)
  }else at(-2,0,34,Math.PI,farmhouse)
  flush(['Farmhouse','Silo','Apple farmhouse','Ski cabins','Solar array','Boiler house'][region])

  // Ranch fence.
  for(let side=0;side<4;side++) {
    at(0,0,0,side*quarter,()=>{
      for (let i=0;i<16;i++) {
        const x = -23.6+i*2.95
        // Mark the upper grapple rail without obstructing sight lines.
        if(i%4===0){
          box(x,3,-23.55,.16,6,.16,0x41405a)
          box(x,6,-23.55,.44,.28,.44,0x74faff)
          box(x+5.9,6,-23.55,11.8,.055,.055,0x385672)
        }
        const h = range(1.44,1.6)
        box(x,h/2,-23.6,.34,h,.36,region===5?basalt:pick([0x9c5437,0xaa5b34,0x98502b]))
        box(x,h,-23.6,.36,.1,.38,region===5?brass:region===4?0x75faff:region===3?0xeef9ff:0xdb9451)
        for (const y of [.49,1.1]) {
          box(x+1.475,y,-23.52,2.91,.27,.16,region===5?steel:region===4?0x9472cb:0xc5743c)
          box(x,y,-23.39,.084,.084,.096,iron)
        }
      }
    })
  }
  for (const s of both) {
    shade(0,23.6*s,47,.35,.24,.55)
    shade(23.6*s,0,.35,47,.24,.55)
  }
  flush('Fences')

  function tractor() {
    // Local +X is the hood, +Z is the near side.
    box(0,.95,0,4.72,.55,1.52,iron)
    box(.98,1.69,0,2.73,1.41,1.54,ruby)
    box(.98,2.41,0,2.79,.15,1.67,0xff5a39)
    box(2.38,1.71,0,.13,1.21,1.26,slate)
    for(let i=0;i<6;i++) box(2.47,1.71,i*.19-.47,.11,1.11,.084,0x9a9a95)
    box(2.55,.85,0,.42,.41,1.97,iron)
    box(.91,3.25,.31,.24,1.68,.24,iron)
    box(.91,4.1,.31,.37,.16,.39,0x202533)
    box(-1.49,1.68,0,1.14,.4,1.03,darkWood)
    box(-2.03,2.05,0,.26,.95,1.03,darkWood)
    for(const s of both) {
      box(-1.49,2.74,s*1.08,2.55,.22,1.11,0xef412e)
      box(-2.25,3.55,s*.72,.16,2.37,.17,iron)
      box(2.4,2.23,s*.62,.3,.38,.36,0xffe27b)
      box(1,2.1,s*.81,2.27,.14,.08,white)
      for(const [x,r] of [[-1.55,1.28],[1.71,.78]]) {
        at(x,r,s*1.17,0,()=>{
          for(let i=0;i<4;i++) at(0,0,0,0,()=>box(0,0,0,r*.825,r*1.96,.69,0x222331),i*Math.PI/4)
          for(let i=0;i<12;i++) at(0,0,0,0,()=>box(0,r,0,r*.24,.13,.76,0x32333c),i*Math.PI/6)
          box(0,0,.36*s,1.07*r,1.07*r,.15,0xe3d5ae)
          box(0,0,.5*s,.75*r,.75*r,.16,ruby)
          box(0,0,.63*s,.29*r,.29*r,.12,slate)
        })
      }
    }
    box(-1.44,4.69,0,2.89,.24,2.78,ruby)
    box(-1.44,4.87,0,2.48,.14,2.44,0xff6a41)
  }
  if(region===0||region===2){
    at(17.7,0,-26.3,-2.8,tractor)
    shade(17.7,-26.3,4.7,2.8)
    flush('Tractor')
  }

  function bale() {
    const straw = [0xffd337,0xffc126,0xffb522,0xffcc25,0xf6a51a]
    box(0,.628,0,1.72,1.226,1.316,pick(straw))
    for (const s of both) {
      for(let i=0;i<6;i++) {
        const x = -.708+i*.283
        box(x,.629,s*.659,.276,1.2,.024,pick(straw))
      }
      for(let i=0;i<9;i++) {
        const x = range(-.77,.77), y = range(.09,1.15)
        box(x,y,s*.678,.156,.116,.024,pick([0xffe75b,0xf39710,0xffd535]))
        if(i<6) box(.861*s,y,x*.69,.03,.098,.156,pick(straw))
      }
      box(.504*s,.637,0,.153,1.26,1.39,0xa75a29)
      box(.504*s,1.272,0,.151,.026,1.357,0xca7134)
    }
    for(let i=0;i<5;i++) box(0,1.242,-.522+i*.26,1.687,.024,.251,pick([0xffd336,0xffe351,0xffdc45]))
    box(0,.618,0,1.776,.15,1.399,0xa95b29)
  }

  function crate() {
    box(0,.784,0,1.484,1.521,1.484,0x8a452b)
    for (let i=0;i<4;i++) {
      at(0,0,0,quarter*i,()=>{
        for(let j=0;j<5;j++) box(0,.232+.275*j,.743,1.39,.255,.035,pick([0xbc6933,0xc67836,0xb96230]))
        box(-.7,.794,.7,.19,1.535,.19,0xe5954c)
        for(const y of [.127,1.465]) {
          box(0,y,.714,1.365,.19,.173,0xdf8840)
          box(-.7,y,.812,.08,.08,.07,iron)
        }
        beam(-.576,.228,.576,1.356,.781,.171,.096,0xe49546)
      })
      box(-.502+i*.334,1.554,0,.323,.045,1.242,0xc27a3a)
    }
  }

  function localCover(){
    if(region===1){
      // Horizontal strata in a red sandstone block.
      for(let i=0;i<6;i++)box(0,.13+i*.264,0,1.65,.265,1.65,[0x9e4731,0xd56b39,0xd2723a,0xffb05c,0xd66937,0xf99a51][i])
      for(const s of both)for(let i=0;i<4;i++){
        box(range(-.65,.65),range(.26,1.26),s*.826,.26,.11,.027,0xffb861)
      }
    }else if(region===2){
      box(0,.74,0,1.55,1.48,1.55,darkWood)
      for(const s of both)for(let i=0;i<4;i++){
        box(0,i*.33+.245,s*.776,1.62,.26,.1,0xe59248)
        box(s*.776,i*.33+.245,0,.1,.26,1.62,0xc9793c)
      }
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)box(i*.53,1.46,j*.53,.49,.25,.49,pick([ruby,0xff6e44,0xa8cd31]))
    }else if(region===3){
      box(0,.775,0,1.65,1.55,1.65,0x5fc6ec)
      for(const s of both){
        box(0,.21,.83*s,1.64,.42,.01,0x529fda)
        box(-.66*s,.92,.83*s,.16,.77,.012,0xb6eaff)
        box(.79*s,.76,0,.09,.19,1.66,0xa0e3ff)
      }
      box(0,1.48,0,1.67,.22,1.67,0xfaffff)
    }else if(region===4){
      box(0,.79,0,1.52,1.58,1.52,0x4e477b)
      for(const y of [.16,1.43])box(0,y,0,1.66,.3,1.66,0xaaa2df)
      for(const s of both){
        box(0,.8,.79*s,1.24,.44,.1,0x232340)
        box(.79*s,.8,0,.1,.44,1.24,0x232340)
        for(let i=-1;i<=1;i++){
          box(i*.33,.8,.835*s,.24,.22,.02,0x75fcff)
          box(.835*s,.8,i*.33,.02,.22,.24,0x75fcff)
        }
      }
    }else if(region===5){
      box(0,.8,0,1.56,1.48,1.56,basalt)
      for(const y of [.16,1.43])box(0,y,0,1.65,.3,1.65,steel)
      for(let i=0;i<4;i++)at(0,0,0,i*quarter,()=>{
        for(const s of both){
          box(s*.63,.79,.784,.13,1.05,.071,steel)
          box(s*.63,1.43,.83,.115,.11,.02,brass)
        }
        for(let j=-1;j<=1;j++)box(0,.79+j*.2,.8,.81,.12,.04,j===-1?0xffbf28:0xf25410)
      })
    }else crate()
  }
  function stack(x,z,shape,high,turn=false) {
    const hay = shape==='hay'
    const width = hay?1.792:1.676, height = hay?1.284:1.592, depth = hay?1.405:1.661
    const count = (hay || high) ? 2 : 1
    const w = turn?depth:width*count, d = turn?width*count:depth
    const h = height*(high?2:1)
    obstacles.push({x,z,w,d,h})
    shade(x,z,w,d,.48,.54)
    shade(x-.32,z-.24,w,d,.21,.92)
    at(x,0,z,turn?quarter:0,()=>{
      for (let i=0;i<count;i++) {
        for(let j=0;j<(high?2:1);j++) at(width*(i-.5*(count-1)),height*j,0,0,hay?bale:localCover)
      }
    })
    // Keep each stack independently cullable when the player turns.
    flush((hay ? 'Hay ' : 'Crates ') + obstacles.length)
  }

  // Eight flanking positions per region. The long sides follow the local
  // roads. Open Pasture leaves the inner lanes clear all the way to the gate.
  const flanks=[
    [[-15.8,-14.5],[-6.6,-7.4],[5.7,-9.4],[12.6,-15.6],[16,13.7],[5.4,16.5],[-8.6,4.1],[-16.1,9.1]],
    [[-16,-8],[-11,-16],[7,-13],[16,-6],[16,5],[11,14],[-9,12],[-17,3]],
    [[-16,-15],[-6,-15],[6,-15],[16,-15],[16,15],[6,15],[-6,15],[-16,15]],
    [[-16,-2],[-11,-11],[5,-16],[16,-12],[15,5],[6,14],[-5,16],[-16,10]],
    [[-14,-14],[-6,-9],[6,-9],[14,-14],[14,14],[6,7],[-6,7],[-14,14]],
    [[-16,-10],[-8,-15],[7,-15],[16,-10],[16,10],[7,16],[-7,16],[-16,10]]
  ][region]
  const central=[
    [[-17,-4],[17,-4],[8,4],[-6,16],[-5,9],[11,10],[-2,-14],[11,-6],[-11,-3],[16,4]],
    [[-11,1],[-3,-10],[7,7],[2,16],[13,-13],[-5,5],[12,-2],[17,15],[-16,15],[-4,15]],
    [[-16,-5],[16,5],[-6,5],[6,5],[-16,5],[16,-5],[0,-10],[-11,0],[11,0],[0,16]],
    [[-14,-16],[14,15],[-9,3],[6,5],[10,-7],[-5,-10],[16,-1],[-9,10],[0,-11],[0,16]],
    [[-17,0],[17,0],[0,-16],[0,16],[-11,2],[11,-2],[-7,16],[7,-16],[7,16],[-7,-16]],
    [[-16,0],[16,0],[0,-14],[0,16],[-9,2],[9,-1],[-6,8],[6,8],[-7,-8],[7,-9]]
  ][region]
  const positions=flanks.slice()
  if(!open)for(let i=0;i<(heavy?10:4+route);i++)positions.push(central[(i+3*route)%central.length])
  if(arenaId===6)circuit({obstacles,box,at,flush,shade})
  else if(arenaId>=0)layout(arenaId).forEach(([x,z,t,h],i)=>stack(x,z,i%4<2?'crate':'hay',!!h,!!t))
  else if(arenaId!==-2)positions.forEach(([x,z],i)=>{
    const straw=heavy?i%4!==0:region===0?[1,3,5,6,7,8,9].includes(i):(i+route)%4===0
    const high=heavy?i%3!==2:region===0?[0,1,4,5,7,9].includes(i):(i+route)%3===1
    const turn=region===2?i%3!==1:region===0?[0,7,8,9].includes(i):(i+route)%2===0
    stack(x,z,straw?'hay':'crate',high,turn)
  })
  function tree(x,y,z,s,apples=false) {
    const block=(a,b,c,w,h,d,col)=>box(x+s*a,y+s*b,z+s*c,w*s,h*s,d*s,col)
    if (y===0) shade(x,z,2.83*s,2.83*s,.38,s*2.1)
    if(region===5){
      for(let i=-1;i<=1;i++){
        const h=range(1.45,4.6)+(i===0?3:0)
        block(i*1.76,h*.5,0,1.8,h,1.81,hills[i+1])
        block(i*1.76,h+.25,0,1.58,.56,1.59,hills[3])
      }
      return
    }
    if(region===1){
      const green=pick([0x328356,0x368a66,0x47904d])
      block(0,3,0,1.31,6,1.34,green)
      block(-.18,3,.68,.22,5.7,.05,0x81ae4f)
      for(const sign of both){
        block(1.17*sign,2.91+sign*.52,0,2.3,1.04,.92,green)
        block(1.88*sign,3.85+sign*.52,0,.94,2.34,.96,green)
      }
      block(0,6.16,0,.68,.42,.68,0xfd4871)
      return
    }
    if(region===3){
      block(0,1.85,0,.91,3.7,.94,0x7f4736)
      for(let i=0;i<4;i++){
        const size=5.8-i*1.36
        block(0,2.93+i*1.75,0,size,1.81,size,i%2?0x236066:0x194860)
        block(0,3.73+i*1.75,0,size+.1,.77,size+.1,0xf2fcff)
      }
      block(0,9.58,0,.8,1.91,.8,0xe2f5ff)
      return
    }
    if(region===4){
      for(let i=-1;i<=1;i++){
        const h=range(3,5.5)+(i===0?2:0), col=pick([0xb378ed,0x6d89f1,0x47c3fe])
        block(i*1.41,h*.5,0,1.33,h,1.35,col)
        block(i*1.41,h+.5,0,.95,1,.96,0x93e7ff)
        block(i*1.41,h+1.4,0,.5,.8,.51,0xdefaff)
      }
      return
    }
    if(region===2)apples=true
    const leaf=region===2?pick([0xff8136,0xf6a522,0xf45929]):pick([0x64aa29,0x65ae30,0x76ba2a,0x81bf2b,0x74c03e])
    const dark=region===2?0xb23a27:pick([0x439031,0x3f8a26,0x4e9f32])
    const top=region===2?0xffc72f:pick([0xa0d332,0x8ec932,0x92cb35])
    block(0,2.08,0,.91,4.16,.94,0x935029)
    block(.04,1.77,.438,.48,3.54,.114,0xad642f)
    for (const side of both) {
      const level=range(2.55,3.54)
      block(.78*side,level,0,1.39,.386,.458,0x92552d)
      block(1.32*side,level+.52,0,.36,1.32,.45,0x864828)
    }
    block(0,4.42,0,3.77,1.65,3.52,dark)
    block(-.11,5.49,0,3.99,2.16,3.99,leaf)
    block(.13,6.74,-.23,range(2.38,3.12),1.32,2.95,top)
    for (let k=0;k<4;k++) {
      const xOff = Math.cos(k*quarter), zOff=Math.sin(k*quarter)
      const a=range(-.54,.54), b=range(4.48,5.46)
      block(xOff*1.95+zOff*a,b,zOff*1.95+xOff*a,2.43-Math.abs(xOff),1.75,2.43-Math.abs(zOff),pick([dark,leaf,leaf]))
      block(xOff*1.67+zOff*1.12,5.83,zOff*1.68+xOff*1.12,1.12,1.42,1.13,pick([top,leaf]))
      if(apples) {
        block(xOff*2.68+zOff*a,b-.3,zOff*2.68+xOff*a,.44,.47,.44,ruby)
        block(xOff*2.64+zOff*a,b+.02,zOff*2.64+xOff*a,.09,.19,.09,darkWood)
      }
    }
  }
  for (const [x,z,s] of [
    [-23.6,-28,1.26],[-28,-18,.83],[-26.6,-10,1.1],[-31.6,-7,.74],
    [-26.1,9,1.2],[-28,17,.85],[-26,25,1.04],[-19,28,1.32],[-11,31,.8],
    [10,31,.97],[15,33,.78],[25,26,1.34],[27,13,.75],[28,4,1.42],
    [25.7,-8,.94],[29,-11,1.27],[27,-19,.82],[23,-28,1.18],[-9.93,-31,.75]
  ]) if(region===0 || z>-24 || Math.abs(x)>22) tree(x,0,z,s,x<0 && z>0)
  if(region===2)for(const sign of both)for(let i=-3;i<=3;i++)tree(sign*31,0,i*7,range(.92,1.32),true)
  if(region===3)for(const sign of both)for(let i=0;i<3;i++)tree(sign*(12+4.8*i),0,-29,range(1.1,1.6))
  flush('Orchard')

  // Blocky hills and a distant tree line.
  for (let side=0;side<4;side++) {
    at(0,0,0,side*quarter,()=>{
      box(0,-1.61,-51,130,2.85,30,hills[1])
      for(let row=0;row<2;row++) {
        for (let i=-6;i<=6;i++) {
          const x=i*10+range(-2,2), z=-50-row*17+range(-3,3)
          const h= Math.floor(range(3,7)+row*7+Math.sin(i+side)*2)
          box(x,h/2-1,z,15,h+1,18,hills[i%2===0?0:1])
          box(x,h,z,14.8,1.24,17.81,hills[2])
          box(x,h+.88,z,11.7,1.29,15.4,hills[3])
          if(region===3&&row===1){
            const height=range(1.81,4.32)
            for(let l=0;l<6;l++)box(x,h+(l+.5)*height,z,17-l*2.88,height+.02,17-l*2.88,hills[l<3?1:3])
          }
          if(random()<.65) tree(x,h+1.51,z,range(.58,1.14))
        }
      }
      for (let i=-4;i<=4;i++) {
        const x=i*9+range(-1.3,1.3), z=range(-42,-38)
        if(Math.abs(x)<18 && (side===0 || side===2)) continue
        box(x,0,z,12.24,2.45,13,hills[1])
        box(x,1.76,z,10.5,1.1,10,hills[2])
        if (random()<.82) tree(x,2.26,z,range(.61,1.24))
      }
    })
    flush('Rolling hills '+side,false)
  }

  // Gold wheat, orange pumpkins, and green corn just beyond the fences.
  function crops() {
  for (const [x,z,yaw] of [[-8,-25.25,0],[25,-16,quarter],[26,18,quarter],[15,26,0],[-26,2,quarter]]) {
    at(x,0,z,yaw,()=>{
      box(0,.12,0,11,.24,2.35,0x8f522a)
      for (let row=-1;row<=1;row++) {
        for(let i=0;i<20;i++) {
          const h=range(1.18,1.86), a=i*.54-5.04, b=row*.72
          box(a,h/2,b,.38,h,.47,pick([0xeaa52a,0xffbe33,0xf2b833]))
          box(a,h+.17,b,.24,.55,.27,pick([0xffc435,0xffe161,0xffd348]))
        }
      }
    })
    flush('Wheat',false)
  }
  at(26.9,0,-1.81,quarter,()=>{
    box(0,.12,0,9.9,.24,3.5,0x92532a)
    for (let row=0;row<3;row++) {
      for(let i=0;i<12;i++) {
        const h=range(1.81,2.92), x=i*.79-4.37, z=row*1.06-1
        box(x,h/2,z,.34,h,.39,0x5b962a)
        box(x,h,z,.14,.62,.16,0xffdd41)
        for(const s of both) {
          box(x+.19*s,h*.55,z+.24*s,.46,.42,.39,0x70bb36)
          box(x+.26*s,h*.72,z+.27*s,.28,.52,.28,0xffc92a)
        }
      }
    }
  })
  for (const [x,z] of [[-24.9,-18.8],[-26.3,-16.4],[-25.15,-15.8],[-24.9,-13.6],[-24.87,14.1],[-23.9,16.3],[-24.7,17.88]]) {
    const w=range(.98,1.38)
    box(x,w*.48,z,w,w*.96,w,0xee6c13)
    for(const s of both) box(x+s*w*.26,w*.49,z,w*.23,w,1.08*w,0xff9019)
    box(x,w+.095,z,.185,.29,.21,0x487b25)
  }
  flush('Crops',false)
  }
  if(region===0||region===2)crops()

  const nearCover = (x,z) => obstacles.some(a=>Math.abs(x-a.x)<a.w*.5+.28 && Math.abs(z-a.z)<a.d*.5+.28)
  for(let q=0;q<4;q++) {
    for (let i=0;i<157;i++) {
      const x=range(.1,23.2)*(q%2?-1:1), z=range(.1,23.2)*(q>1?-1:1)
      if (nearCover(x,z) || lane(x,z)<.23) continue
      const h = range(.14,.34)
      if(region!==0){
        const color=pick(flecks)
        box(x,h*.21,z,.24,h*.42,.22,color)
        box(x+.16,h*.12,z+.1,.18,h*.24,.18,color)
        if(region===4&&i%5===0)box(x,h*.7,z,.13,h,.13,0x6cceff)
        continue
      }
      box(x,h/2,z,.098,h,.112,pick([0x77af29,0x65a12a,0x82ba28]))
      box(x+.12,h*.34,z+.07,.109,h*.68,.102,pick([0x99c830,0x8ac432]))
      if (i%2) box(x-.11,h*.32,z-.03,.115,h*.6,.102,0x6cab2b)
      shade(x,z,.17,.14,.26,.21)
    }
    if(region===0||region===2)for(let i=0;i<13;i++) {
      const cx=range(2,22.6)*(q%2?-1:1), cz=range(1,22.6)*(q>1?-1:1)
      const color = pick([0xffd321,0xffec51,0xfffdf4,0xff5854,0xfff9da])
      const flowers = Math.floor(range(2,5))
      for(let j=0;j<flowers;j++) {
        const x=cx+range(-.87,.87), z=cz+range(-.87,.87), h=range(.34,.69)
        if(nearCover(x,z) || lane(x,z)<.18) continue
        box(x,h*.5,z,.058,h,.058,0x438926)
        box(x+.071,h*.52,z,.141,.09,.113,0x5ba329)
        box(x,h,z,.28,.11,.135,color)
        box(x,h,z,.13,.11,.27,color)
        box(x,h+.08,z,.118,.085,.12,0xffad07)
        shade(x,z,.16,.16,.21,.29)
      }
    }
    flush('Wildflowers '+q,false)
  }

  // Clouds are self-lit to keep their tops crisp against the sky.
  for(let k=0;k<28;k++) {
    const angle=k*2*Math.PI/28
    const r=range(38,78), x=Math.sin(angle)*r, z=Math.cos(angle)*r
    const y=region>=4?range(49,61):k%2 ? range(24,32) : range(17,23)
    const s=range(.64,1.43)
    box(x,y,z,s*9,1.42*s,s*4.6,0xfaffff)
    box(x+s*1.92,y+.29*s,z+s*1.99,s*7,s*1.29,s*4.46,0xffffff)
    box(x-s*1.43,y+s*1.28,z,s*4.5,s*2.13,s*4.1,0xffffff)
    if (k%3===0) box(x-6*s,y+.23*s,z,s*3,1.09*s,s*3,0xfaffff)
  }
  const clouds=flush('Clouds',false,new THREE.MeshBasicMaterial({vertexColors:true, fog:false}))
  if(region===5)clouds.material.color.setHex(0x924845)
  function update(elapsedSeconds) {
    if(blades)blades.rotation.z = .5 - elapsedSeconds*.32
    if(liftSparks)liftSparks(elapsedSeconds)
    clouds.position.x = Math.sin(elapsedSeconds*.025)*9
  }
  update(0)
  return {obstacles,update}
}
