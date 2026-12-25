// Flight regression for the phoenix. No DOM or GPU required.
// Check real bound vertices, the lofted train, episode boundaries and
// delayed movement under several rates independent of display timing.
const fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const T=await import('three')
 const {sculpture}=await import('../src/bestiary.js')
 const {bindRaptor,raptorRig}=await import('../src/phoenix-rig.js')
 const {phoenixPath,fallOfPhoenix,heartSocket}=await import('../src/phoenix-flight.js')
 const {vertexOnWing,edgeIds}=await import('../src/phoenix-wake.js')
 const {createTrain}=await import('../src/phoenix-train.js')
 const read=f=>fs.readFileSync('assets/'+f+'.bin').toString('base64')
 const mesh=bindRaptor(sculpture(read('firebird')),read('solar-wings'))
 const rig=raptorRig(),group=new T.Group(),train=createTrain(group,{fade:{value:0}})
 const quills=group.children[0],positions=quills.geometry.attributes.position
 const T0=new T.Matrix4(),S=new T.Vector3(),P=new T.Vector3(),axis=new T.Euler()
 const landmark=()=>Array.from({length:17},()=>new T.Vector3())
 const old=landmark(),cur=landmark()
 const {sin,cos,abs}=Math
 const result={poses:0}
 function metric(k,n,pose){
    if(!Number.isFinite(n))throw Error('invalid '+k)
    if(!result[k]||n>result[k][0])result[k]=[n,+pose.clock.toFixed(3)]
 }
 for(const [hz,edge,height] of [[30],[60],[120],[60,66,.67],[60,-66,.67],[60,66,45],[60,-66,45]]){
    let b=null,seed=null,foldAt=null,phase=0
    const dt=1/hz,t1=12.45,t2=15.61,t3=26.72
    let valid=false,oldTrain=false
    const plume=Array.from({length:7},()=>new T.Vector3())
    for(let i=0;i<hz*28.3;i++){
       const t=i*dt,x=edge??49*sin(t*.525),y=height??(18+17.3*cos(t*.402))
       const s=59000+54*t
       if(t>=t3){
          seed??={deathPose:b,deathAt:s-54*dt}
          seed.dead=t-t3
          b=fallOfPhoenix(seed,{s})
          assert(Number.isFinite(b.y+b.roll+b.s))
          if(b.descent>=1)continue
       }else{
          const next=t>=t2?2:t>=t1?1:0
          const age=next===0?t:t-(next===2?t2:t1)
          if(phase===0&&next===1)foldAt={...b,range:b.s-s+54*dt}
          const unit=next===2?3.24:3.73
          const a=Math.floor((age-(next===2?1.78:3.22))/unit)
          const motion=(next!==1&&a>=0)?{
             kind:(next===2?['blaze','slash','soar']:['slash','soar','blaze'])[a%3],
             started:t-age+(next===2?1.78:3.22)+a*unit,
             side:a%2?1:-1,span:next===2?2.08:2.241}:null
          const sat=Math.min(1,age/(next===2?.87:.73)),m=sat*sat*(3-2*sat)
          const shell=next===0?0:next===1?m:1-m
          const enters=Math.min(1,t/2.46)
          const recoil=age>=2.783&&age<=8.09?Math.exp(-((age-2.783)%.318)*6):0
          b=phoenixPath(t,s,x,y,next,1-enters*enters*(3-2*enters),recoil,shell,{body:b,motion,phaseTime:age,foldAt:next===1?foldAt:null})
          phase=next
       }
       result.poses++
       if(b.shell>.79){valid=false;oldTrain=false;continue}
       const joints=rig.set(b,t)
       T0.makeRotationFromEuler(axis.set(b.pitch,b.yaw,b.roll,'YXZ')).scale(S.setScalar(b.scale)).setPosition(b.x,b.y,s-b.s)
       edgeIds.forEach((id,k)=>vertexOnWing(mesh,joints,id,cur[k]).applyMatrix4(T0))
       cur[12].set(.098,1.369,.229).applyMatrix4(joints[3]).applyMatrix4(T0)
       cur[13].set(.308,1.348,.115).applyMatrix4(joints[3]).applyMatrix4(T0)
       cur[14].set(...heartSocket(b)).applyMatrix4(T0)
       if(b.shell===0){
          P.set(.101,.321,.45).applyMatrix4(joints[0]).applyMatrix4(T0)
          assert(P.distanceTo(cur[14])<1e-5,'aim point detached from medallion')
       }
       cur[15].set(-.715,-2.222,.231).applyMatrix4(joints[22]).applyMatrix4(T0)
       cur[16].set(.662,-2.22,.084).applyMatrix4(joints[23]).applyMatrix4(T0)
       const radius=cur[12].distanceTo(cur[13])
       assert(radius>2&&radius<2.9,'eyes drift apart')
       if(valid){
          for(let k=0;k<17;k++){
             const v=cur[k].distanceTo(old[k])*hz
             metric(k<12?'wing':k<14?'eyes':k===14?'target':'talons',v,b)
          }
       }
       for(let k=0;k<17;k++)old[k].copy(cur[k])
       valid=true
       if(b.shell>0||b.dead>0){oldTrain=false;continue}
       edgeIds.forEach((id,k)=>metric('wingReach',abs(cur[k].x),b))
       train(b,t,joints)
       const stride=positions.count/plume.length
       for(let k=0;k<plume.length;k++){
          P.fromBufferAttribute(positions,(k+1)*stride-1).applyMatrix4(T0)
          if(oldTrain)metric('plume',P.distanceTo(plume[k])*hz,b)
          plume[k].copy(P)
       }
       oldTrain=true
       for(let k=0;k<positions.count;k+=8){
          P.fromBufferAttribute(positions,k).applyMatrix4(T0)
          metric('tailReach',abs(P.x),b)
          metric('tailDepth',-P.y,b)
          metric('tailNear',P.z,b)
       }
    }
 }
 console.log(result)
 assert(result.wing[0]<260)
 assert(result.eyes[0]<139)
 assert(result.plume[0]<240)
 assert(result.talons[0]<140)
 assert(result.target[0]<131)
 assert(result.tailDepth[0]<.15)
 assert(result.wingReach[0]<82)
 assert(result.tailReach[0]<82)
 assert(result.tailNear[0]<-11)
})().catch(e=>{console.error(e);process.exitCode=1})
