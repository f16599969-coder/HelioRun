const fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const T=await import('three'),{sculpture}=await import('../src/bestiary.js'),{bindRaptor,raptorRig}=await import('../src/phoenix-rig.js')
 const {phoenixPath,fallOfPhoenix,heartSocket}=await import('../src/phoenix-flight.js')
 const {vertexOnWing,edgeIds}=await import('../src/phoenix-wake.js')
 const mesh=f=>fs.readFileSync('assets/'+f+'.bin').toString('base64')
 const g=bindRaptor(sculpture(mesh('firebird')),mesh('solar-wings'))
 const rig=raptorRig()
 const A=new T.Vector3(),M=new T.Matrix4(),S=new T.Vector3(),R=new T.Euler()
 const lo={},heights={},mx={},nearest={},bound={}
 const total=+process.env.N||7200
 for(let j=0;j<total;j++){
    const t=j*.0133+2.6,phase=j%2*2
    const mode=['soar','blaze','slash','glide'][Math.floor(j/2)%4]
    const motion={kind:mode,side:Math.sin(j*2.321)>0?1:-1,span:2.12,started:t-(j*.23%3.38)}
    const b=phoenixPath(t,0,j%3?66:-66,.67,phase,0,0,0,{motion,phaseTime:6})
    rig.set(b,t)
    M.makeRotationFromEuler(R.set(b.pitch,b.yaw,b.roll,'YXZ')).scale(S.setScalar(b.scale)).setPosition(b.x,b.y,-b.s)
    let low=999,far=0,gap=999,pin=0
    const check=id=>{
       vertexOnWing(g,rig.palette,id,A).applyMatrix4(M)
       assert(Number.isFinite(A.lengthSq()))
       if(A.y<low){low=A.y;pin=id}
       far=Math.max(far,Math.abs(A.x));gap=Math.min(gap,-A.z)
    }
    for(const i of edgeIds)check(i)
    for(let i=j%509;i<g.attributes.position.count;i+=509)check(i)
    if(low<(lo[mode]??Infinity)){
       lo[mode]=low;bound[mode]=[t,pin,b.y,b.roll,b.plunge,b.pitch,motion.side]
    }
    mx[mode]=Math.max(mx[mode]||0,far)
    nearest[mode]=Math.min(nearest[mode]||1000,gap)
    heights[mode]=(heights[mode]||0)+(low< -4.7)
    const dead=fallOfPhoenix({dead:0,deathPose:b,deathAt:0},{s:0})
    for(const key of Object.keys(b))assert(Math.abs(dead[key]-b[key])<1e-8,'first-death-frame jump '+key)
    assert(heartSocket(b).every(Number.isFinite))
 }
 console.log('poses',total,'wing minima',lo,'crossings',heights,'outermost',mx,'distance',nearest)
 if(process.argv.includes('--detail'))console.log(bound)
 assert(Math.max(...Object.values(heights))===0,'a primary feather pierced the cloud surface')
 assert(Math.max(...Object.values(mx))<82)
 assert(Math.min(...Object.values(nearest))>11)
})().catch(e=>{console.error(e);process.exitCode=1})
