import * as T from 'three'
import {available,prepare,stageReady,surfaceTextures} from './material-bank.js'
import {sourceFile} from './flight-cache.js'
import {uploadSurface} from './texture-stream.js'

// Keep at most two future sectors in the download window. The standalone
// duels and SP 01 have no exit into the campaign. Free flight can loop.
export function onward(r,mode,saveData=false){
 if(mode==='menu'&&r.world===0&&!saveData)return 1
 if(mode!=='play'&&mode!=='countdown'||r.drakeOnly||r.duel&&!r.journey||r.world>=15)return -1
 return r.world<14?r.world+1:r.free&&r.loop?0:-1
}

export function routeStream({renderer,scene,skies,cam,reflection}){
 const roots=new Map()
 scene.traverse(node=>{
   const w=node.userData.arrival
   if(w===undefined)return
   if(!roots.has(w))roots.set(w,[])
   roots.get(w).push(node)
 })
 const sink=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
 const probe=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial())
 const uploadScene=new T.Scene()
 const proxy=new T.Mesh(probe.geometry,new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}))
 proxy.frustumCulled=false
 uploadScene.add(proxy)
 const compiled=new Set()
 let ticket=null,pending=false

 // A tiny offscreen target selects the same linear color pipeline as the
 // water reflection and main render. Never keep a target bound across frames.
 function offscreen(work){
   const previous=renderer.getRenderTarget()
   try{renderer.setRenderTarget(sink);work()}
   finally{renderer.setRenderTarget(previous)}
 }
 function upload(geometry){
   // The shared buffer is uploaded by WebGLObjects before the zero-count
   // draw is culled. No geometry copies or real scene draw calls.
   const {start,count}=geometry.drawRange
   proxy.geometry=geometry
   try{
     geometry.setDrawRange(0,0)
     offscreen(()=>renderer.render(uploadScene,cam))
   }finally{
     geometry.setDrawRange(start,count)
     proxy.geometry=probe.geometry
   }
 }
 function *jobs(w){
   const sky=skies[w]
   renderer.initTexture(sky)
   yield
   const env=reflection(w)
   yield
   // Compiling a standard material fills Three's PMREM cache for this map.
   // The actual scene keeps its own lighting throughout the warm-up.
   probe.material.envMap=env
   offscreen(()=>renderer.compile(probe,cam,scene))
   yield
   for(const tex of surfaceTextures(w))yield* uploadSurface(renderer,tex,sourceFile(tex.image))
   for(const stage of [-1,w]){
     if(compiled.has(stage))continue
     const meshes=[],materials=new Set(),buffers=new Set()
     for(const root of roots.get(stage)||[])root.traverse(o=>{
       const g=o.geometry,m=o.material
       if(!(o.isMesh||o.isPoints||o.isLine)||!g?.attributes.position||!m||Array.isArray(m))return
       if(!o.isInstancedMesh&&!g.isInstancedBufferGeometry&&g.attributes.position.count>2000&&
          !g.morphAttributes.position&&g.attributes.position.usage===T.StaticDrawUsage)buffers.add(g)
       if(materials.has(m)||!m.isShaderMaterial&&!m.isMeshStandardMaterial&&!m.isMeshBasicMaterial)return
       if(o.isInstancedMesh&&!o.instanceColor&&m.vertexShader?.includes('instanceColor'))return
       materials.add(m);meshes.push(o)
     })
     yield
     for(const mesh of meshes){
       offscreen(()=>renderer.compile(mesh,cam,scene))
       yield
     }
     for(const g of buffers){
       upload(g)
       yield
     }
     compiled.add(stage)
   }
 }
 function queue(w){
   const state=skies[w].userData
   state.prepare?.()
   prepare(w)
   return available(state)&&stageReady(w)
 }
 function cancel(){ticket?.steps.return();ticket=null}
 function reset(){cancel();compiled.clear()}
 renderer.domElement.addEventListener('webglcontextrestored',reset)
 return function advance(r,mode){
   if(mode==='paused')return
   const save=!!navigator.connection?.saveData
   const next=onward(r,mode,save)
   if(ticket&&ticket.w!==next){
     // A menu detour must not strand an extra set of large textures on the GPU.
     const old=ticket.w
     cancel()
     if(old!==r.world)for(const t of surfaceTextures(old))t.dispose()
   }
   if(next<0||!available(skies[r.world].userData)||!stageReady(r.world)||!queue(next))return
   if(mode!=='menu'&&!save&&next<14)queue(next+1)
   // Only warm the immediately following sector. If a temporary surface
   // graduates to full resolution, warm the replacement before the gate too.
   const full=skies[next].userData.loaded&&stageReady(next,true)
   if(!ticket||ticket.full!==full){
     cancel()
     ticket={w:next,full,steps:jobs(next)}
   }
   if(pending||ticket.done)return
   const current=ticket
   const step=()=>{
     pending=false
     if(current!==ticket||document.hidden||renderer.getContext().isContextLost())return
     try{current.done=current.steps.next().done}
     catch(e){
       // Driver-specific preflight failures should not block the real render.
       current.done=true;console.warn('Skipped scene warm-up',e)
     }
   }
   pending=true
   if(window.requestIdleCallback)window.requestIdleCallback(step,{timeout:66})
   else requestAnimationFrame(step)
 }
}
