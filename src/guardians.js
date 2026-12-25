import {nightInfo,nightGuide,newNight,nightStep,lastDawn} from './empress.js'
import {riftPulse,captive} from './rift.js'
import {castStrike,clearance,opening,alertLine,strikes} from './strikes.js'
import {breakAway,closeGap,getaway,pursuitHint} from './pursuit.js'
import {pincer} from './sting-rig.js'
import {clamp,smooth} from './noise.js'
import {engage} from './drive.js'
import {startCast,fireRound,releaseWave,frostWave} from './weapons.js'
import {phoenixPath,heartSocket} from './phoenix-flight.js'
import {rahuInfo,awaken,rahuStep,rahuGuide,lastFlight} from './rahu.js'
import {grant} from './merits.js'
const {sin,cos,abs,max,min,hypot,PI}=Math
export const plumageHP=[810,270,1160],featherBurn=60
const [crestHP,shellHP,rebornHP]=plumageHP
const phoenixHP=crestHP+shellHP+rebornHP
export const sentinels=[
 {name:'裂星蝎',parts:['折断双钳','击破心甲'],hp:272,score:4100,color:'#d8beff'},
 {name:'潮汐水母',parts:['追随潮泡','深水回流'],hp:368,score:4700,color:'#7effe4'},
 {name:'烬羽凰',parts:['击落火羽','夺羽破茧','焚天归来'],hp:phoenixHP,score:15400,color:'#ffe5a4'}
]
export const bossInfo=r=>r.world===15?nightInfo:r.world===14?rahuInfo:sentinels[r.world-9]
export const exitTime=world=>world===15?lastDawn:world===14?lastFlight:world===11?4.19:3.74
export const featherTime=3.17
export const approachTime=2.46
const names={claw:'巨钳夹击',venom:'尾针锁定',shard:'晶刃横扫',tide:'潮汐收束',wake:'回流脉冲',slash:'烈羽斜斩',blaze:'地火燎原',soar:'焚天俯冲'}
export function enterMini(r){
 if(r.world===15)return newNight(r)
 if(r.world===14)return awaken(r)
 const d=r.mini={t:0,phaseTime:0,grace:approachTime,cap:bossInfo(r).hp,dead:0,complete:false,
   body:null,spots:[],target:null,lastHit:null,lastKey:0,focus:0,flash:0,recoil:0,
   left:61,right:61,broken:0,dodged:0,counters:0,pearls:0,feathers:0,solved:0,
   attack:null,index:0,next:3.22,trace:null,ghost:null,pickup:null,streak:0,burst:0,
   eruption:0,shieldDown:0,cracks:[],fled:false,chase:null,stagger:0,stride:0,start:r.s,wind:0,egg:0}
 Object.assign(r,{phase:0,core:d.cap,shield:4,hitCore:0,laser:null,barrier:false,escape:0,burst:0,
   energy:1,gun:0,lock:false,nova:0,pulse:0,charge:1,shards:max(r.shards,16),frostTarget:null})
 r.mission.miniWins??=0;r.mission.evades??=0;r.mission.counters??=0
 move(r);seek(r,{})
 return r
}
// One transform drives both the imported mesh and every hittable socket.
export function socket(b,x,y,z){
 const {pitch:p,yaw:q,roll:f,scale:k}=b
 const u=x*cos(f)-y*sin(f),a=x*sin(f)+y*cos(f),v=a*cos(p)-z*sin(p),w=a*sin(p)+z*cos(p)
 return {x:b.x+k*(u*cos(q)+w*sin(q)),y:b.y+k*v,s:b.s-k*(w*cos(q)-u*sin(q))}
}
export function guardianPose(w,t,s,dx=0,phase=0,travel=0,recoil=0,wind=0,egg=0){
 const x=dx*.27
 if(w===9){
    const stride=sin(t*.671)
    return {x:x+(phase?15.9:11.6)*stride+3.08*sin(t*1.61),y:3.81+.56*sin(.923*t)+.99*wind,
      s:s+72.23+8*cos(t*.671)+travel*110+recoil*1.91-13.93*wind,
      yaw:-.214*stride+.121*cos(t*1.623),pitch:.063+.051*sin(t*1.208)-wind*.129-recoil*.024,
      roll:.082*cos(.671*t)+recoil*.028,scale:9.41,lift:.18+.169*sin(t*2.84)+.261*wind}
 }
 if(w===10){
    return {x:x+13.72*sin(t*.517+.79),y:-5.7+3.8*sin(.763*t+1.71)+.85*wind,
      s:s+56.05+6.3*cos(.511*t)+travel*124+recoil*1.7-4.8*wind,
      yaw:.122*sin(t*.625),roll:.105*cos(.517*t),pitch:.095*cos(t*.812),scale:5.92,
      lift:sin(t*2.95)*.074-wind*.135}
 }
 return phoenixPath(t,s,dx,11,phase,travel,recoil,egg)
}
function move(r,dt=0){
 const d=r.mini,a=d.attack
 if(d.dead>0)return
 d.wind=a?smooth(clamp((a.age/a.span-.32)/.65)):d.wind*Math.exp(-2.51*dt)
 const w=r.world,i=1-smooth(clamp(d.t/approachTime))
 d.egg=w===11?(r.phase===1?smooth(clamp(d.phaseTime/.73)):r.phase===2?1-smooth(clamp(d.phaseTime/.87)):0):0
 d.body=w===11?phoenixPath(d.t,r.s,r.x,r.y,r.phase,i,d.recoil,d.egg,d):
   getaway(guardianPose(w,d.t,r.s,r.x,r.phase,i,d.recoil,d.wind,d.egg),d,w)
 captive(r,d.body)
}
function aimPoint(d,key,label,hp,cap,x,y,z){
 return {...socket(d.body,x,y,z),label,hp,cap,key,id:-1}
}
export function targets(r){
 const d=r.mini,b=d.body
 if(!r.core||d.chase&&!d.chase.pending)return []
 if(r.world===9){
    if(r.phase)return [aimPoint(d,13,'心甲',r.core,150,0,.662,.94)]
    const spots=[]
    for(const side of [-1,1]){
      const n=side<0?d.left:d.right
      if(n<=0)continue
      spots.push(aimPoint(d,side<0?11:12,side<0?'左钳':'右钳',n,61,...pincer(b,side)))
    }
    return spots
 }
 if(r.world===10)return [aimPoint(d,14,'潮核',r.core,d.cap,0,5.1-b.lift*1.8,1.809*(1+b.lift))]
 if(r.phase===1)return [aimPoint(d,16,'日茧',r.core-rebornHP,shellHP,...heartSocket(b))]
 return [aimPoint(d,15,r.phase===2?'凰心':'胸羽',r.phase===2?r.core:r.core-shellHP-rebornHP,r.phase===2?rebornHP:crestHP,...heartSocket(b))]
}
function seek(r,input){
 const d=r.mini,spots=d.spots=targets(r)
 if(!spots.length){d.target=null;return}
 let best=Infinity,p=spots[0]
 for(const q of spots){
    const pin=input.pin===q.key
    const delta=q.delta=hypot(q.x-r.x,q.y-r.y)
    q.precise=delta<=5.7||(pin&&input.bullseye)
    q.locked=!!(pin||r.nova||d.stagger>0||delta<=19.6+(q.key===14?4:0)+(r.shards>0?1:0)+(r.ship===7?5:r.ship===3?2:0))
    const weight=pin?-100:delta-(d.lastKey===q.key?3.74:0)
    if(weight<best){best=weight;p=q}
 }
 d.target=p;d.lastKey=p.key
 if(r.ship&&r.nova)r.frostTarget=p
}
function shift(r,phase,event){
 const d=r.mini
 if(r.world===11){d.foldAt=phase===1?{...d.body,range:d.body.s-r.s}:null;d.motion=null}
 d.grace=r.world===11?1.06:.833
 d.phaseTime=0;d.attack=null;d.streak=0;d.next=d.t+1.78;d.ghost=null
 d.pickup=null;d.eruption=1;d.index=0
 r.phase=phase;engage(r);r.barrier=false;r.burst=.53
 if(r.world===11&&phase===1){
   r.shield=min(4,r.shield+1)
   d.next=d.t+1.1;r.nova=0;r.charge=max(r.charge,.42);r.frostTarget=null
 }
 if(r.world===11&&phase===2){
    // Three direct interceptions will break the husk; every one
    // permanently shortens the final life even if gunfire ends it early.
    r.core=rebornHP-featherBurn*d.feathers
    r.charge=1;r.energy=1;r.shield=min(4,r.shield+(d.feathers?1:0))
 }
 move(r);seek(r,{})
 event('metamorph',phase)
}
function damage(r,amount,event,critical=false,skill=false){
 const d=r.mini,p=d.target,w=r.world
 if(!r.core||d.grace>0||!p)return
 if(w===10&&d.shieldDown<=0&&!skill)amount=max(1,Math.ceil(amount*.69))
 if(w===11&&r.phase===1&&!skill)amount=max(1,Math.floor(amount*.36))
 if(d.stagger>0&&!skill){
    const extra=amount*.35+(d.staggerCarry||0)
    amount+=Math.floor(extra);d.staggerCarry=extra-Math.floor(extra)
 }
 // A late pulse must not start the automatic drive before the escape.
 if(w===10&&!r.phase&&(!d.fled||d.chase))amount=min(amount,r.core-185)
 if(d.chase?.pending)amount=min(amount,p.hp-1)
 amount=min(amount,p.hp)
 if(amount<=0)return
 if(p.key===11)d.left-=amount
 if(p.key===12)d.right-=amount
 r.core=max(0,r.core-amount)
 p.hp=max(0,p.hp-amount)
 r.points+=amount*(critical?12:8)
 d.lastHit={side:p.key,amount,age:0,critical};r.hitCore=1
 d.recoil=min(1,d.recoil+amount*.061)
 d.flash=critical?.76:.38
 if(critical)event('weakHit',p.x<r.x?-1:1)
 if(!r.core){
   grant(r,event)
   d.dead=.001;d.deathPose={...d.body};d.deathAt=r.s;d.attack=null;d.spots=[];d.pickup=null
   r.mission.miniWins++;r.points+=bossInfo(r).score
   r.energy=1;r.lock=false;r.impact=0;r.nova=0;r.barrier=false;r.burst=.84;r.escape=0
   d.target=null;r.frostTarget=null;event('sentinelDown',w)
   return
 }
 if(w===9&&!p.hp){
   d.broken++;d.cracks.push({side:p.key===11?-1:1,age:0})
   d.attack=null;d.next=d.t+1.55
   r.shards=min(48,r.shards+8);r.charge=clamp(r.charge+.19);r.energy=1
   if(!d.left&&!d.right)shift(r,1,event)
   else{breakAway(r,event);seek(r,{})}
  }else if(w===10&&!r.phase&&r.core<=246&&!d.fled)breakAway(r,event)
 else if(w===10&&!r.phase&&r.core<=184)shift(r,1,event)
 else if(w===11&&!p.hp)shift(r,r.phase+1,event)
}
function newAttack(r){
 const d=r.mini,w=r.world,i=d.index++,phase=r.phase
 const n=phase?1:0
 const flight=phase?['pyre','slash','fan','embers','soar','blaze','pyre','fan','embers','slash']:['slash','fan','blaze','pyre','soar','fan']
 const kind=w===9?(phase?['shard','venom','claw']:['claw','venom','shard'])[i%3]:
    w===10?(phase&&i%2?'wake':'tide'):flight[i%flight.length]
 if(strikes[kind])return {...castStrike(kind,r,i,null,phase===2&&r.core<=410),age:0}
 const span=({claw:1.97,venom:1.89,shard:2.11,tide:3.15,wake:2.97,slash:2.04,blaze:2.24,soar:2.32})[kind]-n*.169
 const radius=({claw:8.63,venom:11.57,shard:6.48,tide:9.36,wake:8.67,slash:7.624,blaze:13.5,soar:19.25})[kind]
 let x=r.x,y=r.y
 if(w===10){
    const pattern=[[-11,13],[10,21],[-4,8],[14,16],[-14,22],[3,12]]
    ;[x,y]=pattern[(i+3*n)%pattern.length]
    x=clamp(x,r.x-23,r.x+23);y=clamp(y,r.y-15,r.y+15)
 }
 if(kind==='blaze')y=clamp(r.y+6,13.5,28)
 if(kind==='soar')y=clamp(r.y-5,9,21)
 return {kind,x,y,radius,age:0,span,slope:sin(i*2.41+n)>.0?.645:-.645}
}
export function safeZone(a,x,y){
 if(!a)return true
 if(a.shape!=null)return clearance(a,x,y)>=0
 switch(a.kind){
   case 'claw':return abs(x-a.x)>a.radius
   case 'venom':return hypot(x-a.x,y-a.y)>a.radius
   case 'shard':return abs(y-a.y)>a.radius
   case 'slash':return abs(y-a.y-(x-a.x)*a.slope)>a.radius
   case 'tide':case 'wake':return hypot(x-a.x,y-a.y)<a.radius
   case 'blaze':return y>a.y
   case 'soar':return y<a.y
 }
}
export function guidePoint(r){
 const d=r.mini,a=d.attack
 if(d.chase)return {x:d.body.x,y:r.world===9?11:21}
 if(d.pickup)return d.pickup
 if(!a)return d.target
 if(r.world===10)return a
 if(a.shape!=null)return opening(a,r.x,r.y)
 const x=a.x,y=a.y
 if(a.kind==='blaze')return {x:r.x,y:a.y+5}
 if(a.kind==='soar')return {x:r.x,y:a.y-4}
 if(a.kind==='shard')return {x:r.x,y:y+(y>18?-11:11)}
 if(a.kind==='slash'){
   const side=x<=0?1:-1,sign=Math.sign(a.slope)
   let dx=side
   // Choose the open side if the usual diagonal would point below the floor
   // or past the ceiling. At the outer corners, favour horizontal clearance.
   if((y-10*sign*side<2||y-10*sign*side>41)&&abs(x)<42)dx=-side
   return {x:x+17*dx,y:clamp(y-10*sign*dx,.67,44)}
 }
 return {x:x+(a.radius+5.32)*(x<=0?1:-1),y}
}

