// Public mobile controls. Real touches on a fresh page, no gameplay injection.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,...process.env.HELIO_PROXY?{proxy:{server:process.env.HELIO_PROXY}}:{},args:['--enable-gpu','--ignore-gpu-blocklist']})
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true})
 const p=await ctx.newPage(),errs=[]
 p.on('pageerror',e=>errs.push(e.message))
 p.on('response',r=>{if(r.status()>=400&&!r.url().includes('cdn-cgi'))errs.push(r.url()+' '+r.status())})
 await p.addInitScript(()=>{
    const src=AudioBufferSourceNode.prototype,start=src.start
    window.noteLog=[]
    src.start=function(when,offset,...args){
       if(this.buffer?.duration>45&&this.buffer.duration<46)noteLog.push([offset,+when.toFixed(4),+this.playbackRate.value.toFixed(3),this.loop])
       return start.call(this,when,offset,...args)
    }
 })
 const dev=await ctx.newCDPSession(p)
 const touch=(type,points)=>dev.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points})
 const tap=sel=>p.locator(sel).tap()
 const center=sel=>p.locator(sel).evaluate(el=>{const b=el.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})
 const screen=key=>p.screenshot({path:'qa/coast-'+key+'.jpg',quality:96})
 const pause=ms=>p.waitForTimeout(ms)
 let step='init'
 try{
  await p.goto(process.argv[2],{timeout:85000,waitUntil:'domcontentloaded'})
  await p.waitForSelector('body[data-mode=menu] #start',{timeout:68000})
  assert.equal(await p.evaluate(()=>window.qa),undefined)
  await tap('#menu [data-ship="3"]');await tap('#beyond')
  for(let w of [6,7,8]){
    step=w
    await tap('[data-realm="'+w+'"]');await tap('#depart')
    await p.waitForSelector('body[data-mode=play] #thruster',{timeout:78000})
    const a=await center('#pad')
    const steer=async(dx,dy,ms)=>{
       await touch('Start',[{id:2,...a}]);await touch('Move',[{id:2,x:a.x+dx,y:a.y+dy}])
       await pause(ms);await touch('End',[])
    }
    if(w===6){
       await steer(43,0,442)
       await tap('#fire')
       await pause(1236);await screen('6-run')
       await p.waitForFunction(()=>document.querySelector('#fire').textContent==='拉升',null,{timeout:15500})
       console.log('Auto tether',await p.innerText('#gates'),await p.innerText('#task'))
       await screen('6-hooked')
       await tap('#fire')
       await p.waitForFunction(()=>/1\s*\//.test(document.querySelector('#gates').textContent),null,{timeout:5200})
       await tap('#fire')
    }else if(w===7){
       await steer(43,-2,479)
       await touch('Start',[{id:3,...await center('#thruster')}])
       await pause(1175);await screen('7-run')
       await p.waitForFunction(()=>/1\s*\//.test(document.querySelector('#gates').textContent),null,{timeout:18000})
    }else{
       const key={id:4,...await center('#fire')}
       assert.equal(await p.innerText('#fire'),'开火')
       await touch('Start',[key]);await pause(1301);await screen('8-run')
       await p.waitForFunction(()=>document.getElementById('task').textContent.includes('紫圈'),null,{timeout:7700})
       const hp=Number.parseInt(await p.innerText('#threat b'))
       assert.ok(hp<100,'normal mobile rounds damage the shield form')
       await touch('End',[])
       await steer(39,-40,916)
       await touch('Start',[key])
       await p.waitForFunction(()=>document.querySelector('#gates').textContent.includes('反弹 1'),null,{timeout:8800})
       console.log('Blaster damage and star return',hp,await p.innerText('#threat b'))
    }
    console.log('In flight',w,await p.innerText('#sector'),await p.innerText('#fire'),await p.innerText('#gates'))
    await screen(w+'-win')
    if(w===6){
        await p.waitForFunction(()=>noteLog.some(([t])=>t===22.89),null,{timeout:15900})
        await screen(w+'-splash')
        await p.waitForFunction(()=>document.getElementById('feedback').innerText.includes('鲸浪'),null,{timeout:6000})
    }
    await pause(w===8?842:170)
    const sounds=await p.evaluate(()=>noteLog.slice()),at=sounds.map(s=>s[0])
    console.log('Goal reached',w,await p.innerText('#gates'),await p.innerText('#feedback'),JSON.stringify(sounds))
    for(const offset of [[18.348,19.532,.144,22.89],[25.174,36.118,38.662],[40.276,43.24]][w-6])assert.ok(at.includes(offset),'source '+offset)
    if(w===6){
       const impact=sounds.find(s=>s[0]===22.89)[1]-sounds.find(s=>s[0]===.144)[1]
       console.log('Flight to splash',impact)
       assert.ok(impact>2.08&&impact<2.58)
    }
    if(w!==6)await touch('End',[])
    await tap('#pause');await tap('#secondary')
  }
  assert.deepEqual(errs,[])
  console.log('PASS mobile 7+8+9, release, ride, draft and reflect plus acoustic triggers')
 }catch(e){await screen(String(step)+'-error');console.log(step,await p.innerText('body').then(s=>s.slice(-380)),await p.evaluate(()=>noteLog),errs);throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
