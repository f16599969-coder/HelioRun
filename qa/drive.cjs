const check=require('node:assert/strict')
const {newRun,step,guidePoint,evadeAim,dragonAim,dragonSafe,assist,bossStart,corePos,topSpeed,automatic,kinetic,voltage,fireRound,releaseWave,novaTime,sequences}=require('./sim-lib.cjs')
const noop=()=>{},dt=1/120,ships=Array.from({length:10},(_,i)=>i)
const worlds=[4,5,8,9,10,11,14],stages=[3,3,3,2,2,3,3]
check.ok(topSpeed(9)>topSpeed(6)&&topSpeed(9)/topSpeed(6)<=1.05)
for(const ship of ships){
 const r=Object.assign(newRun(false,14),{ship})
 for(const v of [0,43,56,78,88,112,136,155,180,210,218]){
    r.velocity=v;r.kineticRemainder=0
    let total=0
    for(let i=0;i<100;i++)total+=kinetic(r,5)
    check.ok(Math.abs(500*(1+voltage(r))-total)<1.0001)
    check.ok(total>=(r.prev||0)&&total<=620)
    if(v<=78)check.equal(total,500)
    r.prev=total
 }
 r.shards=12;r.kineticRemainder=.36
 fireRound(r,false,true);check.equal(r.shards,12);check.equal(r.kineticRemainder,.36)
 if(ship===9){
    const ult=[]
    for(const speed of [0,155,218]){
       r.discharge=0;r.velocity=speed
       ult.push(sequences[9].map(p=>{r.nova=novaTime-p;return releaseWave(r)}))
    }
    check.deepEqual(ult[1],ult[0]);check.deepEqual(ult[2],[3,4,3,4,3,4,3,4,11])
 }
}
function controls(r){
 if(r.world===4){
    const p=corePos(r.s),a=r.laser
    return {target:a?{x:a.x+(a.x>0?-14:14),y:p.y}:p,fire:true,nova:r.charge===1&&r.s>bossStart+34}
 }
 if(r.world===5)return {target:evadeAim(r),fire:true,nova:r.duel.t>1&&r.charge===1&&!r.duel.grace}
 if(r.world===8){
    const d=r.dragon,a=d.attack
    return {target:dragonAim(r),fire:true,boost:!!a&&a.ttl<.59&&dragonSafe(a,r.x,r.y),nova:r.charge===1&&!d.grace}
 }
 if(r.world===14)return assist(r)
 const d=r.mini,a=d.attack,cocoon=r.world===11&&r.phase===1
 return {target:guidePoint(r),boost:!!d.chase||!!a&&r.world!==10&&a.age>a.span-.27,fire:!cocoon,nova:r.charge===1&&!!d.target&&!d.grace&&!cocoon}
}
const rows=[]
for(const ship of ships){
 const row=[]
 for(const [i,w] of worlds.entries()){
    const r=Object.assign(newRun(false,w),{ship})
    if(w===4){r.s=bossStart;r.seconds=2;r.y=12}
    check.equal(automatic(r),false)
    const enter=[r.seconds],start=r.seconds
    let prev=r.core,hits=0,phase=0,untouched=0
    for(let k=0;k<330*120&&r.core&&!r.done&&w===r.world;k++){
       const key=controls(r)
       step(r,dt,key,noop)
       check.equal(r.autoMax,!!(r.phase&&r.core))
       if(r.core<prev)hits++
       prev=r.core
       if(!r.core)break
       if(r.phase>phase){
          check.equal(r.phase,phase+1)
          check.ok(r.overdrive&&!r.lock&&r.energy===1)
          enter.push(r.seconds)
          phase=r.phase
          // Fork a real phase transition, empty the tank and release Shift,
          // including a hit in the middle of the ramp to MAX.
          const q=structuredClone(r)
          q.energy=0;q.lock=true
          for(let n=0;n<155;n++){
             if(n===103)q.impact=.6
             step(q,dt,{},noop)
             check.ok(q.autoMax&&q.overdrive&&q.energy===1&&!q.lock&&!q.thrust,JSON.stringify([ship,w,n,q.core,q.energy,q.autoMax,q.thrust,q.done,q.phase,q.overdrive]))
          }
          check.ok(Math.abs(q.velocity-topSpeed(ship))<.51,[w,ship,q.velocity])
          check.ok(!automatic({...q,free:true})&&!automatic({...q,core:0}))
       }
       if(phase&&r.seconds-enter.at(-1)>1.34&&!key.boost){
          check.ok(r.overdrive&&!r.thrust&&r.velocity>topSpeed(ship)*.993)
          untouched++
       }
    }
    const total=r.seconds-start,desc={ship,level:w+1,total,hits,phase,enter,hp:r.core,dead:r.done}
    check.deepEqual(enter.length,stages[i],JSON.stringify(desc))
    check.ok(!r.core&&!r.autoMax&&untouched&&hits>=7,JSON.stringify(desc))
    check.ok(total>[7,40,70,14,17,76,100][i],'Boss too short '+JSON.stringify(desc))
    row.push(+total.toFixed(1))
 }
 rows.push(row)
}
check.ok(rows[9][1]<rows[6][1]&&rows[9][2]<rows[6][2]&&rows[9][6]<rows[6][6])
const totals=rows.map(row=>row.reduce((a,b)=>a+b,0))
check.equal(totals.indexOf(Math.min(...totals)),9)
console.table(rows.map(row=>Object.fromEntries(row.map((t,i)=>['Stage '+(worlds[i]+1),t]))))
console.log('PASS 70 encounters, '+worlds.map((w,i)=>stages[i]-1).reduce((a,b)=>a+b)*10+' automatic takeovers without Shift, speed cap, carrier and fixed ultimate.')
