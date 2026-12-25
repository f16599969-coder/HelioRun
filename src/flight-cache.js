// Only versioned public game assets participate. A response stays at one
// stable URL, with its build hash in the metadata, even after an art update.
// Private browsing, quota errors, blocked storage and an unresponsive disk
// all fall back to the normal transfer without delaying the retry path.
let opening
function store(){
 return opening??=caches.open('helio-flight-v1')
}
function manifest(url){
 const file=url.slice(url.lastIndexOf('/')+1)
 return globalThis.__flightAssets?.[file]
}
export async function cached(url){
 const tag=manifest(url)
 if(!tag||!globalThis.isSecureContext)return
 let timer
 try{
   return await Promise.race([
     store().then(cache=>cache.match(url)).then(async res=>{
       if(res?.headers.get('X-Helio-Version')!==tag[0])return
       const blob=await res.blob()
       if(blob.size===tag[1])return blob
     }),
     new Promise(done=>{timer=setTimeout(done,400)})
   ])
 }catch{}finally{clearTimeout(timer)}
}
export async function remember(url,blob){
 const tag=manifest(url)
 if(!tag||!globalThis.isSecureContext||blob.size!==tag[1])return
 try{
   const cache=await store()
   await cache.put(url,new Response(blob,{headers:{'Content-Type':blob.type,'X-Helio-Version':tag[0]}}))
 }catch{}
}

const attemptLimit=[6500,13500,29000]
// A slow mobile connection can still be making good progress. Restart the
// watchdog on data, and retry only a stalled transfer or a network error.
function transfer(url,n,initial=false){
 return new Promise((resolve,reject)=>{
   const r=new XMLHttpRequest()
   const backup=initial&&n===1&&window.__flightMirrors?.[url]
   r.open('GET',backup||url+(n?'?retry='+n:''),true)
   const limit=initial?[5600,10800,23000][n]:attemptLimit[n]
   r.responseType='blob'
   let watchdog
   const arm=()=>{clearTimeout(watchdog);watchdog=setTimeout(()=>r.abort(),limit)}
   const fail=()=>{clearTimeout(watchdog);reject(Error('Asset unavailable'))}
   r.onprogress=arm
   r.onabort=r.onerror=fail
   r.onload=()=>{
      clearTimeout(watchdog)
      if(r.status!==200||!r.response)return fail()
      resolve(r.response)
   }
   r.send()
   arm()
 })
}
export async function readAsset(url,n,launch,decode){
 if(!n){
   const blob=await cached(url)
   if(blob)try{return await decode(blob)}catch{}
 }
 const blob=await transfer(url,n,launch)
 const value=await decode(blob)
 remember(url,blob)
 return value
}
// Retain the compressed source for large textures. createImageBitmap(blob)
// can decode it off the main thread, unlike a conversion from a DOM image.
const sources=new WeakMap()
export function sourceFile(image){return sources.get(image)}
async function decodeImage(input){
 const direct=typeof input==='string'
 const source=direct?input:URL.createObjectURL(input)
 try{
    const image=await new Promise((done,fail)=>{
       const img=new Image()
       img.decoding='async'
       img.onload=()=>done(img)
       img.onerror=()=>fail(Error('Image unavailable'))
       img.src=source
    })
    // onload can precede the actual decode in Chromium. Don't leave it to
    // the first texImage2D in the flight through the portal.
    if(image.decode)await image.decode()
    if(!direct&&image.width*image.height>1800000)sources.set(image,input)
    return image
 }finally{
    if(!direct)URL.revokeObjectURL(source)
 }
}
export function imageFile(url,attempt=0,launch=false){
 return url.startsWith('data:')?decodeImage(url):readAsset(url,attempt,launch,decodeImage)
}

// Start exactly the seven required surfaces in the document head, before
// parsing the larger game bundle. The renderer consumes these same promises.
export function preflight(urls){
 const jobs=globalThis.__firstFrame=new Map()
 for(const url of urls){
   const job=imageFile(url,0,true)
   job.catch(()=>{}) // launchTexture owns the retry and mirror policy.
   jobs.set(url,job)
 }
}
export function firstFrame(url,attempt){
 const first=globalThis.__firstFrame
 if(!attempt&&first?.has(url)){
   const job=first.get(url)
   first.delete(url)
   return job
 }
 return imageFile(url,attempt,true)
}
