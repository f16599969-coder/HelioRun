// Reproduce a hit on a banking phoenix and follow its two transitions.
const prefix=process.env.PREFIX||'forms'
await ev(()=>{
 document.querySelector('#fleet [data-ship="6"]').click()
 qa.sim(40);qa.show(58681,0,12)
 qa.sim(280)
 const {mini:d,s}=qa.state
 d.foldAt={...d.body,range:d.body.s-s};d.attack=null;d.motion=null
 d.phaseTime=0;d.grace=1.06;d.next=d.t+100
 qa.place({core:1430,phase:1})
})
for(const f of [1,2]){
 if(f===2)await ev(()=>{
   const d=qa.state.mini
   d.foldAt=null;d.phaseTime=0;d.grace=1.06
   qa.place({core:1040,phase:2})
 })
 let k=0
 for(const i of (f===1?[1,13,21,26,31,36,44,70,135,199]:[2,11,19,25,30,38,45,54,72,97,139,160,204,231])){
   await page.evaluate(([i,n])=>{if(i===135)qa.place({core:190});if(i===199)qa.place({core:157});qa.sim(n)},[i,i-k]);k=i
   await shot(prefix+'-'+f+'-'+i)
 }
}
await ev(()=>{
 const {s,mini:d}=qa.state
 d.dead=.001;d.deathPose={...d.body};d.deathAt=s
 d.spots=[];d.target=null;qa.place({core:0})
})
let p=0
for(const f of [1,16,31,46,61,74,92,120]){
 await page.evaluate(n=>qa.sim(n),f-p);p=f
 await shot(prefix+'-fall-'+f)
}
console.log('forms OK',await ev(()=>[qa.state.mini.dead,qa.canvas]))
