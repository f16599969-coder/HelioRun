// Campaign integration test. Use the live course controller and stick inputs,
// with no scripted kills, movement overrides or changes to health or timers.
const check=require('node:assert/strict')
const build=require('esbuild').buildSync({stdin:{contents:`
  export * from './src/course.js'
  export {assist,strike} from './qa/ascend-pilot.js'
  export * from './src/relay.js'
  export * from './src/rahu.js'
  export {bossInfo,guardianGuide} from './src/guardians.js'
  export {weaponsList} from './src/weapons.js'
`,resolveDir:process.cwd()},platform:'node',format:'cjs',bundle:true,write:false})
const mod={exports:{}}
new Function('module','exports',build.outputFiles[0].text)(mod,mod.exports)
const {newRun,step,names,doorDistance,relayGuide,guardianGuide,assist,strike,convoyWall,
       rahuInfo,bossInfo,toWorld,scoreLimit,weaponsList,lastFlight,raiders,crossings,songs}=mod.exports
const dt=1/120,noop=()=>{},idle=()=>({})
const flight=(world,ship)=>Object.assign(newRun(false,world),{ship})
function play(r,keys,until=r=>r.done,seconds=345,observe=noop){
  for(let i=0;i<Math.ceil(seconds/dt)&&!until(r)&&!r.done;i++){
     const input=keys(r)
     step(r,dt,input,observe)
     check.ok(Number.isFinite(r.s+r.x+r.y+r.shield+r.points+r.energy+r.core))
  }
  return r
}
check.equal(names.length,15)
check.equal(weaponsList.length,10)
const kinds=['cleave','eclipse','floor','mudra','pupil','rain','shock','split','well','wheel']
const phaseStart=[rahuInfo.hp,2212,1280]
function inspect(r){
   const d=r.mini||r.relay
   check(d&&!(r.mini&&r.relay))
   if(r.world<14){
      check(d.shield>=0&&d.shield<=5)
      check(d.beats+d.missed<=songs.length)
      check(d.down+d.blocked<=raiders.length)
      check(d.spots.length<=2&&d.spots.every(p=>p.hp>0&&p.hp<=p.cap))
   }else{
      check.equal(d.cap,bossInfo(r).hp)
      check.equal(d.body.arms.length,6)
      check(r.core<=phaseStart[r.phase]&&r.core>=0)
      if(!r.phase)check.equal(r.core,d.left+d.right+phaseStart[1])
      if(!r.core){
         check(!d.target&&!d.spots.length&&!d.seal&&!d.attack&&d.dead>0)
         check(doorDistance(r)>=0&&doorDistance(r)<920)
      }else{
         check.equal(doorDistance(r),Infinity)
         check(d.spots.includes(d.target))
         for(const p of d.spots){
            check(p.hp>0&&p.hp<=p.cap&&Number.isFinite(p.x+p.y+p.s))
            const pos=toWorld(d.body,p.key===21?d.body.arms[0]:p.key===22?d.body.arms[1]:d.body.heart)
            check(Math.hypot(pos.x-p.x,pos.y-p.y,pos.s-p.s)<1e-5,'reticle drift')
            check(p.s>r.s+5,'weak point passed the ship')
         }
      }
   }
   if(Math.trunc(r.seconds/dt)%41===0){
      for(const touch of [true,false]){
         const cue=(r.mini?guardianGuide:relayGuide)(r,touch)
         check(cue.text&&!/undefined|NaN/.test(cue.text))
         if(cue.goal)check(Number.isFinite(cue.goal.x+cue.goal.y))
      }
   }
}
for(let ship=0;ship<weaponsList.length;ship++){
   const r=flight(12,ship),marks=[],warps=[],casts=[0,0,0],waves=[0,0,0],forms=[],types=new Set(),broken=[]
   const checkpoints=[]
   let last=0,hits=0,seals=0,down=0,exit=0
   play(r,r=>{
      inspect(r)
      if(r.mini?.attack)types.add(r.mini.attack.kind)
      return assist(r)
   },r=>r.done,455,(key,p)=>{
      if(key==='hit')hits++
      if(key==='warp')warps.push(p)
      if(key==='sentinelDown')down++
      if(key==='done')exit++
      if(key==='metamorph'){
         check(!r.mini.attack&&r.mini.grace>2&&!r.nova)
         forms.push([p,r.core]);checkpoints.push(structuredClone(r))
      }
      if(r.world===14){
         if(key==='nova')casts[r.phase]++
         if(key==='pierce')waves[r.phase]++
         if(key==='shatter')broken.push(p.key)
         if(key==='solarStrike')seals++
      }
      if(key==='merit'){
         check.equal(p.bits,7)
         const d=r.relay||r.mini
         marks.push({id:p.world,time:r.seconds-last})
         last=r.seconds
         if(p.world===12){
            check(d.link>=70&&d.beats>=4&&d.link>=scoreLimit)
            check.equal(d.beats+d.missed,songs.length)
         }else if(p.world===13){
            check(d.down>=12&&d.avoided===crossings.length)
            check.equal(d.blocked,0)
         }
      }
   })
   check.equal(r.done,'win',r.failed)
   check.equal(r.world,14)
   check.deepEqual(warps,[13,14])
   check.deepEqual(marks.map(v=>v.id),[12,13,14])
   check.deepEqual(r.mission.stars.slice(12),[7,7,7])
   check.deepEqual(forms,[[1,phaseStart[1]],[2,phaseStart[2]]])
   check.deepEqual(broken.sort(),[21,22,23,24])
   check.deepEqual([...types].sort(),kinds)
   check(casts.every(n=>n>=1)&&waves.every(n=>n>=1),'Q did not hit in every form')
   check.equal(seals,r.mini.solved)
   check(seals>=3&&r.mini.counters>=6)
   check.equal(r.mini.dodged,r.mini.counters)
   check.equal(hits,0);check.equal(r.shield,4)
   check.equal(r.core,0);check.equal(down,1);check.equal(exit,1)
   check(marks[2].time>100&&marks[2].time<330,'the three-form fight must be substantial and beatable')
   check(Math.abs(r.seconds-last-lastFlight)<dt*2)
   for(const checkpoint of checkpoints){
      const {core,phase}=checkpoint
      const retry=structuredClone(checkpoint)
      play(retry,idle)
      check.equal(retry.done,'lost');check.equal(retry.phase,phase)
      check.equal(retry.core,core);check.equal(retry.shield,0)
      check.equal(checkpoint.shield,4);check.equal(checkpoint.core,phaseStart[phase])
      play(checkpoint,strike)
      check.equal(checkpoint.done,'win');check.equal(checkpoint.mission.stars[14],7)
   }
   console.log('PASS',ship,'13/14/15 s',marks.map(v=>v.time.toFixed(1)).join('/'),
      'total',r.seconds.toFixed(1),'seals',seals,'counters',r.mini.counters,'Q hits',waves.join('/'))
}
// Distinguish the two shield pools. Missing a discharge must hit the
// pilot even if every raider has already been intercepted at its spawn.
for(let world=12;world<=14;world++){
  const r=play(flight(world,0),idle)
  check.equal(r.done,'lost');check.equal(r.world,world)
  check(r.failed&&r.mission.stars[world]===0)
  if(world===12)check(r.relay.link<scoreLimit&&r.relay.missed===songs.length)
  if(world===13)check(r.relay.shield===0&&r.shield>0&&r.relay.blocked>=5)
  if(world===14)check(r.core===rahuInfo.hp&&r.shield===0)
}
const walls=play(flight(13,8),r=>{
  const gate=convoyWall(r)
  return {target:{x:0,y:gate?.high?6:31},fire:true,pin:r.relay.target?.key}
})
check.equal(walls.done,'lost')
check.equal(walls.world,13)
check(walls.failed&&walls.failed.includes('电弧'))
check(walls.shield===0&&walls.relay.shield===5&&walls.relay.blocked===0)
check(walls.mission.damage[13]&&walls.relay.avoided===0)
// Leave the first ship alone to verify a genuine loss followed by
// repair at the fourth kill. Fire the ultimate against a later raider.
for(let ship=0;ship<weaponsList.length;ship++){
  let damaged=false,healed=false,flare=0
  const r=play(flight(13,ship),r=>{
     const d=r.relay,gate=convoyWall(r)
     if(d.shield<5)damaged=true
     if(damaged&&d.shield===5)healed=true
     const target={x:d.target?.x??0,y:gate&&gate.delta<220?gate.high?28:6:d.target?.y??15}
     return {target,fire:damaged,nova:damaged&&d.target&&r.charge>=1}
  },r=>r.world===14,136,k=>{if(k==='pierce')flare++})
  check(damaged&&healed&&flare>=1)
  check.equal(r.world,14)
  check.equal(r.mission.stars[13],7)
}
// The empty gate must not be bypassable by standing still and firing.
// Deliberately target the protected heart before using a charged salvo.
const armor=play(flight(14,1),strike,r=>r.phase===1)
check.equal(armor.phase,1)
const ht=armor.core
let ricochet=0
play(armor,r=>({fire:true,pin:23,bullseye:true}),r=>!r.mini.grace&&r.mini.phaseTime>3.32,6,(k,p)=>{
  if(k==='shot'&&p.blocked)ricochet++
})
check(ricochet>0&&armor.barrier)
check.equal(armor.core,ht)
play(armor,r=>({nova:true,pin:23}),r=>r.core<ht,2)
check(armor.core<ht&&!armor.barrier)
// Independent manual right palm selection leaves the opposite palm intact.
const manual=play(flight(14,3),r=>({...strike(r),pin:22,fire:true,bullseye:true,nova:false,boost:false}),r=>!r.mini.right,70)
check.equal(manual.mini.right,0);check.equal(manual.mini.left,436)
check.equal(manual.mini.target.key,21)
const free=newRun(true,12)
play(free,()=>({boost:true,max:true,fire:true,nova:true}),r=>r.done,156)
check(free.world===14&&free.done==='win'&&!free.mini&&!free.relay)
check(free.mission.stars.every(x=>!x))
console.log('PASS resonance cutoff, missed arcs, raider collision, repair, all ultimates, manual palm, armor, both retries, free flight')
