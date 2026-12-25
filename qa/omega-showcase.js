// Desktop-only render of actual pilot inputs, captures windups and contacts.
const {newRun,step,assist,novaTime}=require('./sim-lib.cjs'),assert=require('node:assert/strict')
const prefix=process.env.LABEL||'oath-',frames=new Set()
await page.keyboard.press('Digit0')
await ev(()=>{for(let n=0;n<22;n++)qa.sim(1);qa.show(64800,0,8)})
const r=Object.assign(newRun(false,12),{ship:9}),targets={12:[.25,1.6,4.5,8,14,19],13:[.77,4.6,8.8,14,18,21]}
for(let i=0;i<32000&&!r.done;i++){
 const a=assist(r)
 step(r,1/120,a,()=>{})
 const d=r.mini
 let title
 if(targets[r.world]){
    const k=targets[r.world].findIndex(x=>r.chapterTime>=x&&r.chapterTime<x+.0084)
    if(k>=0)title=(r.world+1)+'-'+k
 }else if(d){
    if(d.attack){
       const k=d.attack.age/d.attack.span
       if(k>.55&&k<.647)title=d.attack.kind+'-a'
       if(k>.906&&k<.966)title=d.attack.kind+'-b'
    }
    if(d.phaseTime>2.4&&d.phaseTime<2.55)title='phase'+r.phase
    if(d.phaseTime>.65&&d.phaseTime<.74&&r.phase>0)title='open'+r.phase
    if(d.dead>0&&d.dead<3.76)title='fallen'+Math.floor(d.dead/1.24)
    if(r.nova&&r.phase){
      const age=novaTime-r.nova
      for(const [id,v] of [0.31,1.035,1.88,2.173].entries())if(age>v&&age<v+.01)title='nova'+id
    }
 }
 if(!title||frames.has(title))continue
 frames.add(title)
 await page.evaluate(s=>qa.place(s),r)
 await shot(prefix+title)
}
assert.equal(r.done,'win')
console.log('desktop render',r.seconds,Array.from(frames))
