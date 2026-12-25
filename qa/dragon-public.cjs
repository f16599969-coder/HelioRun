// Public desktop and touch acceptance runs. Use only the instructions and HUD that a
// player can see. No QA state, injecting moves or skipping simulation time.
const {chromium}=require('playwright'),check=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,...process.env.HELIO_PROXY?{proxy:{server:process.env.HELIO_PROXY}}:{},args:['--enable-gpu','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
 const mobile=process.argv.includes('--phone')
 const p=await b.newPage(mobile?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}:{viewport:{width:1600,height:900}})
 const driver=mobile?await p.context().newCDPSession(p):null
 const touch=(type,touchPoints)=>driver.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 const center=async(id,n)=>p.locator(id).evaluate((el,i)=>{const q=el.getBoundingClientRect();return {x:q.x+q.width/2,y:q.y+q.height/2,id:i}},n)
 const tap=id=>p.locator(id)[mobile?'tap':'click']()
 let pad,gun
 const engage=async()=>{
    await touch('Start',[gun])
    await touch('Start',[gun,pad])
 }
 const pulse=async id=>{
    await touch('End',[])
    const key=await center(id,3)
    await touch('Start',[key]);await p.waitForTimeout(76);await touch('End',[])
    await engage()
 }
 const errors=[],held=new Set()
 const press=async(k,v)=>{
   if(v&&!held.has(k)){await p.keyboard.down(k);held.add(k)}
   else if(!v&&held.has(k)){await p.keyboard.up(k);held.delete(k)}
 }
 const shot=key=>p.screenshot({path:'qa/player-'+(mobile?'mobile-':'')+key+'.jpg',quality:96})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'&&/webgl|shader|TypeError|undefined/i.test(m.text()))errors.push(m.text().slice(0,220))})
 try{
  await p.goto(process.argv[2],{timeout:95000,waitUntil:'domcontentloaded'})
  await p.waitForSelector('body[data-mode=menu] #drake',{timeout:90000})
  check.equal(await p.evaluate(()=>window.qa),undefined)
  await tap('#menu [data-ship="'+(mobile?'3':'1')+'"]')
  await tap('#drake')
  await p.waitForSelector('body[data-mode=play]',{timeout:100000})
  if(mobile){
    pad=await center('#pad',2);gun=await center('#fire',1)
    await engage()
  }else{
    check.deepEqual(await p.locator('#c').evaluate(c=>[c.width,c.height]),[3840,2160])
    await p.mouse.move(615,622);await p.mouse.down({button:'left'})
  }
  const start=Date.now(),forms=[],images=new Set()
  let prev='',boost=false,lastCast=0
  while(Date.now()-start<240000){
    const [mode,form,cue,hp,shield,score,weapon,armed]=await p.evaluate(()=>{
      const q=id=>document.querySelector(id)
      return [document.body.dataset.mode,document.body.dataset.dragon,q('#task').innerText,q('#threat b').innerText,
           q('#life').querySelectorAll(':scope > :not(.gone)').length,q('#gates').innerText,q('#novaCaption').innerText,q('#nova').classList.contains('armed')]
    })
    if(mode==='lost')throw Error('lost '+prev)
    if(mode==='outro'||mode==='win')break
    if(forms.at(-1)!==form)forms.push(form)
    const text=cue.replace(/[0-9.]+ s/g,'')
    if(text!==prev){
       console.log(((Date.now()-start)*.001).toFixed(1),form,text,hp,shield,score)
       prev=text
    }
    const a=/[↖↙←]/.test(cue),d=/[↗↘→]/.test(cue),w=/[↑↗↖]/.test(cue),s=/[↓↙↘]/.test(cue)
    if(mobile){
       await touch('Move',[gun,{...pad,x:pad.x+39*(d-a),y:pad.y+39*(s-w)}])
    }else{
       await press('a',a);await press('d',d);await press('Space',w);await press('s',s)
    }
    const counter=cue.includes(mobile?'点按 加速':'点按 Shift')
    if(counter&&!boost){
       if(mobile)await pulse('#thruster')
       else await p.keyboard.press('Shift',{delay:69})
       boost=true
    }
    if(!counter)boost=false
    if(armed&&!cue.includes('已保存')&&Date.now()>lastCast+800){
      if(mobile)await pulse('#nova')
      else await p.keyboard.press('q')
      lastCast=Date.now()
    }
    const key=cue.includes('就绪　保持')?'shield':cue.includes('锁定')&&form==='1'?'wings':cue.includes('天枪')&&cue.includes('4 /')?'lance':cue.includes('破碎')?'fall':null
    if(key&&!images.has(key)){images.add(key);await shot(key)}
    await p.waitForTimeout(55)
  }
  if(mobile)await touch('End',[])
  else await p.mouse.up()
  await p.waitForSelector('body[data-mode=win]',{timeout:20000})
  await shot('score')
  console.log('report',await p.locator('#report').innerText())
  check.deepEqual(forms,['0','1','2']);check.deepEqual(errors,[])
  check.match(await p.locator('#honors').innerText(),/3\s*\/\s*3/)
  console.log('PASS fresh public session, visible hints only',mobile?'multitouch pad, fire, nova and thrust':'left mouse, Space/WASD, Q and Shift')
 }catch(e){await shot('failed');console.log('failure',await p.innerText('body').then(s=>s.slice(-375)),errors);throw e}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
