// node qa/dual.cjs [desktop|portrait|landscape|all]   (also accepts pc, mobile, wide)
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const screens={desktop:[1536,864],portrait:[360,800],landscape:[812,375]}
const craft=['游隼','星鸾','烛龙','玉衡','惊蛰','玄武','金乌']
const url=pathToFileURL(path.resolve(process.env.VIEW||path.join(__dirname,'..','逐日.html'))).href+'#qa'

async function check(browser,name){
 const [width,height]=screens[name],touch=name!=='desktop'
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch})
 const page=await context.newPage(),errors=[]
 page.setDefaultTimeout(7000)
 page.on('pageerror',error=>{errors.push(error.message);console.error(name,error)})
 page.on('console',msg=>{
   if(msg.type()==='error')errors.push(msg.text().slice(0,2000))
   if(['log','warning','error'].includes(msg.type()))console.log(name,msg.type(),msg.text().slice(0,500))
 })
 const pick=n=>'#menu [data-ship="'+n+'"]'
 const use=selector=>page.locator(selector)[touch?'tap':'click']()
 const ready=async()=>{
   await page.waitForFunction(()=>window.ok&&window.qa&&qa.state.mode==='menu',null,{timeout:30000})
   await page.waitForTimeout(820)
   assert.deepEqual(await page.evaluate(()=>[innerWidth,innerHeight]),[width,height])
 }
 const visible=async selectors=>{
   const defects=await page.evaluate(list=>list.flatMap(q=>{
     const el=document.querySelector(q)
     if(!el)return [q+' missing']
     const b=el.getBoundingClientRect()
     const top=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
     if(!b.width||!b.height||b.left<-.5||b.top<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5||
        !el.contains(top)||el.disabled||getComputedStyle(el).visibility==='hidden'){
       return [{selector:q,rect:b.toJSON(),hit:top?.id||top?.tagName}]
     }
     return []
   }),selectors)
   assert.deepEqual(defects,[],name+' blocked controls '+JSON.stringify(defects))
 }
 async function expect(n,mode){
   const state=await page.evaluate(()=>{
     const {ship,mode,world,free,shield,core}=qa.state
     return {ship,mode,world,free,shield,core,body:document.body.dataset.ship}
   })
   assert.equal(state.mode,mode,name+' mode')
   assert.equal(state.ship,n,name+' qa.state.ship in '+mode)
   assert.equal(state.body,String(n),name+' body in '+mode)
   if(mode==='menu'){
     for(const i of [0,1,2,3,4,5,6])assert.equal(await page.locator(pick(i)).getAttribute('aria-pressed'),String(i===n))
     await visible([pick(0),pick(1),pick(2),pick(3),pick(4),pick(5),pick(6),'#beyond','#duel','#drake','#start','#free','#openBay','#how','#quality','#audio'])
   }
   if(mode==='hangar'){
     assert.match(await page.locator('#bay .bayHead h2').innerText(),new RegExp(craft[n]))
     await visible(['#swapBay','#detailBay','#thrustDemo','#magnify','#rotate','#lightScene','#closeBay'])
   }
   return state
 }
 async function shot(label,delay=240){
   await page.waitForTimeout(delay)
   await page.screenshot({path:path.join(__dirname,'dual-'+name+'-'+label+'.jpg'),quality:95,timeout:18000})
 }
 const sim=n=>page.evaluate(count=>qa.sim(count),n)
 async function home(n,free=false){
   await use('#pause')
   await expect(n,'paused')
   await use('#secondary')
   if(free)await use('#back')
   await expect(n,'menu')
 }
 try{
   await page.goto(url,{timeout:35000})
   await ready()
   await expect(2,'menu')
   await shot('new')
   await use(pick(0))
   await expect(0,'menu')
   await shot('classic',620)
   await page.reload({timeout:35000})
   await ready()
   await expect(0,'menu')
   await use('#openBay')
   await expect(0,'hangar')
   await shot('bay0')
   await use('#swapBay')
   await expect(1,'hangar')
   await shot('bay1',610)
   await use('#thrustDemo')
   await shot('max',650)
   await use('#closeBay')
   await expect(1,'menu')
   await page.reload({timeout:35000})
   await ready()
   await expect(1,'menu')
   console.log('PASS',name,'default, picker, hangar and persistent choice')
   for(const n of [0,1,2,3,4,5,6]){
     await use(pick(n))
     await expect(n,'menu')
     await use('#start')
     await sim(178)
     const challenge=await expect(n,'play')
     assert.equal(challenge.world,0)
     assert.equal(challenge.free,false)
     await visible(touch?['#pause','#fire','#thruster','#nova']:['#pause','#nova'])
     await shot('race'+n)
     // Keep the actual run object. Cross the first hazard with one shield left.
     await page.evaluate(()=>{qa.place({s:343,x:-7,y:6,shield:1,impact:0,vx:0,vy:0});qa.sim(48)})
     await expect(n,'lost')
     await use('#primary')
     await sim(165)
     assert.equal((await expect(n,'play')).shield,4)
     await home(n)

     await use('#free')
     await use('[data-realm="2"]')
     await expect(n,'tour')
     await use('#depart')
     await sim(177)
     const cruise=await expect(n,'play')
     assert.equal(cruise.free,true)
     assert.equal(cruise.world,2)
     await shot('cruise'+n)
     await home(n,true)

     await use('#duel')
     await sim(300)
     const boss=await expect(n,'play')
     assert.equal(boss.world,5)
     assert.equal(boss.free,false)
     assert.ok(boss.core>0)
     await shot('boss'+n)
     await page.evaluate(()=>{qa.place({shield:1});qa.sim(520)})
     await expect(n,'lost')
     await use('#primary')
     await sim(165)
     const retry=await expect(n,'play')
     assert.equal(retry.world,5)
     assert.equal(retry.shield,4)
     assert.equal(retry.core,boss.core)
     await home(n)
     await use('#drake')
     await sim(154)
     const final=await expect(n,'play')
     assert.equal(final.world,8)
     assert.equal(final.free,false)
     assert.equal(final.core,2016)
     await shot('dragon'+n)
     await home(n,true)
     const chapter=9+n%3
     await use('#beyond')
     await use('[data-realm="'+chapter+'"]')
     await expect(n,'tour')
     await use('#depart')
     await sim(203)
     const sentinel=await expect(n,'play')
     assert.equal(sentinel.world,chapter)
     assert.equal(sentinel.free,false)
     assert.equal(sentinel.core,[272,368,2240][chapter-9])
     await shot('mini'+n)
     await page.evaluate(()=>{qa.place({shield:1});qa.sim(540)})
     await expect(n,'lost')
     await use('#primary')
     await sim(166)
     const again=await expect(n,'play')
     assert.equal(again.shield,4)
     assert.equal(again.core,sentinel.core)
     await home(n,true)
     console.log('PASS',name,craft[n],'challenge, collision, retry, free flight, bosses and phase retry')
   }
   assert.deepEqual(errors,[])
   console.log('PASS',name,width,height,'no JS or shader errors')
 }catch(error){
   await shot('failure',0).catch(()=>{})
   throw error
 }finally{await context.close()}
}
;(async()=>{
 const arg=process.argv[2]||'all'
 const selected=({pc:'desktop',mobile:'portrait',wide:'landscape'})[arg]||arg
 const names=selected==='all'?Object.keys(screens):[selected]
 assert.ok(names.every(n=>Object.hasOwn(screens,n)),'Use desktop, portrait, landscape or all.')
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
 try{for(const name of names)await check(browser,name)}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
