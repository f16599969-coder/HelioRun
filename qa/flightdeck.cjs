const check=require('node:assert/strict')
;(async()=>{
 const {newRun,step,doorDistance,borders}=await import('../src/course.js')
 const {dragonAim,dragonSafe}=await import('../src/dragon.js')
 const {guidePoint,safeZone}=await import('../src/guardians.js')
 const {assist}=await import('./ascend-pilot.js')
 const dt=1/120
 const tick=(r,input,fn=()=>{})=>step(r,dt,input,fn)
 for(let i=0;i<10;i++){
   for(const free of [true,false]){
     for(const touch of [false,true]){
       const r=Object.assign(newRun(free),{ship:i})
       let MAX=0
       for(let j=0;j<348;j++)tick(r,{boost:true,max:!touch},key=>{if(key==='max'&&!MAX)MAX=r.seconds})
       check(Math.abs(r.velocity-(i===9?218:i===6?210:155))<.076,'top speed '+i+' '+r.velocity)
       check(Math.abs(MAX-(touch?(i===9?.48:i===6?.54:.87):0))<.018,'entry '+MAX)
       check.equal(Math.round(3.6*r.velocity),i===9?785:i===6?756:558)
     }
   }
   const classic=Object.assign(newRun(true),{ship:i,maxEnabled:false})
   for(let j=0;j<412;j++)tick(classic,{boost:true,max:true})
   check(!classic.overdrive&&classic.velocity<78)
 }
 for(const x of [-64,-32,0,32,64])for(const y of [.67,2,9,21,39,43.9])for(const slope of [-.645,.645]){
    const a={x,y,slope,radius:7.624,kind:'slash'}
    const point=guidePoint({x,y,mini:{attack:a}})
    check(point.x>=-66&&point.x<=66&&point.y>=.67&&point.y<=44)
    check(safeZone(a,point.x,point.y))
 }
 for(const id of [0,6,9]){
    // Leave the 9th chapter in campaign mode and keep steering outwards
    // at full throttle throughout each defeat animation.
    const r=Object.assign(newRun(false,8),{drakeOnly:false,ship:id}),order=[]
    const laps=[]
    let dist=Infinity,max=0,last,hidden=0
    for(let i=0;i<120*900&&!r.done;i++){
       const d=r.dragon||r.mini,a=d?.attack,delta=doorDistance(r)
       let input
       if(r.relay){
         check(Math.abs(delta-(borders[r.world+1]-r.s))<1e-5)
         input=assist(r)
       }else if(d.dead){
         check(delta<=dist+.01);dist=delta
         max=Math.max(max,Math.abs(r.x))
         if(delta<2.88){
            last=Math.hypot(r.x,r.y-8)
            check(last<.54,'ship missed gate '+last)
         }
         input={x:r.world%2?1:-1,y:1,boost:true,max:true}
       }else if(r.world===14){
         check.equal(delta,Infinity);input=assist(r)
       }else{
         check.equal(delta,Infinity)
         const p=r.dragon?dragonAim(r):guidePoint(r)
         const boost=!!d.chase||!!a&&(r.dragon?a.ttl<.59&&dragonSafe(a,r.x,r.y):r.world!==10&&a.age>a.span-.297)
         input={target:p,fire:r.world!==11||r.phase!==1,boost,max:boost,nova:r.charge>=1&&!d.grace&&(r.world!==11||r.phase!==1)}
       }
       tick(r,input,(type,v)=>{
         if(type==='warp'){
            if(v<=12){
               check(!!last||last===0)
               check.equal(r.s,borders[v]);check(max>33)
               laps.push([v,max.toFixed(1),last.toFixed(3)])
            }else{
               check(r.s>=borders[v]&&r.s<borders[v]+2)
               check.equal(r.x,0);check.equal(r.y,8)
            }
            order.push(v)
            dist=Infinity;max=0;last=null
         }
       })
    }
    check.equal(r.done,'win')
    check.deepEqual(order,[9,10,11,12,13,14])
    check(last!=null&&last<.54)
    check.equal(r.mission.miniWins,4)
    console.log('PASS chained gates',id,laps,'last',last.toFixed(3))
 }
 console.log('PASS 40 boost configurations, standard cruise, 60 edge positions, outward steering during all exits')
})().catch(err=>{console.error(err);process.exitCode=1})
