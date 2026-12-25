import {whaleContact} from './breach.js'
import {clamp,smooth} from './noise.js'
const {sin,cos,hypot,abs,ceil,floor}=Math
export const chapters=[
 {name:'日蚀峡湾',mission:'低飞蓄能，再拉升至 11 米跃浪'},
 {name:'绯樱天阙',mission:'收集光晶，松开强吸点亮花灯'},
 {name:'雷雨霓都',mission:'救援僚机，加速接入空轨列车'},
 {name:'熔日遗庭',mission:'躲过熔潮，从蓝色冷却口突破'},
 {name:'苍穹星海',mission:'移出红圈，推进反射激光'},
 {name:'日冕天穹',mission:'锁定弱点，闪避后加速反击'},
 {name:'极光鲸湾',mission:'贴水挂索，拉升断链，救出 3 头鲸'},
 {name:'流沙古国',mission:'赶在日影前冲线，借顺风补能'},
 {name:'星渊回响',mission:'反弹暗星，击碎双角，夺日核破龙心'},
 {name:'紫晶月谷',mission:'断钳后加速追上裂星蝎，击破心甲'},
 {name:'沉光之城',mission:'借潮泡反击，加速截停逃跑的水母'},
 {name:'云上日庭',mission:'躲开烈羽，截获凰羽削弱重生'},
 {name:'月汐森海',mission:'伴飞光鳐，共鸣达 36% 后飞入时空环'},
 {name:'赤道星轨',mission:'击落猎隼，躲避电弧，护送星舰'},
 {name:'无相天门',mission:'破双掌，夺金印，射落罗睺的黑日'}
]
export const borders=[0,3600,6960,13440,19920,24000,31200,36600,42480,48000,53280,58680,64800,68700,73920,82080]
export const names=chapters.map(c=>c.name),finish=borders.at(-1)
export const realm=s=>{for(let w=1;w<names.length;w++)if(s<borders[w])return w-1;return names.length-1}
export const lanterns=[[4210,-11,13],[4970,14,7],[5770,-13,16],[6560,9,9]].map(([s,x,y],i)=>({s,x,y,i}))
export const trains=[[7990,-1],[9530,1],[11200,-1],[12815,1]].map(([s,d],i)=>({s,x:d*17,y:i%2?16:8,i}))
export const eruptions=[[14725,1,-12],[16045,-1,13],[17288,1,11],[18587,-1,-15],[19588,1,3]].map(([s,kind,x],i)=>({s,kind,x,y:kind===1?7:19,i}))
export const knots=[32060,33018,33942,34883,36024]
export const sails=[[37217,12,7],[38007,-9,17],[38764,-14,7],[39590,11,19],[40395,-11,5],[41223,14,13],[42024,0,18]].map(([s,x,y],i)=>({s,x,y,i}))
export const sunLimit=75
export function freshMission(){
 return {damage:{},casts:{},stars:Array(chapters.length).fill(0),jumps:0,lift:0,oil:0,blossoms:0,fireKey:false,sends:{},rail:0,railCharge:0,hacks:{},cool:0,
   crane:null,escorted:0,ice:0,cut:0,chains:{},pod:null,surges:0,draft:0,tailwind:0,sun:0,returned:0,plasma:0,echo:null,pulse:null,shielded:false,reflects:0}
}
import {reactorHP} from './drive.js'
export function newChapter(r){
 r.autoMax=false;r.guardCast=-1;r.coreDrift=0;r.kineticRemainder=0
 r.chapterTime=0;r.fireKey=false;r.shield=4;r.shards=Math.max(r.shards,12)
 r.laser=null;r.energy=1;r.lock=false;r.impact=0;r.vx=0;r.vy=0;r.combo=0;r.chain=0
 r.surf=0;r.rescueTime=0;r.streak=0;r.wet=false;r.escape=0;r.nova=0;r.frostTarget=null
 r.gun=0;r.support=0;r.held=0;r.pulse=0;r.hitCore=0;r.burst=0;r.barrier=false;r.ready=0
 r.mission.crane=r.mission.pulse=r.mission.echo=null;r.mission.fireKey=false
 r.mission.lift=0;r.mission.tailwind=0;r.mission.pod=null;r.rescueZone=0
 if(r.world!==3)r.allies=0
 if(r.world>=6){r.phase=0;r.core=reactorHP;r.charge=1;r.allies=0}
}
// Skim the blue foam to snag a mooring, then climb against it. The
// later harpoons alternate sides and have a higher release point.
export const buoys=knots.map((end,i)=>{
 const x=[11,-15,14,-12,15][i],side=-Math.sign(x)
 return {x,y:4.18+.29*(i%2),i,s:end+24,end,side,lift:[10,12,11,13,14][i]}
})
export const cutRange=421
export const towRadius=p=>p.i===0?12.6:10.1
export const inTow=(p,r)=>abs(p.x-r.x)<towRadius(p)&&r.y<=5.5
// The same track drives free-flight animation and sample triggers. Distance
// advances the free whales. The actual rescues use simulation seconds.
export function openWater(s,free){
 const lane=free?floor((s-31200+113)/542):s<31495?0:7
 const at=free?31200+lane*542+296:lane?36510:31404
 const side=lane%2?1:-1,rate=free?85:87,launch=at-(free?279:266)
 return {lane,at,side,launch,rate}
}
export function whalePass(r,old,event){
 if(!r.free&&(r.mission.cut<3||r.mission.pod||r.s<=36178))return
 const {side,launch,rate}=openWater(r.s,r.free)
 const impact=launch+rate*whaleContact
 if(old<launch&&r.s>=launch)event('surfacing',side)
 if(old<impact&&r.s>=impact)event('distantSplash',side)
}
export function quietWater(s){
 const a=knots.find(e=>e>s-94)
 if(!a)return 0
 return smooth(clamp((603-(a-s))/196))*smooth(clamp((a+94-s)/113))
}
export const windStart=36600
export const shadow=r=>windStart+(r.chapterTime-r.mission.sun)*(borders[8]-windStart)/sunLimit
export const pull=r=>r.world===8?sin((r.s-42480)*.0089)*4.05:0
export function objective(r){
 const w=r.world,s=r.s,m=r.mission
 if(w===1)return lanterns.find(a=>s<a.s+2&&!m.sends[a.i])||null
 if(w===2)return trains.find(a=>s<a.s&&!m.hacks[a.i])||null
 if(w===3)return eruptions.find(a=>s<a.s)||null
 if(w===6){
   const i=knots.findIndex((d,i)=>s<d&&!m.chains[i])
   return i<0?null:buoys[i]
 }
 if(w===7)return sails.find(a=>s<a.s)||null
 if(w===8)return r.dragon?.target||null
 return null
}
const distance=(a,r)=>hypot(a.x-r.x,a.y-r.y)
export const clearWall=(a,r)=>a.kind===1?r.y>=15.5:r.y<=10.5
export const inVent=(a,r)=>distance(a,r)<6.5
export const inWind=(a,r)=>abs(r.y-a.y)<6.1&&abs(r.x-a.x)<12
function reward(r,event,caption,n,p,energy=.19,heal=false){
 r.points+=n;r.energy=1;r.lock=false;r.charge=clamp(r.charge+energy)
 r.shards=Math.min(48,r.shards+6)
 if(heal)r.shield=Math.min(4,r.shield+1)
 if(p)r.mission.pulse={x:p.x,y:p.y,s:p.s,age:0,w:r.world}
 event('feat',caption+'　+'+n)
}
export function canLeave(r,w){
 if(r.free)return true
 const m=r.mission
 if(w===12&&r.relay?.link<36)return false
 if(w===13&&r.relay?.shield<=0)return false
 if(w===6&&m.cut<3)return false
 if(w===7&&r.chapterTime>sunLimit+m.sun)return false
 if(w===8&&r.core>0)return false
 return true
}
export const failReason=w=>w===12?'共鸣未达到 36%。跟随光鳐背上的光带，靠近时自动共鸣，合鸣时轻点加速。':w===13?'护航舰已失守。瞄准猎隼开火。':w===6?'救出 3 头鲸才能离开。贴着蓝色浪带飞到 5.5 米以下，听到挂索提示后立刻拉升。':w===7?'日影追上你了。持续加速，借金色顺风带补能并争取时间。':'衔日龙的龙心仍在跳动。对准弱点开火，拾取日核反击。'
export function missionStep(r,dt,old,input,event,hit){
 const w=r.world,m=r.mission,s=r.s,fire=!!input.fire
 const released=m.fireKey&&!fire,pressed=fire&&!m.fireKey
 m.fireKey=fire
 if(m.pulse){m.pulse.age+=dt;if(m.pulse.age>.83)m.pulse=null}
 if(m.echo){m.echo.age+=dt;if(m.echo.age>1.13)m.echo=null}
 if(w===0){
   if(r.wet&&r.streak>43)m.lift=2.95
   else m.lift=Math.max(0,m.lift-dt)
   if(m.lift>0&&r.y>=11){
     m.lift=0;m.jumps++;r.flash=.37;m.tailwind=1.86
     reward(r,event,'跃浪成功',710,{x:r.x,y:r.y,s:s+21},.27,true)
   }
 }
 if(w===1){
   for(const a of lanterns){
     const d=a.s-s
     if(m.sends[a.i])continue
     if(d<347&&d>=0&&m.oil>=4&&(released||pressed||r.nova>0)&&
        (r.nova>0||distance(a,r)<19)){
       m.oil-=4;m.sends[a.i]=1;m.blossoms++
       reward(r,event,'花灯绽放',1020,a,.23,true)
       m.echo={...a,kind:1,age:0}
       m.crane={...a,age:0,together:false}
       break
     }
     if(old<a.s&&s>=a.s&&distance(a,r)<8.6)hit()
   }
 }
 if(w===1&&m.crane){
    const a=m.crane
    a.age=s<a.s?Math.min(1.419,a.age+dt):a.age+dt
    if(old<a.s&&s>=a.s&&distance(a,r)<9.12){
       a.together=true;m.escorted++;m.tailwind=1.81
       reward(r,event,'白鹤同飞',720,a,.127)
    }
    if(a.age>=3.66)m.crane=null
 }
 if(w===2){
   for(const car of trains)if(old<car.s-80&&s>=car.s-80)event('railPass',Math.sign(car.x))
   const a=trains.find(a=>old<a.s&&!m.hacks[a.i])
   if(a&&a.s-s<=524){
     const near=distance(a,r)<11
     m.railCharge=clamp(m.railCharge+dt*(near&&r.thrust?1.35:-.64))
     if(m.railCharge>=.999){
       m.hacks[a.i]=1;m.rail++;r.flash=.38
       reward(r,event,'接管列车',1250,{...a,s:s+34},.34,true)
       m.railCharge=0;m.tailwind=3.4;r.allies=Math.max(1,r.allies)
     }
     if(a.s<=s)m.railCharge=0
   }
 }
 if(w===3){
   for(const a of eruptions)if(old<a.s&&s>=a.s){
     if(inVent(a,r)){
       m.cool++;r.flash=.23;reward(r,event,'冷却穿越',960,{...a,s:s+8},.27,true)
     }else if(!clearWall(a,r)){
       if(r.nova)reward(r,event,'爆发破壁',360,a)
       else hit()
     }else reward(r,event,'躲过熔潮',310,a,.08)
   }
 }
 if(w===6){
   const a=objective(r)
   const pod=m.pod
   if(pod){
     pod.age+=dt
     if(pod.jump||pod.end-s<clamp(142+1.96*(r.velocity-43),142,193)){
       if(!pod.jump)event('whaleRise',pod.side)
       pod.jump+=dt
       if(pod.jump>=whaleContact&&!pod.landed){pod.landed=true;event('whaleFall',pod.side)}
     }
     if(old<pod.s&&s>=pod.s&&abs(r.x-pod.x)<12&&r.y<=5.5){
       m.surges++;pod.ridden=true;m.tailwind=2.58
       reward(r,event,'乘鲸浪冲刺',760,{x:pod.x,y:2.7,s:s+15},.171)
     }
     // Max boost can carry us past a last-second rescue before it lands.
     if(pod.landed&&s>pod.s+128)m.pod=null
   }
   if(a&&a.end-s<cutRange){
     if(m.active!==a.i){m.ice=0;m.active=a.i;m.hooked=false;m.tension=0}
     const width=abs(a.x-r.x),was=m.ice
     if(!m.hooked){
       const skimming=inTow(a,r)
       m.ice=clamp(m.ice+dt*(skimming?2.34:-.51))
       if(Math.floor(3*m.ice)>Math.floor(was*3))event('tetherPulse',Math.floor(3*m.ice))
       if(m.ice>=.999){
          m.hooked=true;m.ice=1;event('hooked',a.lift)
       }
     }
     if(m.hooked){
       m.tension=clamp((r.y-5)/(a.lift-5))
       if(m.tension>=.999&&width<20){
         m.ice=0;m.cut++;m.chains[a.i]=1;m.hooked=false;m.tension=0
         event('whaleRelease',a.side)
         reward(r,event,m.cut===5?'鲸群全部获救':m.cut===3?'已救出三头鲸':'鲸鱼获救',1350,a,.176,true)
         m.echo={...a,kind:6,age:0}
         m.pod={...a,age:0,jump:0,landed:false,ridden:false}
       }
     }
   }
   for(let i=0;i<knots.length;i++)if(old<knots[i]&&s>=knots[i]&&!m.chains[i]){
      event('late',i===4?'已离开最后一处救援点':m.hooked?'错过牵索　下次更早上拉':'错过浪带　下次先贴水再拉升');m.ice=0;m.hooked=false;m.tension=0
   }
 }
 if(w===7){
   for(const a of sails)if(old<a.s&&s>=a.s&&inWind(a,r)){
     m.draft++;m.tailwind=2.68;m.sun+=2.5
     reward(r,event,'顺风　抢回 2.5 秒',890,{...a,s:s+15},.28)
   }
   if(!m.buff&&r.nova>0){m.tailwind=3.51;m.buff=1}
   if(!r.nova)m.buff=0
   if(!canLeave(r,w))r.failed=failReason(w)
 }
}

