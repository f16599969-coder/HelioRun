import {kinetic} from './drive.js'
export const weaponsList=[
 {primary:'双翼速射',nova:'日冕爆发',cooldown:.126},
 {primary:'霜弦贯射',nova:'霜弦天落',cooldown:.39},
 {primary:'熔核重炮',nova:'赤龙焚天',cooldown:.512},
 {primary:'流萤飞刃',nova:'万剑归宗',cooldown:.248},
 {primary:'弧光闪击',nova:'雷霆天网',cooldown:.214},
 {primary:'轮转重弩',nova:'天穹齐射',cooldown:.345},
 {primary:'曜日飞羽',nova:'金乌巡天',cooldown:.278},
 {primary:'萤火蜂群',nova:'万萤星瀑',cooldown:.196},
 {primary:'双轨裂空',nova:'引力坍缩',cooldown:.378},
 {primary:'天矛连射',nova:'九曜星裁',cooldown:.302},
 {primary:'引力双弦',nova:'无界星陨',cooldown:.336}
]
export const novaTime=2.55
export const frostBeats=[.68,1.29,1.90]
export function startCast(r){
 r.nova=novaTime;r.pulse=0;r.charge=0;r.novaCount++;r.energy=1;r.lock=false;r.impact=0;r.barrier=false
 r.frostBeat=0;r.frostTarget=null;r.critChain=0;r.discharge=0
}
// Spend only the capacitors available. The guns deal comparable
// sustained damage while differing in cadence, precision and area of effect.
export const sequences=[null,null,[.51,.704,.898,1.092,1.286,1.48,1.674,1.868,2.062,2.256],[.64,.81,.98,1.15,1.32,1.49,1.66,1.83,2.,2.17,2.34],
 [.44,.601,.762,.923,1.084,1.245,1.406,1.567,1.728,1.889,2.05,2.211],
 [.62,1.03,1.44,1.85,2.26],
 [.56,.775,.99,1.205,1.42,1.635,1.85,2.065,2.28],
 [.37,.483,.596,.709,.822,.935,1.048,1.161,1.274,1.387,1.5,1.613,1.726,1.839,1.952,2.065,2.178,2.291],
 [.69,1.26,1.83,2.19],
 [.47,.63,.79,.95,1.11,1.27,1.43,1.59,2.08],
 [.446,.607,.768,.929,1.09,1.251,1.412,1.573,1.734,2.104]]
export function releaseWave(r){
 const n=r.discharge||0,b=sequences[r.ship]
 if(!b||n>=b.length||novaTime-r.nova+.000001<b[n])return 0
 r.discharge=n+1
 if(r.ship===10){
   // Only impacts before the pocket collapses benefit from the second star.
   // The shared stage damage gates still apply to every individual hit.
   const folded=r.rift&&!r.rift.spent
   return (n===9?16:4)*(folded?1.25:1)
 }
 if(r.ship===9)return n===8?11:n%2?4:3
 if(r.ship===7)return 2
 if(r.ship===8)return [6,7,8,16][n]
 if(r.ship===4)return n%2?3:2
 if(r.ship===5)return n===4?8:6
 if(r.ship===6)return n===8?8:n%2?4:3
 return r.ship===2?3:n===10?5:n%2?3:2
}
export function fireRound(r,onTarget,precise=false){
 const id=r.ship||0,n=[1,3,4,2,2,3,3,2,4,3,4][id]
 r.gun=weaponsList[id].cooldown;r.shots++
 const ammo=onTarget?Math.min(n,r.shards):0
 r.shards-=ammo
 let amount=n+ammo+(id===10&&onTarget&&r.rift&&!r.rift.spent?2:0)
 if(precise&&onTarget){
   r.critChain=(r.critChain||0)+1
   if(r.critChain%[3,1,1,2,2,1,2,3,1,2,2][id]===0)amount++
 }else r.critChain=0
 return {power:ammo?2:1,amount:onTarget?kinetic(r,amount):amount}
}
export function frostWave(r){
 const i=r.frostBeat||0
 if(i>=3||novaTime-r.nova+1e-6<frostBeats[i])return 0
 r.frostBeat=i+1;r.pulse=.31
 return i+1
}
