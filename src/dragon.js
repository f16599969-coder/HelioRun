import {riftPulse} from './rift.js'
import {castStrike,clearance,opening,strikes} from './strikes.js'
import {flightState,skullPoint} from './dragon-flight.js'
import {clamp,mix,smooth} from './noise.js'
import {engage} from './drive.js'
import {fireRound,startCast,frostWave,releaseWave} from './weapons.js'
import {grant} from './merits.js'

const {abs,hypot,PI,sin,cos,exp,max,min}=Math
// The encounter runs on its own clock. Going to MAX changes manoeuvrability,
// never the duration of a tell, the size of a hitbox or the number of forms.
export const dragonHP=2016,hornHP=306,heartHP=936
export const dragonStages=['玄鳞 · 迎击暗星','赤焰 · 折断双角','日蚀 · 贯穿龙心']
export const counterWindow=.7
export const changeTime=2.24,fallTime=6.12,unravelAt=1.63,unravelTime=3.04
export const formHP=[dragonHP-2*hornHP-heartHP,2*hornHP,heartHP]
export const phaseHP=r=>r.phase===0?r.core-heartHP-2*hornHP:r.phase===1?r.core-heartHP:r.core
const limit=x=>smooth(clamp(x))
export function enterDragon(r){
 r.dragon={t:0,phaseTime:0,form:0,grace:0,dead:0,left:hornHP,right:hornHP,side:-1,attack:null,scar:null,
   next:1.95,shots:0,dodged:0,ripostes:0,chain:0,hitFlash:0,parry:0,pinLife:0,lockAfter:0,lastHit:null,
   body:null,spots:[],target:null,follow:0,history:[],sample:0,flow:0,lunge:0,breath:0,
   hit:0,recoil:0,hits:0,taken:0,suns:0,sun:null,beam:null,orbIndex:0,shattered:[],flares:0,volley:0}
 Object.assign(r,{phase:0,core:dragonHP,shield:4,hitCore:0,laser:null,barrier:false,escape:0,burst:0,
   energy:1,gun:0,lock:false,nova:0,pulse:0,charge:1,shards:max(r.shards,24),frostTarget:null})
 Object.assign(r.mission,{plasma:0,echo:null,pulse:null,shielded:false,returned:0})
 move(r,0)
 seek(r,0,{},()=>{})
 return r
}

function move(r,dt){
 flightState(r,dt,changeTime)
}

export function dragonSockets(r){
 const d=r.dragon,b=d.body
 const socket=(key,label,p,hp,cap)=>({id:-1,key,label,x:p.x,y:p.y,s:r.s+p.depth,hp,cap})
 if(!r.core)return []
 if(r.phase===0)return [socket(4,'逆鳞',b,phaseHP(r),formHP[0])]
 if(r.phase===1){
   const dx=13.54+.33*sin(d.flow*1.69),dy=8.23+.33*cos(d.flow*1.87)
   return [socket(5,'左角',skullPoint(b,-dx,dy,-2.17),d.left,hornHP),
           socket(6,'右角',skullPoint(b,dx,dy,-2.17),d.right,hornHP)].filter(p=>p.hp>0)
 }
 // The heart hangs beneath the mandible and lags behind its rotation.
 const h=skullPoint(b,0,-14.53,5.38)
 h.x=mix(b.x,h.x,.678)+.736*sin(d.flow*1.36)
 h.y=mix(b.y-14.71,h.y,.552)+.595*cos(d.flow*2.14)
 h.depth=mix(b.depth-9,h.depth,.512)
 return [socket(7,'龙心',h,r.core,heartHP)]
}

function seek(r,dt,input,event){
 const d=r.dragon,old=d.target,points=d.spots=dragonSockets(r)
 if(!points.length){d.target=null;return}
 const pointer=points.find(p=>p.key===input.pin)
 if(pointer){d.pin=pointer.key;d.pinLife=.75}
 else d.pinLife=max(0,d.pinLife-dt)
 const manual=d.pinLife>0&&points.find(p=>p.key===d.pin)
 if(r.phase===1){
   if(manual)d.side=manual.key===5?-1:1
   else if(points.length===1)d.side=points[0].key===5?-1:1
   else if(abs(r.x-d.body.x)>3.15)d.side=r.x>d.body.x?1:-1
 }
 const p=d.target=points.find(q=>q.key===(d.side<0?5:6))||points[0]
 p.delta=hypot(p.x-r.x,p.y-r.y)
 p.manual=!!manual
 // Soft homing always reaches a live socket. Lining up or pointing at the
 // smaller inner lens earns an additional precision bonus and faster charge.
 p.locked=!d.grace
 p.precise=p.locked&&(p.delta<7.65||!!(pointer&&input.bullseye))
 if(p.precise&&!old?.precise&&d.t>d.lockAfter){d.lockAfter=d.t+.6;event('lockOn')}
 if(r.ship&&r.nova)r.frostTarget=p
}

