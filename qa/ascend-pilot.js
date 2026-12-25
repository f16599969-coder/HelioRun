// Shared challenge/autopilot strategy for the last three stages.
import {relayMark,convoyWall} from '../src/relay.js'
import {incident} from '../src/rahu.js'
export function assist(r){
  const d=r.relay
  if(r.world===12){
     const {goal,live}=relayMark(r)
     return {target:goal,fire:live,boost:r.energy>.27}
  }
  if(r.world===13){
     const p=d.target,arc=convoyWall(r)
     const target={x:p?.x??0,y:p?.y??14}
     if(arc&&arc.delta<284)target.y=arc.high?28:6
     const boost=r.energy>.42||!p&&r.energy>.14
     return {target,fire:!!p,nova:r.charge>=1&&d.raiders.length>=2,boost}
  }
  return strike(r)
}
export function strike(r){
   const d=r.mini,a=d.attack,p=d.target,s=d.seal
   if(d.dead)return {}
   const left=a?a.span-a.age:Infinity
   const dodge=left<1.42
   const target=dodge?incident(a,r).goal:s||p
   const boost=left<.447||!!s&&!dodge
   const nova=r.charge===1&&!d.grace&&(!r.barrier||!s)
   return {target,boost,fire:true,nova}
}

