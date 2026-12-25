import {alertLine} from './strikes.js'
import {dragonSafe,dragonStages,dragonAim,counterWindow} from './dragon.js'
const gold='#ffdf92',violet='#efc7ff',cyan='#7dffdf',red='#ffab8d'
function arrow(r,a){
 const x=a.x-r.x,y=a.y-r.y
 // Show a diagonal while both axes need a correction. Alternating the
 // X and Y hint at every sign change makes small steering inputs chatter.
 if(Math.min(Math.abs(x),Math.abs(y))>5.15)return x>0?(y>0?'右上 ↗':'右下 ↘'):(y>0?'左上 ↖':'左下 ↙')
 return Math.abs(x)>Math.abs(y)?x>0?'向右 →':'← 向左':y>0?'↑ 拉升':'↓ 下降'
}
// When already moving out of a strip, finish the shorter exit. A row
// can only be dodged by changing altitude, a column by moving sideways.
export function exitDirection(r,a){
 const p=dragonAim(r),dx=r.x-a.x,dy=r.y-a.y
 const right=dx>1.65&&a.x+a.r<60||dx>=-1.65&&p.x>a.x||a.x-a.r<=-60
 const up=dy>1.3&&a.y+a.r<39||dy>=-1.3&&p.y>a.y||a.y-a.r<=1.1
 const x=right?'向右 →':'← 向左',y=up?'↑ 拉升':'↓ 下降'
 if(a.kind==='row')return y
 if(a.kind==='column')return x
 if(a.kind==='claw')return Math.abs(dy)>Math.abs(dx)+2.4?y:x
 if(a.kind==='cross'){
   if(Math.abs(dx)>a.r)return y
   if(Math.abs(dy)>a.r)return x
   return right?(up?'右上 ↗':'右下 ↘'):(up?'左上 ↖':'左下 ↙')
 }
 return arrow(r,p)
}
const name={column:'纵向龙息',row:'横扫龙息',claw:'龙爪扑击',cross:'十字天火',haven:'日蚀风暴'}
export function dragonGuide(r,touch){
 const d=r.dragon,m=r.mission,a=d.attack,s=d.sun
 const cue=(text,color=gold,goal=null,bar=null)=>({text,color,goal,bar})
 if(!r.core)return cue(d.dead<2.4?'龙心破碎　星渊重燃':'穿越日冕　飞向黎明')
 if(d.grace)return cue(dragonStages[r.phase]+'　·　进度已保存')
 if(s){
   const ok=s.pull>0||Math.hypot(r.x-s.x,r.y-s.y)<=s.r
   const text=s.pull?'日核吸附中':ok?'保持航向　即将释放贯日天枪':'夺取金色日核　'+arrow(r,s)
   return cue(text,ok?cyan:gold,s.pull?null:s,s.pull?s.pull/.49:1-s.ttl/s.duration)
 }
 if(d.beam)return cue('贯日天枪　·　'+d.beam.beats+' / 7　穿透龙心',gold,null,d.beam.age/3.02)
 if(a){
   const safe=dragonSafe(a,r.x,r.y),time='　'+Math.max(0,a.ttl).toFixed(1)+' s'
   if(a.kind==='star'){
     const text=m.shielded?'反射盾就绪　保持航向':safe?'自动展开反射盾':'飞进紫圈　'+arrow(r,a)
     return cue(text+time,m.shielded?cyan:violet,a,m.plasma)
   }
   if(a.shape!=null&&(!safe||a.ttl>counterWindow))return alertLine(a,r,touch,a.ttl,false)
   if(safe){
     const speed=touch?r.autoMax?'右侧按钮':'加速':'Shift'
     const call=a.riposte?'反击就绪':a.ttl<=counterWindow&&r.energy>.035&&!r.lock?
       (d.wasBoost?'松开再点 ':'点按 ')+speed+' 反击':'已安全　继续开火'
     return cue(call+time,cyan,null,1-a.ttl/a.duration)
   }
   const haven=a.kind==='haven'
   return cue((haven?'飞进青圈':name[a.kind])+'　'+exitDirection(r,a)+time,haven?cyan:red,haven?a:null,1-a.ttl/a.duration)
 }
 if(m.echo&&m.echo.age<.51)return cue('暗星反弹　·　直击逆鳞',cyan)
 const gun=touch?'按住开火':'左键 / J 连射'
 if(!d.hits||r.phase===0&&d.phaseTime<1.97)return cue(gun+'　·　自动追踪'+d.target.label,cyan)
 if(r.phase===1&&d.left&&d.right)return cue('锁定'+d.target.label+'　·　点按另一侧切换目标')
 return cue((d.target.precise?'精准锁定　':'锁定'+d.target.label+'　')+(r.charge>=1?(touch?'点按大招':'Q 释放大招'):gun),d.target.precise?cyan:gold)
}
