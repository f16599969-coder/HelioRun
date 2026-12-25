const assert=require('node:assert/strict')
const js=require('esbuild').buildSync({
 stdin:{contents:"export * from './src/course.js';export {assist} from './qa/ascend-pilot.js';export * from './src/duel.js';export {dragonHP} from './src/dragon.js';export {aim} from './qa/pilot.js';export {objective as goal} from './src/missions.js'",resolveDir:process.cwd()},
 bundle:true,format:'cjs',platform:'node',write:false
}).outputFiles[0].text
const unit={exports:{}}
new Function('module','exports',js)(unit,unit.exports)
const {assist,step,newRun,lockOn,skims,gates,areaAt,trailAt,borders,finish,jewels,hazards,enemies,corePos,bossStart,bossEnd,bossHP,
 rescues,rescueAt,realm,enemyPos,nextDoor,names,evadeAim,titanHP,safeAt,objective,goal,dragonHP,aim:flightAim}=unit.exports
const tick=(r,input={},emit=()=>{})=>step(r,1/120,input,emit)
function run(r,n,input,emit){
 for(let i=0;i<n&&!r.done;i++)tick(r,input,emit)
 return r
}
assert.deepEqual(borders,[0,3600,6960,13440,19920,24000,31200,36600,42480,48000,53280,58680,64800,68700,73920,82080])
assert.equal(skims.length,14)
assert.equal(gates.length,17)
assert.equal(hazards.length,15)
assert.deepEqual(names,['日蚀峡湾','绯樱天阙','雷雨霓都','熔日遗庭','苍穹星海','日冕天穹','极光鲸湾','流沙古国','星渊回响','紫晶月谷','沉光之城','云上日庭','月汐森海','赤道星轨','无相天门'])
assert.equal(finish,borders.at(-1))
assert.equal(rescues.length,7)
for(const [world,count] of [3,0,15,20,11,0,0,0,0,0,0,0,0,0,0].entries()){
 const r=newRun(false,world)
 assert.equal(r.world,world)
 assert.equal(r.s,borders[world])
 assert.equal(realm(r.s),world)
 assert.equal(nextDoor(r.s),borders[world+1])
 assert.equal(realm(nextDoor(r.s)-.01),world)
 assert.equal(enemies.filter(e=>realm(e.s)===world).length,count)
 assert.equal(r.core,world===5?titanHP:world===8?dragonHP:world>=9?[272,368,2240,bossHP,bossHP,3084][world-9]:bossHP)
}
assert.equal(enemies.length,49)
assert.ok(enemies.every((e,i)=>e.id===i&&(!i||enemies[i-1].s<e.s)&&e.rock===(realm(e.s)===3)))
assert.ok(rescues.every((a,i)=>a.i===i&&realm(a.s)===2&&(!i||rescues[i-1].s<a.s)))
const score=run(newRun(),420,{})
assert.equal(score.total,1)
assert.equal(score.perfect,1)
const streak=newRun()
for(const g of gates.slice(0,3))tick(approach(streak,g))
assert.deepEqual([streak.precisionChain,streak.shards,streak.perfect],[3,8,3])
tick(approach(streak,gates[3],6))
assert.equal(streak.precisionChain,0)
assert.equal(streak.total,4)
const highGem=jewels.find(g=>g.high)
const highFly=approach({...newRun(false,1),gemIndex:highGem.id,highCount:7},highGem)
highFly.y=highGem.y+13 // outside the low path's pickup radius
tick(highFly)
assert.deepEqual([highFly.highCount,highFly.pearls,highFly.shards],[8,1,7])
const surf=run({...newRun(),s:621,y:.67,shield:2,chapterTime:5,seconds:5},660,{boost:true})
assert.ok(surf.skim>=192&&surf.surf>=3&&surf.shards>=9&&surf.shield>=3)
const magnet={...newRun(false,1),s:jewels[0].s-24,x:jewels[0].x+11,y:jewels[0].y,chapterTime:5,seconds:5,energy:.17}
const pulls=[]
for(let i=0;i<72;i++)tick(magnet,{},e=>pulls.push(e))
assert.ok(magnet.energy>.27&&magnet.shards===1&&magnet.pearls===1)
assert.ok(pulls.indexOf('pull')>=0&&pulls.indexOf('pull')<pulls.indexOf('gem'))
const far=()=>({...newRun(false,1),s:jewels[0].s-42,x:jewels[0].x-27,y:jewels[0].y,chapterTime:5,seconds:5})
assert.equal(run(far(),120,{}).pearls,0)
assert.equal(run(far(),120,{fire:true}).pearls,1)
const full=run(newRun(),315,{boost:true})
assert.ok(full.velocity>154.8&&full.energy<1)
assert.ok(run(newRun(),155,{boost:true,max:true}).velocity>153)
const q=run({...newRun(),s:1650,chapterTime:4,seconds:4},48,{nova:true})
assert.equal(q.kills,3)
assert.equal(q.novaCount,1)
assert.equal(q.charge,0)
run(q,357,{nova:true})
assert.ok(q.charge>0&&q.charge<1&&q.novaCount===1)
const obstacle=run({...newRun(),s:308,x:-7,chapterTime:4,seconds:4,next:2},180,{nova:true})
assert.ok(obstacle.cleared[352]&&obstacle.shield===4)
const spread=run({...newRun(),x:5,y:9,s:1700,chapterTime:6,seconds:6},1,{fire:true})
assert.ok(spread.hp[0]===2&&spread.hp[1]===2)
const pierce=run({...newRun(false,4),s:bossStart+50,barrier:true,laser:{s:bossStart+140,x:0,y:8},chapterTime:5,seconds:5},315,{nova:true})
assert.ok(pierce.core<=bossHP-18&&pierce.core>bossHP*2/3&&!pierce.barrier&&pierce.shield===4)
assert.ok(Math.abs(trailAt(4460)[1]-trailAt(4460,true)[1])>10)
let flyer=newRun(true)
run(flyer,78,{boost:true});assert.equal(flyer.max,0)
run(flyer,290,{boost:true,x:-1,y:1})
assert.ok(flyer.velocity>154.9&&flyer.x<-33&&flyer.y>43&&flyer.energy===1)
assert.ok(run(newRun(true),155,{boost:true,max:true}).velocity>153)
assert.ok(run({...newRun(true),maxEnabled:false},590,{boost:true,max:true}).velocity<80)
assert.equal(run(newRun(true,1),120*Math.ceil(finish/42+3),{}).done,'win')
flyer={...newRun(true,2),loop:true}
run(flyer,120*Math.ceil(2*finish/154+3),{boost:true,max:true})
assert.ok(flyer.lap===2&&!flyer.done&&flyer.shield===4)
const tour=newRun(true,5)
run(tour,120*Math.ceil((finish-tour.s)/154+3),{boost:true,max:true,fire:true,nova:true})
assert.ok(!tour.duel&&tour.done==='win'&&tour.s===finish&&!tour.novaCount&&!tour.shots)
// In the city each beacon is a single crossing. Rewards still apply with a full escort.
const beacon=rescues[0]
function approach(run,a,offset=0){
 return Object.assign(run,{s:a.s-.1,x:a.x+offset,y:a.y,chapterTime:5,seconds:5})
}
assert.ok(!rescueAt({...newRun(false,2),s:beacon.s-357}))
assert.equal(rescueAt({...newRun(false,2),s:beacon.s-355}),beacon)
assert.ok(!rescueAt({...newRun(false,3),s:beacon.s-50}))
const missed=approach(newRun(false,2),beacon,12.1)
tick(missed)
assert.deepEqual([missed.saved,missed.allies,missed.points],[0,0,0])
const squad=approach(newRun(false,2),beacon,12)
Object.assign(squad,{energy:.2,shield:2,charge:.1})
const rescued=[]
const logRescue=(type,p)=>{if(type==='rescue')rescued.push(p.i)}
run(squad,15,{},logRescue)
assert.deepEqual(rescued,[0])
assert.deepEqual([squad.saved,squad.allies,squad.points,squad.energy,squad.shield],[1,1,800,1,3])
assert.ok(squad.rescueTime>0&&squad.charge>=.32&&squad.charge<.33)
assert.ok(!rescueAt(squad))
for(const a of rescues.slice(1)){
 tick(approach(squad,a),{},logRescue)
 assert.equal(squad.allies,2)
 assert.equal(squad.shield,4)
}
assert.deepEqual(rescued,rescues.map(a=>a.i))
assert.equal(squad.saved,7)
assert.equal(squad.points,5600)
assert.equal(squad.charge,1)

