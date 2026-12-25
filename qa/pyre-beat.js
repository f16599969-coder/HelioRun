// Run through qa/look.cjs with STILL=1. Draw every third simulation step
// to preserve the recently sampled wing trail even on a frame grab.
const prefix=process.env.PREFIX||'pyre-beat'
await page.evaluate(ship=>{
 document.querySelector('#fleet [data-ship="'+ship+'"]').click()
 qa.sim(39);qa.show(58681,0,10)
},Number(process.env.PYRE_SHIP||6))
const highlights=[[143,243,326,524,554],[39],[24,39,68,167],[33,70]]
for(const [phase,captures] of [
  [0,[76,143,174,217,243,269,293,312,326,339,376,427,453,491,511,524,536,554,581,611,655,698,732,766,788]],
  [1,[6,16,24,29,34,39,67,147]],
  [2,[11,17,20,24,30,36,39,45,49,54,59,63,68,72,85,94,116,132,167,202,233,249,268,312,339,357]],
  [3,[7,16,25,33,42,52,61,70,88,111]]]){
  await page.evaluate(k=>{
    const {mini:d,s}=qa.state
    if(k===1){
       d.foldAt={...d.body,range:d.body.s-s};d.attack=d.ghost=d.motion=null
       d.phaseTime=0;d.grace=1.06;d.next=d.t+100
       qa.place({core:1430,phase:1,shield:4,impact:0})
    }else if(k===2){
       d.foldAt=null;d.phaseTime=0;d.grace=1.06;d.next=d.t+1.78;d.index=0
       qa.place({core:1040,phase:2})
    }else if(k===3){
       d.dead=.001;d.deathPose={...d.body};d.deathAt=s
       d.spots=[];d.target=null;d.attack=null;qa.place({core:0})
    }
  },phase)
  let f=0
  for(const t of captures){
    const status=await page.evaluate(n=>{
       let steps=n
       if(steps>24){qa.sim(steps-24);steps=24}
       while(steps>0){qa.sim(Math.min(3,steps));steps-=3}
       const r=qa.state
       return [r.mini?.t,r.mode,r.phase,r.world,r.shield]
    },t-f)
    if(status[1]!=='play'||status[3]!==11)throw Error('Unexpected scene '+status)
    f=t
    if(!process.env.HERO||highlights[phase].includes(f))await shot(prefix+'-'+phase+'-'+f)
  }
  console.log('phase sampled',phase,captures.length)
}
