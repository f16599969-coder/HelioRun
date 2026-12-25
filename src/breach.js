import {clamp,smooth,mix} from './noise.js'
const {sin,cos,exp,PI}=Math
const up=u=>smooth(clamp(u))
// The whale pushes up from negative buoyancy, coasts over the crest,
// then loses momentum progressively under water. Position AND velocity
// match at release and on re-entry. Distances scale with the skeleton.
function height(t){
 const crest=1.575,h=13.7,g=15.1,lift=.38,entry=2.95
 const free=u=>h-.5*g*(u-crest)**2
 if(t<lift){
   const u=t/lift
   return mix(-1.72,free(lift),smooth(u))+(u*u*u-u*u)*lift*g*(crest-lift)
 }
 if(t>entry)return free(entry)-g*(entry-crest)*(1-exp(-.898*(t-entry)))/.898
 return free(t)
}
export function poseAt(t){
 const drive=up(t/.586),roll=up(t/1.57)*(1-up((t-1.68)/1.81))
 const pitch=.041+.678*drive-1.364*up((t-.497)/2.34)+.548*up((t-3.09)/1.328)
 const travel=12.94*(t-.435*(1-exp(-t/.435)))
 return {pitch,roll,travel,h:height(t),lift:up(t/.52)*(1-up((t-3.41)/.856))}
}
// Solve for the tip of the lower jaw intersecting the surface in model
// space, so that a different whale size never shifts the splash sound.
function contactAfter(p,from,to){
 let lo=from,hi=to
 for(let i=0;i<21;i++){
   const mid=(lo+hi)*.5
   if(skinPoint(mid,-1,...p).y>0)lo=mid
   else hi=mid
 }
 return hi
}
const jaw=[-.031,-.137,6.472],chest=[0,-1.433,.91],tail=[-1.28,1.77,-6.64]
export const whaleContact=contactAfter(jaw,1.67,2.86)
export const bodyContact=contactAfter(chest,2.14,3.54)
export const tailContact=contactAfter(tail,3.1,4.1)
export function breach(t,side,scale,x,z,bob=0,phase=0){
 const p=poseAt(t),t0=1-up(t/.44),s=scale*.25
 const y=p.h*s+bob*t0
 const yaw=-side*(1.556+.137*up(t/2.61)+.024*t0*sin(phase*.51))
 const roll=side*(.064*sin(phase)*t0-.63*p.roll)
 const pitch=p.pitch+.019*t0*cos(phase*.57)
 return {x:x-side*p.travel*s,y,z:z-p.travel*.094*s,yaw,pitch,roll,speed:p.lift}
}
export function impactPoint(t,side,scale,x,z,part){
 const [X,Y,Z]=part==='jaw'?jaw:part==='tail'?tail:chest
 const p=skinPoint(t,side,-side*X,Y,Z)
 return {x:x+p.x*.25*scale,z:z+p.z*.25*scale}
}

// Evaluate an attached point in the same local frame as the whale vertex
// shader. Use the body transform at release, not the current transform, so
// the spray follows a ballistic path after it has left the animal.
export function skinPoint(t,side,x,y,z){
 const a=breach(t,side,4,0,0),tail=up((-z-.1)/6.8)
 const lag=t-.094*Math.max(0,-z)
 const lift=-.212+.211*exp(-8*(lag-.24)**2)+.235*exp(-2.61*(lag-1.37)**2)-.316*up((lag-2.25)/1.09)
 const q=tail*lift,dy=y+.134,dz=z+1.12
 const fin=up((Math.abs(x)-1.11)/2.86)*up((z+.21)/1.18)*(1-up((z-2.83)/.49))
 y=cos(q)*dy-sin(q)*dz-.134;z=sin(q)*dy+cos(q)*dz-1.12
 const s=Math.sign(x),paddle=s*(.241+.342*sin(t*1.56+s*.291)-.193*up((t-1.57)/1.11))*fin
 const w=a.roll+paddle,h=x*sin(w)+y*cos(w)
 x=x*cos(w)-y*sin(w)
 const length=-sin(a.pitch)*h+cos(a.pitch)*z
 return {x:a.x+4*(x*cos(a.yaw)+sin(a.yaw)*length),
  y:a.y+4*(cos(a.pitch)*h+sin(a.pitch)*z),z:a.z+4*(-x*sin(a.yaw)+cos(a.yaw)*length)}
}