// One automatic volley per cooldown. The pilot's own ammunition is untouched.
const drone=enemies.find(e=>realm(e.s)===2)
function escort(allies){
 return {...newRun(false,2),allies,s:drone.s-180,x:drone.x,y:drone.y,chapterTime:5,seconds:5,shards:8}
}
const single=run(escort(1),1,{})
assert.equal(single.hp[drone.id],drone.hp-1)
assert.equal(run(escort(0),66,{}).hp[drone.id],drone.hp)
const pair=escort(2),salvo=[]
const logAssist=(type,p)=>{if(type==='assist'||type==='kill')salvo.push([type,p.id])}
run(pair,51,{},logAssist)
assert.deepEqual(salvo,[['assist',drone.id]])
assert.equal(pair.hp[drone.id],drone.hp-2)
tick(pair,{},logAssist)
assert.deepEqual(salvo,[['assist',drone.id],['assist',drone.id],['kill',drone.id]])
assert.equal(pair.hp[drone.id],0)
assert.deepEqual([pair.shots,pair.shards,pair.kills,pair.rocks,pair.points],[0,8,1,0,480])
Object.assign(squad,{s:borders[3]-.1,support:.3})
tick(squad)
assert.deepEqual([squad.world,squad.saved,squad.allies,squad.support,squad.rescueTime],[3,7,2,0,0])

