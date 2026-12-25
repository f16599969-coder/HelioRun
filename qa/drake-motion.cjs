// Per-frame skinning invariants for every pose in the actual encounter.
const check=require('node:assert/strict')
const built=require('esbuild').buildSync({stdin:{contents:`
 export {newRun,step} from './src/course.js'
 export {dragonAim,dragonSafe} from './src/dragon.js'
 export {dragonSpan,skullPoint} from './src/dragon-flight.js'
 export {serpentSpine} from './src/dragon-spine.js'
 export {articulations,brow} from './src/dragon-articulation.js'
 export {Vector3} from 'three'
`,resolveDir:process.cwd()},platform:'node',format:'cjs',bundle:true,write:false})
const mod={exports:{}}
new Function('module','exports',built.outputFiles[0].text)(mod,mod.exports)
const {newRun,step,dragonAim,dragonSafe,dragonSpan,skullPoint,serpentSpine,articulations,brow,Vector3}=mod.exports
const dt=1/120,noop=()=>{}
for(const ship of [0,6,8]){
 const r=newRun(false,8);r.ship=ship
 const d=r.dragon,spine=serpentSpine(),face=articulations(),{pos,turns,offset}=spine
 const old=pos.map(p=>p.clone()),pose=turns.map(q=>q.clone()),point=new Vector3(),head=new Vector3(),world=new Vector3()
 const test=new Vector3(.179,4.784,2.502)
 let peak=0,spin=0,plane=Infinity,slack=100,wide=0,anchor=0,depth=Infinity
 const record={}
 for(let j=0;!r.done&&j<21400;j++){
    const a=d.attack,boost=!!a&&a.ttl<.59&&dragonSafe(a,r.x,r.y)
    step(r,dt,{target:dragonAim(r),fire:true,nova:!d.grace&&r.charge===1&&r.core>0,boost,max:boost},noop)
    const b=d.body
    if(j%2)continue
    spine.pose(d.t,d,b,d.hit,dragonSpan)
    face.update(d.t,b,d)
    const mount=head.copy(brow).applyQuaternion(turns[0]).add(offset[0])
    world.set(b.x,b.y,-b.depth).addScaledVector(mount,-dragonSpan)
    for(const [i,p] of pos.entries()){
       point.copy(p).multiplyScalar(dragonSpan).add(world)
       const speed=point.distanceTo(old[i])/(2*dt),rot=turns[i].angleTo(pose[i])/(2*dt)
       const gap=i?p.distanceTo(pos[i-1]):.216
       check(Number.isFinite(point.x+point.y+point.z+rot+gap))
       const stamp=()=>[d.t.toFixed(3),i,d.attack?.kind||d.scar?.kind,r.phase,d.dead.toFixed(1)]
       if(i===0&&speed>anchor&&j)anchor=speed
       if(speed>peak&&j){peak=speed;record.v=stamp()}
       if(rot>spin&&j){spin=rot;record.rot=stamp()}
       if(gap<slack){slack=gap;record.g=stamp()}
       if(gap>wide){wide=gap;record.w=stamp()}
       if(-point.z<plane){plane=-point.z;record.near=stamp()}
       old[i].copy(point);pose[i].copy(turns[i])
    }
    const local=point.copy(test).sub(brow).applyAxisAngle(new Vector3(0,1,0),-.51).multiplyScalar(dragonSpan)
    const mark=skullPoint(b,local.x,local.y,local.z)
    point.copy(test).applyQuaternion(turns[0]).add(offset[0]).multiplyScalar(dragonSpan).add(world)
    check(Math.hypot(mark.x-point.x,mark.y-point.y,mark.depth+point.z)<1e-5,'socket detached')
    for(const key of ['grasp','front','backL','backR','jaws']){
       const mat=face.u[key].value
       check(Math.abs(mat.determinant()-1)<.00001,'invalid '+key+' transform')
    }
    for(const p of d.spots)depth=Math.min(depth,p.s-r.s)
 }
 check.equal(r.done,'win')
 check(anchor<138&&peak<300,'translation jump '+record.v)
 check(spin<12,'angular jump '+record.rot)
 check(slack>.192&&wide<.29,'collapsed or stretched link '+record.g+' / '+record.w)
 check(plane>34&&depth>36,'ship overlap '+record.near)
 console.log('PASS dragon rig',ship,'head, tail m/s',anchor.toFixed(1),peak.toFixed(1),
   'rotation rad/s',spin.toFixed(2),'links',slack.toFixed(3),wide.toFixed(3),'clearance m',plane.toFixed(1))
}
