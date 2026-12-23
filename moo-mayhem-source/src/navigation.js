// Actors have a circular footprint and stand on the highest box beneath them.
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const bound = (x,r,edge) => clamp(x, r-edge, edge-r)
const distance = (a,b) => Math.hypot(a.x-b.x, a.z-b.z)
const side = [-1,1]

function overlaps(x,z,b,r) {
  const dx = Math.max(0, Math.abs(x-b.x)-b.hx)
  const dz = Math.max(0, Math.abs(z-b.z)-b.hz)
  return dx*dx + dz*dz < r*r - 1e-9
}

// Push out along the nearest surface normal, preserving motion along that face.
// For a player atop a stack, choose their nearest edge so farmers can reach
// them. If centered, break ties in favor of the pursuer's side.
function outside(x,z,b,r,from) {
  const u = clamp(x,b.left,b.right), v = clamp(z,b.near,b.far)
  const len = Math.hypot(x-u,z-v)
  if (len > 1e-9) return {x:u+(x-u)*r/len, z:v+(z-v)*r/len}
  const dx = x-b.x || from.x-b.x, dz = z-b.z || from.z-b.z
  if (Math.abs(x-b.x)-b.hx > Math.abs(z-b.z)-b.hz) {
    return {x:b.x+(dx<0?-1:1)*(b.hx+r),z}
  }
  return {x,z:b.z+(dz<0?-1:1)*(b.hz+r)}
}

export const flightCeiling=250;
export const playerHeight=2.25;
export class Navigation {
  constructor(obstacles,field) {
    this.field=field
    this.edge=field?.r??23
    this.ceiling=flightCeiling
    this.boxes = obstacles.map(({x,z,w,d,h,bottom=0}) => ({
      x,z,h,bottom,hx:w/2,hz:d/2,left:x-w/2,right:x+w/2,near:z-d/2,far:z+d/2
    }))
    this.overhangs=this.boxes.filter(b=>b.bottom>0)
    this.routes = new Map()
  }

  slide(p,dx,dz,radius) {
    p.x = bound(p.x+dx,radius,this.edge)
    p.z = bound(p.z+dz,radius,this.edge)
    for (const b of this.boxes) {
      if (p.y >= b.h || p.y+playerHeight<=b.bottom || !overlaps(p.x,p.z,b,radius)) continue
      const edge = outside(p.x,p.z,b,radius,p)
      p.x = edge.x
      p.z = edge.z
    }
  }

  floor(p,radius) {
    let y = 0
    for (const b of this.boxes) {
      if (b.h > y && b.h <= p.y+.001 && overlaps(p.x,p.z,b,radius)) y = b.h
    }
    return y
  }

  headroom(p,radius) {
    let limit=this.ceiling
    for(const b of this.overhangs){
      if(p.y<b.h && overlaps(p.x,p.z,b,radius))limit=Math.min(limit,b.bottom-playerHeight)
    }
    return limit
  }

  // Interpolate the vertical part of a packet too. A roof can be approached
  // from either side, or cleared mid-jump as a player exits the building.
  movePacket(p,target) {
    const dy=clamp(target.y,0,this.ceiling)-p.y
    const dx=target.x-p.x,dz=target.z-p.z
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.42))
    if(!this.field)p.y+=dy
    for(let j=0;j<n;j++){
      this.slide(p,dx/n,dz/n,.38)
      if(this.field){
        p.y=clamp(p.y+dy/n,this.floor(p,.38),this.headroom(p,.38))
      }
    }
  }

  // A circle swept between two valid positions collides if its center line
  // crosses a box, or passes within its radius of one of the four corners.
  clear(a,b,radius) {
    const r = radius-1e-6
    const dx=b.x-a.x, dz=b.z-a.z, len2=dx*dx+dz*dz
    const minX=Math.min(a.x,b.x), maxX=Math.max(a.x,b.x)
    const minZ=Math.min(a.z,b.z), maxZ=Math.max(a.z,b.z)
    for (const o of this.boxes) {
      if(this.overhangs.length && (Math.max(a.y??0,b.y??0)+playerHeight<=o.bottom ||
          Math.min(a.y??0,b.y??0)>=o.h))continue
      if (maxX+r<=o.left || minX-r>=o.right || maxZ+r<=o.near || minZ-r>=o.far) continue
      const gap = Math.abs((o.x-a.x)*dz-(o.z-a.z)*dx) - o.hx*Math.abs(dz) - o.hz*Math.abs(dx)
      if (gap>0 && gap*gap>=len2*r*r) continue
      if (gap<=0 && maxX>=o.left && minX<=o.right && maxZ>=o.near && minZ<=o.far) return false
      for (const sx of side) for (const sz of side) {
        const x=o.x+sx*o.hx-a.x, z=o.z+sz*o.hz-a.z
        const along=x*dx+z*dz
        if (along>0 && along<len2 && (x*dz-z*dx)**2<len2*r*r) return false
      }
    }
    return true
  }

  // Precompute shortest distances between visible corners once per enemy size.
  graph(r) {
    if (this.routes.has(r)) return this.routes.get(r)
    const nodes = []
    for (const o of this.boxes) for (const sx of side) for (const sz of side) {
      nodes.push({x:o.x+sx*(o.hx+r+.18), z:o.z+sz*(o.hz+r+.18)})
    }
    const costs = nodes.map(a=>nodes.map(b=>this.clear(a,b,r) ? distance(a,b) : Infinity))
    for (const via of costs.keys()) {
      for (const row of costs) for (let j=0;j<row.length;j++) {
        row[j] = Math.min(row[j],row[via]+costs[via][j])
      }
    }
    const graph = {nodes,costs,remaining:[]}
    this.routes.set(r,graph)
    return graph
  }

  steer(p,target,radius) {
    let goal = {x:bound(target.x,radius,this.edge),z:bound(target.z,radius,this.edge)}
    for (const o of this.boxes) {
      if (overlaps(goal.x,goal.z,o,radius)) goal = outside(goal.x,goal.z,o,radius,p)
    }
    let next = goal
    if (!this.clear(p,goal,radius)) {
      const graph = this.graph(radius)
      const {nodes,costs,remaining} = graph
      // All pursuers of the same size can share distances to this frame's goal.
      if (goal.x!==graph.goalX || goal.z!==graph.goalZ) {
        graph.goalX=goal.x
        graph.goalZ=goal.z
        const direct = nodes.map(a=>this.clear(a,goal,radius) ? distance(a,goal) : Infinity)
        for (let i=0;i<nodes.length;i++) {
          let best = direct[i]
          if (!Number.isFinite(best)) {
            for (let j=0;j<nodes.length;j++) best = Math.min(best,costs[i][j]+direct[j])
          }
          remaining[i]=best
        }
      }
      let shortest=Infinity
      for (let i=0;i<nodes.length;i++) {
        const length=distance(p,nodes[i])
        const total=length+remaining[i]
        if (length<1e-5 || total>=shortest || !this.clear(p,nodes[i],radius)) continue
        shortest=total
        next=nodes[i]
      }
    }
    const n = distance(p,next)
    return n < 1e-5 ? {x:0,z:0} : {x:(next.x-p.x)/n,z:(next.z-p.z)/n}
  }
}
