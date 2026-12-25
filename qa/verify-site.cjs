const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,...(process.env.HELIO_PROXY?{proxy:{server:process.env.HELIO_PROXY}}:{}),args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
 const base=process.argv[2],hosted=base.startsWith('https:')
 const dist=require('./sources.cjs').distribution(hosted||!!process.env.DISTRIBUTED)
 const {hosts,all,folder}=dist
 const substitutes=new Map()
 if(dist.hosted)for(const [src,copy] of Object.entries(require('./sources.cjs').standby)){
   const file=src.split('/').at(-1)
   substitutes.set(new URL(copy,base).href,{file,original:copy.split('/').at(-1)})
 }
 const files=new Set(all)
 for(const leaf of ['','pc.html']){
  const p=await b.newPage(),errors=[],requested=new Map()
  await p.addInitScript(()=>{
    const AC=window.AudioContext||window.webkitAudioContext
    const decode=AC.prototype.decodeAudioData
    window.decodedSounds=[]
    AC.prototype.decodeAudioData=function(...args){
       const result=decode.apply(this,args)
       result.then(b=>window.decodedSounds.push([b.numberOfChannels,b.duration]),()=>{})
       return result
    }
  })
  const early=new Set()
  function fileFor(q){
    const uri=q.url()
    const alt=substitutes.get(uri)
    if(alt&&files.has(alt.file))return alt.file
    const prefix=hosts.find(h=>uri.startsWith(h))||base
    if(!uri.startsWith(prefix))return
    const file=uri.slice(prefix.length).split('?')[0]||'index.html'
    if(prefix!==base&&dist.prefix(file)!==prefix)return
    if(files.has(file))return file
  }
  p.on('request',q=>{const file=fileFor(q); if(file)early.add(file)})
  // Capture the body as soon as the transfer finishes. Response headers
  // alone are insufficient when a stalled transfer is aborted and retried.
  p.on('requestfinished',async q=>{
    const file=fileFor(q)
    if(!file)return
    try{
      const res=await q.response()
      if(res?.status()!==200){console.log('Fetch issue',file,res?.status());return}
      const body=await res.body()
      if(body.length){
        const alt=substitutes.get(q.url())
        if(alt)console.log('Fallback verified against original source below',alt.original)
        requested.set(file,{body,path:alt?folder+'/'+alt.original:dist.sourceDir(file)+'/'+file})
      }
    }catch(e){console.log('Could not read',file,e.message.split('\n')[0])}
  })
  p.on('pageerror',e=>{errors.push(e.message);console.log('runtime',e.message.slice(0,170))})
  p.on('requestfailed',r=>console.log('request failed',r.url().split('/').at(-1).slice(0,60),r.failure()?.errorText))
  p.on('console',m=>{if(m.type()==='error')console.log('browser',m.text().slice(0,190))})
  const html=await p.goto(base+leaf,{waitUntil:'domcontentloaded',timeout:75000})
  assert.ok(html.ok())
  assert.equal(await p.locator('meta[name="helio-release"]').getAttribute('content'),'11.2')
  await p.waitForSelector('body[data-mode=menu] #start',{timeout:75000})
  assert.equal(await p.evaluate(()=>window.qa),undefined)
  console.log('Loaded',leaf||'index',await p.title())
  if(leaf===''){
    console.log('Start screen requests',[...early].join(' '))
    assert.ok(![...early].some(f=>f.endsWith('.json')||/^(moss|sylvan|meridian|umbra|vesper|pelagos|empyrean|titan|storm|mirage|long|medusa|sting|firebird|singularity|borealis|caldera|zenith|firn)\./.test(f)),'Unexpected download on boot')
    await p.locator('#beyond').click()
    for(const w of [12,13,14,9,10,11,1,2,3,4,5,6,7,8]){
        console.log('Opening chapter',w+1)
        await p.locator('[data-realm="'+w+'"]').click()
        await p.waitForTimeout(390)
        if(process.env.DIAG)console.log('CH',await p.evaluate(()=>[document.querySelector('#skyWait').innerText,document.querySelector('#skyStatus').hidden,document.querySelector('#tipline').innerText]))
        await p.waitForFunction(()=>document.getElementById('skyStatus').hidden||!document.getElementById('skyRetry').hidden,null,{timeout:84000})
        if(await p.locator('#skyRetry').isVisible()){
          console.log('Manual retry',w+1)
          await p.locator('#skyRetry').click()
          await p.waitForTimeout(780)
          await p.waitForFunction(()=>document.getElementById('skyStatus').hidden,null,{timeout:67000})
        }
        await p.waitForTimeout(210)
        await p.screenshot({path:'qa/'+(hosted?'public-':'link-')+'realm'+w+'.jpg',quality:91})
    }
  }
  if(leaf===''){
    await p.waitForFunction(()=>decodedSounds.some(([c,t])=>c===2&&t>45)&&decodedSounds.some(([c,t])=>c===1&&Math.abs(t-.555)<.08),null,{timeout:55000})
    const clips=await p.evaluate(()=>decodedSounds)
    console.log('Stereo atlas decoded',clips)
    assert.ok(clips.some(([channels,len])=>channels===2&&Math.abs(len-45.244)<.1))
  }
  const start=Date.now()
  const shouldFetch=[...files].filter(f=>f===(leaf||'index.html')||!f.endsWith('.html'))
  while(shouldFetch.some(f=>!requested.has(f))&&Date.now()-start<60000)await p.waitForTimeout(285)
  for(const file of shouldFetch){
    assert.ok(requested.has(file),'Missing '+file)
    const {body:dst,path}=requested.get(file)
    const src=fs.readFileSync(path)
    if(/\.(png|webp|jpg|json|mp3)$/.test(file))assert.ok(src.equals(dst),file)
    else{
      const data=src.toString(),parts=[...data.matchAll(/<(script|style)>(.+?)<\/\1>/gs)]
      assert.ok(parts.length>=3&&!data.includes('#qa')&&data.includes('noindex'))
      for(const part of parts)assert.ok(dst.includes(part[2]))
    }
    files.delete(file);console.log('Verified',file,dst.length)
  }
  assert.deepEqual(errors,[])
  await p.close()
 }
 assert.deepEqual([...files],[])
 console.log('PASS anonymous code and artwork')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
