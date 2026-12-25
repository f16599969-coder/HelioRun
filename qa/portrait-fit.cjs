// Project the menu model directly. No game, inputs or flight simulation.
const assert=require('node:assert/strict')
;(async()=>{const T=await import('three')
const {createSeraph}=await import('../src/seraph.js')
const parent=new T.Group(),mask=createSeraph(parent),r={world:5,s:500,x:0,y:8,phase:0,core:1,hitCore:0}
for(const ar of [2549/1308,16/9,16/10,1.39,2.39]){
 const cam=new T.PerspectiveCamera(53,ar,.1,2500)
 let lo=1,hi=-1,d=1,h=-1,s=0
 for(let i=0;i<180;i++){
   const t=i*.241
   cam.rotation.set(-.191,Math.atan(.182*ar)-.072+.006*Math.sin(t*.49),0,'YXZ')
   cam.position.set(-.73,5.31,-489.3)
   cam.updateMatrixWorld()
   mask(t,0,r,cam,true);parent.updateMatrixWorld(true)
   const view=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   parent.traverseVisible(o=>{
     if(!o.isMesh||o.isInstancedMesh)return
     const m=new T.Matrix4().multiplyMatrices(view,o.matrixWorld).elements,p=o.geometry.attributes.position.array
     for(let v=0;v<p.length;v+=3){
        const x=p[v],y=p[v+1],z=p[v+2],w=m[3]*x+m[7]*y+m[11]*z+m[15]
        const X=(m[0]*x+m[4]*y+m[8]*z+m[12])/w,Y=(m[1]*x+m[5]*y+m[9]*z+m[13])/w
        if(Y>h){h=Y;s=t}
        if(Y<d)d=Y
        if(X<lo)lo=X
        if(X>hi)hi=X
     }
   })
 }
 assert.ok(lo>-.02&&hi<.887&&d>-.02&&h<.985,'portrait clipping')
 console.log('aspect',ar.toFixed(3),'bounds (percent from left / top)',[(lo+1)*50,(hi+1)*50,(1-h)*50,(1-d)*50].map(v=>v.toFixed(1)),s.toFixed(1))
}

// Test the same model-space portrait poses and bone weights that the
// renderer uses, sampling bounding points at the extremes of each wingbeat.
const {exhibit}=await import('../src/exhibit.js')
const {guardianPose}=await import('../src/guardians.js')
const {bindRaptor,raptorRig}=await import('../src/phoenix-rig.js')
const {sculpture}=await import('../src/bestiary.js')
const data=f=>require('node:fs').readFileSync('assets/'+f+'.bin').toString('base64')
const root=new T.Group(),tmp=new T.Vector3(),m=new T.Matrix4(),M=new T.Matrix4(),rig=raptorRig()
const V=new T.Vector4(),U=new T.Vector4()
for(const w of [9,10,11]){
 const g=sculpture(data(['sting','medusa','firebird'][w-9]))
 if(w===11)bindRaptor(g,data('solar-wings'))
 const {position:p,load,hinge}=g.attributes
 let top=-1,left=1,bottom=1,right=-1
 for(const ar of [2549/1308,16/9,1.56,1.39,2.39]){
   const cam=new T.PerspectiveCamera(53,ar,.1,2000)
   for(let i=0;i<521;i++){
      const t=i*.1473,b=guardianPose(w,t,0)
      exhibit(root,b,w,t,cam)
      root.updateMatrix()
      M.makeRotationFromEuler(new T.Euler(b.pitch,b.yaw,b.roll,'YXZ')).scale(tmp.setScalar(b.scale)).setPosition(b.x,b.y,-b.s)
      m.copy(cam.projectionMatrix).multiply(root.matrix).multiply(M)
      const pal=w===11&&rig.set(b,t)
      if(pal)for(const bone of pal)bone.premultiply(m)
      for(let j=i%23;j<p.count;j+=23){
         tmp.fromBufferAttribute(p,j)
         if(pal){
           V.set(0,0,0,0)
           for(let q=0;q<4;q++){
             const k=load.getComponent(j,q)
             if(k)V.addScaledVector(U.set(tmp.x,tmp.y,tmp.z,1).applyMatrix4(pal[hinge.getComponent(j,q)]),k)
           }
           tmp.set(V.x/V.w,V.y/V.w,V.z/V.w)
         }else{
           if(w===10)tmp.y-=b.lift*(1.8+Math.max(0,Math.min(1,(4.88-tmp.y)*.226)))
           tmp.applyMatrix4(m)
         }
         left=Math.min(left,tmp.x);right=Math.max(right,tmp.x)
         top=Math.max(top,tmp.y);bottom=Math.min(bottom,tmp.y)
      }
   }
 }
 console.log('Map',w+1,'percent bounds',[(left+1)*50,(right+1)*50,(1-top)*50,(1-bottom)*50].map(v=>v.toFixed(1)))
 assert.ok(left>-.164&&right<.94&&top<.988&&bottom>-.045,'map '+(w+1)+' framing')
}

// Matched to the vertex deformation in long.js. Sample visible vertex
// positions at rest, including the horns, crest, whiskers and long tail.
{
 const fs=require('node:fs'),{PerspectiveCamera,Vector3,BufferAttribute}=T
 const {dragonPortrait}=await import('../src/exhibit.js')
 const {sculpture,unpack}=await import('../src/bestiary.js')
 const {bindFace,articulations}=await import('../src/dragon-articulation.js')
 const {serpentSpine}=await import('../src/dragon-spine.js')
 const {sin,cos,min}=Math
 const smooth=(a,b,n)=>{const x=min(1,Math.max(0,(n-a)/(b-a)));return x*x*(3-2*x)}
 const read=name=>fs.readFileSync('assets/'+name+'.bin').toString('base64')
 const g=sculpture(read('long')),rig=unpack(read('long-flex'))
 const weights=new Uint16Array(g.attributes.position.count)
 for(let i=0;i<weights.length;i++)weights[i]=((rig[i]<<8)|rig[i+weights.length])
 g.setAttribute('bindAt',new BufferAttribute(weights,1,true))
 bindFace(g)
 const {position:p,muscle:w}=g.attributes
 const M=p.count
 const face=articulations(),spine=serpentSpine()
 const bind=i=>weights[i]/65535
 const point=new Vector3(),tmp=new Vector3()
 for(const ar of [2549/1308,16/9,1.6,1.39,2.39]){
  const cam=new PerspectiveCamera(53,ar,.1,2500)
  let l=1,h=-1,a=1,c=-1
  for(let k=0;k<773;k++){
    const t=k*.143,d={t},b=dragonPortrait(t,ar)
    const {factor,x:X,y:py,depth:pd}=b
   face.update(t,b,null);spine.pose(t,null,b,0,factor)
   const mz=10.61*Math.max(1,1.79/ar)+.10*cos(.42*t)
   cam.rotation.set(-.191,Math.atan(.182*ar)-.072+.006*sin(t*.49),0,'YXZ')
   cam.position.set(-mz*.072+.055*sin(.49*t),1.55+.092*sin(t*1.51)+mz*.334+.12*cos(t*.59),mz)
   cam.updateMatrixWorld()
   const {u}=face,{turns,offset}=spine
   const {x:jaw,y:angry,z:swing,w:cast}=u.anger.value
   for(let i=k%31;i<M;i+=31){
      point.fromBufferAttribute(p,i)
      const shift=(name,amount)=>{
         if(amount>0)point.lerp(tmp.copy(point).applyMatrix4(u[name].value),amount)
      }
      shift('jaws',w.getX(i))
      if(w.getY(i)){
         const tip=w.getY(i),side=Math.sign((point.x-.438)*.872744-(point.z-2.93)*.488177),phase=2.511*d.t-4.436*tip+.581*side
         const flick=angry*sin(5.171*d.t+side-7.731*tip)
         point.y+=tip*(.167*sin(phase)+.139*angry+.076*flick+.186*swing*side)
         point.x+=tip*side*(.091*cos(phase*.814)-.117*cast)
         point.z+=tip*(.223*cos(phase-.726)-.314*cast+.076*flick)
      }
      shift(point.z>0?'front':point.x<0?'backL':'backR',w.getZ(i))
      shift('grasp',w.getW(i))
      const pl=smooth(.889,.99,bind(i))*smooth(3.59,4.82,point.y)
      point.x+=pl*(.208*sin(4.324*d.t+point.y*6.13)+.374*swing)
      point.z+=pl*.158*cos(3.44*d.t+point.y*4.91)
      const f=64*bind(i),j=min(Math.floor(f),63)
      tmp.copy(point).applyQuaternion(turns[j+1]).add(offset[j+1])
      point.applyQuaternion(turns[j]).add(offset[j]).lerp(tmp,f-j)
     point.multiplyScalar(factor)
     point.x+=X;point.y+=py;point.z-=pd
     point.project(cam)
      a=Math.min(a,point.x);c=Math.max(c,point.x)
      l=Math.min(l,point.y);h=Math.max(h,point.y)
    }
  }
  console.log('Map 9',ar.toFixed(3),'percent bounds',[(a+1)*50,(1+c)*50,(1-h)*50,(1-l)*50].map(q=>q.toFixed(1)))
  assert.ok(a>-.176&&c<.93&&h<.99&&l>-.079,'dragon framing')
 }
}
})().catch(e=>{console.error(e);process.exitCode=1})