// Rocks descend from alternating sides and only damage the player at their impact plane.
const rocks=enemies.filter(e=>e.rock),rock=rocks[0]
for(const a of rocks){
 const high=enemyPos(a,a.s-350),mid=enemyPos(a,a.s-175),end=enemyPos(a,a.s)
 assert.equal(a.hp,6)
 assert.equal(high.x-a.x,a.id%2?-19:19)
 assert.equal(high.y-a.y,47)
 assert.ok(mid.y<high.y&&mid.y>a.y&&Math.abs(mid.x-a.x)<19)
 assert.deepEqual(end,{x:a.x,y:a.y,s:a.s,id:a.id,rock:true})
}
// The same pair carries over into the caldera. It cracks but cannot finish a rock.
const engage=(r,a)=>Object.assign(r,{x:a.x,y:a.y,s:a.s-175,chapterTime:5,seconds:5})
const assists=[]
const logRock=(type,p)=>{if(type==='assist')assists.push(p.id)}
run(engage(squad,rock),95,{},logRock)
assert.equal(squad.hp[rock.id],4)
tick(squad,{},logRock)
assert.equal(squad.hp[rock.id],2)
run(squad,180,{},logRock)
assert.deepEqual(assists,[rock.id,rock.id])
assert.deepEqual([squad.hp[rock.id],squad.rocks,squad.kills,squad.shots],[2,0,0,0])
run(squad,17,{fire:true})
assert.deepEqual([squad.hp[rock.id],squad.rocks,squad.kills,squad.shots],[0,1,1,2])
const cracked=engage({...newRun(false,3),allies:2},rock)
cracked.hp[rock.id]=3
run(cracked,440,{})
assert.equal(cracked.hp[rock.id],2)
assert.ok(cracked.s>rock.s&&cracked.shield===3&&cracked.rocks===0)
const lone=engage({...newRun(false,3),allies:1},rock)
run(lone,406,{})
assert.deepEqual([lone.hp[rock.id],lone.rocks,lone.shots],[2,0,0])
Object.assign(squad,{s:borders[4]-.1,support:.3})
tick(squad)
assert.deepEqual([squad.world,squad.saved,squad.rocks,squad.allies,squad.support],[4,7,1,0,0])
const hit=run(approach(newRun(false,3),rock,7.4),12,{})
assert.equal(hit.shield,3)
assert.ok(hit.impact>0)
const slip=run(approach({...newRun(false,3),charge:.1,energy:.2},rock,7.5),12,{})
assert.deepEqual([slip.shield,slip.near,slip.energy,slip.points],[4,1,1,410])
assert.ok(slip.charge>=.28&&slip.charge<.29)
assert.equal(run(approach(newRun(false,3),rock,11.51),12,{}).near,0)
const aim={...newRun(false,3),x:rock.x,y:rock.y,s:rock.s-175,chapterTime:5,seconds:5,energy:.2}
const target=lockOn(aim)
assert.equal(target.id,rock.id)
assert.ok(target.locked&&target.rock&&target.y>rock.y)
const destroyed=[]
run(aim,82,{fire:true},(type,p)=>{if(type==='kill')destroyed.push(p.id)})
assert.deepEqual(destroyed,[rock.id])
assert.equal(aim.hp[rock.id],0)
assert.deepEqual([aim.kills,aim.rocks,aim.points,aim.shots],[1,1,650,6])
assert.ok(aim.energy>.39)
run(aim,400,{})
assert.ok(aim.s>rock.s&&aim.shield===4&&aim.rocks===1)
const meteorNova=run({...newRun(false,3),s:rock.s-100,chapterTime:5,seconds:5},48,{nova:true})
assert.deepEqual([meteorNova.kills,meteorNova.rocks,meteorNova.points],[2,2,1300])
assert.equal(meteorNova.hp[rocks[2].id],rocks[2].hp)
for(const [world,obj] of [[2,beacon],[3,rock]]){
 const free=run(approach(newRun(true,world),obj),15,{fire:true,nova:true})
 assert.deepEqual([free.saved,free.allies,free.rocks,free.shots,free.shield],[0,0,0,0,4])
}

