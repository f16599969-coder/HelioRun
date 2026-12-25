// Drive the actual browser keyboard bindings. No writes to the flight state.
const {buildSync}=require('esbuild'),assert=require('node:assert/strict')
const prog=buildSync({entryPoints:['qa/ascend-pilot.js'],globalName:'pilot',format:'iife',write:false,bundle:true})
await page.addScriptTag({content:prog.outputFiles[0].text})
await page.keyboard.press(process.env.OMEGA?'Digit0':'Digit8')
await ev(()=>{document.querySelector('#beyond').click();document.querySelector('[data-realm="12"]').click();document.querySelector('#depart').click();qa.sim(151)})
const log=await ev(()=>{
 const held=new Set(),steps=[]
 for(let i=0;i<2220;i++){
   const r=qa.state
   if(r.mode!=='play')break
   const a=pilot.assist(r),p=a.target||r
   const dx=p.x-r.x-r.vx*.054,dy=p.y-r.y-r.vy*.059
   const commands={KeyA:dx<-2,KeyD:dx>2,Space:dy>1.48,KeyS:dy< -1.48,KeyJ:a.fire,KeyQ:a.nova,ShiftLeft:a.boost}
   for(const [code,want] of Object.entries(commands))if(Boolean(want)!==held.has(code)){
       window.dispatchEvent(new KeyboardEvent(want?'keydown':'keyup',{code}))
       if(want)held.add(code);else held.delete(code)
   }
   const step=[r.world,r.phase].join('/')
   if(steps.at(-1)!==step)steps.push(step)
   qa.sim(9)
 }
 if(qa.state.mode==='outro')qa.sim(135)
 const r=qa.state
 return {mode:r.mode,msg:r.failed,steps,bits:r.mission.stars.slice(12),elapsed:r.seconds,points:r.points}
})
console.log(log)
await shot('zenith-controls')
assert.equal(log.mode,'win')
assert.deepEqual(log.steps,['12/0','13/0','14/0','14/1','14/2'])
