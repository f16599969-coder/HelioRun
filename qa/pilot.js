import {objective} from '../src/missions.js'
import {guidePoint} from '../src/guardians.js'
import {dragonAim} from '../src/dragon.js'
import {evadeAim} from '../src/duel.js'
import {rescueAt,lockOn,skims,areaAt,gateData,trailAt,laneAt,bossStart,corePos} from '../src/course.js'
let ax=0,ay=0,boost=false,fire=false,prev=0
function send(code,on){
 dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
}
function change(v,prev,neg,pos){
 if(prev===v)return prev
 if(prev)send(prev>0?pos:neg,false)
 if(v)send(v>0?pos:neg,true)
 return v
}
export function aim(r){
 if(r.mini){const a=guidePoint(r);return a?[a.x,a.y]:[0,10]}
 if(r.dragon){const a=dragonAim(r);return a?[a.x,a.y]:[0,11]}
 if(r.duel){const a=evadeAim(r);return r.core?[a.x,a.y]:[0,8]}
 const s=r.s+r.velocity*.19
 const mark=objective(r)
 if(r.world===6){
   const m=r.mission
   if(m.pod)return [m.pod.x,2.5]
   return mark?[mark.x,m.hooked?mark.lift+1.7:2.35]:[0,7]
 }
 if(r.world>=6)return mark?[mark.x,mark.y]:[0,8]
 if(r.world===0&&r.mission.lift>0&&!r.wet&&r.s<2800)return [0,12.5]
 if(r.world===1)return mark&&mark.s-s<285?[mark.x,mark.y]:trailAt(s,true)
 if(r.world===2&&mark&&mark.s-s<455)return [mark.x,mark.y]
 if(r.world===3&&mark&&mark.s-s<265)return [mark.x,mark.y]
 const a1=rescueAt(r);if(a1)return [a1.x,a1.y]
 if(r.world===4&&s>bossStart-52){
   const p=corePos(s)
   if(r.laser&&Math.hypot(r.laser.x-p.x,r.laser.y-p.y)<7)p.x+=p.x>0?-8:8
   return [p.x,p.y]
 }
 const foe=lockOn(r)
 if(foe&&foe.rock)return [foe.x,Math.min(14,foe.y)]
 if(foe)return [foe.x,foe.y]
 const i=areaAt(s)
 if(i>=0)return [laneAt(s,i),.72]
 if(r.world>=2)return [0,7]
 const a=gateData[Math.max(0,r.next-1)],b=gateData[r.next]
 if(!b)return [0,8]
 if(b[0]-s<130&&b[0]-a[0]>165)return b.slice(1)
 const t=(1-Math.cos(Math.PI*Math.min(1,Math.max(0,(s-a[0])/(b[0]-a[0])))))*.5
 return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
}
export function guide(r,over,gun){
 const [x,y]=aim(r)
 const step=v=>Math.abs(v)<(r.mini?1.24:.51)?0:Math.sign(v)
 ax=change(step(x-r.x-r.vx*.089),ax,'KeyA','KeyD')
 ay=change(step(y-r.y-r.vy*.078),ay,'KeyS','Space')
 if(r.mini){
   const a=r.mini.attack
   over=!!r.mini.chase||!!a&&a.age>a.span-.37&&r.world!==10
   gun=!(r.world===11&&r.phase===1)&&r.core>0
 }
 const want=over??(r.energy>(boost?.12:.52)&&(r.s<bossStart-100||r.world>5)&&!r.free)
 const shoot=gun??!!(lockOn(r)||r.world===1&&r.energy>.36&&r.s%199<131||r.world===8)
 if(want!==boost){send('ShiftLeft',want);boost=want}
 if(shoot!==fire){send('KeyJ',shoot);fire=shoot}
}
