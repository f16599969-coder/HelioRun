const assert=require('node:assert/strict')
const {newRun,step,assist,handAxes,elbow,brokenPose,toWorld,gesture}=require('./sim-lib.cjs')
const names=new Set(),worst={},peak={}
function record(key,val,what){
  assert.ok(Number.isFinite(val),what)
  if(!(peak[key]>=val)){peak[key]=+val.toFixed(4);worst[key]=what}
}
for(const hz of [60,120])for(const model of [0,6,9]){
 const r=Object.assign(newRun(false,14),{ship:model})
 const dt=1/hz
 let prev={}
 for(let k=0;k<hz*200&&!r.done;k++){
    step(r,dt,assist(r),()=>{})
    const d=r.mini,b=d.dead?brokenPose(d,r.s):d.body
    if(!b)continue
    const kind=d.attack?.kind||d.ghost?.kind
    if(kind)names.add(kind)
    const note=[hz,model,r.phase,+d.t.toFixed(3),kind,d.dead?'death':d.from?'morph':'']
    function trace(prop,i,v){
       const p=toWorld(b,v),id=prop+i
       p.s-=r.s
       const q=prev[id]
       if(q)record(prop,Math.hypot(q.x-p.x,q.y-p.y,q.s-p.s)/dt,note.concat(i))
       prev[id]=p
    }
    for(const p of d.spots){
      const q=toWorld(b,p.key>22?b.heart:b.arms[p.key-21])
      assert.ok(Math.hypot(q.x-p.x,q.y-p.y,q.s-p.s)<1e-6)
    }
    trace('head',0,b.heart)
    for(const [i,q] of b.arms.entries()){
       const j=i>>1,s=q.sign,w=.93+.15*q.attack+(i<2?.18*(1-q.fracture):0)
       const wrist=handAxes(q)(0,-2.55*w,-1.742*w)
       const S={x:s*(8.86+.746*j),y:-3+4.27*j,z:-2.4*j}
       trace('elbow',i,elbow(S,wrist,s,j))
       trace('palm',i,q);trace('finger',i,handAxes(q)(0,w*6,0))
    }
    if(d.ghost?.past>.755)assert.ok(gesture(d.ghost).wind<.0001)
 }
 assert.equal(r.done,'win')
}
console.log('Rahu / maximum joint speeds (m/s)',peak,worst,[...names])
assert.equal(names.size,6)
assert.ok(peak.palm<200 && peak.head<172 && peak.elbow<260 && peak.finger<260)
