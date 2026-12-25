import {clamp,smooth} from './noise.js'
import {mothPose,eyespot,socketAt} from './moth-flight.js'
import {nextPhrase,restTime} from './night-rhythm.js'
import {makeCast,nightClear,nightExit,sheetRange} from './night-attacks.js'
import {engage} from './drive.js'
import {fireRound,startCast,releaseWave,frostWave,novaTime} from './weapons.js'
import {riftPulse} from './rift.js'
import {direction} from './relay.js'
const {max,min,round,hypot}=Math
export const nightHP=[1000,1360,1560,2080]
export const nightInfo={name:'蚀星蝶皇',hp:nightHP.reduce((s,v)=>s+v,0),score:48000,
  parts:['Ⅰ　月蛹初醒','Ⅱ　血翅双瞳','Ⅲ　金冠幻身','Ⅳ　永夜临界'],color:'#ffdc95'}
const floor=nightHP.map((_,i)=>nightHP.slice(i+1).reduce((s,n)=>s+n,0))
export const lastDawn=4.81
export const threat=r=>r.phase===3&&r.core<=nightHP[3]*.345
export const counterSpan=r=>[.375,.321,.284,(r.mini?.attack?.enraged??threat(r))?.199:.244][r.phase]+(r.ship===10?.038:0)
export function newNight(r){
 const d=r.mini={cap:nightInfo.hp,t:0,start:r.s,phaseTime:0,grace:2.72,dead:0,streak:0,perfect:0,miss:0,counters:0,dodged:0,
    wingL:0,wingR:0,attack:null,ghost:null,queue:[],bag:[],shuffle:Math.floor(Math.random()*4294967296),chain:0,index:0,move:0,next:3.56,wind:0,body:null,slots:[],
    spots:[],target:null,lastKey:0,lastHit:null,recoil:0,flash:0,stagger:0,reveal:0,trickAt:-2,oldSlot:0,trueSlot:0,
    misfire:0,reflect:0,shieldDown:0,chainEvades:0,guard:0,parried:0,phases:[],fresh:0,wasBoost:false,buffer:false}
 Object.assign(r,{x:0,y:11,core:d.cap,shield:4,journey:false,drakeOnly:false,phase:0,shards:18,night:true})
 Object.assign(r.mission,{evades:0,counters:0,miniWins:0})
 aim(r,{})
 return r
}
export function aim(r,input){
 const d=r.mini,h=r.phase,b=d.body=mothPose(r)
 const spots=d.spots=[],a=r.core-floor[h]
 const add=(q,label,key,hp,cap,fake=false)=>{
    if(hp<=0)return
    const p={id:-1,...q,label,key,hp,cap,fake}
    p.delta=hypot(p.x-r.x,p.y-r.y)
    const pin=input.pin===key
    p.precise=p.delta<=5.1||pin&&input.bullseye
    p.locked=!!(pin||r.nova||p.delta<=(r.ship===10?22.7:r.ship===7?25.6:20.6)+(r.shards>0?2:0))
    p.rank=pin?-100:p.delta-(d.lastKey===key?2.88:0)
    spots.push(p)
 }
 if(h===1){
    add(eyespot(b,-1),'左翼瞳',31,d.wingL,nightHP[1]/2)
    add(eyespot(b,1),'右翼瞳',32,d.wingR,nightHP[1]/2)
 }else if(h===2){
    for(const q of [b,...b.copies]){
      const fake=q!==b
      add(socketAt(q,0,0,3.22),d.reveal?(fake?'幻影':'真身'):'蝶影',35+q.slot,a,nightHP[h],fake)
    }
    spots.sort((p,q)=>p.key-q.key)
 }else add(socketAt(b,0,0,3.22),h===3?'蚀星核':'月心',30+h,a,nightHP[h])
 d.target=spots.reduce((p,q)=>p&&p.rank<=q.rank?p:q,null)
 d.real=spots.find(p=>!p.fake&&(h!==1||p===d.target))
 if(h===2&&(d.reveal>0||r.rift||r.nova)){
    d.target=d.real;d.target.locked=true
 }
 if(d.target)d.lastKey=d.target.key
 r.barrier=h===3&&d.guard>0&&d.shieldDown<=0
 if(r.nova)r.frostTarget=d.target
}
function nextForm(r,event){
 const d=r.mini,b=d.body
 d.phases.push(d.phaseTime)
 d.originPose={x:b.x,y:b.y,depth:b.s-r.s,scale:b.scale,roll:b.roll}
 const h=++r.phase
 engage(r)
 Object.assign(d,{grace:2.43,phaseTime:0,attack:null,ghost:null,queue:[],bag:[],lastPhrase:null,prior:null,previousKind:null,next:d.t+2.75,
    index:0,move:0,streak:0,flash:0,lastHit:null,trace:null,recoil:0,stagger:0,wind:0,
    lastKey:0,reveal:0,guard:h===3?2:0,chainEvades:0,shieldDown:0,parried:0,shiftAt:null,
    trueSlot:h===2?-1:0,oldSlot:0,trickAt:-2,wingL:h===1?nightHP[1]/2:0,wingR:h===1?nightHP[1]/2:0})
 r.nova=0;r.impact=0;r.gun=0;r.shield=min(4,r.shield+1);r.charge=min(1,r.charge+.49)
 r.barrier=false;r.shards=max(12,r.shards);r.frostTarget=null;r.burst=.81
 aim(r,{})
 event('metamorph',h)
}
function wound(r,event,p,power,source){
 const d=r.mini
 if(d.grace||!r.core||!p||p.hp<=0||!power)return
 if(p.fake){
   if(!d.misfire){event('late','幻影　寻找金冠');d.misfire=.83}
   return
 }
 const normal=source==='gun',critical=!normal||p.precise
 let n=power
 if(r.barrier)n=round(n*(normal?.246:.724))
 if(d.stagger>0&&normal)n+=Math.ceil(n*.39)
 const amount=min(p.hp,r.core-floor[r.phase],max(1,n))
 if(amount<=0)return
 r.core-=amount;p.hp-=amount;r.points+=amount*(critical?13:9)
 if(r.phase===1){if(p.key===31)d.wingL=p.hp;else d.wingR=p.hp}
 d.flash=critical?.93:.48;r.hitCore=.91;d.recoil=min(1,d.recoil+amount*.061)
 d.lastHit={age:0,side:p.key,critical,amount}
 if(critical)event('weakHit',p.x<r.x?-1:1)
 if(p.hp>0)return
 event('shatter',p)
 if(r.core===0){
    const b=d.body
    d.phases.push(d.phaseTime);d.dead=.001
    d.fall={x:b.x,y:b.y,depth:b.s-r.s,roll:b.roll,pitch:b.pitch,yaw:b.yaw,scale:b.scale,beat:b.beat}
    d.attack=d.ghost=d.target=d.real=null;d.spots=[];d.queue=[]
    r.mission.miniWins=1;r.points+=nightInfo.score
    r.nova=r.impact=0;r.barrier=false;r.frostTarget=null;r.burst=.72;r.energy=1;r.lock=false
    event('sentinelDown',15)
 }else if(r.core===floor[r.phase])nextForm(r,event)
 else if(r.phase===1){
    event('feat',p.label+'已破　另一侧暴露')
    d.stagger=3.24;r.shards+=9;aim(r,{})
 }
}
function beginPattern(r,event){
 const d=r.mini,h=r.phase
 if(!d.queue.length){
    d.enraged=threat(r)
    d.queue=nextPhrase(d,h,d.enraged)
    d.chain=d.queue.length
 }
 const name=d.queue.shift()
 const a=d.attack=makeCast(r,name,d.move++,d.prior,d.enraged)
 a.step=d.chain-d.queue.length;a.total=d.chain
 d.shiftAt=null
 event('warning',a.side)
}
function resolve(r,event){
 const d=r.mini,a=d.attack
 const safe=nightClear(a,r.x,r.y)>=0
 const counter=safe&&d.shiftAt!=null&&d.t-d.shiftAt<=counterSpan(r)+1e-6
 d.ghost={...a,past:0};d.prior={x:a.x,y:a.y};d.attack=null
 d.next=d.t+restTime(r.phase,d.queue.length,a.enraged)
 if(safe){
    d.dodged++;r.mission.evades++;d.streak++;d.chainEvades++;d.perfect=max(d.perfect,d.streak)
    r.charge=clamp(r.charge+(counter?.074:.036));r.shards=min(45,r.shards+(counter?5:2))
    r.points+=counter?920:390
    // An automatic drive does not count as an input. A fresh tap on the
    // final beat breaks the guard at once. Two clean evades do the same.
    if(r.phase===3&&d.guard){
       d.guard=max(0,d.guard-(counter?2:1))
       if(!d.guard){r.barrier=false;d.shieldDown=threat(r)?2.94:3.74;d.stagger=1.83;event('feat','星幕破碎　集中开火')}
    }
    const recover=d.streak%[7,7,8,9][r.phase]===0&&r.shield<4
    if(recover){r.shield++;event('feat','连闪修复　护盾 +1')}
    if(counter){
       d.reflect=.46;d.counters++;d.parried++;r.mission.counters++;d.stagger=max(d.stagger,1.09)
       if(r.phase===2)d.reveal=2.12
       const p=d.real||d.target
       d.trace={age:0,x:r.x,y:r.y,at:r.s,to:{...p}}
       r.energy=1;r.lock=false
       const returned=min(p.hp,r.core-floor[r.phase],r.ship===10?26:20)
       event('riposte',returned)
       wound(r,event,p,returned,'return')
    }else if(!recover)event('evadeNight',d.streak)
 }else if(r.nova&&d.guardedCast!==r.novaCount&&novaTime-r.nova<1.09){
    if(d.guard===1)d.guard=2
    d.guardedCast=r.novaCount;d.streak=0;event('expose')
 }else{
    if(d.guard===1)d.guard=2
    r.shield--;d.miss++;d.streak=d.chainEvades=0;r.impact=1;r.mission.damage[15]=true
    event('hit')
    if(!r.shield){
       r.failed=a.name+'击破护盾。'+(a.total>1?'连招间隔很短，先看下一道青色边界。':'进入青侧安全区，最后一拍点按反击。')
       r.done='lost';event('done','lost');return
    }
 }
 if(r.phase===2&&!d.grace&&d.move%2===0){
    d.oldSlot=d.trueSlot
    d.trueSlot=[-1,1,0,1,-1,0][(d.move/2)%6]
    d.trickAt=d.t
 }
}