function shift(r,event){
 const d=r.dragon,m=r.mission
 r.phase++;engage(r)
 Object.assign(d,{pinLife:0,grace:changeTime,phaseTime:0,shots:0,attack:null,scar:null,next:4.19,
   chain:0,parry:0,hitFlash:0,lastHit:null,volley:0})
 m.plasma=0;m.shielded=false
 r.nova=0;r.frostTarget=null;r.shield=min(4,r.shield+2);r.impact=0;r.gun=0;r.energy=1
 r.shards=max(18,r.shards);r.charge=clamp(r.charge+.35);r.points+=1800
 seek(r,0,{},event)
 event('dragonShift',r.phase)
}

function hurt(r,amount,event,critical=false,impact=0){
 const d=r.dragon,p=d.target
 if(!p||!r.core||d.grace||!amount)return
 const damage=min(amount,p.hp,phaseHP(r))
 if(r.phase===1){
   const side=p.key===5?'left':'right'
   d[side]-=damage
   if(!d[side]){
     d.shattered.push({...p,age:0,depth:p.s-r.s})
     event('scaleBreak',p);event('shatter',p)
     d.side*=-1;r.shards=min(48,r.shards+10)
   }
 }
 r.core-=damage;p.hp-=damage;r.hitCore=critical?.95:.74;r.points+=damage*12;d.hits++
 d.recoil=max(d.recoil,impact)
 d.wound=p.key
 if(damage>=13||!d.lastHit||d.lastHit.amount<13||d.lastHit.age>.272)
   d.lastHit={...p,side:p.key,age:0,amount:damage,critical}
 event('weakHit',critical?2:1)
 if(!r.core){
   const b=d.body
   d.fallFrom={...b,dir:b.vx>0?1:-1};d.attack=null;d.scar=null;d.sun=null;d.beam=null
   r.burst=1;r.nova=0;r.frostTarget=null;r.points+=12500;r.impact=0;r.energy=1;r.escape=0
   event('kill',p);event('dragonDown');d.spots=[];d.target=null
 }else if(!phaseHP(r))shift(r,event)
 else if(!p.hp)seek(r,0,{},event)
}

export function dragonSafe(a,x,y){
 if(!a)return true
 if(a.shape!=null)return clearance(a,x,y)>=0
 const dx=x-a.x,dy=y-a.y
 if(a.kind==='star'||a.kind==='haven')return hypot(dx,dy)<=a.r
 if(a.kind==='row')return abs(dy)>a.r
 if(a.kind==='column')return abs(dx)>a.r
 if(a.kind==='cross')return abs(dx)>a.r&&abs(dy)>a.r
 return hypot(dx,dy)>a.r
}
const patterns=[['star','star','fang','star'],['column','fang','return','row','claw','coil','row'],['coil','cross','haven','fang','return','coil','cross','claw','haven']]
function mark(r,event){
 const d=r.dragon,i=d.shots++,kind=patterns[r.phase][i%patterns[r.phase].length]
 if(strikes[kind]){
   const a=castStrike(kind,r,i)
   d.attack={...a,duration:a.span,ttl:a.span}
   event('warning',a.side)
   return
 }
 const star=kind==='star',haven=kind==='haven',inside=star||haven
 const duration=star?3.69:haven?2.73:kind==='cross'?2.23:2.14-(r.phase-1)*.22
 const off=(abs(r.x)>22? -Math.sign(r.x):i%2?-1:1)*(star?16:19)
 const x=inside?clamp(r.x+off,-41,41):r.x
 const y=inside?(r.y>13?7.6:18.3):r.y
 const radius={star:10.8,haven:10,row:6.1,column:9.7,claw:13.3,cross:6.4}[kind]
 d.attack={kind,x,y,duration,ttl:duration,r:radius,dir:i%2?1:-1}
 event(star?'darkStar':'warning')
}
function missed(r,event){
 const d=r.dragon
 r.impact=.96;r.shield--;d.hitFlash=.51;d.chain=0;d.taken++
 r.mission.damage[8]=true;r.energy=clamp(r.energy-.14)
 event('hit')
 if(!r.shield){
   r.done='lost'
   r.failed=['飞进紫圈，保持到撞击即可反弹。开火也能击破逆鳞。','红色预警出现时飞离攻击区。瞄准一侧的龙角可以集中火力。','躲开赤色十字，飞入青色庇护圈。拾取金色日核能修复护盾并自动轰击龙心。'][r.phase]
   event('done','lost')
 }
}
function evade(r,event,riposte){
 const d=r.dragon
 d.chain++;d.dodged++;d.parry=.7
 r.energy=1;r.shards=min(48,r.shards+7);r.charge=clamp(r.charge+.15)
 if(d.chain%3===0)r.shield=min(4,r.shield+1)
 r.points+=220
 if(riposte){
   d.ripostes++;d.reflected=.48;r.points+=540
   event('returnFire',d.target);hurt(r,15,event,true,.36)
 }else event('duelDodge',d.chain)
}

