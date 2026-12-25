import * as T from 'three'
import {launchTexture,fillTexture} from './material-bank.js'
// The first sky and the cliffs can be downloaded concurrently. Later chapters
// keep a stable Texture object so the portal and island shaders update too.
export async function panoramas(sources){
 const loader=new T.TextureLoader()
 function style(tex){
    tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.MirroredRepeatWrapping
    tex.userData.loaded=true
    return tex
 }
 if(sources[0].startsWith('data:'))return Promise.all(sources.map(src=>loader.loadAsync(src).then(style)))
 const first=style(await launchTexture(sources[0]))
 const skies=sources.map((src,w)=>{
    if(!w)return first
    const tex=style(new T.Texture(first.image))
    tex.userData.loaded=false
    tex.needsUpdate=true
    const state=tex.userData
    let n=0
    function fetchSky(){
       if(state.fetching||state.loaded||state.failed)return
       state.fetching=true
       fillTexture(tex,src,n).then(()=>{
          state.loaded=true;state.fetching=false
       },()=>{
          if(++n<3)setTimeout(()=>{state.fetching=false;fetchSky()},420*n)
          else{state.fetching=false;state.failed=true}
       })
    }
    state.prepare=fetchSky
    state.retry=()=>{n=0;state.failed=false;fetchSky()}
    return tex
 })
 return skies
}
