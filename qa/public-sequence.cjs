// Public desktop and touch acceptance runs. Use only the instructions and HUD that a
// player can see. No QA state, injecting moves or skipping simulation time.
const {chromium}=require('playwright'),check=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,...process.env.HELIO_PROXY?{proxy:{server:process.env.HELIO_PROXY}}:{},args:['--enable-gpu','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
 const mobile=process.argv.includes('--phone')||!!process.env.MOBILE
 const p=await b.newPage(mobile?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}:{viewport:{width:1600,height:900}})
 const driver=mobile?await p.context().newCDPSession(p):null
 const touch=(type,touchPoints)=>driver.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 const center=async(id,n)=>p.locator(id).evaluate((el,i)=>{const q=el.getBoundingClientRect();return {x:q.x+q.width/2,y:q.y+q.height/2,id:i}},n)
 const tap=id=>p.locator(id)[mobile?'tap':'click']()

 const errors=[],held=new Set()
 const press=async(k,v)=>{
   if(v&&!held.has(k)){await p.keyboard.down(k);held.add(k)}
   else if(!v&&held.has(k)){await p.keyboard.up(k);held.delete(k)}
 }
 const shot=key=>p.screenshot({path:'qa/'+(process.env.PREFIX||'test')+(mobile?'-phone-':'-pc-')+key+'.jpg',quality:96})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'&&/webgl|shader|TypeError|undefined/i.test(m.text()))errors.push(m.text().slice(0,220))})
 try{
  const url=mobile?process.argv[2]:new URL('pc.html',process.argv[2]).href
  await p.goto(url,{timeout:95000,waitUntil:'domcontentloaded'})
  await p.waitForSelector('body[data-mode=menu] #beyond',{timeout:90000})
  check.equal(await p.evaluate(()=>window.qa),undefined)
  await tap('#menu [data-ship="6"]')
  await p.waitForTimeout(1090);await shot('gold')
  await tap('#beyond')
  await tap('[data-realm="9"]')
  await p.waitForSelector('[data-realm="9"].active')
  await p.waitForFunction(()=>document.querySelector('#skyStatus').hidden,null,{timeout:100000})
  await p.waitForTimeout(830);await shot('select')
  await tap('#depart')
  await p.waitForSelector('body[data-mode=play]',{timeout:100000})
  let pad,gun,thrust,lastTouch=''
  if(mobile){
    pad=await center('#pad',2);gun=await center('#fire',1);thrust=await center('#thruster',4)
  }else{
    check.deepEqual(await p.locator('#c').evaluate(c=>[c.width,c.height]),[3840,2160])
    await p.mouse.move(710,531)
  }
  const start=Date.now(),worlds=[],phases=[],images=new Set()
  let prev='',lastCast=0,lastFire=false,top=0
  while(Date.now()-start<396000){
    const [mode,world,phase,cue,hp,shield,score,speed,armed,loading]=await p.evaluate(()=>{
      const q=id=>document.querySelector(id)
      return [document.body.dataset.mode,parseInt(q('#sector').innerText),q('#percent').innerText,q('#task').innerText,q('#threat b').innerText,
           q('#life').querySelectorAll(':scope > :not(.gone)').length,q('#gates').innerText,+q('#speed').innerText,q('#nova').classList.contains('armed'),!q('#skyStatus').hidden]
    })
    if(mode==='lost'){await shot('lost');throw Error('lost '+prev)}
    if(mode==='outro'||mode==='win')break
    if(loading){await p.waitForTimeout(150);continue}
    if(world===13)break
    if(worlds.at(-1)!==world)worlds.push(world)
    if(phases.at(-1)!==phase)phases.push(phase)
    const text=cue.replace(/[0-9.]+ s/g,'')
    if(text!==prev){
       console.log(((Date.now()-start)*.001).toFixed(1),world,phase,text,hp,shield,score)
       prev=text
    }
    top=Math.max(top,speed)
    const a=/[↖↙←]/.test(cue),d=/[↗↘→]/.test(cue),w=/[↑↗↖]/.test(cue),s=/[↓↙↘]/.test(cue)
    const cast=armed&&phase!=='夺羽破茧'&&Date.now()>lastCast+1200
    const boost=/追击|逼近/.test(cue)||cue.includes('反击')&&!cue.includes('潮')
    const shoot=phase!=='夺羽破茧'&&!/已击破|日轮重现/.test(cue)
    if(mobile){
       const list=[{...pad,x:pad.x+39*(d-a),y:pad.y+39*(s-w)}]
       if(shoot)list.push(gun)
       if(boost)list.push(thrust)
       const key=list.map(t=>t.id).join('-')
       if(cast){
          lastCast=Date.now();if(lastTouch)await touch('End',[])
          await tap('#nova');lastTouch=''
       }
       if(lastTouch!==key){
          if(lastTouch)await touch('End',[])
          await touch('Start',[pad])
          for(let n=2;n<=list.length;n++)await touch('Start',list.slice(0,n))
          lastTouch=key
       }
       await touch('Move',list)
    }else{
       await press('a',a);await press('d',d);await press('Space',w);await press('s',s)
       if(shoot!==lastFire){if(shoot)await p.mouse.down();else await p.mouse.up();lastFire=shoot}
       await press('Shift',boost)
       if(cast){await p.keyboard.press('q');lastCast=Date.now()}
    }
    let key=cue.includes('反击')?world+'-counter':cue.includes('反射')?'blue':cue.includes('金羽')?'gold-feather':cue.includes('凤凰')?'rebirth':cue.includes('已击破')?world+'-down':cue.includes('开火')?'aim-'+world:null
    if(key&&!images.has(key)){images.add(key);await shot(key)}
    await p.waitForTimeout(47)
  }
  if(mobile)await touch('End',[])
  else{if(lastFire)await p.mouse.up();for(const k of held)await p.keyboard.up(k)}
  await p.waitForSelector('body[data-mode=play] #sector',{timeout:20000})
  check.match(await p.locator('#sector').innerText(),/月汐森海/)
  await shot('sylvan')
  console.log('transition after the phoenix',top,'km/h',worlds,phases)
  check.deepEqual(worlds,[10,11,12]);check.deepEqual(errors,[])
  check.deepEqual(phases,['折断双钳','击破心甲','追随潮泡','深水回流','击落火羽','夺羽破茧','焚天归来'])
  check(top>700,'missed S99 ability')
  const total=await p.evaluate(()=>[9,10,11].reduce((sum,i)=>sum+Number(localStorage.getItem('helio-vista-medal_'+i)).toString(2).replaceAll('0','').length,0))
  check(total>=3&&total<=9)
  await p.reload({waitUntil:'domcontentloaded',timeout:98000})
  await p.waitForSelector('body[data-mode=menu] #beyond',{timeout:90000})
  check.equal(await p.locator('#fleet [data-ship="6"]').getAttribute('aria-pressed'),'true')
  await tap('#beyond')
  const stored=await p.locator('[data-realm]').evaluateAll(items=>items.slice(9,12).map(el=>Number(el.getAttribute('aria-label').match(/(\d+) 星/)[1])))
  check.equal(stored.reduce((s,n)=>s+n,0),total)
  check.deepEqual(errors,[])
  console.log('PASS saved aircraft and stars on reload',stored)
  console.log('PASS all three, visible hints only',mobile?'multitouch pad, fire, nova and thrust':'left mouse, Space/WASD, Q and Shift')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
