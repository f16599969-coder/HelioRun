const A=require('node:assert/strict'),id=process.env.ID||'drake',ship=Number(process.env.SHIP??1),errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
page.on('pageerror',m=>errors.push(m.message))
await page.addScriptTag({content:require('esbuild').buildSync({entryPoints:['qa/pilot.js'],write:false,format:'iife',globalName:'pilot',bundle:true}).outputFiles[0].text})
await page.evaluate(ship=>{document.querySelector('[data-ship="'+ship+'"]').click();qa.sim(50)},ship)
await shot(id+'-title')
await ev(()=>{document.querySelector('#drake').click();qa.sim(138)})
const captures=new Set()
const advance=n=>page.evaluate(n=>{
   const r=qa.state
   pilot.guide(r,false)
   if(r.charge===1&&!r.dragon.grace)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ'}))
   qa.sim(n)
   dispatchEvent(new KeyboardEvent('keyup',{code:'KeyQ'}))
   const {mode,phase,dragon:d,shield,core,mission:m}=qa.state
   const a=d.attack,b=d.beam
   const keys=[]
   if(phase===0&&d.t>.87&&d.t<1.7)keys.push('jade')
   if(a)keys.push(a.kind+(a.ttl<.7?'-near':''))
   if(m.echo)keys.push(m.echo.age<.43?'reflection':'echo')
   if(d.grace>0)keys.push('change'+phase+'-'+Math.floor(d.grace*1.5))
   if(!a&&phase===1&&!d.grace)keys.push(d.left&&d.right?'horns':'one')
   if(d.scar)keys.push('scar-'+d.scar.kind)
   if(d.sun)keys.push(d.sun.pull?'pull':d.sun.ttl>=3?'sun':'shine')
   if(b)keys.push('bolt'+Math.floor(b.age*2))
   if(!a&&phase===2&&!d.grace&&!b&&!d.sun&&core)keys.push('dark')
   if(!core)keys.push('end'+Math.floor(d.dead*2))
   return {keys,phase,core,mode,shield,stars:m.returned,pickups:d.suns,t:d.t}
},n)
let e,delta=8
for(let i=0;i<1300;i++){
  e=await advance(delta)
  for(const k of e.keys){
    if(captures.has(k))continue
    captures.add(k)
    console.log(e.t.toFixed(2),e.phase,e.core,e.shield,k)
    await shot(id+'-'+k)
  }
  if(e.mode!=='play'||e.t>145)break
}
console.log(e)
A.equal(e.core,0);A.equal(e.shield,4);A(e.stars>=2&&e.pickups>=2)
A.deepEqual(errors,[])
