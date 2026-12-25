// Deterministic campaign rules. Input is the only way these tests progress.
const check=require('node:assert/strict')
const out=require('esbuild').buildSync({stdin:{contents:"export * from './src/course.js';export * from './src/dragon.js';export {exitDirection} from './src/dragon-ui.js';export {evadeAim,safeAt} from './src/duel.js'",resolveDir:process.cwd()},platform:'node',format:'cjs',bundle:true,write:false}).outputFiles[0].text
const mod={exports:{}}
new Function('module','exports',out)(mod,mod.exports)
const {newRun,step,dragonAim,dragonHP,phaseHP,hornHP,heartHP,formHP,dragonSafe,exitDirection,evadeAim,safeAt,fallTime}=mod.exports
const flight=(world,ship)=>Object.assign(newRun(false,world),{ship})
const clone=structuredClone
const noop=()=>{}
const dt=1/120
function play(r,keys,until=r=>r.done,seconds=236,notify=noop){
  for(let i=0;i<Math.ceil(seconds/dt)&&!until(r)&&!r.done;i++)step(r,dt,keys(r),notify)
  return r
}
const input=(r,boost=true)=>{
  const d=r.dragon||r.duel,a=d.attack,safe=r.dragon?dragonSafe:safeAt
  const dash=!!(boost&&a&&a.ttl<.59&&safe(a,r.x,r.y))
  return {target:r.dragon?dragonAim(r):evadeAim(r),fire:true,nova:!d.grace&&r.charge===1&&r.core>0,boost:dash,max:dash}
}
const wait=()=>({})
for(let ship=0;ship<10;ship++){
  const u=flight(8,ship)
  play(u,()=>({fire:true}),()=>false,1.11)
  check(u.core<dragonHP-8&&u.shots,'ordinary bullets land from spawn')
  check.equal(u.mission.returned,0)
  const cast=flight(8,ship)
  play(cast,()=>({nova:true}),()=>false,2.59)
  check(cast.core<=dragonHP-24&&cast.core>dragonHP-40,'Q works on initial reverse scale')
  const idle=play(flight(8,ship),wait)
  check.equal(idle.done,'lost');check.equal(idle.core,dragonHP);check.equal(idle.shield,0)
  const passive=play(flight(8,ship),()=>({fire:true,max:true,boost:true}))
  check.equal(passive.done,'lost');check.equal(passive.phase,0)
  const six=play(flight(5,ship),input)
  check.equal(six.done,'win')
  const r=flight(8,ship),d=r.dragon
  const phases=[],checkpoints=[],pieces=[],pulses=[],patterns=new Set(),volleys=[]
  let maxHeadSpeed=0,shots=0,loss=0,still=0,core=dragonHP
  play(r,r=>{
      if(d.attack)patterns.add(d.attack.kind)
      const b=d.body
      maxHeadSpeed=Math.max(maxHeadSpeed,Math.hypot(b.vx,b.vy,b.vz))
      check.ok(r.core<=core&&phaseHP(r)>=0&&phaseHP(r)<=formHP[r.phase])
      check.ok(b.depth>51&&Number.isFinite(r.x+r.y+b.y+b.depth+r.core))
      if(r.phase===1)check.equal(r.core,heartHP+d.left+d.right)
      if(r.core){
        check(d.spots.every(p=>p.hp>0&&p.hp<=p.cap&&Number.isFinite(p.x+p.y+p.s)))
        check.ok(d.spots.includes(d.target))
      }else{
        check.equal(d.attack,null)
        check.ok(b.depth<=d.fallFrom.depth+4,'no retreat during the fall')
      }
      if(d.grace){check.equal(phaseHP(r),formHP[r.phase]);still++}
      core=r.core
      return input(r)
   },r=>r.done,208,(key,v)=>{
      if(key==='dragonShift'){
        phases.push([v,r.core])
        checkpoints.push(clone(r))
        check.equal(d.attack,null)
      }
      if(key==='scaleBreak')pieces.push(v.key)
      if(key==='shot')shots++
      if(key==='solarStrike')volleys.push([r.seconds,0])
      if(key==='sunPulse'){pulses.push(v);volleys.at(-1)[1]++}
      if(key==='hit')loss++
   })
  check.deepEqual(phases,[[1,hornHP*2+heartHP],[2,heartHP]])
  check.deepEqual(pieces.sort(),[5,6])
  check.deepEqual([...patterns].sort(),['claw','coil','column','cross','fang','haven','return','row','star'])
  check.equal(r.done,'win');check.equal(r.core,0);check.equal(r.mission.stars[8],7)
  check(r.seconds>six.seconds+15,'legitimate evasive play lasts noticeably longer than chapter six')
  check(d.dead>=fallTime&&d.dead<fallTime+dt&&d.body.y< -35)
  check(r.seconds<181&&r.mission.returned>=2&&d.suns>=2&&shots>90&&still>450)
  check(volleys[0][1]===7&&pulses.every((v,i)=>v===i%7+1))
  check.equal(d.ripostes,d.dodged);check.equal(loss,0)
  check(maxHeadSpeed<164,'unexpected motion spike '+maxHeadSpeed)
  for(const c of checkpoints){
     const failed=play(clone(c),wait)
     check.equal(failed.done,'lost')
     check.equal(failed.phase,c.phase)
     check.equal(failed.core,c.core)
     if(c.phase===1){
        const pinned=clone(c)
        play(pinned,r=>({target:dragonAim(r),pin:6,bullseye:true,fire:true}),r=>!r.dragon.right,34)
        check.equal(pinned.dragon.left,hornHP);check.equal(pinned.dragon.right,0)
        check.equal(pinned.dragon.target.key,5)
        check.equal(play(pinned,wait).done,'lost')
        check.equal(c.dragon.right,hornHP,'retry restores both horns')
     }
     const retry=play(clone(c),input)
     check.equal(retry.done,'win')
     check.equal(retry.shield,4)
  }
  // A missed pickup is recoverable by fighting on. Verify that the first
  // core can be skipped and a later one still arms all seven impacts.
  const skip=clone(checkpoints[1]),missed=[],collected=[]
  let inFlight=false
  play(skip,r=>{
     const s=r.dragon.sun
     if(r.core)inFlight=!!s
     if(s&&r.dragon.orbIndex===1)return {target:{x:s.x>0?-29:29,y:37},fire:true}
     return input(r)
  },r=>r.done,236,key=>{
    if(key==='late')missed.push(skip.dragon.orbIndex)
    if(key==='solarStrike'){collected.push(skip.dragon.orbIndex);inFlight=false}
  })
  check.equal(skip.done,'win')
  check.deepEqual(missed,[1])
  check.equal(collected[0],2)
  // A final pickup may still be travelling when a long-range gun lands
  // the killing shot. Count it separately from missed or captured cores.
  check.equal(skip.dragon.orbIndex,skip.dragon.suns+1+Number(inFlight))
  check(skip.dragon.suns>=1&&skip.dragon.flares>=7)
  console.log('PASS',ship,'ch6/ch9',six.seconds.toFixed(1),r.seconds.toFixed(1),'s',
    r.mission.returned,'returns',d.dodged,'ripostes',d.suns,'sun cores',pulses.length,'pulses',
    'max head velocity',maxHeadSpeed.toFixed(1),'m/s')
}
const free=flight(8,1)
// Timed safety hints must not accidentally lead the player along a
// danger stripe, even if the target they are shooting is off to one side.
for(const kind of ['column','row','cross','claw','haven']){
   for(const x of [-57,-17,0,25,53])for(const y of [1,15,37]){
     const d=free.dragon,a=d.attack={kind,x,y,r:6.4}
     if(kind==='haven'){a.x=x>0?x-16:x+16;a.y=14}
     for(const dx of [-9,-4,0,4,9])for(const dy of [-8,0,8]){
       free.x=x+dx;free.y=Math.min(42,Math.max(.67,y+dy))
       if(dragonSafe(a,free.x,free.y))continue
       let safe=false
       for(let j=0;j<60;j++){
         const cue=exitDirection(free,a)
         free.x=Math.min(62,Math.max(-62,free.x+(/右/.test(cue)?1:/左/.test(cue)?-1:0)))
         free.y=Math.min(41,Math.max(.67,free.y+(/上|升/.test(cue)?.73:/下/.test(cue)?-.73:0)))
         if(dragonSafe(a,free.x,free.y)){safe=true;break}
       }
       check(safe,[kind,x,y,dx,dy,free.x,free.y].join(' '))
     }
   }
}
const orbit=newRun(true,8)
play(orbit,()=>({boost:true,max:true,fire:true}),r=>r.done,Math.ceil((mod.exports.finish-orbit.s)/150)+5)
check(!orbit.dragon&&orbit.done==='win'&&orbit.shield===4)
console.log('PASS death, inactive, manual right horn, both retries, missed sun, all 6 attacks, free flight')
