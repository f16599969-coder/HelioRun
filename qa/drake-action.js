// Fixed timeline for close reading of poses with no distracting player fire.
const assert=require('node:assert/strict')
const id=process.env.ID||'dktest'
const shots=(process.env.SLOTS||'0 1 2.28 2.66 3.47 4.36 6.15 7.8 9.37 13.4 16.7').split(' ').map(Number)
const phase=+(process.env.FORM||0)
await ev(()=>{document.querySelector('#drake').click();qa.sim(136)})
await page.evaluate(phase=>{
   const r=qa.state,d=r.dragon
   qa.place({phase,core:[2016,1548,936][phase],x:0,y:15})
   d.orbIndex=1
   if(phase)d.next=1.9
},phase)
let old=0
for(let i=0;i<shots.length;i++){
   const target=Math.round(shots[i]*60)
   if(process.env.FIX)await ev(()=>qa.place({x:0,y:15,shield:4}))
   await page.evaluate(n=>qa.sim(n),target-old)
   old=target
   const q=await ev(()=>{let r=qa.state,d=r.dragon;return [d.t,d.body.x,d.body.y,d.body.depth,d.attack?.kind,d.attack?.ttl]})
   console.log(i,q.map(e=>typeof e==='number'?e.toFixed(2):e).join(' '))
   assert.equal(await ev(()=>qa.state.mode),'play')
   await shot(id+'-'+i)
}
