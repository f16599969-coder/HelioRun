import {clamp,mix,smooth} from './noise.js'
const {sin,cos,atan2,exp}=Math
const ramp=(a,b,t)=>smooth(clamp((t-a)/(b-a)))
const pulse=(a,b,c,t)=>ramp(a,b,t)*(1-ramp(b,c,t))

// Bound to the sternum rather than the projected silhouette. The same point
// drives the ruby, the sight, player projectiles, and the counterattack.
export function heartSocket(b){
 const a=b.chest
 return [0,mix(.321*cos(a)-.45*sin(a),0,b.shell),mix(.321*sin(a)+.45*cos(a),.94,b.shell)]
}

// Distance along the route is positive into the screen. Local +Z points
// from the shoulders to the bill. Turn into the path before changing sides.
export function phoenixPath(t,s,playerX,playerY,phase,entry,recoil,shell,state){
 const aged=phase===2,birth=aged?state?.phaseTime??6:6
 const previous=state?.body
 // The damage simulation applies hits discretely. Filter only the reaction
 // in the character, leaving damage, fire rate and input timing untouched.
 if(previous?.clock!==undefined&&previous.clock<=t&&t-previous.clock<.15)
    recoil=mix(previous.recoil,recoil,1-exp(-12.8*(t-previous.clock)))
 const rush=aged?pulse(.091,.954,2.12,birth):0
 const unveil=aged?pulse(.131,.64,1.493,birth):0
 const arrive=clamp(entry)
 const a=state?.motion
 const u=a?(t-a.started)/a.span:0
 const fan=a?.kind==='fan'||a?.kind==='embers',pyre=a?.kind==='pyre'
 const dive=a?.kind==='soar',slash=a?.kind==='slash'||a?.kind==='embers',blaze=a?.kind==='blaze'||fan
 const side=a?.side||1
 const gather=pulse(.037,.43,.788,u)
 const thrust=pulse(.492,.963,aged?1.424:1.53,u)
 const lunge=pulse(.641,.993,1.385,u)
 const bank=pulse(.102,.514,.909,u)
 const pullout=pulse(.962,1.228,aged?1.432:1.576,u)
 const lift=(dive?13.8:pyre?11.72:blaze?8.64:5.34)*gather
 const plunge=dive?thrust:0, rake=slash?thrust:0, flare=blaze?thrust:0
 const cleave=slash?lunge:0
 const strike=(dive||slash)?lunge:0
 const scoop=(dive?1:slash?.31:0)*pulse(.505,.802,1.249,u)
 const throwWing=(fan||pyre?1.1:dive?1:slash?.49:blaze?.69:0)*pulse(.872,1.105,1.402,u)

 // The first beat after the husk opens always starts at the top of a stroke.
 // Re-time the whole cycle on emergence instead of snapping to the old clock.
 const tick=aged?birth:t
 const stroke=(aged?4.236:3.91)*tick+(aged?-.98:.378)+.357*sin(1.397*tick-.61)+.169*sin(2.274*tick+1.25)
 const glide=ramp(.198,.979,cos(tick*1.47-.21))*(1-.82*rush)
 const cycle=t*.719-.61
 // The mass of the thorax rises as the wings drive down. The head remains
 // much steadier than the shoulders throughout the stroke.
 const beat=-(1-.88*glide)*(1-.93*thrust)*(.81*sin(stroke-.67)+.186*sin(2*stroke-1.59))
 const arc=sin(cycle),stride=cos(cycle)
 const width=aged?19.43:15.71
 const travel=width*arc+3.23*sin(t*1.63-.61)
 const drift=width*.719*stride+5.26*cos(t*1.63-.61)
 const lead=width*.719*cos(cycle+.15)+5.26*cos(t*1.63-.27)
 const traverse=side*((slash?7.82:4.38)*gather-(dive?8.1:7.33)*thrust)
 const patrol=clamp(playerX*.246+travel+traverse,-35.5,35.5)
 const x=mix(patrol,-26.5+playerX*.037,arrive)+7.2*rush
 const alt=19.38+.162*(playerY-11)+5.3*ramp(20,44,playerY)+3.38*cos(t*.926+.147)+1.437*beat
 const y=alt+21.2*entry+lift-5.87*plunge-1.78*rake+4.16*flare+2.47*pullout+6.8*rush+.56*recoil
 const range=81.64+8.66*cos(t*.895-.31)+4.52*sin(t*1.918)+entry*98+gather*11.5
   -plunge*32.6-rake*18.7-flare*10.2-13.91*rush+1.75*recoil
 // Steer into the velocity vector, but keep a three-quarter view at the
 // apex of the turn. The torso leads the tail and the eyes lead the torso.
 const facing=atan2(lead,14.45-2.6*sin(.894*t))
 const target=atan2(playerX-x,range)
 const bow=facing*(1-.658*thrust)-.119*arc+.058*sin(1.31*t)
        +.477*arrive+side*(gather*.34-(slash?.42:.253)*lunge)+.177*target
 const yaw=.975*Math.tanh(1.15*bow)*(1.-.457*scoop)
 const wheel=.387*sin(cycle+.72)-.163*cos(1.27*t)+.207*arrive
 const lean=side*(slash?.59*bank-.633*cleave:dive?.39*bank-.302*plunge:.146*gather)
 const roll=1.026*Math.tanh(wheel*(1-.493*thrust)+lean+.23*rush-.193*unveil-.052*recoil)
 const pitch=.019+.083*sin(t*.96-.15)+.039*cos(stroke-.21)-.185*gather+
      .29*plunge+.198*flare-.285*pullout+.165*arrive-.071*recoil-.16*rush
 const fold=clamp((fan?.29:pyre?.46:0)*gather+.799*scoop+.25*plunge+.151*flare+.115*rake+.164*gather)
 const chest=1.065+.051*sin(stroke-.46)+.033*plunge-.16*gather-.238*flare-.11*rush-.076*recoil
 const look=clamp(target-yaw,-.976,.976)
 const nod=clamp(atan2(y-playerY,range)+.036-pitch,-.262,.408)
 const bankLift=7.37*ramp(.262,.922,Math.abs(roll))*ramp(22,8,y)
 const pose={x,y:y+bankLift,s:s+range,pitch,yaw,roll,scale:aged?8.26:7.93,chest,
     stroke,beat,glide,look,nod,fold,rake,plunge,flare,pullout,side,gather,thrust,
     shell,rush,recoil,heat:aged?ramp(.038,.97,birth):0,dead:0,lift:beat,
     clock:t,unveil,strike,scoop,throwWing,cleave,drift,descent:0}
 // The emerging bird levels both shoulders to put the entire first beat
 // over the husk. Return to the banking path before the next attack.
 if(pyre||fan){
    // Rear up into a full span before the feather volley breaks loose.
    pose.roll=mix(pose.roll,pyre?.06:side*.26,thrust)
    pose.yaw=mix(pose.yaw,target,thrust*.82)
    pose.pitch+=.17*(thrust-gather)
    pose.flare=Math.max(pose.flare,.89*thrust)
    pose.fold*=1-thrust*.78
 }
 if(unveil>0){
    pose.x=mix(pose.x,playerX*.151,unveil)
    pose.roll=mix(pose.roll,.047,unveil)
    pose.yaw=mix(pose.yaw,.051,unveil)
    pose.pitch=mix(pose.pitch,-.036,unveil)
    pose.y=mix(pose.y,24.75,unveil)
    pose.look=mix(pose.look,0,unveil)
    pose.nod=mix(pose.nod,.142,unveil)
 }
 // Freeze every attack contribution at the triggering frame. Start folding
 // there, and let the last power stroke coast as the shell closes.
 if(shell>0||!aged&&state?.foldAt){
    const old=!aged&&state?.foldAt
    if(old){
       for(const k of ['x','y','pitch','yaw','roll','look','nod','fold','plunge','flare','thrust','rake','gather','chest','glide','recoil','side','pullout','strike','scoop','throwWing','cleave','drift']){
          pose[k]=mix(old[k],pose[k],shell)
       }
       pose.s=mix(s+old.range,pose.s,shell)
    }
    pose.x=mix(pose.x,playerX*.151,shell)
    pose.s=mix(pose.s,s+65.8,shell)
    pose.y=mix(pose.y,17.5+1.47*sin(t*2.13),shell)
    pose.roll*=1-shell;pose.yaw*=1-shell;pose.pitch*=1-shell
    pose.chest=mix(pose.chest,.485,shell)
    pose.scale=mix(pose.scale,7.93,shell)
 }
 // Delay the outer quills through two consecutive low-pass filters.
 // This is a simulation-time state (not a rendered frame count), so the
 // long feathers keep the same inertia at 30, 60 and 120 Hz.
 const dt=t-previous?.clock
 const follow=(k,v,rate)=>dt>=0&&dt<.18&&Number.isFinite(previous[k])
    ?mix(previous[k],v,1.-exp(-rate*dt)):v
 pose.rumpYaw=follow('rumpYaw',pose.yaw,7.6)
 pose.fanYaw=follow('fanYaw',pose.rumpYaw,5.15)
 pose.fanPitch=follow('fanPitch',pose.pitch,4.73)
 pose.fanRoll=follow('fanRoll',pose.roll,4.27)
 return pose
}

