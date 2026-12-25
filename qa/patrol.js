const pilot=require('esbuild').buildSync({entryPoints:['qa/pilot.js'],bundle:true,format:'iife',globalName:'pilot',write:false}).outputFiles[0].text
await page.addScriptTag({content:pilot})
const prefix=process.env.PREFIX||'headwind'
const ship=Number(process.env.SHIP||6)
await page.evaluate(ship=>{
  document.querySelector('#fleet [data-ship="'+ship+'"]').click()
  qa.sim(40)
  document.querySelector('#beyond').click()
  document.querySelector('#depart').click()
  qa.sim(136)
  window.visited={}
},ship)
let last=0,done=false
for(let i=0;i<64&&!done;i++){
 const result=await ev(()=>{
   let r,mark=''
   for(let j=0;j<100;j++){
     r=qa.state
     if(r.done)break
     let d=r.mini
     pilot.guide(r)
     if(r.charge===1&&d.target&&!d.grace&&!(r.world===11&&r.phase===1)){
        dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ'}))
        dispatchEvent(new KeyboardEvent('keyup',{code:'KeyQ'}))
     }
     let m=r.world+'-'+r.phase
     if(d.dead>1.24)m+='-death'
     else if(d.dead>.42)m+='-end'
     else if(d.trace&&d.trace.age<.44)m+='-reflect'
     else if(d.pickup&&d.pickup.age>1.27)m+='-feather'
     else if(r.nova>1.44&&r.nova<1.74)m+='-cast'
     else if(d.attack&&d.attack.age>d.attack.span-.32)m+='-'+d.attack.kind
     else if(d.phaseTime<1.35)m+='-entry'
     else if(d.grace<=0&&d.t>4)m+='-active'
     else m=null
     qa.sim(5)
     if(m&&!visited[m]){visited[m]=1;mark=m;break}
   }
   return {mark,mode:r.mode,t:r.seconds.toFixed(1),world:r.world,shield:r.shield,combo:r.mini?.counters,feathers:r.mini?.feathers,stars:r.mission.stars.slice(9),hp:r.core,done:r.done,fail:r.failed}
 })
 console.log(result.t,result.mark||result.mode,result.hp,result.shield,result.combo,result.feathers,result.stars.join('-'),result.fail||'')
 done=!!result.done
 if(result.mark)await shot(prefix+'-'+result.mark)
}
await ev(()=>qa.sim(176))
await shot(prefix+'-end')
console.log(await ev(()=>[qa.state.done,qa.state.mission.miniWins,qa.state.mission.stars.slice(9),qa.state.points,qa.state.novaCount,qa.state.mode,qa.canvas]))
if(!await ev(()=>qa.state.mode==='win'&&qa.state.mission.miniWins===3))throw Error('Three chapter run failed')
