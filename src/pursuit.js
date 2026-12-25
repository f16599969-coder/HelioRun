import {clamp,smooth} from './noise.js'
const {min,max,sin,cos,PI}=Math
const reach=132,turnTime=1.36

// A single breakaway while manual boost is still available. If the loss
// was inflicted by a multi-hit ultimate, let its remaining hits land first.
export function breakAway(r,event){
 const d=r.mini
 if(d.fled||r.phase||r.world!==9&&r.world!==10)return
 d.fled=true;d.attack=null;d.ghost=null;d.trace=null;d.wind=0
 d.chase={pending:!!r.nova,t:0,gap:0,side:d.body.x>0?-1:1,turn:0,run:0}
 r.energy=1;r.lock=false
 if(!r.nova)signal(r,event)
}
function signal(r,event){
 const d=r.mini
 d.chase.pending=false;d.spots=[];d.target=null;d.bufferCast=false
 r.frostTarget=null
 event('retreat',r.world)
}
export function closeGap(r,dt,event){
 const d=r.mini,c=d.chase
 if(!c)return
 if(c.pending){
   if(r.nova)return
   signal(r,event)
 }
 r.energy=1;r.lock=false
 c.t+=dt
 const wheel=clamp(c.t/turnTime)
 if(wheel<1)c.gap=reach*smooth(wheel)
 else{
   const speed=r.thrust&&r.max>.16?max(0,r.velocity-81):0
   if(!c.running)c.gap=reach
   c.running=true
   // Boost closes real metres. A short release coasts, a long one lets
   // the fleeing enemy open the gap again. No timer or finite fuel trap.
   c.gap=clamp(c.gap+dt*(speed?-min(93,speed*.86):r.max>.33?0:15),0,reach)
 }
 c.run=smooth(wheel)*smooth(clamp(c.gap/74))
 c.turn=smooth(clamp(wheel*1.4))*smooth(clamp(c.gap/72))
 d.stride=(d.stride||0)+dt*c.run*1.38
 if(c.gap>0)return
 d.chase=null;d.stagger=2.85;d.next=d.t+3.02;d.wind=0
 if(r.world===10)d.shieldDown=d.stagger
 d.recoil=.72;r.charge=clamp(r.charge+.24);r.energy=1;r.shards=min(48,r.shards+12)
 r.points+=850;r.burst=.41
 event('intercept',r.world)
}
export function getaway(b,d,w){
 const c=d.chase
 if(!c||c.pending)return b
 const j=c.side,v=c.run,k=sin(c.turn*PI),t=c.t
 b.s+=c.gap
 b.x+=j*(6.27*k+v*7.4*sin(1.84*t))
 b.y+=w===9?1.47*k+v*.55*(1+sin(t*5.1)):2.94*k+v*.81*cos(t*2.1)
 b.yaw+=j*(PI*c.turn-.14*v*sin(1.84*t))
 b.roll+=j*(w===9?.065:.181)*k
 b.pitch+=v*(w===9?-.048:.076)
 return b
}
export function pursuitHint(r,touch){
 const c=r.mini.chase,key=touch?'追击':'Shift'
 const meters=Math.ceil(c.gap)
 const active=r.thrust&&r.max>.16
 const text=c.t<turnTime?'目标撤离　按住 '+key+' 追击':(active?'正在逼近':'按住 '+key+' 追击')+'　'+meters+' m'
 return {text,bar:c.t<turnTime?0:1-c.gap/reach,color:active?'#7fffe6':'#ffd579'}
}
