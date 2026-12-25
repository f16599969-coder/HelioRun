import {weaponsList} from './weapons.js'
import {objective,safeAt,stages} from './duel.js'
export function instruction(r,touch){
 const d=r.duel,a=d.attack,p=d.target
 if(!r.core)return ['裁决者已摧毁　·　穿越终点','#ffca62']
 if(d.grace)return ['第'+(r.phase+1)+'阶段　·　'+stages[r.phase],'#ffcf92']
 if(d.t<1.1)return ['按住翼核射击　·　也可飞近锁定','#ffe684']
 if(a){
  const safe=safeAt(a,r.x,r.y)
  const cue=a.kind==='zone'?(r.x<a.x?'进青色通道 →':'← 进青色通道'):a.kind==='cross'?'斜飞离开十字':a.kind==='row'?(a.y>14?'↓ 降低高度':'↑ 拉高机身'):a.kind==='column'?(a.x>0?'← 向左躲避':'向右躲避 →'):'离开红圈'
  const hint=safe?(a.riposte?'反击就绪':a.ttl<.83?touch?r.autoMax?'点按反击':'点加速反击':'按 Shift 反击':r.barrier?'安全　等待破盾':'安全　准备反击'):cue
  return [hint+'　'+Math.max(0,a.ttl).toFixed(1)+' s',safe?'#78ffcf':'#ffd4ae']
 }
 if(r.nova>0)return [weaponsList[r.ship||0].nova+'　·　'+r.nova.toFixed(1)+' s','#ffda86']
 const dx=p.x-r.x,dy=p.y-r.y
 const dir=Math.abs(dx)>Math.abs(dy)?dx>0?'向右 →':'← 向左':dy>0?'↑ 上升':'↓ 下降'
 const locked=(p.precise?'精准锁定':'已锁定')+objective(r)
 const goal=p.manual?'持续射击':touch?'按住开火':'按住左键或 J'
 return [p.locked?locked+'　'+goal:'按住'+objective(r)+'射击　或　'+dir,p.locked?'#8affed':'#ffe99e']
}
