// Optional mobile regression with Playwright WebKit. Inspect composited
// pixels as well as console errors after dynamic drawing-buffer resizes.
const {webkit,devices}=require('playwright'),check=require('node:assert/strict'),sharp=require('sharp')
;(async()=>{
 const b=await webkit.launch({headless:true})
 try{
    const p=await b.newPage({...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:2})
    const errors=[]
    p.on('pageerror',e=>{console.log('ERROR',e.message.slice(0,220));errors.push(e.message.slice(0,160))})
    p.on('console',m=>{if(m.type()==='error'){console.log('ERROR',m.text().slice(0,1400));errors.push(m.text().slice(0,100))}})
    const shot=async name=>{
       const image=await p.screenshot({path:'qa/webkit12-'+name+'.jpg',quality:96})
       const pix=await sharp(image).resize(120,260).removeAlpha().raw().toBuffer()
       let light=0,count=0
       for(let y=75;y<150;y++)for(let x=6;x<114;x++){
          const k=3*(y*120+x)
          light+=Math.max(pix[k],pix[k+1],pix[k+2])>48
          count++
       }
       console.log('Presented pixels',name,(100*light/count).toFixed(1)+'%')
       check.ok(light>.25*count,'Blank gameplay layer '+name)
    }
    await p.goto(process.argv[2],{waitUntil:'domcontentloaded',timeout:78000})
    console.log(await p.evaluate(()=>[navigator.userAgent,document.title]))
    await p.waitForSelector('body[data-mode=menu] #fleet',{timeout:64000})
    await p.selectOption('#quality','hd')
    await p.waitForTimeout(800)
    await shot('hd')
    await p.selectOption('#quality','auto')
    for(const i of [0,1,4,5,6]){await p.tap('#fleet [data-ship="'+i+'"]');await p.waitForTimeout(340)}
    await p.waitForTimeout(700)
    await shot('sun')
    await p.tap('#beyond')
    for(const i of [9,10,11]){
       await p.tap('[data-realm="'+i+'"]')
       await p.waitForTimeout(500)
       await p.waitForFunction(()=>document.querySelector('#skyStatus').hidden,null,{timeout:50000})
       await p.tap('#depart')
       await p.waitForSelector('body[data-mode=play]')
       await p.waitForTimeout(4800)
       console.log(i+1,await p.locator('#sector').innerText(),await p.locator('#c').evaluate(c=>[c.width,c.height]),await p.locator('#task').innerText())
       await shot('boss-'+i)
       if(i<11){await p.tap('#pause');await p.tap('#secondary');await p.tap('#back');await p.tap('#beyond')}
    }
    check.deepEqual(errors,[])
    console.log('PASS WebKit touch, swap, 10-12, no page or shader errors')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
