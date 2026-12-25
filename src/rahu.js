import {riftPulse,captive} from './rift.js'
import {clamp,mix,smooth} from './noise.js'
import {rahuPose,remember} from './mudra.js'
export {rahuPose}
import {engage} from './drive.js'
import {startCast,fireRound,releaseWave,frostWave} from './weapons.js'
import {direction} from './relay.js'
import {castStrike,clearance,opening,alertLine,strikes} from './strikes.js'
import {grant} from './merits.js'
const {min,max,sin,cos,abs,hypot,atan2,PI}=Math
export const rahuCaps=[436,932,1280]
const cap=rahuCaps,reserve=[cap[1]+cap[2],cap[2],0]
export const rahuInfo={name:'罗睺',hp:2*cap[0]+reserve[0],parts:['断掌印','破星锁','射落黑日'],score:26000,color:'#ffe29d'}
export const lastFlight=5.48
const ramp=(lo,hi,x)=>smooth(clamp((x-lo)/(hi-lo)))
const names={cleave:'断空掌',floor:'焚地',rain:'悬剑',shock:'星爆',well:'引力井',split:'双刃合击'}
export function awaken(r){
 const d=r.mini={cap:rahuInfo.hp,t:0,phaseTime:0,grace:3.1,dead:0,start:r.s,
   left:cap[0],right:cap[0],streak:0,dodged:0,solved:0,counters:0,feathers:0,shieldDown:0,
   attack:null,index:0,next:4.04,wind:0,body:null,spots:[],target:null,lastHit:null,
   impulse:[0,0],flex:[0,0],lastKey:0,flash:0,recoil:0,lastSeal:0,seal:null,trace:null,trans:0,fire:0}
 Object.assign(r,{core:d.cap,shield:4,nova:0,charge:1,barrier:false,pulse:0,hitCore:0,phase:0,energy:1,lock:false,shards:24})
 r.mission.evades??=0;r.mission.miniWins??=0;r.mission.counters??=0
 pose(r,{});return r
}
// All local joints use the same YXZ transform as the rendered idol.
export function toWorld(b,q){
 const {x,y,z}=q
 const f=x*cos(b.roll)-y*sin(b.roll),g=y*cos(b.roll)+x*sin(b.roll)
 const h=g*sin(b.pitch)+z*cos(b.pitch)
 return {x:b.x+b.scale*(cos(b.yaw)*f+sin(b.yaw)*h),y:b.y+b.scale*(g*cos(b.pitch)-z*sin(b.pitch)),s:b.s-b.scale*(h*cos(b.yaw)-f*sin(b.yaw))}
}
function pose(r,input){
 const d=r.mini
 const b=d.body=captive(r,rahuPose(d.t,r.s,r.x,r.y,r.phase,d))
 d.spots=[]
 function mark(key,label,hp,q){
    if(hp<=0)return
    const p={key,label,hp,cap:cap[r.phase],id:-1,...toWorld(b,q)}
    const pin=input.pin===key
    p.delta=hypot(p.x-r.x,p.y-r.y);p.precise=p.delta<=6.1||pin&&input.bullseye
    p.locked=!!(pin||r.nova||p.delta<=(r.ship===7?28:23)+(r.shards>0?2:0))
    p.rank=pin?-99:p.delta-(d.lastKey===p.key?3.3:0)
    d.spots.push(p)
 }
 if(!r.phase){
   mark(21,'左掌',d.left,b.arms[0]);mark(22,'右掌',d.right,b.arms[1])
 }else mark(22+r.phase,r.phase===1?'星锁':'黑日',r.core-reserve[r.phase],b.heart)
 d.target=d.spots.reduce((p,q)=>p&&p.rank<=q.rank?p:q,null)
 d.lastKey=d.target?.key
 r.barrier=r.phase===1&&d.shieldDown<=0&&!!r.core
 if(r.nova)r.frostTarget=d.target
}
function shift(r,event){
 const d=r.mini
 remember(r,.93)
 r.phase++;engage(r);d.grace=2.44;d.index=0;d.phaseTime=0;d.next=d.t+3.14
 d.wind=d.streak=d.shieldDown=0;d.trans=1;d.seal=null;d.nextSeal=d.t+2.39
 d.attack=d.ghost=d.eclipse=null;d.flash=0;d.recoil=0;d.lastHit=null
 r.burst=.86;r.energy=r.charge=1;r.shield=min(4,r.shield+2);r.shards=max(20,r.shards)
 r.nova=0;r.frostTarget=null;r.lock=false;r.gun=0
 pose(r,{});event('metamorph',r.phase)
}
function wound(r,event,n,special=false){
 const d=r.mini,p=d.target
 if(!p||d.grace||!r.core)return
 if(r.barrier&&!special)return
 if(r.barrier)n=Math.ceil(n*.64)
 const amount=min(n,p.hp)
 r.core-=amount;p.hp-=amount;r.points+=amount*(p.precise?14:10)
 d.lastHit={age:0,critical:p.precise||special,side:p.key,amount}
 if(p.key===21)d.left=p.hp
 if(p.key===22)d.right=p.hp
 if(!r.phase){
    const h=p.key-21
    d.impulse[h]=min(18,d.impulse[h]+6+min(11,amount*1.5))
 }
 d.flash=special?.99:.48;d.recoil=min(1,d.recoil+amount*.064);r.hitCore=.81
 if(special||p.precise)event('weakHit',p.x<r.x?-1:1)
 if(p.hp>0)return
 event('shatter',p)
 if(!r.core){
    grant(r,event)
    d.dead=.001;d.deathPose=d.body;d.deathDistance=d.body.s-r.s;d.attack=d.ghost=d.seal=d.target=null;d.spots=[]
    r.mission.miniWins++;r.points+=rahuInfo.score;r.nova=0;r.impact=0;r.burst=.87
    r.lock=false;r.energy=1;r.escape=0;r.frostTarget=null;r.barrier=false
    event('sentinelDown',14);return
 }
 if(r.core===reserve[r.phase])shift(r,event)
 else{
   remember(r,.714);d.attack=d.ghost=null;d.next=d.t+1.79;r.energy=1;d.grace=.52
   event('feat',p.label+'破碎　转火另一只手')
   pose(r,{})
 }
}
function attack(r){
 const d=r.mini,i=d.index++,p=r.phase
 const pattern=[['cleave','floor','mudra','shock','rain','cleave','mudra'],
   ['wheel','rain','cleave','mudra','shock','floor','wheel','split'],
   ['eclipse','pupil','wheel','split','mudra','well','wheel','cleave']][p]
 const kind=pattern[i%pattern.length],side=r.x>0?-1:1,high=r.y<18
 const enraged=p===2&&r.core<=cap[2]*.39
 if(strikes[kind]){
   const a=castStrike(kind,r,i,d.eclipse,enraged)
   if(kind==='eclipse')d.eclipse={x:a.x,y:a.y}
   if(kind==='pupil')d.eclipse=null
   return {...a,age:0}
 }
 const z={kind,x:r.x,y:r.y,side,age:0,span:(kind==='well'?2.54:2.39)-p*.17-(enraged?.16:0)}
 if(kind==='floor')z.y=16
 if(kind==='rain')z.y=13
 if(kind==='well'){z.x=clamp(r.x+16*side,-29,29);z.y=clamp(r.y+(high?10:-10),6,33)}
 if(kind==='split')z.y=high?25:9
 return z
}
export function incident(a,r){
 if(a.shape!=null)return {clear:clearance(a,r.x,r.y)>=0,goal:opening(a,r.x,r.y)}
 if(a.kind==='cleave')return {clear:abs(r.x-a.x)>11,goal:{x:a.x+a.side*16,y:r.y}}
 if(a.kind==='floor')return {clear:r.y>a.y,goal:{x:r.x,y:a.y+6}}
 if(a.kind==='rain')return {clear:r.y<a.y,goal:{x:r.x,y:a.y-6}}
 if(a.kind==='well')return {clear:hypot(r.x-a.x,r.y-a.y)<10,goal:a}
 if(a.kind==='split')return {clear:abs(r.y-a.y)<7.8,goal:{x:r.x,y:a.y}}
 return {clear:hypot(r.x-a.x,r.y-a.y)>13,goal:{x:a.x+17*a.side,y:r.y}}
}
function counter(r,event){
 const d=r.mini
 d.trace={age:0};d.fire=.542;d.counters++;r.mission.counters++
 r.points+=620;r.energy=1;r.shards=min(41,r.shards+4)
 event('feat','冲刺反击　+620')
 wound(r,event,r.phase===2?24:13,true)
}
function seal(r,dt,event){
 const d=r.mini
 if(!r.phase||d.shieldDown>0)return
 if(!d.seal&&d.t>=d.nextSeal){
    const side=d.lastSeal++%2?-1:1
    const x=clamp(r.x+side*(r.x*side>18?-15:16),-34,34)
    d.seal={age:0,span:5.21,x,y:clamp(r.y+(r.y>17?-10:10),7,32),side,progress:0}
    event('lockOn')
 }
 const s=d.seal
 if(!s)return
 // Keep the gold seal available while a dodge occupies the pilot.
 if(!d.attack||d.attack.span-d.attack.age>1.52)s.age+=dt
 const dist=hypot(r.x-s.x,r.y-s.y)
 if(dist<9.64){
    s.progress+=dt*(r.thrust?4.17:2.54)
    if(s.progress>=1){
       d.solved++;d.trace={age:0};d.fire=.844;d.shieldDown=r.phase===1?8.5:5.1
       d.nextSeal=d.t+d.shieldDown+.31;d.seal=null;r.barrier=false;r.energy=1
       r.shards=min(40,r.shards+8);r.charge=clamp(r.charge+.22)
       event('feat',r.phase===1?'夺印破盾　星锁暴露':'贯日神矛　重击黑日')
       event('solarStrike')
       wound(r,event,r.phase===1?52:65,true)
    }
 }else s.progress=max(0,s.progress-dt*.97)
 if(s.age>s.span&&d.seal){d.seal=null;d.nextSeal=d.t+.33}
}
export function rahuStep(r,dt,input,event){
 const d=r.mini
 d.t+=dt;d.phaseTime+=dt
 for(const k of ['fire','grace','shieldDown','trans'])d[k]=max(0,d[k]-dt)
 if(d.from&&d.t-d.from.at>d.from.span)d.from=null
 // Two independent critically damped palm springs retain displacement on a rapid second hit.
 for(let i=0;i<2;i++){
    const w=11,q=d.flex[i],v=d.impulse[i],x=(v+w*q)*dt,f=Math.exp(-w*dt)
    d.flex[i]=(q+x)*f;d.impulse[i]=(v-w*x)*f
 }
 d.kick=mix(d.kick||0,d.recoil,1-Math.exp(-dt*13))
 d.flash*=Math.exp(-dt*10);d.recoil*=Math.exp(-dt*5)
 if(d.lastHit)d.lastHit.age+=dt
 if(d.trace&&(d.trace.age+=dt)>.85)d.trace=null
 if(d.ghost&&(d.ghost.past+=dt)>.762)d.ghost=null
 if(d.dead){
    d.dead+=dt
    if(d.dead>=lastFlight){
       r.points+=Math.round(max(0,1100-r.seconds)*17)+r.shield*125;r.done='win';event('done','win')
    }
    return
 }
 pose(r,input)
 const gravity=riftPulse(r,d.target,event)
 if(gravity){
    wound(r,event,gravity,true)
    if(!r.core||d.grace)return
    if(!d.target?.hp)pose(r,input)
 }
 if(d.grace>0){if(input.nova)d.buffer=true;return}
 seal(r,dt,event)
 if(d.dead||d.grace)return
 if(!d.attack&&d.t>=d.next){d.attack=attack(r);event('warning',d.attack.side)}
 const a=d.attack
 if(a&&(a.age+=dt)>=a.span){
    const safe=incident(a,r).clear
    d.ghost={...a,past:0};d.attack=null;d.next=d.t+(a.kind==='eclipse'?.79:r.phase===2?r.core<=cap[2]*.39?.72:.99:r.phase?1.25:1.55)
    if(safe){
       d.dodged++;r.mission.evades++;r.charge=clamp(r.charge+.1)
       if(++d.streak>=(r.phase===2?4:3)){d.streak=0;r.shield=min(4,r.shield+1)}
       if(r.thrust)counter(r,event)
       else{r.shards=min(48,r.shards+4);event('duelDodge',d.dodged)}
    }else if(r.nova)event('expose')
    else{
       d.streak=0;r.shield--;r.mission.damage[14]=true;r.impact=1;event('hit')
       if(!r.shield){r.failed='按方向提示飞出红区或进入青色区域。攻击落下时加速可以反击。';r.done='lost';event('done','lost');return}
    }
 }
 if(d.dead||d.grace)return
 const p=d.target
 if((input.nova&&!r.novaKey||d.buffer)&&r.charge>=1&&!r.nova){
    startCast(r);d.buffer=false;r.mission.casts[14]=true;r.frostTarget=p;event('nova')
    if(r.phase===1)d.shieldDown=max(d.shieldDown,3.5)
 }
 r.novaKey=!!input.nova
 if(r.nova){
    const blast=r.ship>=2?releaseWave(r):r.ship===1?[0,9,10,13][frostWave(r)]:d.solar===r.novaCount||r.nova>2.19?0:31
    if(blast){
       if(!r.ship)d.solar=r.novaCount
       event('pierce',p);wound(r,event,blast,true)
    }
 }else{
    const before=r.charge;r.charge=clamp(r.charge+dt/19.6)
    if(before<1&&r.charge===1)event('ready')
    if(input.fire&&r.gun<=0){
       const {amount,power}=fireRound(r,p.locked&&!r.barrier,p.precise)
       event('shot',{targets:p.locked?[{...p}]:[],power,blocked:r.barrier})
       if(p.locked)wound(r,event,amount)
    }
 }
}
export function rahuGuide(r,touch){
 const d=r.mini,p=d.target,a=d.attack,s=d.seal
 const gold='#ffe196',cool='#6ffde6',red='#ff9a93'
 if(d.dead)return {text:'天门已开　飞向破晓',color:gold}
 if(d.grace)return {text:'罗睺　／　'+rahuInfo.parts[r.phase],color:gold}
 if(a?.shape!=null)return alertLine(a,r,touch,a.span-a.age)
 if(a&&a.span-a.age<1.95){
    const {clear,goal}=incident(a,r)
    const act=clear?r.thrust?'反击就绪　保持航向':touch?r.autoMax?'按住反击':'按加速反击':'按 Shift 反击':names[a.kind]+'　'+direction(r,goal)
    return {text:act+'　'+(a.span-a.age).toFixed(1)+' s',goal:clear?null:goal,color:clear?cool:red,bar:a.age/a.span}
 }
 if(s){
    const inside=hypot(s.x-r.x,s.y-r.y)<9.64
    return {text:(inside?'保持航向　夺印':(r.phase===1?'夺金印破盾':'夺金印反击')+'　'+direction(r,s))+'　'+(s.span-s.age).toFixed(1)+' s',goal:s,color:inside?cool:gold,bar:inside?s.progress:1-s.age/s.span}
 }
 if(r.barrier)return {text:'星锁护体　等待金印或施放大招',color:gold}
 if(!p.locked)return {text:direction(r,p)+'　或点按'+p.label+'锁定',color:gold,goal:p}
 const act=r.nova?'大招命中':touch?'按住开火':'左键或 J 开火'
 return {text:p.label+'锁定　'+act+(d.shieldDown>0?'　'+d.shieldDown.toFixed(1)+' s':''),color:cool}
}
