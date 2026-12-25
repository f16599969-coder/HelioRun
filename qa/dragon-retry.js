const A=require('node:assert/strict'),id=process.env.ID||'trial',errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
page.on('pageerror',m=>errors.push(m.message))
const status=()=>ev(()=>{const r=qa.state,d=r.dragon;return [r.mode,r.world,r.phase,r.core,r.shield,d.left,d.right,d.target?.label,d.shattered.length,r.mission.returned,r.shots]})
const sim=n=>page.evaluate(n=>qa.sim(n),n)
const checkPoint=async h=>{
  await sim(2200)
  A.equal((await status())[0],'lost')
  A.equal(await page.locator('#primary').innerText(),'本阶段重试')
  await shot(id+'-fail'+h)
  await ev(()=>document.querySelector('#primary').click())
  await sim(284)
  const r=await status()
  console.log('retry',r.join(' '))
  A.deepEqual(r.slice(0,7),h===1?['play',8,1,1548,4,306,306]:['play',8,2,936,4,0,0])
  await shot(id+'-retry'+h)
}
await page.addScriptTag({content:require('esbuild').buildSync({entryPoints:['qa/pilot.js'],write:false,format:'iife',globalName:'pilot',bundle:true}).outputFiles[0].text})
const advance=async goal=>page.evaluate(goal=>{
  const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
  for(let i=0;i<760;i++){
     const r=qa.state,d=r.dragon
     if(r.done||goal==='win'&&!r.core||goal==='horn'&&d.shattered.length===1||goal===r.phase&&!d.grace)return
     const [x,y]=pilot.aim(r),dx=x-r.x-r.vx*.09,dy=y-r.y-r.vy*.07
     for(const [c,on] of [['KeyA',dx<-.55],['KeyD',dx>.55],['Space',dy>.6],['KeyS',dy<-.6],['KeyJ',true],['KeyQ',!d.grace&&r.charge>=1]])key(c,on)
     qa.sim(7)
     for(const c of ['KeyA','KeyD','Space','KeyS','KeyJ','KeyQ'])key(c,false)
  }
  throw Error('navigation to '+goal+' failed')
},goal)
await page.evaluate(()=>{document.querySelector('[data-ship="1"]').click();document.querySelector('#drake').click();qa.sim(143)})
A.deepEqual((await status()).slice(0,5),['play',8,0,2016,4])
const click=async i=>{
 const p=await page.evaluate(i=>{
    const {x,y,width,height}=document.querySelectorAll('#gunSight>g')[i].querySelector('circle').getBoundingClientRect()
    return [x+.5*width,y+.5*height]
 },i)
 await page.mouse.move(...p);await page.mouse.down({button:'left'})
 await sim(67);await page.mouse.up({button:'left'})
}
await click(0)
const pre=await status()
A(pre[3]<2016&&pre[10]>=2)
await advance(1)
await sim(27)
const before=await status()
await click(1)
const after=await status()
console.log('pin',before,after)
A.equal(after[5],before[5]);A(after[6]<before[6]);A.equal(after[7],'右角')
await advance('horn');A.equal((await status())[8],1)
await checkPoint(1)
await advance(2);await checkPoint(2)
await advance('win')
await sim(524)
const v=await status()
A.equal(v[0],'win');A.equal(v[3],0)
await shot(id+'-won')
console.log('PASS title shortcut, left mouse fire, manual right horn, both real checkpoint buttons and victory',v.join(' '))
A.deepEqual(errors,[])