// The shoulders buckle on the last hit. The larger pinions break up last,
// leaving individual trailing feathers to descend into the clouds.
export function fallOfPhoenix(d,r){
 const u=d.dead,seed=d.deathPose
 // Vary the fall duration with the altitude at the fatal hit. The last
 // thermal glint, surface disturbance and feather release all use this clock.
 const descent=u/clamp(Math.sqrt((seed.y+2.1)/13.3),1.049,1.679)
 const arc=ramp(.051,1.57,u),bend=pulse(.01,.323,.937,descent),side=seed.roll<0?-1:1
 const relax=1-ramp(0,.463,u)
 return {...seed,
   s:r.s+seed.s-d.deathAt+3.13*sin(2.81*u)-8.19*arc,
   x:seed.x+side*(2.11*bend+7.12*arc),
   y:seed.y+3.489*bend-(seed.y+1.61)*descent*descent,descent,
   pitch:seed.pitch-.261*bend+.718*ramp(.183,1.102,descent),
   roll:seed.roll+side*(arc*.881+.181*bend),
   yaw:seed.yaw+side*arc*.367,
   stroke:seed.stroke+1.747*(1-exp(-2.26*u)),fold:mix(seed.fold,.411,arc),
   glide:mix(seed.glide,.92,arc),dead:u,
   plunge:seed.plunge*relax,flare:seed.flare*relax,rake:seed.rake*relax,
   thrust:seed.thrust*relax,gather:seed.gather*relax,pullout:seed.pullout*relax,
   recoil:seed.recoil*relax,rush:seed.rush*relax,unveil:seed.unveil*relax,
   strike:seed.strike*relax,scoop:seed.scoop*relax,throwWing:seed.throwWing*relax,cleave:seed.cleave*relax}
}