// Sun cores replace every third volley in the final form. A captured core
// fires on its own, leaving the pilot free to fly, shoot and use their Q.
export function solarPoint(r){
 const d=r.dragon,s=d.sun
 if(!s)return null
 const k=limit(1-s.ttl/s.duration),f=s.pull?limit(s.pull/.49):0
 return {x:mix(s.x+(1-k)*4.6*sin(k*PI*2),r.x,f),
   y:mix(s.y+(1-k)*7.3*sin(k*PI),r.y,f),
   z:mix(-109+96*k,-.34,f),f}
}
function dropSun(r,event){
 const d=r.dragon,i=d.orbIndex++
 // Send the core to the open side of the dragon, clear of its heart.
 const side=abs(r.x)>24?-Math.sign(r.x):d.body.x>=r.x?-1:1
 const x=clamp(r.x+side*(20+i%2*3),-44,44)
 d.sun={x,y:r.y>14?7.1:20.4,duration:4.95,ttl:4.95,pull:0,r:10.45}
 d.volley=0
 event('sunFound')
}
function solarStep(r,dt,event){
 const d=r.dragon,s=d.sun
 if(s){
   s.ttl-=dt
   if(s.ttl<2.14&&(s.pull||hypot(s.x-r.x,s.y-r.y)<=s.r))s.pull+=dt
   if(s.pull>=.49){
     d.suns++;d.sun=null;d.beam={age:0,beats:0};r.shield=min(4,r.shield+1)
     r.energy=1;r.shards=min(48,r.shards+12);r.charge=clamp(r.charge+.24)
     d.next=d.phaseTime+3.2;r.points+=1650;r.flash=.21
     event('solarStrike')
   }else if(s.ttl<=0&&!s.pull){d.sun=null;d.next=d.phaseTime+.8;event('late','日核擦肩　下一轮再试')}
 }
 if(d.beam){
   const b=d.beam
   b.age+=dt
   if(b.beats<7&&b.age>=.42+b.beats*.32){
     b.beats++;d.flares++;event('sunPulse',b.beats)
     hurt(r,b.beats===7?42:19,event,true,b.beats===1||b.beats===7?.9:.35)
   }
   if(b.age>=3.02)d.beam=null
 }
}
function incoming(r,dt,input,event){
 const d=r.dragon,m=r.mission
 if(d.phaseTime>=d.next&&!d.attack&&!d.sun&&!d.beam){
   if(r.phase===2&&(d.orbIndex===0||d.volley>=3))dropSun(r,event)
   else mark(r,event)
 }
 if(!d.attack)return
 const a=d.attack,star=a.kind==='star',safe=dragonSafe(a,r.x,r.y)
 a.ttl-=dt
 if(star){
   const was=m.shielded
   m.plasma=clamp(m.plasma+dt*(safe?2.42:-3.58))
   m.shielded=safe&&m.plasma>=.99
   if(!was&&m.shielded)event('shieldReady')
 }else if(input.boost&&!d.wasBoost&&r.energy>.035&&!r.lock&&a.ttl<=counterWindow&&safe)a.riposte=true
 if(!a.launched&&a.ttl<.46){a.launched=true;event('salvo')}
 if(a.ttl>0)return
 d.attack=null;d.next=d.phaseTime+(a.kind==='fang'&&r.phase?.91:[1.79,1.67,1.28][r.phase])
 if(star){
   if(m.shielded){
     m.returned++;d.parry=.84
     m.echo={x:r.x,y:r.y,age:0,kind:8}
     r.shards=min(48,r.shards+9);r.charge=clamp(r.charge+.19);r.energy=1;r.points+=1220;r.flash=.2
     if(m.returned%2===0)r.shield=min(4,r.shield+1)
     event('starReturn')
   }else if(!r.nova)missed(r,event)
   m.shielded=false;m.plasma=0
 }else{
   d.scar={...a,age:0};d.volley++
   if(safe)evade(r,event,a.riposte)
   else if(r.nova)event('expose')
   else missed(r,event)
 }
}

