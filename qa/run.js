const failures=[]
page.on('pageerror',e=>failures.push(e.message));page.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,170))})
const pilot=require('esbuild').buildSync({entryPoints:['qa/pilot.js'],bundle:true,format:'iife',globalName:'pilot',write:false}).outputFiles[0].text
await page.addScriptTag({content:pilot})
await ev(()=>{
 window.report={frames:0,events:[],next:0,last:0,elapsed:0}
 function run(t){
   const r=qa.state
   if(r.mode==='play'){
     report.frames++
     if(report.last)report.elapsed+=t-report.last
     report.last=t
     pilot.guide(r)
     if(r.charge===1&&((r.s>1662&&r.s<1700)||(r.barrier&&r.phase===1)||(r.duel&&r.duel.t>2&&!r.duel.grace&&r.core>0)||(r.dragon&&!r.dragon.grace&&r.core>0)||(r.mini&&r.core&&!r.mini.grace&&!(r.world===11&&r.phase===1)))){
       dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ'}))
       dispatchEvent(new KeyboardEvent('keyup',{code:'KeyQ'}))
     }
     if(r.s>=report.next){
       report.next+=350
       report.events.push([Math.round(r.s),r.world,r.shield,r.total,r.pearls,r.kills,r.core])
     }
   }
   if(!r.done)requestAnimationFrame(run)
 }
 requestAnimationFrame(run)
})
if(process.env.SHIP)await page.locator('[data-ship="'+process.env.SHIP+'"]').first().click()
await page.locator('#start').click()
if(!await ev(()=>qa.audioReady()))throw Error('No embedded recordings')
console.log('Decoded stereo atlas')
for(let n of [160,700,1750,3500,4110,5950,6810,7300,7800,9010,11330,13270,13840,15100,17140,19210,19830,20630,22260,22560,23330,23930,24220,24660,25220,25940,26660,27340,29840,31500,31840,31965,31984,32032,32700,32928,33857,34080,34821,35500,35958,37070,37772,38540,39951,40095,41480,41808,42557,42822,43105,43320,43790,44200,44622,44742,44966,45240,45790]){
 await page.waitForFunction(n=>(qa.state.s>=n&&(n<31200||!qa.state.duel))||qa.state.done,n,{timeout:144000})
 if(await ev(()=>qa.state.done))break
 await shot((process.env.PREFIX||'flight')+'-'+(process.env.SHIP||'default')+'-'+n)
 console.log('progress',await ev(()=>{let r=qa.state;return [r.s,r.seconds,r.shield,r.total,r.pearls,r.kills,r.core,r.saved,r.rocks]}))
}
for(const moment of [25,42,62,71,73,85,88,106,109,111,113]){
 await page.waitForFunction(t=>qa.state.done||qa.state.world>8||qa.state.dragon?.t>=t,moment,{timeout:113000})
 if(await ev(()=>qa.state.done||qa.state.world>8))break
 await shot((process.env.PREFIX||'flight')+'-dragon-'+moment)
}
for(const w of [9,10,11]){
 for(const t of [1.3,3.8,7.14,10.4,14.2,17.4,20.6]){
   await page.waitForFunction(([w,t])=>qa.state.done||qa.state.world>w||(qa.state.world===w&&qa.state.mini?.t>=t),[w,t],{timeout:146000})
   if(await page.evaluate(w=>qa.state.done||qa.state.world>w,w))break
   console.log('sentinel',w+1,await ev(()=>[qa.state.seconds,qa.state.core,qa.state.shield,qa.state.phase]))
   await shot((process.env.PREFIX||'flight')+'-guard-'+w+'-'+Math.round(t*10))
 }
}
await page.waitForFunction(()=>['win','lost'].includes(qa.state.mode),null,{timeout:286000})
await page.waitForTimeout(500);await shot((process.env.PREFIX||'flight')+'-result-'+(process.env.SHIP||'default'))
const result=await ev(()=>({state:qa.state,report,mem:qa.canvas}))
console.log('dragon completed',result.state.mission.drake,'fps',result.report.frames*1000/result.report.elapsed)
console.log('Complete',result.state.mode,result.state.seconds,result.state.total,result.state.pearls,result.state.kills,result.state.novaCount, result.state.peak,result.mem)
console.log('new mission counts',JSON.stringify(result.state.mission))
if(!result.state.bossClear||result.state.mission.cut<3||result.state.mission.returned<2||result.state.mission.drake.suns<2||result.state.mission.drake.horns!==2||result.state.mission.miniWins!==3)throw new Error('extra chapters failed')
if(result.state.saved<3||result.state.rocks<7||result.state.novaCount<3||result.state.peak<154.5)throw new Error('missing boost or nova')
if(result.state.mode!=='win')throw new Error('flight not finished')
await page.locator('#secondary').click()
await page.reload();await page.waitForFunction(()=>window.ok)
if(Number(await page.locator('#best').textContent())!==result.state.points)throw new Error('best mismatch')
if(failures.length)throw Error(JSON.stringify(failures))
console.log('record saved, all sectors traversed, no page or shader errors')