function incoming(r,dt,input,event){
 const d=r.mini
 if(!d.attack&&d.t>=d.next){
    d.attack=newAttack(r)
    if(r.world===11)d.motion={kind:d.attack.kind,span:d.attack.span,started:d.t,side:d.attack.side||(d.attack.kind==='slash'?Math.sign(d.attack.slope):d.index%2?1:-1)}
    event('warning',d.index%2?1:-1)
 }
 const a=d.attack
 if(!a)return
 a.age+=dt
 if(a.age<a.span)return
 const success=safeZone(a,r.x,r.y),w=r.world
 d.ghost={...a,past:0,safe:success||!!r.nova}
 d.attack=null;d.next=d.t+(w===10?1.19:w===11?(r.phase===2?a.kind==='fan'?.69:r.core<410?.81:.98:1.29):r.phase?1.02:1.44)
 if(success){
   d.dodged++;r.mission.evades++;d.streak++;r.points+=250
   r.charge=clamp(r.charge+.091);r.shards=min(48,r.shards+4)
   if(d.streak===(w===11&&r.phase===2?4:3)){r.shield=min(4,r.shield+1);d.streak=0}
   if(w===10||r.thrust){
     r.energy=1;d.counters++;r.mission.counters++
     d.trace={x:r.x,y:r.y,to:{...d.target},startS:r.s,age:0}
     if(w===10){
       d.pearls++;d.shieldDown=3.125
       event('feat','潮泡反射　破盾 3 秒')
     }else event('feat',w===9?'冲刺反击　+480':'穿火反击　+480')
     r.points+=480
     damage(r,w===10?35:w===9?12:9,event,true,true)
   }else event('duelDodge',d.dodged)
 }else if(r.nova>0){event('expose')}
 else{
   d.streak=0
   r.shield=max(0,r.shield-1);r.mission.damage[w]=true;r.impact=1;r.energy=clamp(r.energy-.061)
   event('hit')
   if(!r.shield){
      r.failed=w===9?'钳击时左右闪避，晶刃来时切换高度。避开红区的瞬间加速会自动反击。':w===10?'缩圈结束时留在蓝色潮泡里。反射的潮汐能击穿水母的外膜。':'沿提示飞出红色火带。击落后追截金色羽毛，可以削弱重生的凤凰。'
      r.done='lost';event('done','lost')
   }
 }
}
function cocoon(r,dt,event){
 const d=r.mini
 if(!d.pickup&&d.t>=d.next){
    const i=d.index++
    d.pickup={x:clamp(i%2?12:-12,r.x-21,r.x+21),y:clamp(i%2?23:10,r.y-14,r.y+14),age:0,span:featherTime}
    event('lockOn')
 }
 const p=d.pickup
 if(!p)return
 p.age+=dt
 p.s=r.s+5+85*clamp(1-p.age/p.span)
 if(p.age<p.span)return
 d.pickup=null;d.next=d.t+.21;d.solved++
 if(hypot(p.x-r.x,p.y-r.y)<8.45){
   d.feathers++;r.points+=680;d.trace={x:r.x,y:r.y,to:{...d.target},startS:r.s,age:0}
   r.energy=1;r.shards=min(48,r.shards+9)
   event('feat','夺取凰羽　重生生命 −'+featherBurn)
   damage(r,shellHP/3,event,true,true)
 }else event('late','错过凰羽')
 if(r.phase===1&&d.solved>=4)shift(r,2,event)
}
function fire(r,dt,input,event){
 const d=r.mini,p=d.target
 if(!p)return
 if((input.nova&&!r.novaKey||d.bufferCast)&&r.charge>=1&&!r.nova){
    startCast(r);d.bufferCast=false
    r.mission.casts[r.world]=true;r.frostTarget=p;event('nova')
 }
 if(r.nova>0){
   const blast=r.ship>=2?releaseWave(r):r.ship===1?[0,9,10,13][frostWave(r)]:d.solar===r.novaCount||r.nova>2.19?0:31
   if(blast){
     if(!r.ship)d.solar=r.novaCount
     event('pierce',p);damage(r,blast,event,false,r.world!==11||r.phase!==1)
   }
 }else if(input.fire&&r.gun<=0){
   const {amount,power}=fireRound(r,p.locked,p.precise)
   event('shot',{targets:p.locked?[{...p}]:[],power,blocked:false})
   if(p.locked)damage(r,amount,event,p.precise)
 }
 if(!r.nova&&r.core>0){
   const old=r.charge
   r.charge=clamp(r.charge+dt/21)
   if(old<1&&r.charge===1)event('ready')
 }
}
export function miniStep(r,dt,input,event){
 if(r.world===15)return nightStep(r,dt,input,event)
 if(r.world===14)return rahuStep(r,dt,input,event)
 const d=r.mini
 d.t+=dt;d.phaseTime+=dt
 for(const k of ['grace','eruption','shieldDown','stagger'])d[k]=max(0,d[k]-dt)
 d.flash*=Math.exp(-dt*10);d.recoil*=Math.exp(-dt*6)
 if(d.lastHit)d.lastHit.age+=dt
 if(d.trace&&(d.trace.age+=dt)>.698)d.trace=null
 if(d.ghost&&(d.ghost.past+=dt)>.477)d.ghost=null
 for(const p of d.cracks)p.age+=dt
 if(!r.core){
   d.dead+=dt
   if(d.dead>=exitTime(r.world))d.complete=true
   return
 }
 closeGap(r,dt,event)
 move(r,dt);seek(r,input)
 const gravity=riftPulse(r,d.target,event)
 if(gravity){
   damage(r,gravity,event,true,true)
   if(!r.core||d.grace)return
   if(!d.target?.hp)seek(r,input)
 }
 if(d.chase){
    if(d.chase.pending)fire(r,dt,input,event)
    r.novaKey=!!input.nova
    return
 }
 if(d.grace){
    if(input.nova&&!r.novaKey&&r.charge>=1)d.bufferCast=true
    r.novaKey=!!input.nova
    return
 }
 if(r.world===11&&r.phase===1)cocoon(r,dt,event)
 else incoming(r,dt,input,event)
 if(!r.done&&r.core&&!d.grace&&!d.chase)fire(r,dt,input,event)
 r.novaKey=!!input.nova
}
const gold='#ffdf95',cool='#76ffe2',warning='#ffa39a'
export function guardianGuide(r,touch){
 if(r.world===15)return nightGuide(r,touch)
 if(r.world===14)return rahuGuide(r,touch)
 const d=r.mini,a=d.attack,p=d.target,k=d.pickup,w=r.world
 const info=bossInfo(r)
 const dir=q=>{
   const dx=q.x-r.x,dy=q.y-r.y,x=abs(dx),y=abs(dy)
   if(a?.kind==='claw')return dx>0?'向右 →':'← 向左'
   if(min(x,y)>4.3&&min(x,y)>.36*max(x,y))
     return dy>0?(dx>0?'右上 ↗':'↖ 左上'):(dx>0?'右下 ↘':'↙ 左下')
   return x>y?dx>0?'向右 →':'← 向左':dy>0?'↑ 拉升':'↓ 俯冲'
 }
 if(d.dead)return {text:w===11?'日轮重现　·　飞向森海':info.name+' 已击破　·　时空环开启',color:gold}
 if(d.grace)return {text:(d.t<approachTime?info.name+'　/　':'')+info.parts[r.phase],color:info.color}
 if(d.chase&&!d.chase.pending)return pursuitHint(r,touch)
 if(d.stagger>0)return {text:'追击成功　火力 +35%　'+d.stagger.toFixed(1)+' s',color:cool,bar:d.stagger/2.85}
 if(k){
   const ok=hypot(r.x-k.x,r.y-k.y)<8.45
   return {goal:k,text:(ok?'保持航向　夺取凰羽':'飞入金羽　'+dir(k))+'　'+(k.span-k.age).toFixed(1)+' s',color:ok?cool:gold,bar:k.age/k.span}
 }
 if(a?.shape!=null)return alertLine(a,r,touch,a.span-a.age)
 if(a){
    const safe=safeZone(a,r.x,r.y),goal=guidePoint(r)
    const action=w===10?safe?'留在潮泡　反射':'飞进蓝色潮泡　'+dir(goal):
       safe?r.thrust?'反击就绪　保持航向':touch?r.autoMax?'按住反击':'按加速反击':'按 Shift 反击':names[a.kind]+'　'+dir(goal)
    return {text:action+'　'+(a.span-a.age).toFixed(1)+' s',bar:a.age/a.span,color:safe?cool:warning,goal:safe?null:goal}
 }
 const fire=touch?'按住开火':'左键或 J 开火'
 if(r.world===11&&r.phase===1)return {text:'争夺凰羽　或集火破茧',color:gold}
 if(d.shieldDown>0)return {text:'潮核暴露　'+fire+'　'+d.shieldDown.toFixed(1)+' s',color:cool}
 if(r.nova)return {text:'大招命中　'+p.label,color:gold}
 if(!p.locked)return {text:dir(p)+'　或点按'+p.label+'锁定',color:gold}
 return {text:p.label+'锁定　'+fire,color:cool}
}
