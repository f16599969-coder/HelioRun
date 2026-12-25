// Offline diagnostic for the actual dragon mesh. Check projected motion
// for edge splitting, and inspect the longest edge in each sampled pose.
const fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const {sculpture,unpack}=await import('../src/bestiary.js')
 const {bindFace,articulations}=await import('../src/dragon-articulation.js')
 const {serpentSpine}=await import('../src/dragon-spine.js')
 const {dragonSpan}=await import('../src/dragon-flight.js')
 const {newRun,step}=await import('../src/course.js')
 const {dragonAim,dragonSafe}=await import('../src/dragon.js')
 const {Vector3,BufferAttribute}=await import('three')
 const {sin,cos,min}=Math
 const smooth=(a,b,n)=>{const x=min(1,Math.max(0,(n-a)/(b-a)));return x*x*(3-2*x)}
 const read=name=>fs.readFileSync('assets/'+name+'.bin').toString('base64')
 const g=sculpture(read('long')),rig=unpack(read('long-flex'))
 const weights=new Uint16Array(g.attributes.position.count)
 for(let i=0;i<weights.length;i++)weights[i]=((rig[i]<<8)|rig[i+weights.length])
 g.setAttribute('bindAt',new BufferAttribute(weights,1,true))
 bindFace(g)
 const {position:p,muscle:w}=g.attributes
 const M=p.count,I=g.index.array,posed=new Float32Array(M*3)
 const face=articulations(),spine=serpentSpine()
 const bind=i=>weights[i]/65535
 const point=new Vector3(),tmp=new Vector3()
 const xyz=(a,i)=>[0,1,2].map(k=>a[i*3+k].toFixed(3)).join(',')
 const edge=(arr,i,j)=>point.fromArray(arr,i*3).distanceTo(tmp.fromArray(arr,j*3))
 const before=new Float32Array(I.length),peaks=new Float32Array(I.length)
 const pair=i=>I[i%3===2?i-2:i+1]
 for(let i=0;i<I.length;i++)before[i]=edge(p.array,I[i],pair(i))
 const r=newRun(false,8);r.ship=0
 const d=r.dragon,noop=()=>{}
 let worst=0,trace='',cases=0
 function sample(){
   const {u}=face,{turns,offset}=spine
   const {x:jaw,y:angry,z:swing,w:cast}=u.anger.value
   for(let i=0;i<M;i++){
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
      point.applyQuaternion(turns[j]).add(offset[j]).lerp(tmp,f-j).toArray(posed,3*i)
   }
   for(let i=0;i<I.length;i++){
      const a=I[i],b=pair(i)
      const ratio=edge(posed,a,b)/Math.max(.022,before[i])
      peaks[i]=Math.max(peaks[i],ratio)
      if(ratio>worst){
         worst=ratio
         trace=[d.t.toFixed(2),'bind',bind(a).toFixed(3),bind(b).toFixed(3),'rest',xyz(p.array,a),xyz(p.array,b),
            'pose',xyz(posed,a),xyz(posed,b),'jaw',jaw.toFixed(3)].join(' ')
      }
   }
   cases++
 }
 for(let j=0;!r.done&&j<18000;j++){
   const a=d.attack,boost=!!a&&a.ttl<.59&&dragonSafe(a,r.x,r.y)
   step(r,1/120,{target:dragonAim(r),fire:true,nova:!d.grace&&r.charge===1&&r.core>0,boost,max:boost},noop)
   if(j%2)continue
   spine.pose(d.t,d,d.body,d.hit,dragonSpan)
   face.update(d.t,d.body,d)
   if(j%264===0&&d.dead<3)sample()
 }
 const summary=Array.from({length:12},()=>[0,0,0,0])
 for(let i=0;i<I.length;i++){
    const a=I[i],b=pair(i)
    const k=Math.floor(bind(a)*11.95)
    summary[k][0]=Math.max(summary[k][0],peaks[i])
    summary[k][1]+=+(peaks[i]>7.5)
    summary[k][2]+=+(peaks[i]>4)
    summary[k][3]+=+(peaks[i]>2.5)
 }
 if(process.argv.includes('--detail'))console.log('bins by bone',summary)
 peaks.sort()
 const q=peaks[Math.floor((peaks.length-1)*.999)]
 console.log('Samples',cases,'vertices',M,'edges',I.length*cases,'peak',worst.toFixed(3),'P99.9',q.toFixed(3))
 if(process.argv.includes('--detail'))console.log('Largest deformation',trace)
 assert(Number.isFinite(peaks.at(-1)))
 assert(worst<7&&q<4.7,'Unexpected stretch at '+trace)
})().catch(e=>{console.error(e);process.exitCode=1})
