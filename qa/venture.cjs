const check=require('node:assert/strict')
const js=require('esbuild').buildSync({stdin:{contents:"export * from './src/course.js';export {assist} from './qa/ascend-pilot.js';export {aim} from './qa/pilot.js';export {objective,canLeave} from './src/missions.js'",resolveDir:process.cwd()},bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
const u={exports:{}}
new Function('module','exports',js)(u,u.exports)
const {assist,step,newRun,aim,objective,canLeave,finish,borders}=u.exports
const tick=(r,input,notify=()=>{})=>step(r,1/120,input,notify)
function fly(r,auto=true){
 const route=[r.world],events={},fails=[]
 let adv=true
 for(let i=0;i<125*1150&&!r.done;i++){
   const ob=objective(r),[x,y]=aim(r)
   adv=r.energy>(adv?.065:.425)&&(r.s<22220||r.world>=6)
   const control=r.world>=12&&auto?assist(r):{boost:adv,max:adv,target:{x,y},fire:r.world!==6&&(r.world!==1||r.s%199<131),nova:r.charge>=1&&((r.world===2&&r.s>7730)||(r.world===4&&r.s>22530&&r.core>0)||(r.duel&&r.duel.t>1.1&&!r.duel.grace)||(r.world===8&&r.s>46600))}
   tick(r,auto?control:{},(type,v)=>{
     events[type]=(events[type]||0)+1
     if(type==='warp')route.push(v)
     if(type==='hit')fails.push([r.world,Math.round(r.s)])
   })
   check.ok(Number.isFinite(r.x+r.y+r.s+r.velocity+r.energy))
 }
 const {jumps,blossoms,rail,cool,cut,draft,returned}=r.mission
 if(auto)console.log(r.ship,r.done,route.join(''),r.seconds.toFixed(1),'s',Math.round(r.s),'feat',[jumps,blossoms,rail,cool,cut,draft,returned].join('/'),'damage',JSON.stringify(fails),r.failed||'')
 return {r,route,events}
}
const results=[]
for(let i=0;i<10;i++){
 let r=Object.assign(newRun(),{ship:i})
 results.push(fly(r))
}
for(const {r,route} of results){
 check.equal(r.done,'win')
 check.equal(route.length,15)
 check.ok(r.bossClear)
 check.ok(r.mission.blossoms>=3&&r.mission.cool>=3&&r.mission.rail>=2&&r.mission.cut>=3&&r.mission.returned>=2&&r.mission.drake.suns>=2&&r.mission.drake.horns===2&&r.mission.miniWins===4&&r.mission.draft>=4)
}
for(const world of [6,7,8]){
 const {r}=fly(newRun(false,world),false)
 check.equal(r.done,'lost')
 console.log('Fail scenario',world,r.world,r.shield,r.failed)
 check.ok(r.failed||r.shield===0)
 check.equal(r.world,world)
}
const round=newRun(true)
round.loop=true
for(let j=0;j<120*Math.ceil(finish/154+3)&&round.lap<1;j++)tick(round,{boost:true,max:true})
check.ok(round.lap===1&&round.world===0&&round.shield===4)
console.log('PASS ten campaigns, all 15 realms, three failure cases, 82.08 km free loop')