const ward={...newRun(false,4),s:bossStart+1,x:0,y:15,chapterTime:5,seconds:5,core:bossHP*2/3+2,shards:48}
tick(ward,{fire:true})
assert.ok(ward.barrier&&ward.core===bossHP*2/3&&ward.laser)
run(ward,125,{fire:true})
assert.equal(ward.core,bossHP*2/3)
assert.equal(ward.shards,47)
run(ward,130,{x:1})
assert.ok(!ward.barrier&&ward.shield===4&&ward.shards===48)
const fail=run({...newRun(false,4),s:bossEnd-1},50,{})
assert.equal(fail.done,'lost')
const damaged=run({...newRun(false,4),s:bossStart+83,x:-5,y:11,chapterTime:5,seconds:5},260,{})
assert.equal(damaged.shield,3)
assert.equal(run(newRun(),80000,{}).done,'lost')

// The old reactor remains a real gate. On victory its escape state must
// not carry into the new encounter, even with the accelerator held down.
const portal=Object.assign(newRun(false,4),{
 s:borders[5]-.1,core:0,phase:2,escape:3.2,charge:.13,shards:42,shield:1,chapterTime:4,seconds:4
})
let checkpoint
tick(portal,{boost:true,max:true},(key,v)=>{
 if(key==='warp'&&v===5)checkpoint=structuredClone(portal)
})
assert.ok(checkpoint?.duel)
assert.deepEqual([portal.phase,portal.core,portal.escape,portal.shield,portal.charge,portal.shards],
 [0,titanHP,0,4,1,42])
assert.equal(checkpoint.duel.exit,Infinity)
assert.deepEqual([checkpoint.duel.left,checkpoint.duel.right],[90,90])
run(portal,570,{fire:true,boost:true,max:true,nova:true})
assert.ok(portal.core<titanHP&&portal.core>titanHP*.8&&!portal.done)
assert.equal(checkpoint.core,titanHP)
assert.equal(checkpoint.duel.t,0)

// Keep firing without turning. Neither the old distance cutoff nor a
// panic nova should let this win; every lethal attack must be telegraphed.
for(const nova of [false,true]){
 const stationary=Object.assign(newRun(false,5),{shards:48})
 const events=[]
 run(stationary,120*50,{fire:true,boost:true,max:true,nova},key=>{
   if(['warning','salvo','hit','done'].includes(key))events.push(key)
 })
 assert.equal(stationary.done,'lost')
 assert.equal(stationary.shield,0)
 assert.equal(stationary.phase,0)
 assert.equal(stationary.novaCount,+nova)
 assert.ok(stationary.core>0&&stationary.shots>60)
 assert.deepEqual(events,[...Array(4).fill(['warning','salvo','hit']).flat(),'done'])
}

