const n=await ev(()=>document.querySelectorAll('#fleet [data-ship]').length)
const delays=await ev(async()=>{
 const out=[],max=document.querySelectorAll('#fleet button').length,controls=document.querySelectorAll('#fleet button')
 const frame=()=>new Promise(requestAnimationFrame)
 for(let i=0;i<28;i++)await frame()
 for(const id of [0,1,0,1,...Array.from({length:max-2},(_,i)=>i+2),0,1]){
  let previous=qa.display
  const sta=performance.now()
  controls[id].click()
  const delay=performance.now()-sta
  let peak=0,total=0,n=0,turn=0,shift=0,t1=sta
  while(performance.now()-sta<420||n<5){
    await frame()
    let now=performance.now()
    const d=now-t1;t1=now
    peak=Math.max(d,peak);n++;total+=d
    let f=qa.display
    turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(f.angle-previous.angle),Math.cos(f.angle-previous.angle))))
    shift=Math.max(shift,...f.camera.map((v,j)=>Math.abs(v-previous.camera[j])))
    previous=f
  }
  out.push([id,delay.toFixed(2),(total/n).toFixed(1),peak.toFixed(1),turn.toFixed(4),shift.toFixed(4),previous.current])
 }
 return out
})
console.log('ship | handler | mean frame | peak | angle | camera | reached',delays.map(d=>d.join(' / ')).join('\n'))
console.log('reached',delays.every(d=>d[0]===d[6]))
