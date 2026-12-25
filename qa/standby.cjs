// In a local replica of the distributed release fail every primary startup
// asset, leaving the backup host and the two original PNG files reachable.
const {chromium}=require('playwright'),check=require('node:assert/strict'),fs=require('node:fs')
const {standby,distribution}=require('./sources.cjs')
;(async()=>{
 const url=new URL(process.argv[2])
 check.equal(url.hostname,'127.0.0.1')
 const primary=new Set(Object.keys(standby).map(k=>new URL(k,url).href))
 const copies=new Set(Object.values(standby).map(k=>new URL(k,url).href))
 const b=await chromium.launch({channel:'msedge',headless:true,...(process.env.HELIO_PROXY?{proxy:{server:process.env.HELIO_PROXY}}:{}),args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
  const page=await b.newPage(),errors=[],attempted=new Set(),passed=new Set(),dist=distribution(true)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('requestfinished',async r=>{
     if(!copies.has(r.url()))return
     try{
        const body=await (await r.response()).body(),name=new URL(r.url()).pathname.slice(1)
        check.ok(body.equals(fs.readFileSync(dist.folder+'/'+name)),name)
        passed.add(r.url())
     }catch(e){errors.push(e.message)}
  })
  await page.route('**/*',r=>{
     const src=r.request().url()
     if(primary.has(src)){
        attempted.add(src)
        if(src.endsWith('cliffs.webp'))return
        return r.abort('connectionfailed')
     }
     return r.continue()
  })
  const start=Date.now()
  await page.goto(url.href,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('body[data-mode=menu] #start',{timeout:45000})
  console.log('Time to menu with interrupted primary requests',Date.now()-start)
  for(const n of [0,1,0,1,6])await page.locator('#fleet [data-ship="'+n+'"]').click()
  await page.waitForTimeout(1380)
  await page.screenshot({path:'qa/backup-s99.jpg',quality:94})
  check.deepEqual(errors,[])
  check.deepEqual(attempted,primary)
  check.deepEqual(passed,copies)
  console.log('PASS simultaneous failures, stalled image, verified original art and all 7 backups')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
