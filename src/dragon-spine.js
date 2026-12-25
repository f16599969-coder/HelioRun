import * as T from 'three'
import {links,rest} from './vertebra.js'
import {clamp,mix,smooth} from './noise.js'
const {cos,sin,max,min,tanh}=Math
const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0),Z=new T.Vector3(0,0,1)
const curveStep=u=>smooth(clamp(u))
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion()
const axis=new T.Matrix4(),X=V(),Y=V()
function orient(forward,side,result){
 X.copy(side).addScaledVector(forward,-side.dot(forward)).normalize()
 Y.crossVectors(forward,X).normalize()
 return result.setFromRotationMatrix(axis.makeBasis(X,Y,forward))
}
const inverse=rest.map((v,i)=>orient(V().subVectors(rest[max(0,i-1)],rest[min(i+1,links-1)]).normalize(),right,Q()).invert())
// Poses share neck landmarks. Extend along the line of flight to spit,
// lift the second curve to wheel and double back to frame the eclipse.
const rise=[
 [0,0,0],[.021,-.704,.025],[.436,-1.338,-.172],[1.311,-1.676,-.77],
 [2.47,-1.36,-1.45],[3.35,-.634,-2.39],[3.98,.451,-3.29],[4.046,1.687,-4.37],
 [3.366,2.75,-5.638],[2.064,3.166,-6.108],[.697,2.98,-6.426],[-.66,2.31,-6.55],
 [-1.987,1.186,-6.13],[-3.331,.673,-5.372],[-4.791,1.274,-4.545],[-5.323,2.906,-4.08]
]
const stream=[
 [0,0,0],[-.091,-.538,-.449],[.139,-.974,-1.183],[1.191,-1.254,-2.37],
 [2.09,-.892,-3.38],[2.592,.046,-4.143],[2.094,1.1,-5.311],[1.02,1.679,-6.428],
 [-.577,1.69,-6.839],[-1.88,.911,-6.791],[-3.11,-.109,-6.194],[-4.17,-.878,-5.227],
 [-5.268,-1.084,-4.486],[-6.11,-.556,-3.47],[-6.16,.417,-2.531],[-5.606,1.639,-1.94]
]
const eclipse=[
 [0,0,0],[.029,-.649,.131],[.447,-1.438,.19],[1.51,-2.051,.06],
 [2.862,-1.841,-.627],[3.69,-.811,-1.756],[4.067,.658,-2.174],[3.762,2.116,-2.347],
 [2.452,3.227,-2.166],[.569,3.677,-2.266],[-1.148,3.557,-2.505],[-2.796,2.673,-2.462],
 [-3.942,1.172,-2.117],[-4.112,-.406,-1.562],[-3.316,-1.756,-1.463],[-1.708,-2.511,-1.42]
]
// On the map the dragon coils behind the pearl. Keep the long tip to
// the left of the horns and clear of the close foreground ship.
const repose=[
 [0,0,0],[.018,-.612,-.087],[.301,-1.198,-.416],[1.045,-1.38,-.914],
 [2.013,-1.157,-1.664],[2.784,-.669,-2.716],[2.871,.2,-3.852],[2.134,.73,-4.989],
 [1.163,1.094,-5.931],[-.182,1.12,-6.51],[-1.642,.84,-6.625],[-2.95,.301,-6.316],
 [-3.972,-.36,-5.343],[-4.39,-.959,-4.116],[-4.139,-1.26,-2.711],[-3.256,-.844,-1.69]
]
// Low gain at the root, then a delayed copy of the head's actual history.
// A separate harmonic steers the tail, which is free to overtake a bend.
function historyAt(frames,t,out){
 let i=0
 while(i<frames.length-2&&frames[i+1].t>t)i++
 const p=frames[i],q=frames[min(i+1,frames.length-1)]
 const f=p===q?0:clamp((p.t-t)/(p.t-q.t))
 for(const key of ['x','y','depth','roll','turn','shock'])out[key]=mix(p[key],q[key],f)
}
export function serpentSpine(){
 const scaffold=rise.map(V),smoothPoints=scaffold.map(V),curve=new T.CatmullRomCurve3(scaffold)
 const pos=rest.map(V),turns=rest.map(Q),offset=rest.map(V)
 const forward=V(),side=V(),previous=V(),head=Q(),delta=Q(),q=new T.Euler(),past={}
 const tangent=rest.map(V),guide=rest.map(V),aim=V()
 const oldHeading=Q(),identity=Q(),prior=Q()
 let lastTime=-100,seen=null
 const muzzleAxis=Q().setFromAxisAngle(up,-.51)
 curve.arcLengthDivisions=181
 function pose(t,d,b,hit,factor){
   const {roll,pitch,yaw,night,red,change}=b
   const dead=d?.dead||0
   const draw=d?.arch||0,dash=d?.extension||0
   const swing=d?.bank??b.swing,slash=d?.reach??b.slash
   const a=d?d.flow:t*.841,fall=curveStep((dead-.36)/3.361),sign=d?.fallFrom?.dir||1
   const phase=.519*a+.573+red*.914
   const streamMix=curveStep(.411+.386*sin(phase)+.214*red+.36*dash+.19*slash)
   const ringMix=curveStep(.24+.26*cos(phase*.842)+.47*night-.11*red+.28*draw-.43*dash+.41*change)
   const tilt=.34*cos(.567*a)+.166*sin(.946*a-.47)+.121*draw+.163*dash
   const wheel=.41*sin(a*.779-.526)+.23*cos(.351*a)+.118*red+.19*change
   let length=0
   for(let i=0;i<scaffold.length;i++){
      const A=rise[i],B=stream[i],C=eclipse[i],p=scaffold[i]
      const f=i/(scaffold.length-1),k=curveStep((i-1)/4.68),pulse=curveStep(i/5.81)
      if(b.gallery){
         const [cx,cy,cz]=repose[i],tip=curveStep((i-9)/6),v=a*1.252-f*8.23
         p.set(cx+k*(.338*sin(v-.46)+.231*cos(a*.744+2.1*f)+tip*.56*sin(a*.897)),
               cy+k*(.296*sin(v+.871)+.229*sin(.801*a-4.92*f)+.76*tip*cos(v*.842)),
               cz+k*(.517*cos(v*.91)+.468*tip*sin(v*1.323)))
         p.applyAxisAngle(up,.162*sin(.71*a)*pulse)
         p.applyAxisAngle(Z,(.076*cos(.71*a)+.064*sin(v*.799))*pulse)
         continue
      }
      const x=mix(mix(A[0],B[0],streamMix),C[0],ringMix)
      const y=mix(mix(A[1],B[1],streamMix),C[1],ringMix)
      const z=mix(mix(A[2],B[2],streamMix),C[2],ringMix)
      const angle=a*(1.164+.132*sin(f*.82)) - f*9.54
      const sweep=.348*cos(angle*.81)+.54*sin(1.562*a-f*10.91)+.138*cos(.953*a-f*17.72)
      const whip=sin(1.721*a-11.76*f+.437)
      const end=curveStep((i-8)/7)
      const extrude=.426*draw+.132*hit
      // Reversing a coil passes through an extended S. The returning
      // wave takes longer to reach the tail than it does the shoulders.
      const dir=tanh(2.18*cos(.416*a-.658*f+.19*sin(.914*a)))
      const open=(1-dir*dir)*pulse
      const unfold=1.71*sin(i*.619+.23)+.71*sin(i*.842-.524*a)
      p.set(x*dir*(1.05+.086*red-.036*night)+k*sweep+end*.312*whip+open*unfold,
         y*(.94+.236*night-.119*open)+k*(.239+.616*f)*sin(angle)+end*.484*whip-.1*k*red,
         mix(z,-.865*i+.312*sin(angle),open)+k*(.466*cos(angle*.81)+end*.824*cos(1.62*a-13.31*f)+extrude))
      p.applyAxisAngle(up,tilt*pulse*(1-.413*open))
      const lift=wheel*pulse+.307*swing*curveStep(i/4)*sin(f*4.1)+.14*roll
      p.applyAxisAngle(Z,lift+sign*.948*fall*curveStep((i-1)/6))
      if(d&&i){
         const t=d.t-.19*f-3.521*f**1.23
         historyAt(d.history,t,past)
         const follow=curveStep(i/3.93)*(.721+.254*fall)/factor
         p.x+=follow*(past.x-b.x)+k*.176*past.turn
         p.y+=follow*(past.y-b.y)+k*.213*past.shock
         p.z+=follow*(b.depth-past.depth)-.31*past.shock
      }
      // Prevent the outside of a fast swing from crossing the muzzle.
      if(i>=4&&p.z>-.74)p.z=-.74+1.679*Math.tanh((p.z+.74)/1.679)
   }
   // Low-pass the backbone in space as well as time. This avoids the
   // abrupt half-roll a spline can introduce where a loop closes tightly.
   const last=scaffold.length-1
   for(let j=0;j<2;j++){
      for(let i=1;i<last;i++){
         const f=.142+.114*curveStep((i-4)/7)
         smoothPoints[i].copy(scaffold[i]).multiplyScalar(1-2*f)
            .addScaledVector(scaffold[i-1],f).addScaledVector(scaffold[i+1],f)
      }
      for(let i=1;i<last;i++)scaffold[i].copy(smoothPoints[i])
   }
   for(let i=1;i<=last;i++){
      length+=scaffold[i].distanceTo(scaffold[i-1])
   }
   // Compensate large compressions of the guide curve. Only the outer
   // links extend with the sweep, keeping the shoulders and knees solid.
   const scale=clamp(15.38/length,.547,1.614)
   for(let i=1;i<scaffold.length;i++)scaffold[i].multiplyScalar(mix(1,scale,curveStep(i/4)))
   curve.updateArcLengths()
   const ratio=clamp(13.4492/curve.getLength(),.84,1.04)
   for(let i=0;i<links;i++){
      const k=i/(links-1)
      curve.getPointAt(k*(ratio+(1.-ratio)*k),pos[i])
   }
   // The final bend is a flexible chain. Constrain its change of
   // direction per link and per second, then integrate along the tangents.
   // This keeps individual tail scales from reversing through one another
   // as a coil folds back on itself during a charge.
   const elapsed=t-lastTime
   const continuous=seen===d&&elapsed>=0&&elapsed<.25
   seen=d;lastTime=t
   for(let i=1;i<links;i++)guide[i].subVectors(pos[i],pos[i-1])
   for(let i=1;i<links;i++){
      const len=clamp(guide[i].length(),.204,.263)
      aim.copy(guide[i]).normalize()
      const h=tangent[i]
      if(i>2){
         const p=tangent[i-1],k=curveStep((.956-p.dot(aim))/.854)
         aim.lerp(p,k*.647).normalize()
      }
      if(continuous&&i>3){
         const dot=clamp(h.dot(aim),-1,1)
         const angle=Math.acos(dot)
         if(angle>.0001){
            const blend=1-Math.exp(-elapsed*(77-49*curveStep(i/62)))
            const f=min(blend,10.12*elapsed/angle)
            oldHeading.setFromUnitVectors(h,aim).slerp(identity,1-f)
            h.applyQuaternion(oldHeading).normalize()
         }
      }else h.copy(aim)
      pos[i].copy(pos[i-1]).addScaledVector(h,len)
   }
   head.setFromEuler(q.set(pitch,yaw,roll,'YXZ')).multiply(muzzleAxis)
   for(let i=0;i<links;i++){
      const rotation=turns[i],k=i/(links-1)
      const reach=i<7?1:2
      forward.subVectors(pos[max(i-reach,0)],pos[min(i+reach,links-1)]).normalize()
      if(!i){
         // The first tangent is almost vertical. Seed it with a body axis,
         // independent of the skull turning to track a moving pilot.
         side.copy(right).applyAxisAngle(up,.371*yaw).applyAxisAngle(Z,.267*roll)
         side.addScaledVector(forward,-side.dot(forward)).normalize()
      }else side.applyQuaternion(delta.setFromUnitVectors(previous,forward)).normalize()
      previous.copy(forward)
      if(continuous&&i>7)prior.copy(rotation)
      orient(forward,side,rotation).multiply(inverse[i])
      const torso=.249*sin(a-8.17*k)+.731+1.524*curveStep((i-14)/15)-.96*curveStep((i-45)/14)
      rotation.premultiply(delta.setFromAxisAngle(forward,(torso+.27*swing+.137*draw)*curveStep(i/18)))
      if(i<8)rotation.slerp(head,1-curveStep(i/8))
      else if(continuous){
         // Parallel transport can accumulate a fast roll at the very tip.
         // Keep a full untwist spread over at least a third of a second.
         const angle=prior.angleTo(rotation),limit=9.24*elapsed
         if(angle>limit)rotation.slerp(prior,1-limit/angle)
      }
      offset[i].copy(rest[i]).applyQuaternion(rotation).negate().add(pos[i])
   }
 }
 return {pose,pos,turns,offset}
}