// The green lane is safe INSIDE the strip. The four red shapes invert
// that rule. Check unambiguous points on either side, plus both cross arms.
for(const [kind,unsafe,safe] of [
 ['zone',[12,0],[0,13]],['pulse',[4,4],[7,7]],['row',[13,1],[1,9]],
 ['column',[2,12],[9,5]],['cross',[2,13],[9,10]],['cross',[13,2],[-9,-9]]
]){
 const a={kind,x:3,y:10,r:8}
 assert.equal(safeAt(a,a.x+unsafe[0],a.y+unsafe[1]),false,kind)
 assert.equal(safeAt(a,a.x+safe[0],a.y+safe[1]),true,kind)
}

// A single Q interrupts a live attack, but cannot break either wing.
const soloNova=run(newRun(false,5),540,{})
assert.ok(soloNova.duel.attack)
let pulses=0,interrupts=0
run(soloNova,359,{nova:true},key=>{
 if(key==='pierce')pulses++
 if(key==='expose')interrupts++
})
assert.equal(soloNova.novaCount,1)
assert.ok(pulses>1&&pulses<=7)
assert.equal(soloNova.core,titanHP-4*pulses)
assert.ok(soloNova.duel.left>0&&soloNova.duel.right>0&&soloNova.phase===0)
assert.equal(interrupts,1)
assert.equal(soloNova.shield,4)
assert.equal(soloNova.duel.dodged,0)

// Survive for minutes without shooting. Exceed multiple free-flight
// finishes at real speed, then fly on with the old distance far behind.
const hold=newRun(false,5)
for(let j=0;j<120*290;j++){
 tick(hold,{target:evadeAim(hold),boost:true,max:true})
 assert.ok(hold.world===5&&!hold.done&&hold.core===titanHP)
}
assert.ok(hold.s>borders[6]*2&&hold.duel.dodged>40&&hold.shield===4)
assert.equal(hold.duel.exit,Infinity)
assert.ok(Number.isFinite(hold.duel.target.s)&&hold.duel.target.s>hold.s)