function gunnery(r,input,event){
 const d=r.dragon,p=d.target
 if(!p)return
 if(r.nova>0&&r.ship>=2){
   const n=releaseWave(r)
   if(n){event('pierce',p);hurt(r,n,event,true,.26)}
 }else if(r.nova>0&&r.ship===1){
   const i=frostWave(r)
   if(i){event('pierce',p);hurt(r,[0,10,9,12][i],event,true,.51)}
 }else if(r.nova>0&&r.nova<2.23){
   if(r.pulse<=0){r.pulse=.342;event('pierce',p);hurt(r,4,event,true,.26)}
 }else if(input.fire&&r.gun<=0){
   const {power,amount}=fireRound(r,true,p.precise)
   event('shot',{targets:[{...p}],power,blocked:false})
   hurt(r,amount,event,p.precise,p.precise?.103:.052)
 }
}

export function dragonStep(r,dt,input,event){
 const d=r.dragon,m=r.mission
 d.t+=dt;d.phaseTime+=dt;d.grace=max(0,d.grace-dt)
 d.hit+=(d.recoil-d.hit)*(1-exp(-dt*23))
 d.recoil*=exp(-dt*6.4)
 for(const k of ['hitFlash','parry','reflected'])d[k]=max(0,(d[k]||0)-dt)
 if(d.lastHit)d.lastHit.age+=dt
 if(d.scar&&(d.scar.age+=dt)>1)d.scar=null
 for(const p of d.shattered)p.age+=dt
 if(m.echo&&(m.echo.age+=dt)>1.23)m.echo=null
 if(!r.core){
   d.dead+=dt;move(r,dt)
   if(d.dead>=fallTime){
      m.drake={suns:d.suns,horns:d.shattered.length,dead:d.dead,hits:d.hits,dodged:d.dodged,time:d.t}
      grant(r,event)
      if(!r.drakeOnly){d.complete=true;return}
      r.done='win';r.points+=r.shield*125+Math.round(max(0,660-r.seconds)*18)
      event('done','win')
   }
   return
 }
 move(r,dt);seek(r,dt,input,event)
 const gravity=riftPulse(r,d.target,event)
 if(gravity){hurt(r,gravity,event,true,1);if(r.core&&!d.grace&&!d.target?.hp)seek(r,0,input,event)}
 if(d.grace||!r.core)return
 if(m.echo&&!m.echo.spent&&m.echo.age>=.497){
   m.echo.spent=true
   if(r.phase===0){event('scaleHit');hurt(r,75,event,true,1);if(d.grace)return}
 }
 if(input.nova&&!r.novaKey&&r.charge>=1&&!r.nova){
   startCast(r);r.mission.casts[8]=true
   if(r.ship)r.frostTarget=d.target
   event('nova')
 }
 r.novaKey=!!input.nova
 if(!r.nova){
   const charge=r.charge
   r.charge=clamp(charge+dt/(input.fire&&d.target?.precise?18:28))
   if(charge<1&&r.charge===1)event('ready')
 }
 incoming(r,dt,input,event);d.wasBoost=!!input.boost
 if(r.done||d.grace||!r.core)return
 solarStep(r,dt,event)
 if(!d.grace&&r.core)gunnery(r,input,event)
}

// Directional hint for keyboard flight. The HUD uses the same radii and
// snapshot centres as the damage code, including the four safe corners.
export function dragonAim(r){
 const d=r.dragon,a=d.attack
 if(d.sun)return d.sun
 if(!a)return d.target
 if(a.shape!=null)return opening(a,r.x,r.y)
 if(a.kind==='star'||a.kind==='haven')return a
 const dx=a.x>0?-1:1,dy=a.y>16?-1:1
 if(a.kind==='row')return {x:d.target.x,y:clamp(a.y+dy*12,1,36)}
 if(a.kind==='cross')return {x:a.x+dx*14,y:clamp(a.y+dy*12,1,36)}
 return {x:a.x+dx*(a.r+9),y:d.target.y}
}
