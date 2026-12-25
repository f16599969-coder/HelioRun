const assert=require('node:assert/strict')
const data=require('esbuild').buildSync({stdin:{contents:"export * from './src/course.js';export {objective,buoys,sails,sunLimit} from './src/missions.js';export {whaleContact,bodyContact,tailContact,skinPoint,poseAt} from './src/breach.js'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text
const m={exports:{}}
new Function('module','exports',data)(m,m.exports)
const {step,newRun,objective,buoys,sails,sunLimit,borders,whaleContact,bodyContact,tailContact,skinPoint,poseAt}=m.exports
const dt=1/120
function trial(world,ship,action,free=false){
 const r=Object.assign(newRun(free,world),{ship}),events=[]
 for(let i=0;i<120*214&&!r.done&&r.world===world;i++){
  step(r,dt,action(r,objective(r)),(type,p)=>events.push([type,p,r.seconds,r.s]))
  assert.ok(Number.isFinite(r.x+r.y+r.velocity+r.energy))
 }
 return {r,events,by:k=>events.filter(v=>v[0]===k)}
}
for(let ship=0;ship<10;ship++){
 for(const count of [0,2,3,5]){
   const {r,by}=trial(6,ship,(r,o)=>{
     const p=r.mission.pod
     return {target:p?{x:p.x,y:2.7}:o&&o.i<count?{x:o.x,y:r.mission.hooked?o.lift+1:2}:{x:0,y:26},boost:true,max:true,fire:false}
   })
   assert.equal(r.mission.cut,count)
   assert.equal(r.world,count<3?6:7)
   assert.equal(r.done,count<3?'lost':false)
   if(count<3)assert.match(r.failed,/3 头鲸/)
   assert.equal(r.mission.surges,count)
   for(const key of ['whaleRelease','whaleRise','whaleFall'])assert.equal(by(key).length,count)
   for(let i=0;i<count;i++){
     const [release,lift,fall]=['whaleRelease','whaleRise','whaleFall'].map(k=>by(k)[i])
     assert.equal(release[1],buoys[i].side)
     assert.equal(fall[1],lift[1])
     assert.ok(lift[2]>=release[2]&&Math.abs(fall[2]-lift[2]-whaleContact)<.018)
   }
 }
 const missed=trial(7,ship,()=>({target:{x:0,y:33}})).r
 assert.equal(missed.done,'lost');assert.match(missed.failed,/日影/)
 const race=trial(7,ship,(r,o)=>({target:o,boost:true,max:true})).r
 assert.equal(race.world,8);assert.equal(race.mission.draft,sails.length)
 assert.equal(race.mission.sun,sails.length*2.5)
 const hold=trial(6,ship,(r,o)=>({target:o,fire:true,max:true,boost:true}))
 assert.equal(hold.r.mission.cut,0,'holding fire at a mooring cannot cut a chain')
 assert.equal(hold.r.done,'lost')
 console.log('PASS ship',ship,'0/2/3/5 rescues + rides without firing, 7 drafts, holding fire fails')
}
const late=trial(6,0,(r,o)=>({target:o?{x:o.x,y:o.end-r.s<78?o.lift+1.3:2.1}:{x:0,y:7},boost:true,max:true}))
console.log('Late rescue',late.r.mission.cut,late.by('whaleFall').length)
assert.equal(late.r.mission.cut,5)
assert.equal(late.by('whaleFall').length,5,'late rescue left the splash silent')

for(const boost of [false,true]){
 const free=trial(6,1,()=>({boost,max:boost}),true)
 assert.ok(free.by('surfacing').length>=9)
 assert.equal(free.by('distantSplash').length,free.by('surfacing').length)
 assert.equal(free.by('whaleRelease').length,0)
 assert.equal(free.r.mission.cut,0)
 console.log('PASS free bay',boost?'max':'cruise',free.by('surfacing').length,'breaches and returns')
}

for(const t of [.38,1.575,2.95]){
  const e=.00001,velocity=t=>(poseAt(t+e).h-poseAt(t).h)/e
  assert(Math.abs(velocity(t-e)-velocity(t))<.003,'vertical velocity discontinuity at '+t)
}
for(const side of [-1,1]){
  for(const [t,x,y,z] of [[whaleContact,-.031,-.137,6.472],[bodyContact,0,-1.433,.91],[tailContact,-1.28,1.77,-6.64]]){
    const h=v=>skinPoint(v,side,-side*x,y,z).y
    assert(Math.abs(h(t))<.001)
    assert(h(t-.01)>0&&h(t+.01)<0)
  }
}
assert(whaleContact<bodyContact&&bodyContact<tailContact)
for(const off of [.01,.11,.31,.68]){
 let last=0
 const {by,r}=trial(6,1,(r,o)=>{
   const m=r.mission,p=m.pod,j=p?.jump||0,boost=j<off
   if(j&&o?.i===1){
      if(last)assert(Math.abs(j-last-dt)<.0001,'jump paused after releasing boost')
      last=j
   }
   return {boost,max:boost,target:p?{x:p.x,y:2.4}:o?{x:o.x,y:m.hooked?o.lift+1.2:2.4}:{x:0,y:8}}
 })
 assert.equal(r.mission.cut,5);assert.equal(by('whaleFall').length,5)
 assert(last>whaleContact)
}
console.log('PASS whale contacts, acceleration continuity and throttle changes during the jump')
