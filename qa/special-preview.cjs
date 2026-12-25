// Anonymous desktop selection screens only. Never click the launch button.
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),sharp=require('sharp')
const url=new URL(process.argv[2]||'https://f16599969-coder.github.io/HelioRun/?ship=11&stage=16&v=112')
url.searchParams.set('ship','11');url.searchParams.set('stage','16')
const here=url.href
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,
     ...(process.env.HELIO_PROXY?{proxy:{server:process.env.HELIO_PROXY}}:{}),
     args:['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling']})
 try{
   const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
   const errors=[],downloads=new Set()
   page.on('pageerror',e=>errors.push(e.message.slice(0,250)))
   page.on('console',m=>{if(/GL_INVALID|INVALID_VALUE|CORS policy|ReferenceError|WebGLProgram|shader error|^Uncaught/i.test(m.text()))errors.push(m.text().slice(0,215))})
   page.on('response',res=>{
      const file=new URL(res.url()).pathname.split('/').pop()
      if(/\.(jpg|json|webp|mp3|png)$/.test(file)){
         if(res.status()===200)downloads.add(file)
         else if(res.status()>=400)errors.push(file+' '+res.status())
      }
   })
   const res=await page.goto(here,{timeout:99000,waitUntil:'domcontentloaded'})
   assert.equal(res.status(),200)
   assert.equal(await page.getAttribute('meta[name="helio-release"]','content'),'11.2')
   const idle=()=>page.waitForSelector('body[data-mode="tour"][data-special="yes"][data-ship="10"]',{timeout:81000})
   await idle()
   const sky=async()=>{
      await page.waitForFunction(()=>document.getElementById('skyStatus').hidden||!document.getElementById('skyRetry').hidden,null,{timeout:67000})
      if(await page.isVisible('#skyRetry'))await page.click('#skyRetry')
      await page.waitForFunction(()=>document.getElementById('skyStatus').hidden,null,{timeout:64000})
   }
   await sky()
   await page.waitForTimeout(930)
   assert.equal(await page.evaluate(()=>window.qa),undefined)
   assert.equal(await page.locator('#nightBrief h2').innerText(),'永夜蝶渊')
   assert.match(await page.locator('#nightHull').innerText(),/无极/)
   assert.match(await page.locator('.nightBoss').innerText(),/6,000 HP[\s\S]*45 招/)
   assert.match(await page.locator('#nightPower').innerText(),/奇点囚笼/)
   assert.equal(await page.locator('#depart').innerText().then(t=>t.trim()),'挑战蝶皇')
   assert.equal(await page.locator('[data-instar]').count(),4)
   for(const i of [0,1,2,3]){
      await page.locator('[data-instar="'+i+'"]').click()
      await page.waitForTimeout(469)
      assert.equal(await page.locator('[data-instar="'+i+'"]').getAttribute('aria-pressed'),'true')
      const frame=await page.screenshot({path:'qa/preview-sp-'+i+'.jpg',quality:96})
      assert.ok((await sharp(frame).stats()).channels.some(c=>c.stdev>30))
      assert.equal(await page.locator('#c').evaluate(el=>el.getContext('webgl2').getError()),0)
      assert.equal(await page.getAttribute('body','data-mode'),'tour')
      assert.ok(!(await page.locator('body').innerText()).match(/undefined|NaN/))
      console.log(i+1,await page.locator('#nightAdvice').innerText())
   }
   for(const f of ['veilfield.jpg','starlace.jpg'])assert.ok(downloads.has(f),f+' missing')
   await page.click('#prevHull')
   await page.waitForTimeout(425)
   assert.match(await page.locator('#nightHull').innerText(),/太一/)
   await page.click('#nextHull');await idle()
   await page.click('#missionMode')
   await page.waitForSelector('body[data-mode="tour"][data-special="no"]')
   assert.equal(await page.locator('[data-realm]').count(),15)
   await page.click('#nightMode');await idle();await sky()
   await page.click('#back')
   await page.waitForSelector('body[data-mode="menu"]')
   await page.waitForTimeout(580)
   assert.equal(await page.locator('#fleet button').count(),11)
   assert.equal(await page.locator('#fleet [data-ship="10"]').getAttribute('aria-pressed'),'true')
   await page.screenshot({path:'qa/preview-sp-deck.jpg',quality:95})
   console.log('Anon preview',downloads.size,'assets, graphics errors',errors.length)
   assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
