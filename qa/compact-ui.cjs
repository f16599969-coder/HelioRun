const {chromium}=require('playwright'),check=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
 const failures=[]
 p.on('pageerror',e=>failures.push(e.message))
 p.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,240))})
 await p.goto(process.argv[2],{waitUntil:'domcontentloaded'})
 const tap=id=>p.locator(id).tap()
 const checkButtons=async(ids)=>{
    const boxes=await p.evaluate(ids=>ids.map(q=>{
      const el=document.querySelector(q),k=el.getBoundingClientRect()
      const accessible=el.contains(document.elementFromPoint(k.x+k.width*.5,k.y+k.height*.5))
      return [q,k.left,k.top,k.right,k.bottom,accessible]
    }),ids)
    const {width,height}=p.viewportSize()
    for(const [i,box] of boxes.entries()){
       const [q,x,y,r,d,accessible]=box
       check(x>=-.1&&y>=-.1&&r<=width+.1&&d<=height+.1&&r-x>12&&d-y>12,'outside '+JSON.stringify([width,height,box]))
       if(!['#pad','.dial.right'].includes(q))check(accessible,'inaccessible '+q)
       for(const item of boxes.slice(i+1)){
         const [n,X,Y,R,D]=item
         check(Math.min(R,r)-Math.max(x,X)<1||Math.min(d,D)-Math.max(Y,y)<1,'overlap '+q+' '+n+' '+JSON.stringify([width,height,box,item]))
       }
    }
 }
 const sizes=[[320,568],[360,640],[360,800],[390,844],[430,932],[768,1024],[667,375],[844,390],[896,414]]
 const resize=async([width,height])=>{await p.setViewportSize({width,height});await p.waitForTimeout(192)}
 const save=name=>p.screenshot({path:'qa/compact-'+name+'.jpg',quality:96})
 await p.waitForSelector('body[data-mode=menu]')
 await tap('#menu [data-ship="1"]')
 for(const size of sizes){
   await resize(size)
   await save('menu-'+size.join('x'))
   await checkButtons([...Array.from({length:7},(_,i)=>'#fleet [data-ship="'+i+'"]'),'#start','#free','#duel','#drake','#beyond','#openBay','#how'])
 }
 await resize(sizes[3]);await tap('#beyond')
 await p.waitForSelector('[data-realm="9"].active')
 await p.waitForTimeout(400)
 for(const size of sizes){
   await resize(size)
   await save('chart-'+size.join('x'))
   await checkButtons(['#depart','#back','#missionMode','#cruiseMode',...Array.from({length:12},(_,i)=>'[data-realm="'+i+'"]')])
 }
 await tap('#back')
 await tap('#how')
 await p.waitForTimeout(326)
 for(const size of sizes){
   await resize(size)
   await save('manual-'+size.join('x'))
   await checkButtons(['#primary'])
 }
 await tap('#primary')
 await resize(sizes[3]);await tap('#drake')
 await p.waitForSelector('body[data-mode=play]',{timeout:88000})
 for(const size of sizes){
   await resize(size)
   await save('action-'+size.join('x'))
   await checkButtons(['#pad','.dial.right','#fire','#thruster','#nova'])
   console.log('OK',size)
 }
 await tap('#nova')
 await p.waitForSelector('#nova.casting')
 check.deepEqual(failures,[])
 console.log('PASS 7 airframes, 12 levels, manual, mobile touch layout, direct dragon and nova')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