function gunnery(r,input,event,dt){
 const d=r.mini
 r.novaKey=!!input.nova
 if(r.nova){
    const p=d.real||d.target
    const n=r.ship>=2?releaseWave(r):r.ship===1?[0,9,10,13][frostWave(r)]:d.solar===r.novaCount||r.nova>2.19?0:31
    if(n){
       if(!r.ship)d.solar=r.novaCount
       event('pierce',p);wound(r,event,p,round(n*1.5),'nova')
    }
 }else{
    const before=r.charge
    r.charge=clamp(r.charge+dt/21.1)
    if(before<1&&r.charge===1)event('ready')
    if(input.fire&&r.gun<=0){
       const p=d.target
       const {power,amount}=fireRound(r,p.locked&&!p.fake,p.precise)
       event('shot',{targets:p.locked?[{...p}]:[],power,blocked:p.fake||r.barrier})
       if(p.locked)wound(r,event,p,amount,'gun')
    }
 }
}
export function nightStep(r,dt,input,event){
 const d=r.mini
 d.t+=dt;d.phaseTime+=dt
 for(const key of ['grace','misfire','reflect','reveal','stagger','shieldDown'])d[key]=max(0,d[key]-dt)
 d.recoil*=Math.exp(-5.14*dt);d.flash*=Math.exp(-9.63*dt)
 if(d.lastHit)d.lastHit.age+=dt
 if(d.trace&&(d.trace.age+=dt)>.65)d.trace=null
 if(d.ghost&&(d.ghost.past+=dt)>.482)d.ghost=null
 if(d.dead){
    d.dead+=dt;d.body=mothPose(r)
    if(d.dead>=lastDawn){
       r.points+=r.shield*540+round(max(0,720-r.seconds)*28)
       r.nightMedal=1|(d.counters>=12?2:0)|(!d.miss&&!r.retries?4:0)
       r.done='win';event('done','win')
    }
    return
 }
 const press=!!input.tapBoost||input.boost&&!d.wasBoost
 d.wasBoost=!!input.boost
 if(r.phase===3&&d.guard===0&&d.shieldDown===0)d.guard=2
 if(!d.grace&&!d.attack&&d.t>=d.next)beginPattern(r,event)
 const a=d.attack
 if(a){
    a.age+=dt;d.wind=smooth(clamp((a.age/a.span-.17)/.69))
    if(!a.cued&&a.span-a.age<=counterSpan(r)){a.cued=true;event('nightBeat')}
    if(press&&(d.shiftAt==null||d.t-d.shiftAt>=.189))d.shiftAt=d.t
 }else d.wind*=Math.exp(-dt*8.97)
 aim(r,input)
 const p=d.real||d.target,n=riftPulse(r,p,event)
 if(n)wound(r,event,p,n,'rift')
 if(d.dead)return
 if(d.grace){
    if(input.nova&&!r.novaKey&&r.charge>=1)d.buffer=true
    r.novaKey=!!input.nova
    return
 }
 // The Q shield can catch a hit on the exact frame the key is pressed.
 if((input.nova&&!r.novaKey||d.buffer)&&r.charge>=1&&!r.nova){
    startCast(r);d.buffer=false;r.mission.casts[15]=true;r.novaKey=true
    if(r.phase===2)d.reveal=novaTime
    r.frostTarget=p;event('nova')
 }
 if(a&&a.age>=a.span)resolve(r,event)
 if(!r.done&&!d.grace&&!d.dead)gunnery(r,input,event,dt)
}
const gold='#ffe096',mint='#77ffec',rose='#ffadab'
export function nightGuide(r,touch){
 const d=r.mini,a=d.attack,p=d.target,h=r.phase
 if(d.dead)return {text:'永夜已尽　／　星光复苏',color:gold}
 if(d.grace)return {text:nightInfo.parts[h]+'　·　'+['踏入青区，末拍反击','逐一击穿两侧翼瞳','分辨金冠，反击显形','连闪两次或反击破幕'][h],color:gold}
 if(a){
   const left=max(0,a.span-a.age),D=nightClear(a,r.x,r.y),safe=D>=0
   const g=safe?null:nightExit(a,r)
   const primed=d.shiftAt!=null&&a.span-a.age+d.t-d.shiftAt<=counterSpan(r)+1e-6
   const verb=!safe?'进青区 '+direction(r,g):primed?'反击锁定':left<=counterSpan(r)?touch?'点按反击':'点按 Shift':D<.88?'贴近边界':'保持　等末拍'
   return {text:(a.enraged?'临界　':'')+(a.total>1?a.step+'/'+a.total+'　':'')+a.name+'　'+verb+'　'+left.toFixed(1)+' s',
      goal:g,primed,open:safe&&left<=counterSpan(r),beat:counterSpan(r)/a.span,plane:sheetRange(clamp(a.age/a.span)),
      color:safe?primed?gold:mint:rose,bar:a.age/a.span}
 }
 if(r.barrier)return {text:'星幕防御　／　再闪避 '+d.guard+' 次或精准反击',color:gold}
 if(h===2&&!d.reveal&&!r.rift)return {text:'锁定头顶金冠的真身　·　反击可显形',color:gold}
 if(p&&!p.locked)return {text:direction(r,p)+'　或点按'+p.label+'锁定',goal:p,color:gold}
 return {text:(d.stagger?'破绽　伤害提升':r.nova?'星核过载':touch?'按住开火':'左键或 J 开火')+
      (threat(r)?'　／　临界四连击':h===3?'　／　星幕破裂 '+d.shieldDown.toFixed(1)+' s':'　／　'+p.label),color:mint}
}
