import {nightSteer} from './night-rhythm.js'
import {tickRift,riftPulse,resetRift,captive} from './rift.js'
import {automatic,engage,topSpeed,spool,reactorHP} from './drive.js'
import {novaTime,fireRound,startCast,frostWave,releaseWave} from './weapons.js'
import {sandClearance,lunarRange} from './relief.js'
import {grant} from './merits.js'
import {enterDragon,dragonStep,fallTime} from './dragon.js'
import {enterDuel,battleStep} from './duel.js'
import {clamp,mix,smooth} from './noise.js'

import {newRelay,relayStep} from './relay.js'
import {enterMini,miniStep,exitTime} from './guardians.js'
import {quietWater,whalePass,buoys,missionStep,newChapter,canLeave,failReason,realm,borders,names,finish,freshMission} from './missions.js'
export {realm,borders,names,finish}
export const bossStart=22400,bossEnd=23880,bossHP=reactorHP
export const nextDoor=s=>borders[realm(s)+1]
// The enemy carries the scene forward while a battle lasts. Gate, camera
// and flight controls all converge on one exit during the last two seconds.
export function doorDistance(r){
 if(r.world===15)return Infinity
 if(r.mini||r.dragon){
   const dead=(r.mini||r.dragon).dead
   if(!dead||r.drakeOnly)return Infinity
   return Math.max(0,((r.dragon?fallTime:exitTime(r.world))-dead)*166)
 }
 return (r.duel?r.duel.exit:borders[r.world+1])-r.s
}
export const skims=[[620,1020],[2350,2740],[4300,4680],[5640,6010],[7580,8000],[8810,9300],[11200,11730],[12790,13180],[14180,14660],[15560,16110],[17060,17480],[18440,18960],[20650,21010],[21560,21880]]
export const laneAt=(s,i)=>Math.sin((s-skims[i][0])*.012+i)*8
export const gateData=[
 [105,0,2.2],[211,6,5],[312,12,9],[410,2,8],[520,-10,4],
 [1120,-10,6],[1240,0,12],[1340,10,14],[1450,14,7],[1570,2,5],
 [2140,-12,9],[2250,-7,5],[2850,7,8],[2980,-6,14],[3110,-15,9],[3230,-4,4],[3340,7,7]
]
export const gates=gateData.map(([s,x,y],id)=>({s,x,y,id,r:id<5?7.1:6.45}))
export const hazards=[
 [352,-7,0],[492,6,0],[799,17,0],[934,-17,0],[1162,0,15],[1280,-6,0],[1398,0,3],[1510,-3,0],
 [2175,6,0],[2410,0,8],[2660,16,0],[2906,0,4],[3050,5,0],[3170,2,0],[3285,0,15]
].map(([s,x,y])=>({s,x,y,bar:y!==0,r:y?1.18:2.1}))
// The curved trails divide. Upper route carries more points, lower route can skim the water.
export function pathAt(s){
 let q=(s-3620)/96
 return [Math.sin(q*.61)*13.2+Math.sin(q*1.56)*4,8.65+Math.cos(q*.89)*5.7+Math.sin(q*1.24)*1.7]
}
export function trailAt(s,alt=false){
 const [x,y]=pathAt(s)
 for(let [start,end] of [[4060,4840],[5400,6180]]){
   if(s<start||s>end)continue
   const f=smooth(clamp(Math.min(s-start,end-s)/186))
   const i=start===4060?2:3
   if(alt)return [mix(x,laneAt(s,i),f),mix(y,1.77,f)]
   return [mix(x,13*Math.cos((s-start)*.014),f),mix(y,17+Math.sin((s-start)*.018)*4,f)]
 }
 return [x,y]
}
export const jewels=[]
for(let s=3770;s<=6690;s+=34){
 const [x,y]=trailAt(s)
 const [u,v]=trailAt(s,true)
 jewels.push({x,y,s,high:y>13.4})
 if(Math.hypot(x-u,y-v)>6)jewels.push({x:u,y:v,s,low:true})
}
export const rescues=[
 [7430,-11,9],[8310,13,17],[9090,-9,4],[9880,12,11],
 [10740,-15,15],[11670,9,5],[12650,0,19]
].map(([s,x,y],i)=>({s,x,y,i}))
export const rescueAt=r=>r.world===2?rescues.find(p=>p.s>r.s&&p.s-r.s<356):null
const enemyData=[
 [1790,7,7],[1940,-10,11],[2070,4,7],
 [7840,-14,10],[7980,7,8],[8600,14,10],[8780,-8,14],[9420,10,8],[9570,-13,6],
 [10250,-14,6],[10375,12,14],[11060,-4,10],[11215,12,8],[11380,-8,12],
 [12050,12,8],[12250,-10,10],[12990,-9,9],[13120,13,16],
 // Meteor coordinates describe their impact plane. Each rock starts above it.
 [13960,-3,10],[14260,14,5],[14470,-13,14],[14990,2,4],[15270,10,12],[15500,-8,7],
 [15810,3,16],[16290,-13,10],[16430,6,5],[16810,15,14],[17030,-6,11],
 [17450,-11,7],[17620,8,9],[18030,1,4],[18360,14,16],[18500,-10,5],[18960,4,12],
 [19190,-13,9],[19400,7,6],[19540,-6,16],
 [20280,2,9],[20480,-10,13],[20620,9,8],[20800,2,5],[21040,-8,6],[21200,10,13],
 [21450,-9,11],[21600,1,6],[21850,-14,12],[22050,14,7],[22210,1,9]
]
export const enemies=enemyData.map(([s,x,y],id)=>{
 const rock=realm(s)===3
 return {s,x,y,id,rock,hp:rock?6:id<3?3:4}
})
export function enemyPos(e,s){
 if(e.rock){
   const d=clamp((e.s-s)/350)
   return {x:e.x+(e.id%2?-1:1)*19*d*d,y:e.y+47*d*d,s:e.s,id:e.id,rock:true}
 }
 return {x:e.x+2.4*Math.sin(s*.026+e.id),y:e.y+1.75*Math.cos(s*.027),s:e.s,id:e.id}
}
export function corePos(s,r){
 const u=s-bossStart
 const p={x:15.5*Math.sin(u*.0107),y:12.5+7.5*Math.sin(u*.013+.4),s:Math.max(s+61,bossStart+61),id:-1}
 return r?.world===4&&r.rift?captive(r,p):p
}
export function lockOn(r){
 if(r.duel)return r.core&&!r.duel.grace?r.duel.target:null
 if(r.world>4)return null
 let e=null
 if(r.world===4&&r.s>=bossStart&&r.core>0)e=corePos(r.s,r)
 else for(const a of enemies){
   if(r.hp[a.id]>0&&a.s-r.s>1&&a.s-r.s<=range){e=enemyPos(a,r.s);break}
 }
 if(e){
   e.delta=Math.hypot(r.x-e.x,r.y-e.y)
   e.locked=e.delta<=hitRadius(r,e)
 }
 return e
}
export const areaAt=s=>skims.findIndex(([start,end])=>s>=start&&s<end)
export const cannons=[190,400,610,820,1030,1240,1430].map(d=>bossStart+d)
// Weapon cycles and collection are advanced with the same substeps as flight.
// Once a crystal has started moving, breaking away cannot cancel that pickup.
jewels.forEach((g,i)=>g.id=i)
export function attraction(r,g){
 const start=r.tether[g.id]
 if(start===undefined)return 0
 const t=clamp(1-(g.s-r.s)/start)
 return t*t*(2-t)
}
function pickup(r,event){
 const limit=r.nova>0?100:20+r.magnet*18
 for(let i=r.gemIndex;i<jewels.length;i++){
   const g=jewels[i],d=g.s-r.s
   if(d>48)break
   if(r.tether[i]===undefined&&d>=-2&&Math.hypot(r.x-g.x,r.y-g.y)<=limit){
     r.tether[i]=Math.max(1,d)
     event('pull',g)
   }
 }
 while(r.gemIndex<jewels.length&&jewels[r.gemIndex].s<=r.s){
   const g=jewels[r.gemIndex++]
   if(r.tether[g.id]!==undefined){
     r.pearls++;r.mission.oil=Math.min(12,r.mission.oil+1);r.chain++;r.pickup=1;r.energy=clamp(r.energy+(r.magnet>.5?.074:.108))
     r.points+=g.high?175:105;r.flash=.105
     r.shards=Math.min(48,r.shards+1)
     if(g.high){r.highCount++;if(r.highCount%8===0){r.shards=Math.min(48,r.shards+6);r.points+=350;event('altitude')}}
     if(r.chain%7===0)r.shield=Math.min(4,r.shield+1)
     event('gem',g)
   }else if(!jewels[r.gemIndex]||jewels[r.gemIndex].s!==g.s){
     const prev=jewels[r.gemIndex-2]
     if(!prev||prev.s!==g.s||r.tether[prev.id]===undefined)r.chain=0
   }
 }
}
export {novaTime}
export const novaRange=460
const range=265
const hitRadius=(r,p)=>r.ship===10?(p.id<0?23:36):r.ship===7?(p.id<0?22:38):r.ship===3?(p.id<0?20:34):p.id<0?(r.shards>0?17.5:14.5):(r.shards>0?27:22)
function strike(r,p,power,special,event){
 if(p.id!==-1){
   r.hp[p.id]=Math.max(0,r.hp[p.id]-power)
   if(!r.hp[p.id]){
     r.kills++;if(p.rock)r.rocks++;r.points+=p.rock?650:480;r.energy=clamp(r.energy+.195);event('kill',p)
   }
   return
 }
 if(!r.core)return
 if(r.barrier&&!special)return
 // A multi-hit ultimate that broke a phase cannot also cash in its
 // remaining pulses against the fresh shield. A new cast can pierce it.
 if(special&&r.nova&&r.guardCast===r.novaCount)return
 if(special){
   r.barrier=false;r.laser=null;r.safeUntil=r.s+96
 }
 const threshold=(2-r.phase)*bossHP/3
 r.core=Math.max(threshold,r.core-power);r.hitCore=.88;r.points+=36
 if(r.core===threshold&&threshold>0){
   r.phase++;engage(r)
   if(r.nova)r.guardCast=r.novaCount
   if(bossEnd-r.s>205){
     r.barrier=true
     r.laser={x:r.x,y:r.y,s:r.s+105+r.nova*57.5}
     event('counter',r.phase)
   }
 }
 if(!r.core){r.laser=null;r.burst=1;r.points+=3500;event('kill',p);event('blast')}
}
// The longbow tracks the nearest eligible contact, then passes through the
// same corridor. A regular volley never jumps to unrelated targets off-axis.
function frostStrike(r,event){
 const wave=frostWave(r)
 const field=r.world===4&&r.s>=bossStart-150&&r.core>0
 const limit=[0,380,465,560][wave]
 const target=field?corePos(r.s,r):lockOn(r)
 if(target)r.frostTarget=target
 else if(r.frostTarget?.s<=r.s+1)r.frostTarget=null
 if(!wave)return
 const band=[0,12,25,200][wave]
 const x=target?.x??r.x
 for(const h of hazards)if(!r.cleared[h.s]&&h.s>=r.s&&h.s-r.s<=limit&&(h.bar||Math.abs(h.x-x)<band)){
   r.cleared[h.s]=true;r.points+=120
   event('shatter',{x:h.bar?r.x:h.x,y:h.bar?h.y:9,s:h.s,id:-2})
 }
 for(const e of enemies){
   if(r.hp[e.id]<=0||e.s<r.s||e.s-r.s>limit)continue
   const p=enemyPos(e,r.s)
   if(Math.abs(p.x-x)<band)strike(r,p,wave===3?10:6,true,event)
 }
 if(field){strike(r,target,[0,7,6,8][wave],true,event);event('pierce',target)}
}
function weapons(r,input,event){
 if((r.world===1||r.world===6||r.world===8)&&!r.nova)return
 if(r.ship>=2&&r.nova>0){
   const blast=releaseWave(r)
   const core=r.world===4&&r.s>=bossStart-150&&r.core>0
   r.frostTarget=core?corePos(r.s,r):lockOn(r)
   if(!blast)return
   const far=r.ship===2?429:536
   for(const h of hazards)if(!r.cleared[h.s]&&h.s>=r.s&&h.s-r.s<far){
      r.cleared[h.s]=true;r.points+=120
      event('shatter',{x:h.bar?r.x:h.x,y:h.bar?h.y:9,s:h.s,id:-2})
   }
   for(const e of enemies)if(e.s>r.s&&e.s-r.s<far&&r.hp[e.id]>0)strike(r,enemyPos(e,r.s),blast*2,true,event)
   if(core){strike(r,r.frostTarget,Math.min(2,blast),true,event);event('pierce',r.frostTarget)}
   return
 }
 if(r.ship===1&&r.nova>0){frostStrike(r,event);return}
 const active=r.nova>0&&r.nova<=novaTime-.32
 if(active){
   for(const h of hazards)if(!r.cleared[h.s]&&h.s>=r.s&&h.s-r.s<=novaRange){
     r.cleared[h.s]=true;r.points+=120
     event('shatter',{x:h.bar?r.x:h.x,y:h.bar?h.y:9,s:h.s,id:-2})
   }
   for(const e of enemies)if(r.hp[e.id]>0&&e.s>=r.s&&e.s-r.s<=novaRange){
      strike(r,enemyPos(e,r.s),10,true,event)
   }
   if(r.world===4&&r.s>=bossStart-150&&r.core>0&&r.pulse<=0){
     r.pulse=.36
     const p=corePos(r.s,r);strike(r,p,3,true,event);event('pierce',p)
   }
 }
 if(!input.fire||r.gun>0||active||r.core===0||r.world===4&&r.s>=bossEnd)return
 const targets=[]
 for(const e of enemies){
   if(e.s<=r.s+1||e.s-r.s>range||r.hp[e.id]<=0)continue
   const p=enemyPos(e,r.s)
   if(Math.hypot(r.x-p.x,r.y-p.y)<=hitRadius(r,p))targets.push(p)
 }
 if(r.world===4&&r.s>=bossStart){
   const p=corePos(r.s,r)
   if(Math.hypot(r.x-p.x,r.y-p.y)<=hitRadius(r,p))targets.push(p)
 }
 if((r.ship===2||r.ship===5)&&targets.length>1)targets.splice(1)
 if(r.ship===1&&targets.length>1){
   const head=targets[0]
   for(let j=targets.length-1;j>0;j--)if(Math.hypot(targets[j].x-head.x,targets[j].y-head.y)>10)targets.splice(j,1)
 }
 const {amount,power}=fireRound(r,targets.length&&!r.barrier)
 event('shot',{targets,power,blocked:r.barrier})
 for(const p of targets)strike(r,p,amount,false,event)
}
function chargeNova(r,amount,event){
 if(r.nova||r.charge>=1)return
 r.charge=clamp(r.charge+amount)
 if(r.charge>=1)event('ready')
}

