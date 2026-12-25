import {captive} from './rift.js'
import {clamp,mix,smooth} from './noise.js'
const {sin,cos,exp,abs,atan2,PI,tanh}=Math
const step=(a,b,x)=>smooth(clamp((x-a)/(b-a)))
const arc=(a,b,c,t)=>step(a,b,t)*(1-step(b,c,t))
const approach=(prev,x,g)=>prev===undefined?x:mix(prev,x,g)
export const dragonSpan=15.18
// Biomechanical reference point at the centre of the brow crest.
// Head, crystal sockets and incoming attack origins all use the same
// intrinsic Z, X, Y rotation in metres, before camera projection.
export function skullPoint(b,x,y,z){
 const {yaw,pitch,roll}=b
 const X=x*cos(roll)-y*sin(roll),Y=x*sin(roll)+y*cos(roll)
 const up=Y*cos(pitch)-z*sin(pitch),d=Y*sin(pitch)+z*cos(pitch)
 return {x:b.x+X*cos(yaw)+d*sin(yaw),y:b.y+up,depth:b.depth-d*cos(yaw)+X*sin(yaw)}
}
export function skullPorts(b){
 const root=s=>skullPoint(b,s*6.2,4.15,-4.73)
 return {
    left:root(-1),right:root(1),
    muzzle:skullPoint(b,.02,-10.31-2.54*b.jaw,8.31),
    chest:skullPoint(b,0,-16.22-1.94*b.jaw,4.83)
 }
}
export function flightState(r,dt,changeTime){
 const d=r.dragon,t=d.t,a=d.attack||d.scar,p=d.body
 const form=d.form=r.phase-(d.grace?step(0,changeTime,d.grace):0)
 const red=step(0,1,form),night=step(1,2,form)
 const change=step(0,1,sin(PI*d.grace/changeTime))
 const gear=step(0,.76,d.phaseTime)
 const gain=1-(1-gear)*.746
 const g=1-exp(-dt*12*gain)
 const after=a?.age||0
 const u=a?(1-a.ttl/a.duration)*a.duration+after:0
 const f=a?clamp(u/a.duration):0
 const kind=a?.kind,star=kind==='star',side=a?.dir||1
 const swipe=kind==='claw'||kind==='return',column=kind==='column',cross=kind==='cross'||kind==='coil',row=kind==='row'||kind==='fang',haven=kind==='haven'
 const windup=star?arc(0,.43,1.02,u):arc(.03,.63,1.04,f)
 const thrust=!a||star?0:step(-.761,-.094,u-a.duration)*(1-step(.093,.971,after))
 const hold=star?arc(0,.52,1.11,u):step(.026,.731,f)*(1-step(0,.632,after))
 d.lunge=approach(d.lunge,thrust,g)
 d.breath=approach(d.breath,hold,g)
 const strike=d.lunge,inhale=d.breath
 // The rib cage expands gradually. A sudden interrupt (including the
 // final hit) must never pull the entire tail into a new pose at once.
 const soft=1-exp(-dt*(d.dead?2.42:4.314))
 d.extension=approach(d.extension,strike,soft)
 d.arch=approach(d.arch,inhale,soft)
 d.bank=approach(d.bank,p?.swing||0,soft)
 d.reach=approach(d.reach,p?.slash||0,soft)
 const alive=1-step(.031,2.077,d.dead)
 d.flow+=dt*(.819+.119*form+.34*strike-.194*inhale+.222*change)*(.28+.72*alive)
 const w=d.flow
 const sweep=.63*w+.205*sin(.72*w-.42)+.154*red*sin(1.52*w)
 const sway=(20.54+4.3*form)*sin(sweep)+4.71*sin(w*1.267+.25)
 const lean=clamp((r.x-sway)*.636,-36,36)*step(16,58,abs(r.x-sway))
 d.follow+=((lean-d.follow)*(1-exp(-dt*1.134)))
 const stride=step(0,3.27,t)
 const attackSide=side*((row?12.6:swipe?9.31:haven?8:4.16)*windup-(row?14.41:swipe?12.3:7.73)*strike)
 const kick=approach(p?.wound,d.hit*(d.wound===5?1:d.wound===6?-1:0),g)
 d.shift=approach(d.shift,attackSide,1-exp(-dt*8.4*gain))
 d.lift=approach(d.lift,windup*(column?10.78:cross?7.16:star?4.22:swipe?2.44:4.13)-
   thrust*(column?6.4:cross?5:haven?-3.24:3.37),g)
 let x=mix(sway+d.follow,r.x,.162*strike)+d.shift+kick*2.63-24*(1-stride)
 let y=17.48+4.79*sin(w*.881)+1.92*sin(w*.411)+8.38*night-2.03*red+
   5.62*step(19,42,r.y)+d.lift+12.46*change+9.53*(1-stride)+1.12*d.hit
 let depth=95.33+9.34*cos(w*.737)+6.76*sin(w*.424)-3.28*red+2.54*night+67.62*(1-stride)
 const plunge=swipe?24.71:cross?21.12:17.56
 d.spring=approach(d.spring,10.58*windup-plunge*thrust,1-exp(-dt*10.3*gain))
 depth+=21.3*change+d.spring+2.59*d.hit
 if(depth<64)depth=57+7*exp((depth-64)/7)
 // Lead with the eyes and snout. The shoulders react to the turn later.
 const track=atan2(r.x-x,depth)
 const travel=cos(sweep)*(.35-.113*inhale)+.19*cos(1.274*w+.472)
 const swing=side*(windup*(row?.523:swipe?.379:.183)-thrust*(row?.316:.167))
 let yaw=.71*track+.819*travel+swing-.417*change+.152*kick+.31*(1-stride)
 let pitch=atan2(y-r.y,depth)*.71-.226+sin(.99*w)*.093
 pitch+=-.37*windup*(column?1.33:.65)+thrust*(column?.517:swipe?.321:.185)-.41*change-.128*d.hit
 let roll=.228*sin(sweep+.21)+.088*cos(w*1.41)+.173*change-.123*d.hit
 roll+=side*(windup*(swipe?.37:row?.295:.143)-thrust*(swipe?.667:row?.463:.238))-.253*kick
 const b={
    x,y,depth,
    yaw:approach(p?.yaw,clamp(yaw,-.968,.968),g),
    pitch:approach(p?.pitch,clamp(pitch,-.666,.499),g),
    roll:approach(p?.roll,clamp(roll,-.839,.839),g),
    jaw:approach(p?.jaw,clamp(.105+.051*sin(w*3.16)+.64*change+.25*d.hit+
         (star?.314*hold:.514*hold+.572*thrust)),1-exp(-dt*16.3)),
    slash:approach(p?.slash,swipe?thrust-.33*windup:0,g),
    grip:approach(p?.grip,star?.96*hold+.46*arc(.34,.72,1.21,u):.14*inhale,g),
    cast:approach(p?.cast,star?arc(.289,.626,1.14,u):thrust,g),
    swing:approach(p?.swing,side*(.694*windup-.917*thrust),g),
    change,night,red,wound:kick
 }
 if(d.dead){
   const h=d.dead,o=d.fallFrom,k=1-exp(-h*1.227)
   const drop=step(.58,4.12,h),shudder=arc(0,.544,1.587,h)
   const drift=o.vz*.586*k
   b.x=o.x+o.vx*k*.751+o.dir*(12.5*step(0,1.97,h)-24*step(1.23,4.54,h))
   b.y=o.y+o.vy*k*.764+9.76*step(0,.988,h)-93*drop
   b.depth=o.depth+(drift>0?3.92*tanh(drift/3.92):drift)-19.13*step(.417,4.16,h)
   if(b.depth<57)b.depth=51.7+5.3*exp((b.depth-57)/5.3)
   b.yaw=o.yaw*(1-.66*drop)+o.dir*(.362*shudder+.473*drop)
   b.roll=o.roll+o.dir*(.169*shudder+1.18*step(.086,3.37,h))
   b.pitch=o.pitch-.342*shudder+.998*step(.49,3.51,h)
   b.jaw=mix(o.jaw,.893,step(0,.54,h))*(1-.92*step(.613,2.46,h))
   for(const key of ['grip','cast','swing','slash','wound'])b[key]=o[key]*(1-step(0,.862,h))
 }
 b.s=r.s+b.depth
 captive(r,b)
 b.vx=dt?(b.x-p.x)/dt:0;b.vy=dt?(b.y-p.y)/dt:0;b.vz=dt?(b.depth-p.depth)/dt:0
 d.body=b
 if(!p||d.t>=d.sample){
   d.history.unshift({x:b.x,y:b.y,depth:b.depth,t,roll:b.roll,shock:d.hit,turn:b.swing})
   d.sample+=.05
   if(d.history.length>91)d.history.pop()
 }
}
