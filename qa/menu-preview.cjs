// Desktop selection screen only. Leave all 3D scenes in presentation mode.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),sharp=require('sharp')
;(async()=>{
 const base=new URL(process.argv[2]||'https://f16599969-coder.github.io/HelioRun/')
 const browser=await chromium.launch({channel:'msedge',headless:true,
   ...(process.env.HELIO_PROXY?{proxy:{server:process.env.HELIO_PROXY}}:{}),
   args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
   const page=await browser.newPage({viewport:{width:2549,height:1308}}),errors=[]
   page.on('pageerror',e=>errors.push(e.message.slice(0,220)))
   page.on('console',m=>{if(/GL_INVALID|INVALID_VALUE|texSubImage2D|shader error|WebGLProgram|CORS policy/i.test(m.text()))errors.push(m.text().slice(0,220))})
   page.on('response',r=>{if(r.status()>=400&&/\.(?:webp|jpg|bin|html|png|mp3)\b/.test(r.url()))errors.push([r.status(),r.url().slice(0,141)])})
   for(const stage of [6,9,10,11,12,15]){
     if(stage===6||process.env.ALL_LINKS){
       base.searchParams.set('ship','10');base.searchParams.set('stage',String(stage))
       base.searchParams.set('v','112')
       const res=await page.goto(base.href,{waitUntil:'domcontentloaded',timeout:95000})
       assert.equal(res.status(),200)
       assert.equal(await page.getAttribute('meta[name="helio-release"]','content'),'11.2')
       await page.waitForSelector('body[data-mode=tour][data-ship="9"]',{timeout:85000})
       assert.equal(await page.evaluate(()=>window.qa),undefined)
     }else await page.click('[data-realm="'+(stage-1)+'"]')
     await page.waitForSelector('[data-realm="'+(stage-1)+'"].active')
     await page.waitForFunction(()=>document.getElementById('skyStatus').hidden||!document.getElementById('skyRetry').hidden,null,{timeout:75000})
     if(await page.isVisible('#skyRetry')){
        await page.click('#skyRetry')
        await page.waitForFunction(()=>document.getElementById('skyStatus').hidden,null,{timeout:72000})
     }
     await page.waitForTimeout(1530)
     const frame=await page.screenshot({path:'qa/preview-'+stage+'.jpg',quality:96})
     assert.ok((await sharp(frame).stats()).channels.some(c=>c.stdev>30))
     assert.equal(await page.getAttribute('body','data-mode'),'tour')
     assert.equal(await page.locator('#c').evaluate(el=>el.getContext('webgl2').getError()),0)
     assert.deepEqual(errors,[])
     console.log('Menu',stage,(await page.locator('[data-realm].active').first().innerText()).replace(/\s+/g,' '),'OK')
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
