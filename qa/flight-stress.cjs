// Sample deformation of every mesh edge under repeatable attack poses.
const fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const T=await import('three'),{sculpture}=await import('../src/bestiary.js'),{bindRaptor,raptorRig}=await import('../src/phoenix-rig.js'),{phoenixPath}=await import('../src/phoenix-flight.js')
 const bin=f=>fs.readFileSync('assets/'+f+'.bin').toString('base64')
 const mesh=bindRaptor(sculpture(bin('firebird')),bin('solar-wings'))
 const {position:p,load,hinge}=mesh.attributes
 const raw=p.array,posed=new Float32Array(raw.length)
 const K=mesh.index.array
 const rig=raptorRig()
 const V=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3()
 const dist=(array,a,b)=>A.fromArray(array,a*3).distanceTo(B.fromArray(array,b*3))
 const peak=new Float32Array(K.length),d0=new Float32Array(K.length)
 for(let i=0;i<K.length;i++)d0[i]=dist(raw,K[i],K[i%3===2?i-2:i+1])
 let count=0
 for(let j=0;j<(process.env.QUICK?1:60);j++){
   const t=3.1+j*.213
   const motion={kind:['slash','blaze','soar'][~~(j/12)%3],side:j<36?1:-1,span:2.16,started:t-(j%12)*.23}
   const b=phoenixPath(t,0,j%2?23:-23,18,j>34?2:0,0,j%6===1?.61:0,j>47?(j-47)/12:0,{motion,phaseTime:8})
   const palette=rig.set(b,t)
   for(let i=0;i<p.count;i++){
      V.setScalar(0)
      for(let k=0;k<4;k++){
         const v=load.getComponent(i,k)
         if(v>0)V.addScaledVector(A.fromBufferAttribute(p,i).applyMatrix4(palette[hinge.getComponent(i,k)]),v)
      }
      V.toArray(posed,i*3)
   }
   for(let i=0;i<K.length;i++){
      const d=dist(posed,K[i],K[i%3===2?i-2:i+1])
      peak[i]=Math.max(peak[i],d/Math.max(.018,d0[i]))
      count++
   }
 }
 const order=Array.from(peak.keys()).sort((a,b)=>peak[b]-peak[a])
 console.log('edges',count,'peak ratio',peak[order[0]],'99.99%',peak[order[40]],'99%',peak[order[4080]])
 if(process.argv.includes('--detail')){
   let recent=[]
   for(let i of order){
     const a=K[i],b=K[i%3===2?i-2:i+1]
     if(recent.some(n=>dist(raw,a,n)<.186))continue
     const pt=v=>[...raw.slice(v*3,v*3+3)].map(n=>n.toFixed(2)).join(',')+'  '+[0,1,2,3].map(k=>load.getComponent(v,k)>0?hinge.getComponent(v,k)+':'+load.getComponent(v,k).toFixed(2):'').filter(Boolean).join('/')
     console.log(peak[i].toFixed(2),pt(a),pt(b))
     recent.push(a)
     if(recent.length===10)break
   }
 }
 if(!process.argv.includes('--detail'))assert(peak[order[0]]<8)
})().catch(e=>{console.error(e);process.exitCode=1})