// Time the fastest sampled real-input run. No teleporting or injecting
// damage during a run. Start with the maximum possible carried ammunition.
function duelTrial(policy){
 const r=newRun(false,5),d=r.duel
 r.shards=48
 const seen=new Set(),broken=[],shifts=[],parts=new Set(),signals=[]
 let defeated=0,ends=0,blocked=0,hits=0
 function observe(key,v){
   if(key==='warning')seen.add(d.attack.kind)
   if(key==='wingBreak')broken.push(v)
   if(key==='phaseShift'){
     assert.equal(r.core,(3-v)*titanHP/3)
     assert.ok(d.grace>0&&!d.attack&&!r.barrier&&!r.nova)
     assert.equal(lockOn(r),null)
     assert.equal(d.left+d.right,0)
     shifts.push([v,d.t])
   }
   if(key==='shot'&&v.blocked&&v.targets.length)blocked++
   if(key==='hit')hits++
   if(key==='blast'){
     assert.equal(defeated,0)
     assert.ok(!r.done&&r.core===0&&d.exit>r.s&&r.phase===2)
     defeated=d.t
   }
   if(key==='expose'||key==='duelDodge')signals.push(key)
   if(key==='done')ends++
 }
 for(let i=0;i<120*135&&!r.done;i++){
   const hp=r.core,phase=r.phase
   const guarded=r.barrier&&d.attack?.ttl>.02
   if(!d.grace&&hp)parts.add(objective(r))
   const nova=d.t>.95&&r.charge===1&&policy(r)
   tick(r,{target:evadeAim(r),fire:true,nova,boost:true,max:true},observe)
   if(guarded&&r.barrier)assert.equal(hp,r.core)
   assert.ok(r.core<=hp&&r.core>=(2-phase)*titanHP/3)
   assert.ok(d.left>=0&&d.right>=0&&r.shards>=0&&r.shards<=48)
   if(!r.phase)assert.equal(r.core,titanHP*2/3+d.left+d.right)
   if(hp>0)assert.ok(!r.done)
 }
 assert.equal(r.done,'win')
 assert.equal(r.core,0)
 assert.equal(ends,1)
 assert.equal(hits,0)
 assert.ok(r.peak>154&&r.s>=d.exit&&d.t>defeated+3&&r.duel.dodged>0)
 assert.deepEqual(broken.sort(),[-1,1])
 assert.deepEqual([...parts].sort(),['左翼','右翼','星冠','主眼'].sort())
 assert.deepEqual(shifts.map(e=>e[0]),[1,2])
 assert.ok(shifts[0][1]>10&&shifts[1][1]-shifts[0][1]>10&&defeated-shifts[1][1]>10)
 assert.ok(signals.includes('expose')&&signals.includes('duelDodge'))
 if(!r.novaCount){
   assert.ok(blocked>0)
   assert.deepEqual([...seen].sort(),['pulse','row','column','zone','cross'].sort())
 }
 // Clearing the arena completes once, even if another tick is delivered.
 const frozen=structuredClone(r)
 tick(r,{fire:true,nova:true},observe)
 assert.deepEqual(r,frozen)
 assert.equal(ends,1)
 return {defeated,time:d.t,casts:r.novaCount,hits:d.hits,dodges:d.dodged}
}
const trials=[
 ()=>false,()=>true,r=>!!r.duel.attack,r=>r.barrier,r=>!r.shards||r.barrier
].map(duelTrial)
assert.ok(trials.some(t=>t.casts>=3))
const fastest=trials.sort((a,b)=>a.defeated-b.defeated)[0]
assert.ok(fastest.defeated>45&&fastest.hits>100)
console.log('Boss, fastest of',trials.length,'policies:',fastest.defeated.toFixed(2),'s to defeat,',
 fastest.time.toFixed(2),'s to exit,',fastest.casts,'novas,',fastest.hits,'hits,',fastest.dodges,'dodges')
function challenge(noGates){
 const r=newRun(),warps=[]
 for(let f=0;f<162000&&!r.done;f++){
   const e=lockOn(r),sos=rescueAt(r)
   let target=e||{x:0,y:8}
   if(!e&&r.world===1){
     const [x,y]=trailAt(r.s+11,true)
     target={x,y}
   }else if(!e&&r.world===0){
     const ring=gates[r.next]
     if(noGates)target={x:27,y:27}
     else if(areaAt(r.s)>=0)target={x:0,y:.8}
     else if(ring)target=ring
   }
   if(sos)target=sos
   if(r.duel)target=evadeAim(r)
   else if(e?.id===-1)target=corePos(r.s+12)
   if(r.world>=6){const [x,y]=flightAim(r);target={x,y}}
   tick(r,r.world>=12?assist(r):{target,boost:r.world===7,fire:r.world>=8||!!e||r.world===1&&r.energy>.3},(k,v)=>{if(k==='warp')warps.push(v)})
 }
 assert.deepEqual(warps,[1,2,3,4,5,6,7,8,9,10,11,12,13,14])
 assert.equal(r.done,'win')
 assert.ok(r.mission.drake.dead>=6&&r.core===0)
 assert.ok(!r.duel&&r.bossClear)
 assert.ok(r.mission.returned>=2&&r.mission.drake.suns>=2)
 assert.equal(r.world,14)
 assert.equal(r.mission.miniWins,4)
 assert.equal(r.barrier,false)
 assert.ok(r.pearls>60&&r.kills-r.rocks>=7&&r.peak>154)
 assert.equal(r.saved,rescues.length)
 assert.equal(r.rocks,rocks.length)
 assert.equal(r.kills,enemies.length)
 assert.equal(r.total,noGates?0:gates.length)
 console.log('Complete',r.total,'rings',r.pearls,'gems',r.saved,'rescues',r.rocks,'rocks',r.kills-r.rocks,'drones',Math.round(r.seconds),'s')
}
challenge(false)
challenge(true)
console.log('PASS fifteen realms, water, split trails, magnetic pickup, boost, loop, rescues, escorts, falling rocks, combat, damage, both endings')
