// Model-only stress test. The camera path, banking limits and pitch law are
// the ones used by game.js. Exclude emissive gas from dry-geometry checks.
const assert=require('node:assert/strict')
;(async()=>{
 const T=await import('three')
 const {createLuciole,createNadir}=await import('../src/chrysalis.js')
 const {createTaiyi}=await import('../src/taiyi.js')
 const cam=new T.PerspectiveCamera(42,16/9,.15,2500)
 const pos=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
 const {sin,cos,min,max,abs,PI}=Math
 for(const f of (process.argv.includes('--taiyi')?[createTaiyi]:[createLuciole,createNadir,createTaiyi])){
    const {root,tips,update}=f()
    assert(root.userData.ambientBake,'stale bake')
    assert.equal(tips.length,2)
    const craft=new T.Group(),parts=[]
    craft.add(root)
    root.traverse(m=>{
       if(!m.geometry||m.userData.fx)return
       assert(m.geometry.attributes.position.array.every(Number.isFinite))
       parts.push(m)
    })
    let low=Infinity,where,frames=0
    const bottom=(o,minimum)=>{
       const p=o.geometry.attributes.position.array,M=o.matrixWorld.elements
       let lo=minimum
       for(let j=0;j<p.length;j+=3){
         const h=M[1]*p[j]+M[5]*p[j+1]+M[9]*p[j+2]+M[13]
         if(h<lo)lo=h
       }
       return lo
    }
    for(const h of [.67,1.26,1.78,2.41,3.28]){
       for(const steer of [-1,0,1])for(const tilt of [-1,1]){
          const pitch=tilt*min(.201,.051+.29*(h-.67))+.027
          const bank=-steer*min(.562,(h-.28-1.8*max(0,pitch))/2.96)
          craft.position.y=h;craft.rotation.set(pitch,-steer*.153,bank,'YXZ')
          for(const boost of [0,.45,1])for(const cast of [0,1]){
             for(let k=0;k<13;k++){
               frames++
               const t=k*.473
               update(t,.0166,boost,steer,tilt,0,boost,cast)
               craft.updateMatrixWorld(true)
               tips[0].getWorldPosition(a);tips[1].getWorldPosition(b)
               assert(a.x<0&&b.x>0)
               for(const part of parts){
                 const y=bottom(part,low)
                 if(y<low){low=y;where={part:part.name,h,steer,tilt,boost,cast,t}}
               }
             }
          }
       }
    }
    let radial=0,worst=0,outer=0
    for(let j=0;j<99;j++){
       const k=j/99,t=k*18.31,theta=k*2*PI,phi=.385
       craft.position.set(0,3.36,0);craft.rotation.set(.015,theta,.009*sin(t*.85),'YXZ')
       update(t,.0166,0,0,0,0,0,0)
       craft.updateMatrixWorld(true)
       cam.position.set(0,3.36+9.62*sin(phi),9.62*cos(phi))
       cam.lookAt(craft.position);cam.updateMatrixWorld(true)
       tips[0].getWorldPosition(a);tips[1].getWorldPosition(b)
       craft.worldToLocal(a);craft.worldToLocal(b)
       assert(Math.hypot(a.x+b.x,a.y-b.y,a.z-b.z)<1e-5)
       for(const m of parts){
         const p=m.geometry.attributes.position
         for(let i=0;i<p.count;i+=9){
            pos.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
            radial=max(radial,Math.hypot(pos.x,pos.z))
            outer=max(outer,abs(pos.x+.3*(pos.y-3.36)))
            pos.project(cam)
            worst=max(worst,abs(pos.x),abs(pos.y))
         }
       }
    }
    console.log(root.name,'triangles',parts.reduce((a,b)=>a+b.geometry.attributes.position.count/3,0),'articulated meshes',parts.length,'poses',frames,'lowest',low,where,'max radial',radial,'sweep',outer,'hangar',worst)
    if(!process.argv.includes('--study')){
       assert(low>0,'hull intersects sea '+where.part)
       assert(outer<4.425,'hangar cut too short')
       assert(worst<.98,'hangar frame overflow')
    }
 }
})().catch(e=>{console.error(e);process.exitCode=1})
