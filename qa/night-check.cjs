// Component-level invariants for SP 01, the two wells and their pocket.
// Static coordinates, no player simulation, pilot input or device required.
const assert=require('node:assert/strict')
const {cos,sin,abs,hypot,min,max,PI}=Math
async function check(){
 const T=await import('three')
 const {makeCast,nightClear,nightEdge,nightExit,nightNames,patterns}=await import('../src/night-attacks.js')
 const {edgePoint}=await import('../src/strike-view.js')
 const {nightInfo,nightHP,nightStep,aim,lastDawn,nightGuide,counterSpan}=await import('../src/empress.js')
 const {newRun,names,corePos,lockOn}=await import('../src/course.js')
 const {automatic,topSpeed,spool}=await import('../src/drive.js')
 const {tickRift,riftPulse,riftField,captive,riftWindow,riftTime,riftCooldown,resetRift}=await import('../src/rift.js')
 const {novaTime,releaseWave,fireRound,sequences}=await import('../src/weapons.js')
 const {mothPose,eyespot,socketAt,eyeXY,camber}=await import('../src/moth-flight.js')
 const {createWuji,wellLift,wellBank}=await import('../src/wuji.js')
 const close=(a,b,epsilon=1e-6)=>assert.ok(Number.isFinite(a)&&abs(a-b)<epsilon,a+' vs '+b)
 const noOp=()=>{}
 assert.equal(names.length,15)
 assert.equal(nightInfo.hp,6000)
 assert.equal(nightInfo.parts.length,4)
 assert.equal(nightNames.length,45)
 assert.deepEqual(new Set(patterns.flat(2)),new Set(nightNames))
 assert.ok(topSpeed(10)>topSpeed(9)&&spool(10)<spool(9))
 const entity=(ship=10,h=0)=>{
   const r=newRun(false,15)
   Object.assign(r,{phase:h,ship,velocity:topSpeed(ship),core:nightHP.slice(h).reduce((n,v)=>n+v)})
   Object.assign(r.mini,{phaseTime:8.24,t:11.41,next:55,grace:0,wingL:h===1?nightHP[1]/2:0,wingR:h===1?nightHP[1]/2:0,guard:h===3?2:0})
   r.autoMax=automatic(r);aim(r,{})
   return r
 }
 // Frozen diagrams: the solid part of a telegraph, its two coloured edges,
 // the HUD's direction and the physics opening use one signed distance.
 let cases=0,zeroes=0,worst=0
 for(const kind of nightNames){
   for(const rage of [false,true])for(const x of [-72,-64,-12,0,13,62,72])for(const y of [.67,11,21,22,24,31,45.7,48])for(const i of [1,4]){
     const r={x,y},a=makeCast(r,kind,i,{x:-x+17,y:37-y},rage),q=nightExit(a,r)
     assert.ok(nightClear(a,x,y)<0,kind+' must require movement')
     assert.ok(q.y>=.67-1e-6&&q.y<=48&&abs(q.x)<=72,kind+' unreachable')
     assert.ok(nightClear(a,q.x,q.y)>.36&&nightClear(a,a.goal.x,a.goal.y)>0,kind+' unsafe cue')
     const ratio=max(abs(q.x-x)/30.68,abs(q.y-y)/19.74)/a.span
     assert.ok(ratio<.814,kind+' insufficient time: '+ratio)
     worst=max(worst,ratio)
     const n=a.shape>=7?116:a.shape===5?96:a.shape===6?44:84
     for(let j=0;j<n;j++){
        const [u,v]=edgePoint(a,j,n)
        close(nightClear(a,u+a.x,v+a.y),0,1e-5)
        zeroes++
     }
     cases++
   }
 }
 console.log('SP 01',nightNames.length,'patterns,',cases,'diagrams,',zeroes,'exact boundary points. Exit / warning',worst.toFixed(3))
 // A real Three.js transform at all six hinges must match the lock points,
 // regardless of banking, phase, the central mirror, or the gravity offset.
 let sockets=0
 for(let h=0;h<4;h++)for(let i=0;i<48;i++){
    const r=entity(10,h),d=r.mini
    r.x=52*cos(i*.531);r.y=23+21*sin(i*.72);r.s+=i*236
    d.t+=.129*i
    if(i%3===2)r.rift={age:.023+i*.1,world:15}
    if(h===2){d.trueSlot=i%3-1;d.trickAt=d.t-.13;d.oldSlot=(i+2)%3-1}
    const b=mothPose(r),node=new T.Group()
    node.position.set(b.x,b.y,-b.s)
    node.rotation.set(b.pitch,b.yaw,b.roll,'YXZ');node.scale.setScalar(b.scale)
    assert.equal(b.copies.length,h===2?2:0)
    for(let j=0;j<3;j++)for(const s of [-1,1]){
       const hinge=new T.Group(),w=b.wings[j*2+(s===1?1:0)]
       hinge.position.set(w.x,w.y,w.z);hinge.rotation.set(w.pitch,w.yaw,w.roll,'YXZ')
       hinge.scale.set(s*w.k,w.k,w.k);node.add(hinge)
       const [x,y]=eyeXY[j],p=hinge.localToWorld(new T.Vector3(x,y,camber(j,x,y)+1.083)),q=eyespot(b,s,j)
       close(p.x,q.x);close(p.y,q.y);close(p.z,-q.s);sockets++
    }
 }
 // The pocket is an independent resource, does not reset Q, cannot carry a
 // missed beat into a new phase, and returns the original space exactly.
 const power={4:14,5:68,8:148,9:39,10:54,11:158,14:186,15:222}
 for(const key of Object.keys(power))for(const fps of [20,60,144]){
   const world=Number(key),r=newRun(false,world)
   r.ship=10;r.core=1000;r.charge=.374;r.s=world===4?22800:r.s
   Object.assign(r.mini||r.duel||r.dragon||{},{t:7.92,grace:0})
   assert.ok(riftWindow(r),'pocket unavailable '+key)
   const events=[],emit=type=>events.push(type)
   tickRift(r,0,{rift:true},emit)
   let total=0
   for(let i=0;i<Math.round(fps*5.4);i++){
      tickRift(r,1/fps,{},emit)
      if(i===fps)close(riftField(r),1)
      total+=riftPulse(r,{hp:900},emit)
   }
   assert.equal(total,power[key]);assert.equal(events.filter(t=>t==='implode').length,1)
   assert.equal(events.filter(t=>t==='pierce').length,8)
   assert.equal(r.rift,null);assert.equal(r.charge,.374)
   const p={x:6,y:3,s:r.s+102}
   assert.deepEqual(captive(r,{...p}),p)
   tickRift(r,.001,{rift:true},emit);assert.equal(r.rift,null)
   assert.ok(r.riftCD>32);resetRift(r);assert.equal(r.riftCD,0)
 }
 const reactor=newRun(false,4)
 Object.assign(reactor,{x:22,y:26,s:22811,ship:10,rift:{age:1.056,world:4}})
 const oldPos=corePos(reactor.s),q=corePos(reactor.s,reactor),pin=lockOn(reactor)
 close(q.x,pin.x);close(q.y,pin.y);close(q.s,pin.s)
 assert.ok(abs(q.x-reactor.x)<abs(oldPos.x-reactor.x))
 reactor.rift.age=5.2
 assert.deepEqual(corePos(reactor.s,reactor),oldPos)
 assert.equal(riftTime,5.2);assert.equal(riftCooldown,38)
 assert.ok(!riftWindow(entity(9))&&!riftWindow(newRun(true)))
 const locked=entity();locked.mini.grace=.6
 assert.equal(riftWindow(locked),false)
 for(let i=0;i<=10;i++){
    const r=entity(i)
    assert.ok(fireRound(r,true,true).amount>0)
    if(i<2)continue
    let damage=0
    for(const t of sequences[i]){r.nova=novaTime-t;damage+=releaseWave(r)}
    if(i===10)assert.equal(damage,52)
    else assert.ok(damage<52)
 }
 const dual=entity();dual.rift={world:15,age:1,spent:false}
 let damage=0
 for(const t of sequences[10]){dual.nova=novaTime-t;damage+=releaseWave(dual)}
 assert.equal(damage,65)
 console.log(sockets,'animated sockets, 8 pocket profiles at 20/60/144 Hz, 11 loadouts')
 // One isolated event at a time. No advance() or piloting a level.
 const epsilon=1/120
 function impact(r,success,press=false){
    const d=r.mini,a=d.attack=makeCast(r,'prism',3)
    a.age=a.span-epsilon/2;a.total=a.step=1
    if(success){r.x=a.goal.x;r.y=a.goal.y}
    d.wasBoost=press
    nightStep(r,epsilon,{tapBoost:press,boost:press},noOp)
 }
 const f=entity(10,3)
 impact(f,true);assert.equal(f.mini.guard,1)
 impact(f,false);assert.equal(f.mini.guard,2);assert.equal(f.shield,3)
 impact(f,true);impact(f,true);assert.ok(f.mini.shieldDown>3.7)
 const g=entity(10,3);impact(g,true,true)
 assert.equal(g.mini.guard,0);assert.equal(g.mini.counters,1)
 assert.equal(g.core,nightHP[3]-26)
 const fake=entity(10,2)
 aim(fake,{pin:34})
 assert.ok(fake.mini.target.fake)
 const old=fake.core
 nightStep(fake,epsilon,{pin:34,fire:true},noOp)
 assert.equal(old,fake.core);impact(fake,true,true);assert.ok(fake.mini.reveal>0)
 const h1=entity(10,1)
 h1.mini.wingL=1;h1.core-=nightHP[1]/2-1
 nightStep(h1,epsilon,{pin:31,fire:true},noOp)
 assert.equal(h1.mini.target.key,32);assert.equal(h1.phase,1)
 for(let h=0;h<4;h++){
    const r=entity(10,h),d=r.mini
    assert.equal(automatic(r),h>0)
    assert.ok(counterSpan(r)>=counterSpan(entity(9,h)))
    r.core=1+nightHP.slice(h+1).reduce((n,v)=>n+v,0)
    if(h===1){d.wingL=1;d.wingR=0}
    const events=[]
    nightStep(r,epsilon,{pin:h===1?31:h===2?35:30+h,fire:true},(type,v)=>events.push(type))
    assert.ok(events.includes('shatter'))
    if(h===3){
      assert.equal(r.core,0);assert.ok(d.dead)
      d.dead=lastDawn-.001;nightStep(r,epsilon,{},noOp)
      assert.equal(r.done,'win');assert.equal(r.nightMedal,5)
    }else{
      assert.equal(r.phase,h+1);assert.ok(d.grace>2)
      assert.equal(r.core,nightHP.slice(h+1).reduce((n,v)=>n+v,0))
      assert.ok(automatic(r));assert.ok(nightGuide(r,false).text)
      assert.ok(!riftWindow(r))
    }
 }
 console.log('Phase gates, single / double guard break, mirror miss, separate victory and medals')
const vessel=createWuji(null),base=new T.Group()
base.add(vessel.root)
const samples=[];
vessel.root.traverse(o=>{if(o.isMesh&&!o.userData.fx){
 const pts=o.geometry.attributes.position;
 const v=new T.Vector3();
 for(let j=0;j<pts.count;j+=o.name.includes('Folded')?103:19){
   v.fromBufferAttribute(pts,j)
   samples.push([o.matrixWorld.elements,v.x,v.y,v.z])
 }
}})
let low=10;
for(const y of [.67,.9,1.3,1.6,1.95,2.21,2.54,2.93,3.21,3.55,3.88,4.02]){
 let min=10,combo
 for(const steer of [-1,0,1])for(const tilt of [-1,1])for(const ma of [0,.45,.82,1])for(const nova of [0,1])for(let t=0;t<=18;t+=.71){
  const pitch=tilt*Math.min(.201,.051+.29*(y-.67))+.027,turn=-steer*Math.min(.562,(y-.28-1.8*Math.max(0,pitch))/2.96)
  const smooth=a=>a*a*(3-2*a),clamp=a=>Math.max(0,Math.min(a,1))
  base.rotation.set(pitch,-steer*.153,turn*wellBank(y),'YXZ')
  base.position.y=y+wellLift(y)
  vessel.update(t,0,ma,steer,tilt,0,ma,nova,false,y)
  base.updateMatrixWorld()
  for(const [M,x,v,z] of samples){
   const h=M[1]*x+M[5]*v+M[9]*z+M[13];
   if(h<min){combo=[steer,tilt,ma,nova,t.toFixed(2)];min=h}
  }
 }
 low=Math.min(min,low)
 assert.ok(min>.186,'clearance: '+y+' '+min+' '+combo.join(' '))
}
 assert.equal(vessel.root.userData.ambientBake,true)
 console.log('Baked ambient occlusion, '+samples.length+' support points per pose, minimum sampled height '+low.toFixed(3))
}
check().catch(e=>{console.error(e);process.exitCode=1})
