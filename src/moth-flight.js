// Shared kinematics of 蚀星蝶皇. All six hinge frames are in YXZ order.
// Geometry, attack emitters, cursor picks and projectiles sample these frames.
import {clamp,smooth,mix} from './noise.js'
import {captive} from './rift.js'
const {sin,cos,PI,exp,min,max,atan2}=Math,ease=x=>smooth(clamp(x))
export const eyeXY=[[19.8,10.64],[15.1,-7.75],[8.4,13.74]]
export function camber(j,x,y){
 const d=j===0?34:j===1?27:21,u=x/d
 return (j===0?2.47:j===1?1.98:1.27)*sin(u*PI)+.074*y-.049*x+.34*sin(y*.24+x*.11)
}
export function rotateYXZ(p,x,y,z){
 const X=x*cos(p.roll)-y*sin(p.roll),h=y*cos(p.roll)+x*sin(p.roll)
 const Y=h*cos(p.pitch)-z*sin(p.pitch),w=h*sin(p.pitch)+z*cos(p.pitch)
 return [X*cos(p.yaw)+w*sin(p.yaw),Y,w*cos(p.yaw)-X*sin(p.yaw)]
}
export function socketAt(b,x,y,z){
 const [u,v,w]=rotateYXZ(b,x,y,z)
 return {x:b.x+u*b.scale,y:b.y+v*b.scale,s:b.s-w*b.scale}
}
export function wingPoint(b,j,side,x,y,z){
 const q=b.wings[2*j+(side>0?1:0)]
 const [u,v,w]=rotateYXZ(q,side*x*q.k,y*q.k,z*q.k)
 return socketAt(b,q.x+u,q.y+v,q.z+w)
}
export function eyespot(b,side,j=0){
 const [x,y]=eyeXY[j]
 return wingPoint(b,j,side,x,y,camber(j,x,y)+1.083)
}
export function rhythm(t,p,phaseTime){
 // Integrate across each transition to preserve the flap angle.
 const d=[.098,.593,.836,1.36][p]
 return t*2.37+d*(phaseTime-.41*(1.-exp(-phaseTime/.41)))+.298*sin(.847*t)
}
function hinges(t,p,b){
 const a=b.beat,w=b.wind,raise=b.lift,open=b.bloom
 b.wings=[]
 for(let j=0;j<3;j++)for(const sign of [-1,1]){
   const q=a-j*.69+sign*(.083+.09*b.roll),v=sin(q)-.147*sin(2*q)
   const strength=(j===0?.54:j===1?.423:.67)*(1.+.32*raise-.48*w)*(p===3?.58:p===1?.834:.94)
   const flap=(j===2?.255:.129)+strength*v-.281*w+.214*raise+.114*cos(t*1.53+j)
   const k=j===2?b.apotheosis:j?1:1
   b.wings.push({
     x:sign*[1.51,1.26,.83][j],y:[1.12,-.57,2.2][j],z:[.43,-.71,-1.27][j],
     pitch:(j===1?-.159:.117)*cos(q)-.111*raise,
     yaw:sign*mix(1.249,flap,open),
     roll:sign*((j===1?-.094:j===2?.089:.011)+.097*cos(q)+.031*sin(.82*t)+.115*w+(j===1?-.16:.18)*(1-open)),
     k:k*(.87+.13*open)
   })
 }
 return b
}
export function mothPose(r,tour=false,tourTime=0){
 const d=r.mini,p=r.phase,t=tour?tourTime:d.t,pt=tour?7:d.phaseTime
 const beat=rhythm(t,p,pt)
 const a=tour?null:d.attack,wind=tour?.37+.16*sin(t):a?ease((a.age/a.span-.17)/.69):d.wind||0
 const opening=tour?1:ease((pt+.141)/(p?1.146:2.11))
 const reveal=p===3?opening:0,dead=tour?0:d.dead||0
 const lift=tour?0:(a?sin(PI*clamp(a.age/a.span)):0)+.73*(d.recoil||0)
 const recoil=tour?0:d.recoil||0
 const breath=sin(t*1.44)*1.6+cos(beat-.89)*.851
 const duration=tour?0:1-opening,from=!tour&&d.originPose
 // The larger the wings, the less roll and depth are needed to suggest
 // a forward strike. Keep the hinge targets on the far side of the pilot.
 const tempo=[.964,1.183,1.29,1.43][p]
 const slip=sin(tempo*t+.406*sin(.976*t)+.124*sin(1.97*t))
 const delta=[18.42,19.36,10.11,24.28][p]
 const groupX=[.45,.439,.633,.537][p]*r.x+delta*slip
 const wrath=p===3&&!tour?ease((.17-r.core/d.cap)/.092):0
 const giant=[1.112,1.774,1.094,2.614][p]+.356*wrath
 const y=16.5+.316*r.y+breath+4.13*sin(.661*t+.83)+3.23*lift+7.6*duration
 const z=[103.3,99.2,97.4,97.1][p]+6.7*cos(.976*t+1.21)-wind*(p===3?8.83:9.51+1.22*p)+recoil*4.5+duration*(p?16:66)
 const pos=(slot,h)=>{
    const x=groupX+slot*(49.46+3.3*sin(1.643*t))
    const b={x,y:y+slot*5.65*cos(1.26*t)+absSlot(slot)*1.68,s:r.s+z+absSlot(slot)*3.1,
      beat:beat+h,wind,lift,bloom:opening,pitch:.079+.077*sin(t*.74)-.126*lift-.055*wind,
      yaw:(atan2(r.x-x,z)*.688+.124*sin(t*1.08)+.051*sin(beat))*(p===3?.57:1),
      roll:(.149*sin(t*1.84)+.146*cos(.877*t)+.107*slot)*(p===1?.64:p===3?.63:1),
      scale:giant*(.859+.141*opening)*(1+.033*wind),
      apotheosis:reveal,slot}
    if(from&&pt<1.57){
       const f=ease(pt/1.57)
       b.x=mix(from.x,b.x,f);b.y=mix(from.y,b.y,f)+10.5*sin(f*PI)
       b.s=r.s+mix(from.depth,b.s-r.s,f)+18*sin(f*PI)
       b.roll=mix(from.roll,b.roll,f)+(p===2?-.39:.422)*sin(f*PI)
       b.scale=mix(from.scale,b.scale,f)
    }
    return b
 }
 function absSlot(n){return n<0?-n:n}
 const mirrors=p===2&&!tour&&!dead
 const slot=mirrors?d.trueSlot:0
 const b=pos(slot,0)
 let copies=[]
 if(mirrors){
    // Fade and cross the copies while the crown moves continuously. A pin
    // identifies a lane, not a permanent tag on the true creature.
    const ratio=ease((t-d.trickAt)/.656)
    if(ratio<1){
       const before=pos(d.oldSlot,0)
       b.x=mix(before.x,b.x,ratio);b.y=mix(before.y,b.y,ratio)+10*sin(PI*ratio)
       b.s-=9*sin(PI*ratio);b.roll+=.24*sin(PI*ratio)
    }
    for(const i of [-1,0,1])if(i!==slot){
       const q=pos(i,1.76+.69*i)
       if(i===d.oldSlot&&ratio<1){
          const before=pos(slot,0)
          q.x=mix(before.x,q.x,ratio);q.y=mix(before.y,q.y,ratio)-8*sin(PI*ratio);q.s+=12*sin(PI*ratio)
       }
       q.opacity=(.61+.09*cos(t*3.62+i))*(1-.84*clamp((d.reveal||0)*2))*opening
       copies.push(hinges(t,p,q))
    }
 }
 if(tour){
    b.x=0;b.y=0;b.s=0;b.scale=1;b.yaw=-.076+.117*sin(t*.636)
    b.roll=.066*sin(t*.806);b.pitch=.047;b.beat=1.517*t+.44;b.bloom=1
 }
 if(dead&&d.fall){
    const f=d.fall,g=ease(dead/3.1),curl=ease((dead-.53)/2.45)
    Object.assign(b,{x:f.x+5.24*sin(g*PI),y:f.y+13.4*sin(g*PI)+9*g,
       s:r.s+f.depth-15.3*sin(PI*g)+19.71*g,roll:f.roll+.73*g,pitch:f.pitch-.49*g,
       yaw:f.yaw-.66*curl,scale:f.scale*(1-curl)**.72,wind:0,lift:.36*(1-g),bloom:1-.89*curl,
       beat:f.beat+2.67*(1-exp(-1.89*dead))})
 }else if(!tour)captive(r,b)
 b.copies=copies
 return hinges(t,p,b)
}
