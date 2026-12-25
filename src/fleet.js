import * as T from 'three'
import {createCraft} from './craft.js'
import {createLuan} from './luan.js'
import {createDragon,createJade} from './forge.js'
import {createBolt,createBastion,createSunbird} from './eclipse.js'
import {createLuciole,createNadir} from './chrysalis.js'
import {createWuji} from './wuji.js'
import {createTaiyi} from './taiyi.js'
export const fleet=[
 {title:'逐日号 · 游隼',label:'F–07　/　PEREGRINE',create:createCraft},
 {title:'逐日号 · 星鸾',label:'X–12　/　ASTRA',create:createLuan},
 {title:'逐日号 · 烛龙',label:'R–27　/　DRACONIS',create:createDragon},
 {title:'逐日号 · 玉衡',label:'Y–09　/　EQUINOX',create:createJade},
 {title:'逐日号 · 惊蛰',label:'B–31　/　FULMEN',create:createBolt},
 {title:'逐日号 · 玄武',label:'V–46　/　BASTION',create:createBastion},
 {title:'逐日号 · 金乌',label:'S–99　/　SOL INVICTUS',create:createSunbird},
 {title:'逐日号 · 流萤',label:'L–57　/　LUCIOLE',create:createLuciole},
 {title:'逐日号 · 归墟',label:'N–00　/　NADIR',create:createNadir},
 {title:'逐日号 · 太一',label:'Ω–01　/　TAIYI',create:createTaiyi},
 {title:'逐日号 · 无极',label:'∞–11　/　WUJI',create:createWuji}
]
// A single plane, shared by the real view and the water reflection, reveals
// the arriving hull. Both pilots stay on the same transform during the handoff.
function installSweep(root){
 const cut={value:new T.Vector2(0,0)},materials=new Set()
 root.traverse(o=>{if(o.material)for(const m of [].concat(o.material))materials.add(m)})
 for(const m of materials){
   const hook=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'-hangar-v1'
   m.onBeforeCompile=function(shader,renderer){
     hook.call(this,shader,renderer)
     shader.uniforms.uHangar=cut
     shader.vertexShader='varying float vHangar;\n'+shader.vertexShader.replace(/void\s+main\s*\([^)]*\)\s*\{/,entry=>entry+`
       vec4 hangarP=modelMatrix*vec4(position,1.);
       vHangar=hangarP.x+.3*hangarP.y;
     `)
     // The flux buffer stores (age, strand, edge) rather than a position.
     // Clip it against the same local point as the visible woven material.
     if(m.userData.movingRibbon)shader.vertexShader=shader.vertexShader.replace('vec4 eye=modelViewMatrix*vec4(p,1.);',
       'hangarP=modelMatrix*vec4(p,1.);vHangar=hangarP.x+.3*hangarP.y;vec4 eye=modelViewMatrix*vec4(p,1.);')
     shader.fragmentShader='varying float vHangar; uniform vec2 uHangar;\n'+shader.fragmentShader.replace(/\}\s*$/,`
       if(uHangar.y!=0.){
         float side=(vHangar-uHangar.x)*uHangar.y;
         if(side<0.)discard;
         gl_FragColor.rgb+=vec3(.62,1.69,2.25)*(1.85*exp(-side*72.)+.46*exp(-side*11.));
       }
     }`)
   }
 }
 return cut.value
}
export function airframe(initial,maps){
 const root=new T.Group()
 const slots=fleet.map((f,i)=>{
   const slot=f.create(maps)
   slot.cut=installSweep(slot.root)
   slot.root.visible=i===initial;root.add(slot.root)
   return slot
 })
 let target=initial,current=initial,next=null,phase=0
 function select(i){
   if(!slots[i])return
   target=i
   root.userData.ship=i;root.userData.tips=slots[i].tips
 }
 function settle(){
   current=target;next=null;phase=0
   slots.forEach((slot,i)=>{slot.root.visible=i===current;slot.cut.set(0,0)})
 }
 function update(t,dt,boost=0,turn=0,pitch=0,damage=0,max=0,cast=0,display=false,altitude=8){
   if(!display&&(next!==null||target!==current))settle()
   if(display&&next===null&&current!==target){
      next=target;slots[next].root.visible=true;phase=0
   }
   if(next!==null){
     const amount=Math.min(dt,.05)*(target===next||target===current?3.75:8)
     phase+=target===current?-amount:amount
     if(phase>=1||phase<=0&&target===current){
       const keep=phase>=1?next:current
       slots[current].root.visible=keep===current
       slots[next].root.visible=keep===next
       slots[current].cut.set(0,0);slots[next].cut.set(0,0)
       current=keep;next=null;phase=0
     }else{
       const line=root.position.x+.30*root.position.y+(phase-.5)*8.85
       slots[current].cut.set(line,1)
       slots[next].cut.set(line,-1)
       slots[next].update(t,dt,boost,turn,pitch,damage,max,cast,display,altitude)
     }
   }
   root.userData.swapping=next!==null
   slots[current].update(t,dt,boost,turn,pitch,damage,max,cast,display,altitude)
 }
 async function prime(renderer,scene,cam){
   // Warm up VAOs and texture uploads as well as linking shader programs.
   // A tiny, disposable framebuffer keeps the preflight out of the visible frame.
   const dst=new T.WebGLRenderTarget(96,64),before=renderer.getRenderTarget()
   try{
     for(const s of slots)s.root.visible=true
     renderer.setRenderTarget(dst)
     await renderer.compileAsync(root,cam,scene)
     renderer.render(scene,cam)
   }finally{
     renderer.setRenderTarget(before);dst.dispose()
     settle()
   }
 }
 select(initial)
 return {root,select,update,prime,get display(){return {current,next,target,phase}}}
}