export function newRun(free=false,world=0){
 const r={mission:freshMission(),drakeOnly:!free&&world===8,journey:!free&&world!==5,precisionChain:0,highCount:0,near:0,x:0,y:world?6:1.65,vx:0,vy:0,s:borders[world],origin:world,seconds:0,velocity:0,boost:0,max:0,held:0,energy:1,shield:4,combo:0,maxCombo:0,
  total:0,perfect:0,points:0,next:world?gates.length:0,free,impact:0,flash:0,thrust:false,lock:false,world,done:false,
  lap:0,loop:false,autoMax:false,kineticRemainder:0,guardCast:-1,coreDrift:0,magnet:0,pickup:0,tether:{},charge:1,nova:0,novaKey:false,novaCount:0,pulse:0,cleared:{},overdrive:false,escape:0,pearls:0,chain:0,skim:0,surf:0,wet:false,streak:0,kills:0,core:bossHP,phase:0,barrier:false,safeUntil:0,shards:0,warp:0,laser:null,ready:0,gun:0,
  hp:enemies.map(e=>e.hp),bonus:0,hitCore:0,burst:0,peak:0,wing:0,shooting:false,chapterTime:0,
  saved:0,rocks:0,allies:0,rescueTime:0,support:0,gemIndex:world>=2?jewels.length:0,shots:0}
 return world===5&&!free?enterDuel(r):world===8&&!free?enterDragon(r):!free&&(world===12||world===13)?newRelay(r):world>=9&&!free?enterMini(r):r
}
export function step(r,dt,input,event){
 if(r.done)return
 // Phase transitions inside the substep can start or finish a chase.
 r.autoMax=automatic(r)
 tickRift(r,dt,input,event)
 advance(r,dt,input,event)
 r.autoMax=automatic(r)
}
function advance(r,dt,input,event){
 const old=r.s,w=r.world
 r.seconds+=dt;r.chapterTime+=dt
 let x=input.x||0,y=input.y||0
 if(input.target){
   if(!input.directX)x=clamp((input.target.x-r.x)*.41-r.vx*.022,-1,1)
   if(!input.directY)y=clamp((input.target.y-r.y)*.49-r.vy*.027,-1,1)
 }
 // One tap on the phone commands a short dive or climb. The pilot
 // always retains steering authority, including pitch override.
 if(w===6&&!r.free){
    const m=r.mission
    if(input.trim&&m.trimStamp!==input.trim){
       m.trimStamp=input.trim
       m.to=m.hooked?buoys[m.active].lift+1.7:2.1;m.trimTime=1.48
    }
    if(m.trimTime>0){
       m.trimTime-=dt
       if(Math.abs(y)>.26)m.trimTime=0
       else y=clamp((m.to-r.y)*.61-r.vy*.031,-1,1)
    }
 }
 const door=doorDistance(r)
 const departing=!!(r.mini?.dead||r.dragon?.dead)&&!r.drakeOnly&&w!==15
 const tunnel=departing?smooth(clamp((327-door)/273)):(w<names.length-1||r.loop||r.duel&&!r.core)?smooth(clamp((188-door)/154)):0
 if(departing){x*=1-tunnel;y*=1-tunnel}
 const wide=r.free?[39,37,44,46,76,80,72,72,96,lunarRange[1],82,96,68,84,93,88][w]:[36,36,40,39,58,78,54,47,64,lunarRange[0],61,66,52,62,68,72][w],top=r.free?[46,34,38,39,78,58,78,71,78,73,69,85,72,86,92,94][w]:[33,32,34,35,35,40,39,40,42,41,42,44,41,44,46,48][w]
 const drive=(1+r.boost*.18+r.max*(r.autoMax?.51:.83)+(r.free?.29:0))*(r.ship===10?1.154:r.ship===7?1.143:r.ship===9?1.062:r.ship===3?1.102:r.ship===2?.968:1)
 // Feather the controls near the terrain. Steering back inwards remains unrestricted.
 const combat=r.duel||r.dragon||r.mini
 const nm=r.night?nightSteer:null
 const feather=nm?12:combat?19:w===4?12:7
 x*=1-smooth(clamp((Math.sign(x)*r.x-wide+feather)/feather))
 if(y>0)y*=1-smooth(clamp((r.y-top+5)/5))
 r.vx+=(x*(nm?nm.x:combat?24:20.4)*drive-r.vx)*(1-Math.exp(-dt*(nm?(x?nm.onX:nm.offX):combat?(x?12:15):(x?9.8:11.8))))
 r.vy+=(y*(nm?nm.y:combat?17.3:14.8)*drive-r.vy)*(1-Math.exp(-dt*(nm?(y?nm.onY:nm.offY):y?10.2:13)))
 const align=1-Math.exp(-dt*(4.7+7*r.max)*tunnel)
 r.x=clamp(mix(r.x+r.vx*dt,0,align),-wide,wide)
 r.y=clamp(mix(r.y+r.vy*dt,8,align),.67,top)
 r.vx*=1-align;r.vy*=1-align
 if(r.y<=.671&&r.vy<0)r.vy=0
 if(r.energy<=.002)r.lock=true
 if(r.energy>.225)r.lock=false
 r.mission.tailwind=Math.max(0,r.mission.tailwind-dt)
 const slip=r.mission.tailwind>0
 r.rescueZone=w===6&&!r.free?quietWater(r.s):0
 // Manual input is still a separate edge for a timed parry. The engine
 // itself stays at MAX even while the pilot lets go or takes a hit.
 if(r.autoMax)engage(r)
 const thrust=!!input.boost&&!r.lock&&r.energy>0&&r.impact<.3
 if(thrust&&!r.thrust)event('boost')
 r.thrust=thrust
 r.held=thrust?r.held+dt:0
 if(!r.free&&r.core===0&&(!r.dragon||r.dragon.dead>2.79))r.escape+=dt
 const max=!!(r.autoMax||slip||(!r.free||r.maxEnabled!==false)&&thrust&&(r.held>=spool(r.ship)||input.max)||r.escape>.73)
 if(max&&!r.overdrive)event('max')
 r.overdrive=max
 r.max+=((max?1:0)-r.max)*(1-Math.exp(-dt*(max?(r.autoMax?4.72:r.ship===10?7.16:r.ship===9?6.86:r.ship===6?6.6:3.9):5.3)))
 r.boost+=((thrust||r.autoMax?1:0)-r.boost)*(1-Math.exp(-dt*5.8))
 const magnet=!r.free&&w===1&&input.fire&&!r.lock&&r.energy>0
 r.magnet+=((magnet?1:0)-r.magnet)*(1-Math.exp(-dt*10.))
 r.energy=r.free||slip||r.autoMax?1:clamp(r.energy+dt*((thrust?-(r.ship===8?.151:.212)*(1-r.rescueZone*.85):r.y<2.65?.172:.034)-(magnet?.085:0)))
 for(const [key,rate] of cooldowns)r[key]=Math.max(0,r[key]-rate*dt)
 const base=42+12*clamp(r.s/24000)
 r.velocity=mix(base+24*r.boost,topSpeed(r.ship)+(slip?12:0),r.max)*(1-r.impact*(r.autoMax?0:.56))*Math.min(1,.43+r.seconds*.82)
 if(r.rescueZone>0)r.velocity=mix(r.velocity,Math.min(r.velocity,43+19*r.max+5*r.boost),r.rescueZone)
 r.peak=Math.max(r.peak,r.velocity)
 // The chapter-five reactor accelerates alongside the pilot. Its radial
 // path and laser countdown run on closing distance, the asteroid belt on
 // absolute flight distance, so faster craft don't lose their warning time.
 const pursuit=w===4&&!r.free&&r.core>0&&old>=bossStart-150
 r.routeSpeed=pursuit?Math.min(r.velocity,57.5):r.velocity
 if(pursuit)r.coreDrift+=(r.velocity-r.routeSpeed)*dt
 r.s=Math.min(combat?Infinity:finish,r.s+dt*r.routeSpeed)
 if(w===7){
   const floor=sandClearance(r.x,r.s)
   if(r.y<floor){r.y=floor;r.vy=Math.max(0,r.vy)}
 }
 const delta=r.s-old
 if(r.free&&r.loop&&r.s>=finish){
   r.s=0;r.lap++;r.origin=0
 }
 // Duel duration varies independently of route distance. The skirmish uses
 // its own exit marker. The wider campaign resumes at the next fixed landmark.
 const onward=r.duel&&r.journey&&!r.core&&r.s>=r.duel.exit
 if(onward){grant(r,event);r.duel=null;r.s=borders[6];r.bossClear=true}
 // The flight path is free to extend while an encounter is active. Only
 // the end of its defeat animation may return to the fixed campaign path.
 if(r.dragon?.complete||r.mini?.complete){
   r.dragon=null;r.mini=null;r.s=borders[w+1]
 }
 if(!r.duel&&!r.dragon&&!r.mini&&realm(r.s)!==w){
   if(!canLeave(r,w)||(!r.free&&w===4&&r.core>0)){
     r.done='lost';if(w>=6)r.failed=failReason(w);r.s=borders[w+1]-.01
     event('done','lost');return
   }
   if(!onward)grant(r,event)
   r.world=realm(r.s);r.warp=1;r.x=0;r.y=8
   resetRift(r);newChapter(r)
   if(r.world===5&&!r.free)enterDuel(r)
   if(r.world===8&&!r.free)enterDragon(r)
   r.relay=null
   if((r.world===12||r.world===13)&&!r.free)newRelay(r)
   else if(r.world>=9&&!r.free)enterMini(r)
   event('warp',r.world)
   return
 }
 if(r.duel){battleStep(r,dt,input,event);return}
 if(r.dragon){dragonStep(r,dt,input,event);return}
 if(r.mini){miniStep(r,dt,input,event);return}
 if(r.relay&&!r.free){relayStep(r,dt,old,input,event);return}
 if(w===6)whalePass(r,old,event)
 if(!r.free){
   if(input.nova&&!r.novaKey&&r.charge>=1&&!r.nova&&r.core>0){
     startCast(r);r.mission.casts[w]=true;r.laser=null
     event('nova')
   }
   r.novaKey=!!input.nova
   const before=r.total,skimBefore=r.surf,crystals=r.pearls,kills=r.kills
   if(w===2){
     for(const a of rescues)if(old<a.s&&r.s>=a.s&&Math.hypot(r.x-a.x,r.y-a.y)<=12){
       r.saved++;r.allies=Math.min(2,r.allies+1);r.rescueTime=1
       r.charge=clamp(r.charge+.22);r.shield=Math.min(4,r.shield+1)
       r.energy=1;r.points+=800;event('rescue',a)
     }
   }
   if(r.allies&&r.support<=0&&(r.world===2||r.world===3)){
     const target=lockOn(r)
     // Escorts crack the shell. The pilot must finish the rock or dodge it.
     if(target&&target.id>=0&&(!target.rock||r.hp[target.id]>2)){
       const power=target.rock?Math.min(r.allies,r.hp[target.id]-2):r.allies
       r.support=target.rock?.79:.42
       event('assist',target);strike(r,target,power,false,event)
     }
   }
   if(r.rift&&w===4){
     const core=corePos(r.s,r),n=riftPulse(r,core,event)
     if(n)strike(r,core,n,true,event)
   }
   weapons(r,input,event)
   const hit=()=>{
     if(r.impact>.05||r.nova>0)return
     r.shield--;r.mission.damage[w]=true;r.combo=0;r.impact=1;r.energy=clamp(r.energy-.1);event('hit')
   }
   if(w===0){
     for(const h of hazards)if(!r.cleared[h.s]&&old<h.s&&r.s>=h.s){
       const d=Math.abs(h.bar?r.y-h.y:r.x-h.x)-h.r-(h.bar?.48:.99)
       if(d<0&&(h.bar?Math.abs(r.x)<24:r.y<23.5))hit()
       else if(d>=0&&d<1.45){r.points+=130;event('near')}
     }
     const gate=gates[r.next]
     if(gate&&r.s>=gate.s){
       const d=Math.hypot(r.x-gate.x,r.y-gate.y)
       r.next++
       if(d<=gate.r){
         r.total++;r.combo++;r.maxCombo=Math.max(r.maxCombo,r.combo)
         const precise=d<gate.r*.39
         const bonus=Math.round((precise?165:100)*(1+.1*Math.min(r.combo-1,12))*(1+.5*r.boost))
         r.points+=bonus
         if(precise)r.perfect++
         r.precisionChain=precise?r.precisionChain+1:0
         if(r.precisionChain&&r.precisionChain%3===0){
           r.shards=Math.min(48,r.shards+8);r.energy=1;r.charge=clamp(r.charge+.15);r.points+=500
         }
         r.energy=clamp(r.energy+(precise?.27:.185))
         const heal=r.combo%4===0&&r.shield<4
         if(heal)r.shield++
         r.flash=precise?.54:.32
         event('gate',{bonus,precise,heal,gate})
       }else{r.combo=0;r.precisionChain=0;event('miss')}
     }
   }
   const i=areaAt(r.s)
   r.wet=i>=0&&r.y<2.55&&Math.abs(r.x-laneAt(r.s,i))<8.3
   if(r.wet){
     r.skim+=delta;r.streak+=delta
     if(r.streak>=64){
       r.streak-=64;r.surf++;r.points+=235;r.energy=1;r.shards=Math.min(48,r.shards+3)
       if(r.surf%3===0)r.shield=Math.min(4,r.shield+1)
       event('wave')
     }
   }else r.streak=0
   if(w===1)pickup(r,event)
   missionStep(r,dt,old,input,event,hit)
   chargeNova(r,dt/29+(r.total-before)*.056+(r.surf-skimBefore)*.079+(r.pearls-crystals)*.016+(r.kills-kills)*.083,event)
   if(w!==1){
     for(const e of enemies)if(old<e.s&&r.s>=e.s&&r.hp[e.id]>0){
       const p=enemyPos(e,r.s)
       const gap=Math.hypot(p.x-r.x,p.y-r.y)
       if(gap<(p.rock?7.45:4.9))hit()
       else if(p.rock&&gap<=11.5){
         r.near++;r.points+=410;r.charge=clamp(r.charge+.18);r.energy=1;event('slip')
       }
     }
     if(w===4&&r.core>0&&!r.nova){
       if(!r.laser&&r.s>=r.safeUntil)for(const s of cannons){
         if(old<s-105&&r.s>=s-105){
           r.laser={x:r.x,y:r.y,s};event('alert')
         }
       }
       if(r.laser&&r.s>=r.laser.s){
         if(Math.hypot(r.laser.x-r.x,r.laser.y-r.y)<6.5)hit()
         else{
           r.points+=220
           if(r.barrier){r.shards=Math.min(48,r.shards+4);r.energy=1}
           if(input.boost&&r.thrust&&r.core>0){
             r.mission.reflects++;r.points+=410
             r.barrier=false;r.mission.echo={kind:4,age:0}
             const p=corePos(r.s,r);strike(r,p,2,true,event);event('pierce',p)
             event('feat','偏转激光　+410')
           }else event('dodge',r.barrier)
         }
         r.barrier=false;r.safeUntil=r.s+62;r.laser=null
       }
     }
   }
 }
 if(!r.shield||r.failed||r.s>=(r.mission.finishAt??finish)||(!r.free&&r.world===4&&r.s>=bossEnd&&r.core>0)){
   const win=r.shield>0&&!r.failed&&(r.free||r.world===8&&canLeave(r,8))
   if(!win&&r.world===8&&r.shield>0&&!r.failed)r.failed=failReason(8)
   if(win&&!r.free)grant(r,event)
   if(win&&!r.free)r.points+=Math.round(Math.max(0,840-r.seconds)*35)+r.shield*125
   r.done=win?'win':'lost';event('done',r.done)
 }
}
const cooldowns=[['support',1],['rescueTime',.84],['pickup',2.86],['pulse',1],['nova',1],['impact',1.55],['flash',2.8],['warp',1.23],['gun',1],['hitCore',5],['burst',.72]]