export function guidance(r,touch){
 const w=r.world,m=r.mission,p=objective(r),s=r.s
 const dist=p?distance(p,r):0
 const step=p?(p.end??p.plane??p.s)-s:Infinity
 const dx=p?p.x-r.x:0,dy=p?p.y-r.y:0
 const steering=abs(dx)>abs(dy)?dx>0?'向右 →':'← 向左':dy>0?'↑ 拉高':'↓ 降低'
 const speed=touch?'加速':'Shift',fire=touch?'开火':'左键'
 const cue=(text,tag='',goal=null,value=null,ok=false,bad=false)=>({text,tag,goal,value,ok,bad})
 if(w===0){
   if(m.lift>0&&!r.wet)return cue('↑ 拉升至 11 m　跃浪冲刺','剩 '+m.lift.toFixed(1)+' s',null,m.lift/2.95,true)
   if(r.wet)return cue('跃浪蓄能　低飞后拉升','贴水 '+floor(r.streak)+' m',null,m.lift?1:r.streak/44,true)
 }
 if(w===1){
   const detail='光晶 '+m.oil+' / 12　·　花灯 '+m.blossoms+' / 4'
   const crane=m.crane
   if(crane&&crane.s>s){
      const near=distance(crane,r)<9.12,tx=crane.x-r.x,ty=crane.y-r.y
      const turn=abs(tx)>abs(ty)?tx>0?'向右 →':'← 向左':ty>0?'↑ 拉高':'↓ 降低'
      return cue(near?'飞过花心　和白鹤一同加速':'穿过盛开的花心　'+turn,detail,crane,null,near)
   }
   if(step<347){
     const near=dist<19
     const action=m.oil<4?'靠近光晶　蓄满 4 枚':!near?'对准花灯　'+steering:m.fireKey?'松开'+(touch?'强吸':'左键')+'　点亮花灯':'点按'+(touch?'强吸':'左键')+'　点亮花灯'
     return cue(action,detail,p,clamp(m.oil/4),near&&m.oil>=4,!near&&step<90)
   }
   return cue(p?'按住'+(touch?'强吸':'左键')+'集光，靠近花灯后松开':'花雨航道　吸附光晶',detail)
 }
 if(w===2&&step<523){
    return cue(dist<11?'按住 '+speed+' 接管列车':'飞入列车光束　'+steering,'接管 '+m.rail+' / 4　·　僚机 ×'+r.allies,p,m.railCharge,dist<11)
 }
 if(w===3&&step<455){
   const safe=clearWall(p,r),vent=inVent(p,r)
   const target=p.kind===1?'↑ 高于 16 m':'↓ 低于 10 m'
   return cue(vent?'冷却口对准　保持航向':safe?'已避开熔潮　保持高度':target+'　或穿蓝色缺口','熔潮 '+ceil(step)+' m　·　冷却 '+m.cool+' / 5',p,clamp(1-step/455),safe||vent,!safe&&!vent)
 }
 if(w===6){
   const tag='获救 '+m.cut+' / 5　·　'+(m.cut<3?'救出 3 头过关':m.cut===5?'全部获救':'已达标　可继续救援')
   if(m.pod){
     const b=m.pod
     if(b.ridden)return cue('乘鲸浪　推进增强',tag,null,1,true)
     if(s<b.s){
       const low=r.y<=5.5&&abs(r.x-b.x)<12
       return cue(low?'保持低飞　乘浪冲刺':'可选　↓ 贴水穿过蓝色浪花',tag,{...b,y:2.1},null,low)
     }
     return cue('鲸鱼已自由　继续前进',tag)
   }
   if(!p)return cue(m.cut<3?'救援未完成':'鲸群重返大海',tag)
   if(step>674)return cue('寻找蓝色浪带　准备贴水',tag)
   const down={...p,y:2.37,s:s+Math.min(78,Math.max(22,step*.421))}
   const horizontal=abs(r.x-p.x),turn=r.x<p.x?'向右 →':'← 向左'
   if(m.hooked){
     const up={...p,y:p.lift+1.8,s:s+43}
     return cue(horizontal>=20?'收紧牵索　'+turn:'↑ 拉升至 '+p.lift+' 米　扯断锁链',tag,up,m.tension||0,true)
   }
   const ready=inTow(p,r)
   if(horizontal>=towRadius(p))return cue('飞向蓝色浪带　'+turn,tag,down,m.ice,false,step<170)
   if(r.y>5.5)return cue('↓ 压低到 5.5 米以下　贴水挂索',tag,down,m.ice,false,step<185)
   return cue(step>cutRange?'保持低飞　接近浪带':'保持贴水　自动挂索',tag,down,m.ice,ready)
 }
 if(w===7){
   const remain=Math.max(0,sunLimit+m.sun-r.chapterTime)
   const meters=floor(s-shadow(r))
   const lead=(meters>=0?'领先 ':'落后 ')+abs(meters)+' m　·　'+remain.toFixed(1)+' s'
   const wind=p&&inWind(p,r)
   return cue((p&&step<600?(wind?'保持航向，借顺风':'追金色风帆　'+steering):'按住 '+speed+' 超越日影'),lead,step<600?p:null,clamp(.5+meters/1400),meters>0,meters<0)
 }
 return null
}
export function counter(r){
 const w=r.world,m=r.mission
 if(w===6)return '救鲸 '+m.cut+' / 5'
 if(w===7)return '顺风 '+m.draft+' / 7'
 if(w===12&&r.relay)return '共鸣 '+Math.min(100,Math.floor(r.relay.link))+'% / 36%　合鸣 '+r.relay.beats
 if(w===13&&r.relay)return '舰盾 '+r.relay.shield+'/5　击落 '+r.relay.down
 if(w===14&&r.mini)return '夺印 '+r.mini.solved+'　反击 '+r.mini.counters
 if(r.mini){
   const d=r.mini
   return w===9?'断钳 '+d.broken+' / 2　反击 '+d.counters:w===10?'反射 '+d.pearls+'　规避 '+d.dodged:'凰羽 '+d.feathers+(d.feathers>=2?' 枚　':' / 2　')+'规避 '+d.dodged
 }
 if(w===8)return !r.phase?'反弹 '+m.returned:r.phase===1?'断角 '+(r.dragon?.shattered.length||0)+' / 2':'日核 '+(r.dragon?.suns||0)
 return ''
}
