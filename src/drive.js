import {clamp} from './noise.js'
// SI units, rounded to km/h only for display. Gusts in non-boss stages
// remain a short extra push for every hull.
export const reactorHP=90
export const topSpeed=ship=>ship===10?224:ship===9?218:ship===6?210:155
export const spool=ship=>ship===10?.41:ship===9?.48:ship===6?.54:.87
export const bossFlight=r=>!r.free&&r.core>0&&!!(r.duel||r.dragon||r.mini||r.world===4)
export const automatic=r=>r.phase>=1&&bossFlight(r)
export function engage(r){
 r.autoMax=true
 r.energy=1;r.lock=false
 r.overdrive=true
}
// This is a kinetic bonus, not a multiplier on the fixed counter/reflection
// damage. Fractional energy carries across successful hits. It is neither lost
// to rounding on fast guns nor generated from misses and invulnerable targets.
export function voltage(r){
 const f=clamp(((r.velocity||0)-78)/140)
 return r.ship===10?.30*clamp(((r.velocity||0)-78)/146):f*(r.ship===9?.24:.126)
}
export function kinetic(r,base){
 const bonus=voltage(r)*base+(r.kineticRemainder||0)
 const points=Math.floor(bonus+1e-7)
 r.kineticRemainder=Math.max(0,bonus-points)
 return base+points
}
