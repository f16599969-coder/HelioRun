import {riftView} from './rift-view.js'
import * as T from 'three'
import {noiseMap} from './noise.js'
import {createRidges} from './ridge.js'
import {water,makeSky} from './sea.js'
import {film} from './film.js'
import {airframe} from './fleet.js'
import {launchTexture} from './material-bank.js'
import wearURL from '../assets/alloy.jpg'
import patinaURL from '../assets/patina.jpg'
import stoneURL from '../assets/nacre.jpg'
import brushURL from '../assets/brush.jpg'
import scuffURL from '../assets/scuff.jpg'

export async function createView(canvas,preset='auto',ship=1){
 const scene=new T.Scene()
 const cam=new T.PerspectiveCamera(57,innerWidth/innerHeight,.15,2500)
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false})
 const high=!matchMedia('(pointer:coarse)').matches
 const hdr=!!renderer.extensions.has('EXT_color_buffer_float')
 const post=film(renderer,hdr,high),map=noiseMap()
 const panels={},surfaces=Promise.all(Object.entries({alloy:wearURL,patina:patinaURL,stone:stoneURL,brush:brushURL,scuff:scuffURL}).map(async([name,url])=>{
   panels[name]=await launchTexture(url)
 }))
 const [{update:updateSky,skies,reflection},ridges]=await Promise.all([makeSky(scene,map),createRidges(scene,map,high),surfaces])
 const surface=water(scene,map,hdr),cage=riftView(scene,map)
 for(const tex of Object.values(panels)){
   tex.wrapT=tex.wrapS=T.RepeatWrapping
   tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 }
 scene.userData.panels=panels
 const craft=airframe(ship,panels)
 scene.add(craft.root)
 scene.fog=new T.FogExp2(0xe7b396,.0038)
 cam.position.set(0,2,10)
 updateSky(0,0,0,{world:0,s:0,ship,boost:0,max:0,warp:0,impact:0,flash:0,gun:0},craft.root)
 await craft.prime(renderer,scene,cam)
 let quality=1
 const gl=renderer.getContext()
 const hardware=Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
 // The Windows WebKit compositor can drop a WebGL layer on the first
 // drawing-buffer resize. Its framebuffer is still correct. On that port
 // alone, present those pixels on a 2D layer after a resize. Keep all input
 // on the original canvas and leave normal WebGL presentation zero-copy.
 const winWebKit=navigator.vendor==='Apple Computer, Inc.'&&/^Win/.test(navigator.platform)
 let presenter=null
 function size(q=quality,mode=preset){
   preset=mode;quality=q
   const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),long=Math.max(w,h),area=w*h
   const locked={uhd:3840,qhd:2560,hd:1920}[mode]
   const automatic=Math.min(Math.max(high?1.15:1.48,devicePixelRatio),high?2:1.8,Math.sqrt((high?8294400:2073600)/area))*q
   const pr=Math.min(hardware/long,locked?Math.min(locked/long,Math.sqrt(locked*locked*9/16/area)):automatic)
   const W=Math.max(1,Math.round(w*pr)),H=Math.max(1,Math.round(h*pr))
   if(W!==canvas.width||H!==canvas.height||!canvas.dataset.render){
    if(winWebKit&&canvas.dataset.render){
       if(!presenter){
          const output=document.createElement('canvas')
          output.setAttribute('aria-hidden','true')
          output.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none'
          presenter=output.getContext('2d',{alpha:false})
          if(presenter)canvas.after(output)
       }
       if(presenter){presenter.canvas.width=W;presenter.canvas.height=H}
    }
    renderer.setSize(W,H,false);post.size(W,H)
    surface.size(W,H,(high||mode==='uhd')?.72:.51)
    canvas.dataset.render=W+' × '+H
    const el=document.getElementById('quality')
    if(el){el.title='渲染分辨率 '+canvas.dataset.render;el.dataset.pixels=canvas.dataset.render}
    const indicator=document.getElementById('pixelSize')
    if(indicator)indicator.textContent=canvas.dataset.render
   }
   cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 size();window.addEventListener('resize',()=>size())
 function draw(t,boost=0,impact=0,flash=0,heat=0,outro=0,r){
   cage(r);updateSky(t,heat,outro,r,craft.root);ridges(r.world?1e5:-cam.position.z)
   cam.updateProjectionMatrix()
   if(r.world===7)scene.userData.sunPrint?.(renderer,r.s)
   surface.render(renderer,cam,t,craft.root,boost,r)
   post.draw(scene,cam,t,boost,impact,flash,heat,outro,r,craft.root)
   presenter?.drawImage(canvas,0,0)
 }
 return {renderer,scene,craft,cam,draw,size,map,skies,reflection}
}
