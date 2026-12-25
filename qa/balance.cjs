const assert=require('node:assert/strict')
const js=require('esbuild').buildSync({
 stdin:{contents:"export * from './src/course.js';export * from './src/duel.js';export {weaponsList} from './src/weapons.js'",resolveDir:process.cwd()},
 bundle:true,format:'cjs',platform:'node',write:false
}).outputFiles[0].text
const unit={exports:{}}
new Function('module','exports',js)(unit,unit.exports)
const {step,newRun,lockOn,skims,gates,areaAt,trailAt,borders,finish,jewels,hazards,enemies,corePos,bossStart,bossEnd,bossHP,
 rescues,rescueAt,realm,enemyPos,nextDoor,names,evadeAim,titanHP,safeAt,objective}=unit.exports
const tick=(r,input={},emit=()=>{})=>step(r,1/120,input,emit)
const times=[]
for(const ship of unit.exports.weaponsList.keys()){
 const r=Object.assign(newRun(false,5),{ship}),d=r.duel
 let cycle=[],changes=[],minX=0,maxX=0,defeat=0,firstQ=0,beats=[]
 for(let i=0;i<120*180&&!r.done;i++){
   tick(r,{target:evadeAim(r),fire:true,nova:d.t>1&&r.charge===1&&!d.grace},(type,n)=>{
     if(type==='phaseShift')changes.push(n)
     if(type==='kill')defeat=d.t
     if(type==='nova'&&!firstQ)firstQ=d.t
     if(type==='pierce'&&firstQ&&d.t-firstQ<2.55)beats.push(+(d.t-firstQ).toFixed(2))
     if(type==='shot'&&cycle.length<8)cycle.push(+d.t.toFixed(2))
   })
   minX=Math.min(minX,d.body.x);maxX=Math.max(maxX,d.body.x)
 }
 console.log(unit.exports.weaponsList[ship].primary,r.done,'boss',defeat.toFixed(2),'s',changes,'X',minX.toFixed(1),maxX.toFixed(1),'shots',cycle,'Q',beats,'dodged',d.dodged)
 assert.equal(r.done,'win')
 assert.deepEqual(changes,[1,2])
 assert.ok(defeat>40&&defeat<100&&maxX>17&&minX<-17)
 assert.equal(beats.length,[7,3,10,11,12,5,9,18,4,9][ship])
 if(ship===1)beats.forEach((p,i)=>assert.ok(Math.abs(p-[.68,1.29,1.90][i])<.012))
 times.push(defeat)
 const noMove=Object.assign(newRun(false,5),{ship})
 for(let i=0;i<120*120&&!noMove.done;i++)tick(noMove,{pin:noMove.duel.target.key,fire:true})
 assert.equal(noMove.done,'lost')
}
assert.ok(Math.max(...times)-Math.min(...times)<15)
console.log('PASS ten ships attack rates, ultimates, phases, evasion, route and survivability')
