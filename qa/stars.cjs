const assert=require('node:assert/strict')
const source=require('esbuild').buildSync({stdin:{contents:"export * from './src/course.js';export {assist} from './qa/ascend-pilot.js';export {aim} from './qa/pilot.js';export {safeAt} from './src/duel.js';export {progress,stars,countStars,goals} from './src/merits.js'",resolveDir:process.cwd()},bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
const api={exports:{}}
new Function('module','exports',source)(api,api.exports)
const {assist,newRun,step,aim,safeAt,countStars,goals}=api.exports
for(let ship=0;ship<10;ship++){
 const r=Object.assign(newRun(),{ship}),results=[]
 let dash=false
 for(let f=0;!r.done&&f<120*1320;f++){
    const [x,y]=aim(r)
    dash=r.energy>(dash?.065:.421)&&(r.world<4||r.world>5)
    if(r.duel){
       const a=r.duel.attack
       dash=!!a&&a.ttl<.56&&safeAt(a,r.x,r.y)
    }
    if(r.world===4)dash=!!(r.laser&&r.laser.s-r.s<3.8)
    if(r.mini)dash=!!r.mini.chase||!!r.mini.attack&&r.world!==10&&r.mini.attack.age>r.mini.attack.span-.28
    let fire=!(r.world===11&&r.phase===1)&&r.world!==6&&(r.world!==1||r.s%169<98)
    if(r.world===4&&r.s>=22200&&!r.mission.reflects)fire=false
    const cast=r.charge>=1&&((r.world===2&&r.s>7550)||(r.world===4&&r.mission.reflects&&r.core>0)||(r.duel&&r.duel.t>1.1&&!r.duel.grace)||(r.mini&&r.mini.target&&!r.mini.grace&&!(r.world===11&&r.phase===1)))
    step(r,1/120,r.world>=12?assist(r):{boost:dash,max:dash,target:{x,y},fire,nova:cast},(type,p)=>{
       if(type==='merit')results.push([p.world+1,p.bits,goals(p.world,p.bits)])
    })
 }
 console.log('Campaign',ship,r.done,Math.round(r.seconds),countStars(r.mission.stars),'/ 45',results.filter(a=>a[1]!==7))
 assert.equal(r.done,'win')
 assert.deepEqual(r.mission.stars,Array(15).fill(7))
 assert.equal(results.length,15)
}
const f=Object.assign(newRun(true),{loop:true})
for(let i=0;i<120*Math.ceil(api.exports.finish/154+3);i++)step(f,1/120,{boost:true,max:true},type=>assert.notEqual(type,'merit'))
assert.equal(f.lap,1)
assert.equal(countStars(f.mission.stars),0)
console.log('PASS all objectives reachable in a single flight on all ten ships, free flight excluded')
