import {clamp,smooth} from './noise.js'
// A captive keeps its own animation, hit sockets and attack clock. All times are
// simulation seconds; pausing, menus and tab visibility cannot consume a charge.
export const riftTime=5.2,collapseTime=4.69,riftCooldown=38
const budgets={4:14,5:68,8:148,9:39,10:54,11:158,14:186,15:222}
const beats=[.69,1.24,1.79,2.34,2.89,3.44,3.99,collapseTime]
export const fieldStrength=a=>smooth(clamp(a/.67))*smooth(clamp((riftTime-a)/.507))
export const riftField=r=>r.rift?fieldStrength(r.rift.age):0
export function hasRift(r){
 return r.ship===10&&!r.free&&!!budgets[r.world]&&!!(r.core||r.rift)&&
    (r.world===4?r.s>=22400&&r.s<23880:!!(r.duel||r.dragon||r.mini))
}
export function riftWindow(r){
 const d=r.mini||r.dragon||r.duel
 return hasRift(r)&&r.core>0&&!d?.grace&&!d?.chase&&(!r.duel||d.t>=.94)&&!r.done
}
export function resetRift(r){
 r.rift=null;r.riftCD=0;r.riftKey=false
}
export function tickRift(r,dt,input,event){
 const pressed=input.rift&&!r.riftKey
 r.riftKey=!!input.rift
 r.riftCD=Math.max(0,(r.riftCD||0)-dt)
 const v=r.rift
 if(v){
   if(r.world!==v.world){resetRift(r);return}
   v.age+=dt
   if(!r.core&&v.age<collapseTime){v.age=collapseTime;v.spent=true;event('implode')}
   if(v.age>=riftTime)r.rift=null
 }else if(pressed&&riftWindow(r)&&!r.riftCD){
   r.rift={age:0,world:r.world,beat:0,spent:false,at:r.s}
   r.riftCD=riftCooldown
   event('tear')
 }
}
// Fractional totals are rounded cumulatively. A missed pulse during an armored
// transformation is never banked against a fresh body or a fleeing guardian.
export function riftPulse(r,p,event){
 const v=r.rift
 if(!v||v.spent||v.age<beats[v.beat])return 0
 const i=v.beat++,last=i===beats.length-1
 if(last){v.spent=true;event('implode')}
 if(!p||!riftWindow(r))return 0
 const n=budgets[r.world],amt=(last?n:Math.round((i+1)*.088*n))-Math.round(i*.088*n)
 v.impact=v.age
 event('pierce',p)
 return amt
}

// Apply the attractor before evaluating the articulated hit sockets. Keeping
// this in world space aligns lock-on, particles and the actual captured mesh.
export function captive(r,b){
 const strength=riftField(r)
 if(!strength||!r.core||r.mini?.chase)return b
 const a=r.rift.age,k=strength*(.58+.1*Math.cos(3.1*a))
 const depth=b.s-r.s
 b.x+=k*(r.x+Math.sin(2.03*a)*4.1-b.x)
 if(r.world!==9)b.y+=k*.61*(r.y+8.8+Math.cos(2.03*a)*2.6-b.y)
 const rise=clamp((depth-63)*.32,0,14)
 b.s+=strength*(9.3*Math.sin(3.72*a)*Math.exp(-a*.94)-rise+6.1*clamp((a-4.13)*1.68))
 if(b.depth!=null)b.depth=b.s-r.s
 return b
}
