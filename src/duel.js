import {riftPulse,captive} from './rift.js'
import {engage} from './drive.js'
import {grant} from './merits.js'
import {fireRound,startCast,frostWave,releaseWave} from './weapons.js'
import {clamp,smooth} from './noise.js'
export const titanHP=540
export const stages=['折断双翼','击碎星冠','摧毁主眼']
export const objective=r=>r.phase===0?(r.duel.side<0?'左翼':'右翼'):r.phase===1?'星冠':'主眼'
const {sin,cos,abs,hypot}=Math
export function enterDuel(r){
 r.duel={t:0,phaseTime:0,left:90,right:90,side:-1,body:null,target:null,grace:0,next:4.25,attack:null,shots:0,dodged:0,hits:0,follow:0,pinLife:0,lockAfter:0,lastHit:null,chain:0,exit:Infinity,boost:0,parry:0,hitFlash:0}
 Object.assign(r,{phase:0,core:titanHP,shield:4,hitCore:0,laser:null,barrier:false,escape:0,burst:0,energy:1,gun:0,lock:false,nova:0,pulse:0,charge:1,shards:Math.max(r.shards,24)})
 seek(r)
 return r
}
// Spline-like, acceleration-limited attack runs. The keel lags a little
// behind a route change, and moves in depth independently of the aim point.
const routes=[
 [[3.1,13,12,75],[4.7,-26,18,83],[2.6,-11,9,65],[4.4,28,14,78],[3.1,7,20,86],[3.4,-16,12,71]],
 [[3.9,-30,11,85],[3.2,-8,20,72],[3.7,30,9,67],[2.8,19,17,85],[4.1,-18,14,73],[2.5,3,9,67]],
 [[4.4,37,19,89],[3.2,8,8,61],[3.5,-29,13,73],[2.8,-11,23,91],[3.8,32,12,71],[4.8,-26,10,82],[3.4,2,17,64]]
]
function newLeg(d,h){
 d.leg=(d.leg+1)%routes[h].length
 d.legTime=0;d.origin=[d.hx,d.hy,d.lift]
 const [time,x,y,z]=routes[h][d.leg]
 d.dest=[x,y,z];d.span=Math.max(time,abs(x-d.hx)/(h===2?14.5:11.7))
}
function helm(r,dt){
 const d=r.duel,h=r.phase,t=d.t
 if(d.route!==h){
   d.route=h;d.leg=-1;d.hx??=0;d.hy??=15;d.lift??=76
   newLeg(d,h)
 }
 d.legTime+=dt
 if(d.legTime>=d.span)newLeg(d,h)
 const f=clamp(d.legTime/d.span),ease=smooth(f),arc=sin(f*Math.PI)**2
 const at=i=>d.origin[i]+(d.dest[i]-d.origin[i])*ease
 d.hx=at(0);d.hy=at(1);d.lift=at(2)
 // Far out on the flank the boss gives chase, without mirroring player input.
 const pursuit=clamp((r.x-d.hx)*.67,-42,42)*smooth(clamp((abs(r.x-d.hx)-22)/48))
 d.follow+=(pursuit-d.follow)*(1-Math.exp(-dt*1.08))
 const x=d.hx+d.follow+1.1*sin(t*1.39)
 const y=d.hy+sin(t*1.26)*1.35+arc*(d.leg%2?-1:1)*(1.67+h*.42)
 const s=r.s+d.lift+76*(1-smooth(clamp(t/2.35)))+14*sin(Math.PI*clamp(d.grace/2.12))
 const b=captive(r,{x,y,s})
 b.vx=dt&&d.body?(b.x-d.body.x)/dt:0;b.vy=dt&&d.body?(b.y-d.body.y)/dt:0
 d.body=b
}
export function sockets(r){
 const d=r.duel,b=d.body,h=r.phase
 const at=(key,dx,dy,health,max)=>({id:-1,key,x:b.x+dx,y:b.y+dy,s:b.s-4,hp:health,cap:max})
 if(!h)return [at(-1,-13,2,d.left,90),at(1,13,2,d.right,90)].filter(p=>p.hp>0)
 if(h===1)return [at(2,5*sin(d.t*1.12),8,r.core-180,180)]
 return [at(3,0,0,r.core,180)]
}
function seek(r,dt=0,input={},event=()=>{}){
 const d=r.duel,old=d.target
 helm(r,dt)
 if(!r.core)return
 const points=sockets(r)
 if(!points.length)return
 const pointer=points.find(p=>p.key===input.pin)
 if(pointer){
   d.pin=pointer.key;d.pinLife=.66
 }else d.pinLife=Math.max(0,d.pinLife-dt)
 const manual=d.pinLife>0&&points.find(p=>p.key===d.pin)
 const b=d.body
 if(!r.phase){
   if(manual)d.side=manual.key
   else if(points.length===1)d.side=points[0].key
   else if(abs(r.x-b.x)>3.35)d.side=r.x>b.x?1:-1
 }
 const q=d.target=points.find(p=>p.key===d.side)||points[0]
 q.delta=hypot(q.x-r.x,q.y-r.y)
 const stable=old?.key===q.key&&old.locked
 const near=(r.shards?14.3:12.6)+(stable?2.25:0)+(r.ship===3?3:0)
 q.manual=!!manual
 q.locked=(manual||q.delta<=near)&&!d.grace&&d.t>.94
 q.precise=q.locked&&(q.delta<5.8||!!pointer&&input.bullseye)
 if(q.locked&&!stable&&!r.barrier&&d.t>d.lockAfter){
    d.lockAfter=d.t+.4;event('lockOn')
 }
 if(r.ship===1&&r.nova)r.frostTarget=q
}
export function safeAt(a,x,y){
 if(!a)return true
 const dx=abs(x-a.x),dy=abs(y-a.y)
 if(a.kind==='zone')return dx<a.r
 if(a.kind==='row')return dy>a.r
 if(a.kind==='column')return dx>a.r
 if(a.kind==='cross')return dx>a.r&&dy>a.r
 return hypot(dx,dy)>a.r
}
function telegraph(r,event){
 const d=r.duel,h=r.phase
 const choices=[['pulse','column','pulse','row'],['row','column','zone','pulse'],['cross','zone','row','cross','column','zone']][h]
 const kind=choices[d.shots++%choices.length]
 const duration=kind==='zone'?2.6:kind==='cross'?2.28:2.28-h*.17
 const x=kind==='zone'?clamp(r.x+(r.x>0?-1:1)*(18+4*h),-49,49):r.x
 d.attack={kind,x,y:r.y,ttl:duration,duration,r:kind==='zone'?10:kind==='row'?5.7:kind==='column'?7.7:kind==='cross'?5:8,launched:false}
 r.barrier=h===1
 event('warning')
}
function avoid(r,event){
 const d=r.duel
 d.chain++;d.dodged++;d.parry=.65
 r.energy=1;r.shards=Math.min(48,r.shards+9)
 r.charge=clamp(r.charge+.218)
 if(d.chain%3===0)r.shield=Math.min(4,r.shield+1)
 if(d.shots<=6)r.points+=260
 event('duelDodge',d.chain)
}
function phaseUp(r,event){
 const d=r.duel
 r.phase++;engage(r);d.pinLife=0;d.grace=2.12;d.phaseTime=0;d.shots=0;d.attack=null;d.next=4.33
 r.nova=0;r.frostTarget=null;r.barrier=false;r.energy=1;r.shield=Math.min(4,r.shield+2);r.impact=0
 r.shards=Math.max(18,r.shards);r.charge=clamp(r.charge+.26)
 r.points+=1250
 seek(r)
 event('phaseShift',r.phase)
}
function hurt(r,power,event,critical=false){
 const d=r.duel
 if(d.grace||!r.core||d.t<.94)return
 const target=d.target
 let dmg=power
 if(!r.phase){
   const wing=d.side<0?'left':'right'
   dmg=Math.min(dmg,d[wing]);d[wing]-=dmg
   if(!d[wing]){
     event('wingBreak',d.side);event('shatter',d.target)
     d.side*=-1
   }
 }
 dmg=Math.min(dmg,r.core-(2-r.phase)*titanHP/3)
 r.core-=dmg;r.hitCore=critical?.98:.81;r.points+=dmg*16;d.hits++
 d.lastHit={...target,side:target.key,age:0,amount:dmg,critical}
 event('weakHit',critical?2:1)
 if(!r.core){
   d.attack=null;r.barrier=false;d.exit=r.s+520;r.burst=1;r.nova=0;r.points+=8000
   event('kill',d.target);event('blast')
 }else if(r.core===(2-r.phase)*titanHP/3)phaseUp(r,event)
}
export function battleStep(r,dt,input,event){
 const d=r.duel
 if(d.lastHit)d.lastHit.age+=dt
 d.t+=dt;d.phaseTime+=dt;d.grace=Math.max(0,d.grace-dt);d.parry=Math.max(0,d.parry-dt);d.hitFlash=Math.max(0,d.hitFlash-dt)
 if(!r.core){
   if(r.s>=d.exit&&!r.journey){
     grant(r,event)
     r.done='win';r.points+=r.shield*125+Math.round(Math.max(0,650-r.seconds)*18)
     event('done','win')
   }
   return
 }
 seek(r,dt,input,event)
 const dash=input.boost&&!d.wasBoost&&r.energy>.04&&!r.lock
 d.wasBoost=!!input.boost
 d.reflected=Math.max(0,(d.reflected||0)-dt)
 const gravity=riftPulse(r,d.target,event)
 if(gravity){hurt(r,gravity,event,true);if(r.core&&!d.grace&&!r.phase)seek(r,0,input,event)}
 if(d.grace||!r.core)return
 if(input.nova&&!r.novaKey&&r.charge>=1&&!r.nova){
   startCast(r);if(r.ship)r.frostTarget=d.target
   if(d.attack){d.attack=null;d.next=d.phaseTime+2.85;event('expose')}
   event('nova')
 }
 r.novaKey=!!input.nova
 if(!r.nova){
   const c=r.charge;r.charge=clamp(c+dt/26)
   if(c<1&&r.charge===1)event('ready')
 }
 if(d.phaseTime>=d.next&&!d.attack&&!r.nova)telegraph(r,event)
 if(d.attack){
   const a=d.attack
   a.ttl-=dt
   if(dash&&a.ttl<=.65&&safeAt(a,r.x,r.y))a.riposte=true
   if(!a.launched&&a.ttl<.47){a.launched=true;event('salvo')}
   if(a.ttl<=0){
     const ward=r.barrier
     r.barrier=false
     if(safeAt(a,r.x,r.y)){
       avoid(r,event)
       if(a.riposte){
          d.reflected=.49;d.ripostes=(d.ripostes||0)+1
          r.points+=560;event('returnFire',d.target);hurt(r,8,event,true)
          if(!r.core||d.grace)return
       }
       if(ward)event('expose')
     }else{
       r.impact=1;r.shield--;d.hitFlash=.4;d.chain=0;r.energy=clamp(r.energy-.12)
       event('hit')
     }
     d.attack=null;d.next=d.phaseTime+[2.92,2.28,1.77][r.phase]
     if(!r.shield){r.done='lost';event('done','lost');return}
   }
 }
 const p=d.target
 if(r.nova>0&&r.ship>=2){
   const blast=releaseWave(r)
   if(blast){event('pierce',p);hurt(r,blast,event)}
 }else if(r.nova>0&&r.ship===1){
   const wave=frostWave(r)
   if(wave){
     event('pierce',p);hurt(r,[0,10,9,12][wave],event)
   }
 }else if(r.nova>0&&r.nova<2.23){
   if(r.pulse<=0){r.pulse=.342;event('pierce',p);hurt(r,4,event)}
 }else if(input.fire&&r.gun<=0){
   const {power,amount}=fireRound(r,p.locked&&!r.barrier,p.precise)
   event('shot',{targets:p.locked?[p]:[],power,blocked:r.barrier})
   if(p.locked&&!r.barrier)hurt(r,amount,event,p.precise)
 }
}
export function evadeAim(r){
 const d=r.duel,a=d?.attack
 if(!a||a.ttl>1.58)return d?.target
 if(a.kind==='zone')return {x:a.x,y:13}
 const dx=a.x>0?-1:1,dy=a.y>14?-1:1
 if(a.kind==='row')return {x:d.target.x,y:clamp(a.y+dy*10,1,31)}
 if(a.kind==='cross')return {x:a.x+dx*11,y:clamp(a.y+dy*10,1,31)}
 return {x:a.x+dx*14,y:a.y}
}
