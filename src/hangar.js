import {names,borders} from './course.js'
import {clamp} from './noise.js'
const $=s=>document.getElementById(s)
// Use the actual flight rig, including the servo, iris and combustion model.
export function hangar(state,select,close,sfx){
 let yaw=.66,elevation=.37,zoom=1,auto=true,power=0,anchor=null
 let wellDrive=0,modelId=-1
 let shot=0,motion=null,target=[0,0,0],closeUp=0,prior=null
 const overview=$('bayHint').textContent
 function detailUI(){
   $('detailBay').classList.toggle('chosen',!!shot)
   $('detailBay').textContent=(state().ship===10?['局部特写','奇点 1/3','玄质 2/3','流金 3/3']:['局部特写','座舱 1/3','机翼 2/3','引擎 3/3'])[shot]
   $('bayHint').textContent=shot?'再点一次切换视角　·　拖动查看细节':overview
 }
 function settle(){
    if(!motion)return
    yaw=motion.start+motion.arc;elevation=motion.tilt;zoom=motion.zEnd;target=motion.point
    closeUp=Number(!!shot);motion=null
 }
 function changeFocus(id){
    const model=state().ship,green=model===3,fly=model===7,voidship=model===8
    const plans=[null,
      [2.515,.535,fly?[0,.476,-1.221]:voidship?[0,.437,-1.57]:model===10?[1.734,.392,.093]:model===9?[0,.54,-1.09]:[0,.39,-.986]],
      [3.859,.752,[[2.113,2.113,2.323,2.726,2.462,2.11,2.46,2.24,2.42,2.347,1.353][model],fly?.821:voidship?.427:model===6?.61:green?.355:.274,[.166,.166,.166,-.265,.761,.346,.757,-.452,.425,.87,.474][model]]],
      [-.467,.313,[[.411,.411,.881,.374,2.244,1.52,.384,.744,1.76,.736,.304][model],voidship?.281:model===9?.354:.146,model===10?1.61:fly?1.499:voidship?2.06:model>3?1.821:1.371]]]
    if(!shot&&id)prior={yaw,elevation,zoom,auto}
    if(model===10){plans[1]=[.262,.382,[1.721,.327,.13]];plans[2]=[.461,.294,[-2.52,-.61,.48]];plans[3]=[-.38,.327,[0,.16,.32]]}
    const [goal,tilt,point]=id?plans[id]:[prior?.yaw??.78,prior?.elevation??.385,[0,0,0]]
    const diff=goal-yaw
    motion={start:yaw,arc:Math.atan2(Math.sin(diff),Math.cos(diff)),el:elevation,tilt,at:target,point,z:zoom,
       zEnd:id?1:prior?.zoom??1,closeUp,k:0}
    shot=id;rotate(false);detailUI()
    $('magnify').textContent=motion.zEnd>1.08?'还原':'近看'
 }
 $('detailBay').onclick=()=>{sfx('ui');changeFocus((shot+1)%4)}
 $('swapBay').addEventListener('click',()=>{if(shot)changeFocus(shot)})
 const canvas=$('c'),on=()=>document.body.dataset.mode==='hangar'
 const positions=[19,3652,9035,13580,21114,24440,31680,37042,43360,48422,53741,59156]
 function apply(w){
   const r=state()
   r.gallery=true
   r.world=w;r.s=positions[w]??(borders[w]+463);r.y=3.36
   $('lightScene').textContent=String(w+1).padStart(2,'0')+'  '+names[w]
 }
 function rotate(v){
   auto=v;$('rotate').classList.toggle('chosen',auto)
   $('rotate').setAttribute('aria-pressed',auto)
 }
 function throttle(q){
   power=q;$('thrustDemo').classList.toggle('chosen',!!q)
   $('thrustDemo').setAttribute('aria-pressed',!!q)
 }
 $('openBay').onclick=()=>{
   select();sfx('ui');shot=0;motion=null;target=[0,0,0];closeUp=0;prior=null;detailUI();yaw=.78;elevation=.385;zoom=1;$('magnify').textContent='近看';rotate(true);throttle(0);anchor=null;wellDrive=0;modelId=state().ship
   if(modelId===10)yaw=-.283
   apply(modelId===10?8:0)
 }
 $('closeBay').onclick=()=>{anchor=null;close()}
 $('rotate').onclick=()=>{if(shot){changeFocus(0);prior.auto=true}else rotate(!auto)}
 $('lightScene').onclick=()=>{sfx('ui');apply((state().world+1)%names.length)}
 $('thrustDemo').onclick=()=>{throttle(power?0:1);sfx(power?'max':'ui')}
 $('magnify').onclick=()=>{settle();zoom=zoom<1.09?1.25:1;$('magnify').textContent=zoom>1?'还原':'近看'}
 canvas.addEventListener('wheel',e=>{
   if(!on())return
   e.preventDefault();settle();zoom=clamp(zoom*Math.exp(-e.deltaY*.0008),.71,1.43)
   $('magnify').textContent=zoom>1.08?'还原':'近看'
 },{passive:false})
 canvas.addEventListener('pointerdown',e=>{
   if(!on()||anchor)return
   settle()
   rotate(false)
   anchor={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,elevation}
   canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
   if(!anchor||anchor.id!==e.pointerId||!on())return
   yaw=anchor.yaw+(e.clientX-anchor.x)*Math.PI*2/Math.min(940,innerWidth*1.32)
   elevation=clamp(anchor.elevation+(e.clientY-anchor.y)*.006,-.105,1.35)
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(e.pointerId===anchor?.id)anchor=null})
 return (cam,craft,t,dt,r)=>{
   if(r.ship!==modelId){
      modelId=r.ship
      if(shot&&!motion)changeFocus(shot)
      detailUI()
   }
   const fold=modelId===10
   wellDrive+=(power-wellDrive)*(1-Math.exp(-5.37*dt))
   const surge=fold?wellDrive:power
   if(motion){
     const m=motion
     m.k=clamp(m.k+dt*1.637)
     const q=m.k*m.k*(3-2*m.k)
     yaw=m.start+q*m.arc;elevation=m.el+(m.tilt-m.el)*q
     target=m.at.map((x,i)=>x+(m.point[i]-x)*q)
     closeUp=m.closeUp+(Number(!!shot)-m.closeUp)*q
     zoom=m.z+(m.zEnd-m.z)*q
     if(m.k>=1){
       motion=null
       if(!shot&&prior?.auto)rotate(true)
     }
   }else if(auto)yaw+=dt*.29
   const hull=craft.root
   hull.position.set(0,3.36+(fold?.36*surge:0)+.074*Math.sin(1.7*t),-r.s)
   hull.rotation.set(.015,yaw,.009*Math.sin(.85*t),'YXZ')
   const scale=cam.aspect>=1?Math.max(1,1.48/cam.aspect):1.25/cam.aspect
   const range=(9.62+2.25*Math.max(0,elevation-.47)+(fold?.631*surge:0))*scale
   const macro=7.32*Math.max(1,.891/cam.aspect)
   const distance=(range+(macro-range)*closeUp)/zoom
   cam.fov=42-21.8*closeUp
   craft.update(t,dt,surge,0,0,0,surge,0,true)
   const focus=hull.position.clone().set(...target).applyQuaternion(hull.quaternion).add(hull.position)
   if(fold&&shot>0){
      const core=hull.userData.tips?.[1]
      if(core){
         const sample=focus.clone()
         if(shot===1)core.getWorldPosition(sample)
         else if(shot===2)core.parent.localToWorld(sample.set(-2.97,-.934,1.47))
         else core.parent.localToWorld(sample.set(0,.1,.017))
         const blend=motion?motion.k*motion.k*(3-2*motion.k):1
         focus.lerp(sample,blend)
      }
   }
   if(cam.aspect>=1)focus.x-=(fold?.108:.285)*closeUp
   cam.position.set(focus.x,Math.max(1.2,focus.y+distance*Math.sin(elevation)),focus.z+distance*Math.cos(elevation))
   cam.lookAt(focus.x,focus.y-(cam.aspect<1?.25:0),focus.z)
   
 }
}
