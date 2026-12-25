// Public desktop build, real links, UI, WebGL and inputs only.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),sharp=require('sharp')
;(async()=>{
 const url=process.argv[2].replace(/\/$/,'/pc.html'),labels=['月汐森海','赤道星轨','无相天门']
 const browser=await chromium.launch({channel:'msedge',headless:true,...(process.env.HELIO_PROXY?{proxy:{server:process.env.HELIO_PROXY}}:{}),args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
  const p=await browser.newPage({viewport:{width:1920,height:1080}}),err=[],fail=[]
  p.on('pageerror',e=>err.push(e.message))
  p.on('requestfailed',r=>{if(!r.failure()?.errorText.includes('ABORTED'))fail.push(r.url().slice(0,168))})
  p.on('response',r=>{if(r.status()>=400)fail.push(r.url().slice(0,128)+' '+r.status())})
  p.on('console',m=>{if(/GL_INVALID|INVALID_VALUE|texSubImage2D|shader error|WebGLProgram|CORS policy/i.test(m.text()))err.push(m.text().slice(0,231))})
  async function preview(stage){
     const anchor=url+'?ship=10'+(stage?'&stage='+stage:'')
     const req=await p.goto(anchor,{waitUntil:'domcontentloaded',timeout:95000})
     assert.equal(req.status(),200)
     assert.equal(await p.getAttribute('meta[name="helio-release"]','content'),'11.2')
     await p.waitForSelector('body[data-mode='+(stage?'tour':'menu')+'][data-ship="9"]',{timeout:85000})
     assert.equal(await p.evaluate(()=>window.qa),undefined)
     if(stage){
        await p.waitForSelector('[data-realm="'+(stage-1)+'"].active')
        await p.waitForFunction(()=>document.getElementById('skyStatus').hidden||!document.getElementById('skyRetry').hidden,null,{timeout:75000})
        if(await p.isVisible('#skyRetry')){await p.click('#skyRetry');await p.waitForFunction(()=>document.getElementById('skyStatus').hidden,null,{timeout:72000})}
        await p.click('#depart')
        await p.waitForSelector('body[data-mode=play] #sector',{timeout:45000})
        assert.ok((await p.innerText('#sector')).includes(labels[stage-13]))
        if(stage===15)await p.waitForSelector('#gunSight g text:visible',{timeout:18000})
        await p.waitForTimeout(stage===15?2343:stage===14?1010:560)
     }else{
        assert.equal(await p.locator('#fleet button').count(),10)
        await p.keyboard.press('7');assert.equal(await p.getAttribute('body','data-ship'),'6')
        await p.keyboard.press('0');assert.equal(await p.getAttribute('body','data-ship'),'9')
        await p.waitForTimeout(1120)
     }
     const png=await p.screenshot({path:'qa/demo-'+(stage||'taiyi')+'.jpg',quality:96})
     const wh=await p.locator('#c').evaluate(o=>[o.width,o.height])
     assert.ok((await sharp(png).stats()).channels.some(c=>c.stdev>32))
     assert.deepEqual(err,[])
     assert.equal(await p.locator('#c').evaluate(el=>el.getContext('webgl2').getError()),0)
     console.log('PLAY',anchor,wh,stage?await p.innerText('#sector'):await p.innerText('#fleetReadout'))
  }
  try{
     for(const stage of [null,13,14,15])await preview(stage)
     await p.keyboard.down('j');await p.keyboard.down('Shift')
     await p.waitForTimeout(1639)
     console.log('Shoot + boost',await p.innerText('#charge'))
     await p.keyboard.up('Shift');await p.keyboard.up('j')
     await p.keyboard.press('q');await p.waitForTimeout(804)
     await p.screenshot({path:'qa/demo-cast.jpg',quality:96})
     const status=await p.evaluate(()=>({state:document.body.dataset.mode,skill:document.getElementById('novaCaption').innerText,webgl:document.querySelector('#c').getContext('webgl2').getError()}))
     console.log(status)
     assert.equal(status.webgl,0);assert.deepEqual(err,[])
  }finally{if(err.length||fail.length)console.log('Observed errors',err,fail)}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
