const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
 try{
 const mobile=!!process.env.MOBILE
 const page=await browser.newPage({viewport:{width:+process.env.W|| (mobile?414:1536),height:+process.env.H||(mobile?896:864)},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile})
 page.on('pageerror',e=>console.log('ERROR',e))
 page.on('console',m=>{if(['log','error','warning'].includes(m.type()))console.log(m.text().slice(0,2400))})
 if(process.env.SHADERS)await page.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype,link=gl.linkProgram
   window.gpuErrors=[]
   gl.linkProgram=function(program){
      link.call(this,program)
      if(!this.getProgramParameter(program,this.LINK_STATUS)){
         const report=[this.getProgramInfoLog(program),...this.getAttachedShaders(program).map(s=>this.getShaderInfoLog(s))]
         window.gpuErrors.push(report);console.error(...report)
      }
   }
 })
 if(process.env.STILL)await page.addInitScript(()=>{window.requestAnimationFrame=()=>0})
 await page.goto(pathToFileURL(path.resolve(process.env.VIEW||'逐日.html')).href+(process.env.HULL?'?ship='+Number(process.env.HULL):'')+'#qa')
 await page.waitForFunction(()=>window.ok,null,{polling:100,timeout:24000})
 const ev=fn=>page.evaluate(fn), shot=async(name)=>{await page.waitForTimeout(120);await page.screenshot({path:'qa/'+name+'.jpg',quality:94,timeout:15000})}
 console.log('loaded',await ev(()=>{const gl=document.querySelector('#c').getContext('webgl2');return [performance.now(),gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]}))
 if(process.argv[2])await eval('(async()=>{'+require('fs').readFileSync(process.argv[2],'utf8')+'})()')
 else{await page.waitForTimeout(1100);await shot('title');await ev(()=>qa.show(318,8,8));await shot('race');await ev(()=>qa.show(1720,-8,8));await shot('night')}
 if(process.env.SHADERS)require('node:assert/strict').deepEqual(await ev(()=>window.gpuErrors),[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
