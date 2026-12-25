const {webkit}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const b=await webkit.launch({headless:true})
try{
 const p=await b.newPage({viewport:{width:414,height:896},hasTouch:true,isMobile:true,deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')console.log('ERR',e.text().slice(0,240))})
 const tap=k=>p.locator(k).tap({timeout:20000})
 await p.goto(process.argv[2],{waitUntil:'domcontentloaded',timeout:40000})
 console.log('WebKit',await p.evaluate(()=>[navigator.userAgent,!!window.AudioContext,!!window.webkitAudioContext]))
 await p.waitForSelector('body[data-mode=menu]',{timeout:45000})
 await tap('#beyond')
 for(const w of [6,7,8]){
    await tap('[data-realm="'+w+'"]')
    await tap('#depart')
    await p.waitForSelector('body[data-mode=play]',{timeout:46000})
    await p.waitForTimeout(615)
    await p.screenshot({path:'qa/webkit-'+w+'.jpg',quality:95})
    console.log('stage',w,await p.innerText('#sector'),await p.innerText('#fire'),await p.locator('#c').evaluate(c=>[c.width,c.height,c.getContext('webgl2').isContextLost()]))
    await tap('#pause');await tap('#secondary')
 }
 assert.deepEqual(errors,[])
 console.log('PASS WebKit touch 7/8/9')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
