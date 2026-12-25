// Use only the public menu, never the simulation or QA console.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),sharp=require('sharp')
;(async()=>{
 const base=process.argv[2],prefix=process.env.PREFIX||'direct'
 const browser=await chromium.launch({channel:'msedge',headless:true,...(process.env.HELIO_PROXY?{proxy:{server:process.env.HELIO_PROXY}}:{}),args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
 for(const mobile of [false,true]){
   const id=mobile?'m':'pc',errs=[]
   const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,viewport:mobile?{width:390,height:844}:{width:1536,height:864}})
   p.on('pageerror',e=>errs.push(e.message))
   p.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram/i.test(m.text()))errs.push(m.text().slice(0,421))})
   const tap=async sel=>mobile?p.tap(sel):p.click(sel)
   for(const stage of [15,12,9,10]){
     const res=await p.goto(base+(mobile?'':'pc.html')+'?stage='+stage,{waitUntil:'domcontentloaded',timeout:75000})
     assert(res.ok())
     assert.equal(await p.getAttribute('meta[name="helio-release"]','content'),'11.2')
     await p.waitForSelector('body[data-mode=tour] [data-realm="'+(stage-1)+'"].active',{timeout:65000})
     await p.waitForTimeout(411)
     await p.waitForFunction(()=>document.getElementById('skyStatus').hidden||!document.getElementById('skyRetry').hidden,null,{timeout:75000})
     if(await p.isVisible('#skyRetry')){
        await tap('#skyRetry');await p.waitForTimeout(636)
        await p.waitForFunction(()=>document.getElementById('skyStatus').hidden,null,{timeout:72000})
     }
     assert.equal(await p.evaluate(()=>window.qa),undefined)
     await tap('#depart')
     await p.waitForSelector('body[data-mode=play] #threat',{timeout:51000})
     await p.waitForSelector('#gunSight g text:visible',{timeout:20000})
     assert.match(await p.innerText('#sector'),stage===15?/无相天门/:stage===12?/云上日庭/:stage===9?/星渊回响/:/紫晶月谷/)
     const seq=await p.screenshot({path:'qa/'+prefix+'-'+id+'-'+stage+'.jpg',quality:96})
     const stats=await sharp(seq).stats()
     assert(stats.channels[0].stdev>26)
     console.log('PLAY',id,stage,await p.innerText('#threat'),await p.locator('#gunSight g text:visible').first().textContent(),await p.evaluate(()=>{const el=document.getElementById('c');return [el.width,el.height]}))
     assert.deepEqual(errs,[])
   }
   await p.close()
 }
 }finally{await browser.close()}
 console.log('PASS direct PC and touch, all four bosses')
})().catch(e=>{console.error(e);process.exitCode=1})
