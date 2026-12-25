import {clamp,mix,smooth} from './noise.js'
import {startCast,fireRound,releaseWave,frostWave} from './weapons.js'
const {cos,sin,PI,abs,hypot,min,max}=Math
export const songs=[485,1060,1660,2250,2940,3530]
export const crossings=[715,1670,2660,3740,4670]
export const raiders=[105,340,860,1190,1440,1905,2190,2480,2960,3290,3510,4030,4350,4810]
export const scoreLimit=36
const distance=(r,p)=>hypot(p.x-r.x,p.y-r.y)
import {reactorHP} from './drive.js'
export function newRelay(r){
 r.relay={link:0,streak:0,echo:0,beats:0,missed:0,burst:0,age:0,down:0,shield:5,blocked:0,avoided:0,next:0,
   raiders:[],target:null,spots:[],flash:0,fireHeld:false,lastHit:null,glow:0}
 r.core=reactorHP;r.charge=1;r.nova=0;r.shield=4
 return r
}
// Distance parametrisation keeps both the animal and the chase route in
// step when the pilot changes speed. The rays lead the luminous wake.
export function moonray(s){
 const a=s*.0079-.42,b=s*.0031
 const x=15.8*sin(a)+6.68*sin(b+.4)
 const y=13.91-8.15*cos(s*.00968+.18)+2.02*sin(a)
 return {x,y,roll:.49*cos(a)+.129*cos(b),pitch:-.434*sin(s*.00968+.18)-.071*cos(a)}
}
export function relayMark(r){
 const d=r.relay,S=r.s-64800,u=songs[d.beats+d.missed]-S
 return {goal:moonray(S),u,live:u<=175&&u>=-28}
}
export function convoyAt(r){
 const s=r.s-68700
 return {x:12*sin(s*.00475+.311),y:13.5+4.15*sin(.00772*s+.56),s:r.s+117+7*sin(s*.007)}
}
export function convoyWall(r){
 const i=crossings.findIndex(s=>s>r.s-68700)
 if(i<0)return null
 const delta=68700+crossings[i]-r.s
 const y=i%2?11:23
 return {i,delta,y,s:r.s+delta,high:!(i%2),safe:i%2?r.y<=y:r.y>=y}
}
export function raiderPosition(r,q){
 const z=convoyAt(r),t=q.age,side=q.i%2?-1:1
 const entry=1-smooth(clamp(t/.965)),dash=smooth(clamp((t-2.66)/2.21))
 const cut=(1.-dash)*(1.-entry)
 return {x:z.x*.64+side*(43*entry+cut*(13+6*cos(2.114*t+q.i))+dash*4)+z.x*.36*dash,
     y:z.y+entry*14+cut*((q.i%3-1)*7+3.33*sin(t*2.4+q.i)),s:z.s-13*entry-55*cut-6*dash,
     bank:side*(-entry+.28*sin(t*3)+.78*dash),key:31+q.i,hp:q.hp,cap:q.cap,label:'猎隼',id:-2}
}
function weapon(r,d,input,dt,event){
 if(input.nova&&!r.novaKey&&r.charge>=1&&!r.nova){
   startCast(r);r.mission.casts[r.world]=true;event('nova')
 }
 r.novaKey=!!input.nova
 let blast=0,bullet=0
 const targets=d.spots.filter(p=>p.locked)
 if(r.nova){
    blast=r.ship>=2?releaseWave(r):r.ship===1?[0,9,10,13][frostWave(r)]:d.solar===r.novaCount||r.nova>2.19?0:31
    if(blast&&!r.ship)d.solar=r.novaCount
 }else{
    r.charge=clamp(r.charge+dt/16)
    if(input.fire&&r.gun<=0){
       const {amount,power}=fireRound(r,!!targets.length,!!targets[0]?.precise)
       bullet=amount
       event('shot',{targets:targets.slice(0,r.ship===7?2:1),power,blocked:false})
    }
 }
 if(blast||bullet)for(const p of (blast?d.spots:targets.slice(0,r.ship===7?2:1))){
    const n=d.raiders.find(q=>q.i+31===p.key)
    if(!n)continue
    n.hp-=blast||bullet;n.hit=.2
    d.lastHit={side:p.key,age:0,amount:blast||bullet,critical:p.precise}
    if(blast)event('pierce',p)
    if(n.hp<=0){
       d.down++;r.points+=560;r.energy=clamp(r.energy+.185);r.charge=clamp(r.charge+.044)
       event('shatter',p)
       if(d.down%4===0){d.shield=min(5,d.shield+1);r.shards=min(35,r.shards+5);event('feat','护航连击　舰盾修复')}
    }
 }
}
export function relayStep(r,dt,old,input,event){
 const d=r.relay
 d.age+=dt;d.glow=max(0,d.glow-dt);d.flash=max(0,d.flash-dt)
 if(d.lastHit)d.lastHit.age+=dt
 if(r.world===12){
   const {goal,u,live}=relayMark(r)
   const dist=distance(r,goal),close=dist<10.2
   d.close=close;d.burst=max(0,d.burst-dt)
   d.echo=mix(d.echo,close?1:0,1-Math.exp(-6*dt))
   if(close){
      d.link+=100*(r.s-old)/3900
      d.streak+=r.s-old
      if(d.streak>=108){d.streak-=108;r.points+=125;r.energy=clamp(r.energy+.084);event('gem',{...goal,s:r.s+81})}
   }else d.streak=max(0,d.streak-25*dt)
   if(live&&close&&(input.fire||r.thrust||r.nova>0)){
      d.beats++;d.burst=1.25;r.shield=min(4,r.shield+1);r.points+=670;r.energy=1
      r.mission.tailwind=1.18;r.shards=min(48,r.shards+4);r.flash=.29
      event('feat','合鸣　+670');event('altitude')
   }else if(u< -28){d.missed++;event('late','错过合鸣　靠近光鳐')}
   // A burst of light attracts the shoal even when off the main trail.
   weapon(r,d,input,dt,event)
   if(r.nova&&!close)d.link+=73*(r.s-old)/3900
   if(r.nova&&d.sung!==r.novaCount){d.sung=r.novaCount;d.burst=1.25}
   return
 }
 while(d.next<raiders.length&&r.s-68700>=raiders[d.next]){
    const i=d.next++,cap=i<2?7:i>9?12:10
    d.raiders.push({i,hp:cap,cap,age:0,hit:0});event('lockOn')
 }
 d.spots=[]
 for(const q of d.raiders){
    q.age+=dt;q.hit=max(0,q.hit-dt)
    const p=raiderPosition(r,q)
    if(q.age>=4.87){
       q.hp=0;d.shield=max(0,d.shield-1);d.blocked++;d.flash=.72
       event('shatter',p);event('late','敌机撞舰　舰盾 −1')
       continue
    }
    const pin=input.pin===p.key,dist=distance(r,p)
    p.locked=!!(r.nova||pin||dist<(r.ship===7?31:24))
    p.precise=dist<7||pin&&input.bullseye
    p.rank=pin?-100:(p.locked?-4:0)-q.age
    d.spots.push(p)
 }
 d.spots.sort((a,b)=>a.rank-b.rank); d.spots.length=min(d.spots.length,2)
 d.target=d.spots[0];r.frostTarget=d.target
 weapon(r,d,input,dt,event)
 d.raiders=d.raiders.filter(n=>n.hp>0)
 d.spots=d.spots.filter(p=>d.raiders.some(n=>p.key===31+n.i))
 d.target=d.spots[0]
 for(const [i,x] of crossings.entries()){
    const s=x+68700
    if(old<s-280&&r.s>=s-280)event('warning')
    if(old<s&&r.s>=s){
       if((i%2?r.y<=11:r.y>=23)||r.nova>0){
          d.avoided++;d.glow=.81;r.points+=520;r.energy=1;event('feat','甩开电弧　+520')
       }else{
          r.shield=max(0,r.shield-1);r.impact=1;r.mission.damage[13]=true;event('hit')
       }
    }
 }
 if(!d.shield)r.failed='护航舰已失守。优先击落靠近舰尾的猎隼，每击落四架恢复一格舰盾。'
 else if(!r.shield)r.failed='连续撞上电弧。按提示拉升或俯冲，穿过安全通道。'
 if(!r.shield||r.failed){r.done='lost';event('done','lost')}
}
export function direction(r,p){
 const x=p.x-r.x,y=p.y-r.y
 if(abs(x)>4&&abs(y)>4&&min(abs(x),abs(y))>.37*max(abs(x),abs(y)))return (x>0?(y>0?'右上 ↗':'右下 ↘'):(y>0?'↖ 左上':'↙ 左下'))
 return abs(x)>abs(y)?x>0?'向右 →':'← 向左':y>0?'↑ 拉升':'↓ 俯冲'
}
export function relayGuide(r,touch){
 const d=r.relay
 if(r.world===12){
    const {goal,u,live}=relayMark(r)
    const remaining=68700-r.s
    const percent=min(100,Math.floor(d.link))
    const move=direction(r,goal)
    let text=!d.close?'跟上光鳐　'+move:d.burst>0?'合鸣成功　借流冲刺':live?(touch?'按加速或开火':'按 Shift 或开火')+'　与光鳐合鸣':u>0?'伴飞中　距合鸣 '+Math.ceil(max(0,u-175))+' m':'伴飞至出口'
    if(remaining<267)text=d.link>=scoreLimit?'共鸣完成　飞入时空环':'追上光鳐　共鸣需达 '+scoreLimit+'%'
    return {text,goal:d.close?null:goal,color:d.close?'#83fff0':'#ffe1a2',bar:d.link/100}
 }
 const a=convoyWall(r)
 if(a&&a.delta<327){
   const action=a.safe||r.nova?'保持高度':a.high?'↑ 拉升至 23 m 以上':'↓ 俯冲至 11 m 以下'
   return {text:'电弧　'+action+'　'+Math.ceil(a.delta)+' m',color:a.safe?'#83fff0':'#ff9b78',bar:1-a.delta/327}
 }
 if(d.target){
   const p=d.target
   return {text:p.locked?(touch?'已锁定　按住开火':'已锁定　按左键或 J 开火'):'拦截猎隼　'+direction(r,p),color:p.locked?'#80fff2':'#ffd395',goal:p.locked?null:p}
 }
 return {text:r.s>73630?'护航完成　接近天门':'守住舰尾　等待下一波',color:'#ffdf8a'}
}
