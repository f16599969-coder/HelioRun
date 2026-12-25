// Exercise the production menu and level chart only. No flight or WASD input.
const assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const url=new URL(process.argv[2])
 const local=url.hostname==='127.0.0.1'
 assert.ok(!url.searchParams.has('ship')&&!url.searchParams.has('stage'))
 const b=await chromium.launch({channel:'msedge',headless:true,
   ...(process.env.HELIO_PROXY?{proxy:{server:process.env.HELIO_PROXY}}:{}),
   args:['--ignore-gpu-blocklist','--enable-gpu','--disable-background-timer-throttling']})
 try{
   const p=await b.newPage({viewport:{width:1366,height:768}})
   const errors=[],downloads=[],targets=['pearl.png','prism.png']
   p.on('pageerror',e=>{errors.push(e.message.slice(0,220));console.log(errors.at(-1))})
   p.on('console',m=>{if(/INVALID_|shader error|WebGLProgram|Skipped scene|GL_ERROR|WebGL warning/i.test(m.text()))errors.push(m.text().slice(0,225))})
   p.on('request',r=>{const u=new URL(r.url()),name=u.pathname.split('/').pop();if(name&&/^https?:$/.test(u.protocol))downloads.push(name)})
   let resume
   const gate=new Promise(r=>resume=r)
   if(local)await p.route('**/*',async route=>{
     if(targets.includes(new URL(route.request().url()).pathname.split('/').pop()))await gate
     await route.continue()
   })
   await p.addInitScript(()=>{
     const gl=WebGL2RenderingContext.prototype
     window.transfers=[]
     const send=gl.texSubImage2D
     gl.texSubImage2D=function(...args){
       const img=args.at(-1)
       if(img instanceof HTMLImageElement||img instanceof HTMLCanvasElement)
         transfers.push([img.width,img.height,document.body.dataset.mode])
       return send.apply(this,args)
     }
   })
   async function open(){
     const begin=Date.now()
     const res=await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:95000})
     assert.equal(res.status(),200)
     assert.equal(await p.getAttribute('meta[name="helio-release"]','content'),'11.2')
     await p.waitForSelector('body[data-mode=menu] #start',{timeout:85000})
     assert.equal(await p.locator('#fleet [data-ship]').count(),11)
     assert.equal(await p.locator('[data-realm]').count(),15)
     assert.ok(await p.isVisible('#special'))
     const license=p.locator('#licensing')
     assert.ok(await license.isVisible())
     assert.equal(await license.getAttribute('href'),'https://github.com/f16599969-coder/HelioRun/issues/new?template=commercial.md')
     assert.equal(await p.locator('#start').innerText().then(s=>s.replace(/\s/g,'')),'开始挑战')
     assert.equal(await p.evaluate(()=>window.qa),undefined)
     console.log('Home menu, 11 ships + 15 chapters + SP in',Date.now()-begin,'ms')
   }
   const waitUploads=(w,h,menu)=>p.waitForFunction(([w,h,menu])=>transfers.some(([x,y,m])=>x===w&&y===h&&(!menu||m==='menu')), [w,h,menu],{timeout:42000})
   const cached=()=>p.waitForFunction(async()=>{
     const c=await caches.open('helio-flight-v1')
     const keys=(await c.keys()).map(k=>new URL(k.url).pathname.split('/').pop())
     return keys.includes('pearl.png')&&keys.includes('prism.png')
   },null,{timeout:55000})
   const chart=async()=>{
     await p.click('#free')
     await p.waitForSelector('body[data-mode=tour] [data-realm="0"].active')
     await p.evaluate(()=>{
       window.waits=0
       const el=document.getElementById('skyStatus')
       new MutationObserver(()=>{if(!el.hidden)waits++}).observe(el,{attributes:true,attributeFilter:['hidden']})
     })
     await p.click('[data-realm="1"]')
     await p.waitForSelector('[data-realm="1"].active')
     await p.waitForTimeout(430)
     assert.equal(await p.evaluate(()=>waits),0)
     assert.equal(await p.isVisible('#skyStatus'),false)
     assert.equal(await p.evaluate(()=>document.getElementById('c').getContext('webgl2').getError()),0)
     console.log('01 → 02 chart, no waiting overlay')
   }
   await open()
   if(local){
     await waitUploads(1152,384,true);await waitUploads(544,544,true)
     await chart()
     resume()
     await p.waitForFunction(()=>transfers.some(([x,y,m])=>x===2172&&y===724&&m==='tour'))
     await p.waitForTimeout(410)
     console.log('Both stalled requests covered, originals restored',await p.evaluate(()=>transfers.slice(-8)))
   }else{
     await waitUploads(1254,1254,true)
     await p.waitForTimeout(1440)
     if(process.env.MENU_CAPTURE)await p.screenshot({path:process.env.MENU_CAPTURE,quality:94})
     await chart()
   }
   await cached()
   assert.ok(!downloads.some(f=>/^(storm|titan|firebird|medusa|long|borealis|umbra)\./.test(f)))
   console.log('Initial requests',downloads)
   downloads.length=0
   await open()
   await waitUploads(1254,1254,true)
   await p.waitForTimeout(1200)
   assert.ok(targets.every(n=>!downloads.includes(n)))
   if(local)assert.ok(!downloads.some(n=>/\.(?:webp|png|jpg)$/.test(n)))
   await chart()
   const stats=await p.evaluate(()=>({waits,uploads:transfers.filter(a=>a[0]===1254||a[0]===2172)}))
   assert.deepEqual(errors,[])
   console.log('PASS original second stage from storage on reload. Requests',downloads,stats)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
