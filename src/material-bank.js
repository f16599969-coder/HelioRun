import * as T from 'three'
import {readAsset,imageFile,firstFrame} from './flight-cache.js'
// Keep color and linear data in their native color space. The game waits only
// on the world being entered, and starts fetching the next one before the gate.
const sets=new Map()
const loader=new T.TextureLoader()
export const available=state=>state.loaded||!!state.preview
// A slow external image service must never hold the first crossing hostage.
// Both surfaces keep their texture identity for the shaders. The originals
// continue to load in parallel and the reserve can never overwrite them.
export async function fillTexture(tex,url,n){
 const state=tex.userData
 function apply(image,preview){
   if(tex.image&&(tex.image.width!==image.width||tex.image.height!==image.height))tex.dispose()
   tex.image=image;tex.needsUpdate=true
   state.preview=preview
 }
 async function backup(){
   if(state.full||state.backupStarted)return
   const reserve=globalThis.__flightReserve?.[url.slice(url.lastIndexOf('/')+1)]
   if(!reserve)return
   state.backupStarted=true
   try{
     const image=await imageFile(reserve)
     if(!state.full)apply(image,true)
   }catch{}
 }
 if(!n&&!url.startsWith('data:'))state.backupTimer=setTimeout(backup,3200)
 let image
 try{image=await imageFile(url,n)}
 catch(error){backup();throw error}
 clearTimeout(state.backupTimer)
 state.full=true
 apply(image,false)
}
// Only the first panorama, cockpit surfaces and cliffs block launch. A
// transient CDN failure should not force the player to refresh the game.
export async function launchTexture(src){
 if(src.startsWith('data:'))return loader.loadAsync(src)
 for(let attempt=0;attempt<3;attempt++){
    try{
      const t=new T.Texture(await firstFrame(src,attempt));t.needsUpdate=true;return t
    }catch(e){
      if(attempt===2)throw e
      await new Promise(ok=>setTimeout(ok,430*(attempt+1)))
    }
 }
}
function register(w,load,tex){
 const group=sets.get(w)||[]
 sets.set(w,group)
 const entry={tex,loaded:false,failed:false,pending:null,attempts:0}
 group.push(entry)
 entry.fetch=()=>{
   if(entry.loaded||entry.failed||entry.pending)return entry.pending
   entry.pending=(async()=>{
      while(entry.attempts<3){
        try{
           await load(entry.attempts)
           entry.loaded=true
           return true
        }catch(e){
           entry.attempts++
           if(entry.attempts<3)await new Promise(done=>setTimeout(done,400*entry.attempts))
        }
      }
      entry.failed=true;return false
   })()
   return entry.pending
 }
}
export function skinData(w,geometry,binding,apply){
 if(!geometry.endsWith('.json'))return apply(geometry,binding)
 register(w,async(n)=>{
    const mesh=await readAsset(geometry,n,false,async blob=>{
       const data=JSON.parse(await blob.text())
       if(data.world!==w||data.version!==1||typeof data.geometry!=='string')throw Error('Unexpected mesh stream')
       return data
    })
    apply(mesh.geometry,mesh.binding)
 })
}
export function art(w,url,{repeat=false,flip=true,color=false,aniso=4}={}){
 const tex=new T.Texture()
 tex.flipY=flip
 if(color)tex.colorSpace=T.SRGBColorSpace
 if(repeat)tex.wrapT=tex.wrapS=T.RepeatWrapping
 tex.anisotropy=aniso
 register(w,n=>fillTexture(tex,url,n),tex)
 return tex
}
export function prepare(w,again=false){
 const group=sets.get(w)
 if(!group)return
 for(const o of group){
   if(again&&o.failed){o.failed=false;o.attempts=0;o.pending=null}
   if(!o.loaded&&!o.pending)o.fetch()
 }
}
function usable(o){return o.loaded||!!o.tex?.userData.preview}
export function stageReady(w,originals=false){
 return sets.get(w)?.every(originals?o=>o.loaded:usable)??true
}
export function surfaceTextures(w){
 return (sets.get(w)||[]).filter(o=>o.tex&&usable(o)).map(o=>o.tex)
}
let active=0
export function stageAssets(w){
 if(w!==active){
   // Retire the previous chapter as the prepared chapter becomes active.
   // Keep the original so repeated flights do not need another download.
   const prev=sets.get(active)
   if(prev)for(const o of prev)if(usable(o))o.tex?.dispose()
   active=w
 }
 const group=sets.get(w)
 if(!group)return null
 prepare(w)
 return {loaded:group.every(usable),failed:group.some(o=>o.failed&&!usable(o))}
}
export async function primeMaterials(){
 const ok=await Promise.all(Array.from(sets.values()).flatMap(group=>group.map(o=>o.fetch())))
 if(!ok.every(Boolean))throw Error('未能载入材质')
}
