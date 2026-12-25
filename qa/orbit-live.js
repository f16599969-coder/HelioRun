// Test the genuine RAF loop, pointer capture and rapid model selection.
const check=require('node:assert/strict')
const mobile=!!process.env.MOBILE
const driver=mobile?await page.context().newCDPSession(page):null
const pointer=async(name,x=0,y=0)=>{
 if(mobile){
   await driver.send('Input.dispatchTouchEvent',{type:'touch'+name,touchPoints:name==='End'?[]:[{x,y,id:8}]})
 }else{
   if(name!=='End')await page.mouse.move(x,y)
   if(name==='Start')await page.mouse.down()
   if(name==='End')await page.mouse.up()
 }
}
const {width,height}=page.viewportSize()
const x=width*(mobile?.462:.634),y=height*(mobile?.331:.649)
const prefix=(mobile?'mobile':'pc')+'-orbit'
const get=()=>ev(()=>qa.display)
const key=n=>page.locator('#fleet [data-ship="'+n+'"]')[mobile?'tap':'click']()
const arc=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
await page.waitForTimeout(1100)
const initial=await get()
await pointer('Start',x,y)
await page.waitForTimeout(170)
const still=await get()
await page.waitForTimeout(270)
check.ok(Math.abs(arc(still.angle,(await get()).angle))<.004,'menu did not hold')
const moved=Math.min(231,width*.259)
for(let j=1;j<7;j++)await pointer('Move',x+j*moved/6,y)
await page.waitForTimeout(98)
const rotated=await get()
await page.waitForTimeout(180);await pointer('End')
const expected=moved*Math.PI*2/Math.min(931,width*1.17)
check.ok(Math.abs(arc(still.angle,rotated.angle)-expected)<.065,'unexpected manual movement')
await page.waitForTimeout(670)
check.ok(arc(rotated.angle,(await get()).angle)>.079)
console.log('hold, move, resume',mobile,arc(still.angle,rotated.angle).toFixed(2))
await key(0)
await page.waitForTimeout(530)
await page.evaluate(()=>{
  const l=[]
  let prev=qa.display
  window.measure={l,peaks:[0,0,0,0],turn:0,active:true}
  let then=performance.now()
  const log=t=>{
    const f=qa.display,dt=t-then,q=measure
    const change=Math.atan2(Math.sin(f.angle-prev.angle),Math.cos(f.angle-prev.angle))
    q.turn+=change
    q.peaks[0]=Math.max(q.peaks[0],Math.abs(change))
    q.peaks[1]=Math.max(q.peaks[1],...f.camera.map((v,j)=>Math.abs(v-prev.camera[j])))
    q.peaks[2]=Math.max(q.peaks[2],Math.abs(f.zoom-prev.zoom))
    q.peaks[3]=Math.max(q.peaks[3],dt)
    if(dt>0)l.push(dt)
    prev=f;then=t
    if(q.active)requestAnimationFrame(log)
  }
  requestAnimationFrame(log)
})
for(const id of [1,0,1,0,1,2,3,4,5,6,0,1]){
  if(!mobile)await page.keyboard.press(String(id+1));else await key(id)
  await page.waitForTimeout(75)
}
await page.waitForTimeout(560)
check.equal((await get()).current,1)
await page.waitForFunction(()=>measure.turn>2*Math.PI,null,{timeout:40000})
const results=await ev(()=>{
  measure.active=false
  const {peaks,turn,l}=measure
  l.sort((a,b)=>a-b)
  return {peaks,turn,frames:l.length,duration:l.reduce((a,b)=>a+b,0)/1000,p95:l[Math.floor(l.length*.95)]}
})
console.log(results)
check.ok(results.peaks[0]<.037&&results.peaks[1]<.035&&results.peaks[2]<.02)
check.equal((await get()).current,1)
await shot(prefix+'-final')
console.log('PASS pointer hold, full unattended revolution, uninterrupted handoff')
