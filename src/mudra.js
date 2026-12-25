// Choreography is evaluated in body space. Rendering, gunnery and the HUD
// all consume this exact pose. Attack times are seconds, never travel metres.
import {clamp,mix} from './noise.js'
const {sin,cos,PI,abs,max,min,hypot,atan2}=Math
const ease=(lo,hi,x)=>{
 const f=clamp((x-lo)/(hi-lo))
 return f*f*f*(10+f*(-15+6*f))
}
// Separate anticipation, contact, and a staggered recovery for each row.
// At the end of the ghost all weights are exactly zero, even for the last wrist.
export function gesture(a,delay=0){
 if(!a)return {gather:0,drive:0,release:0,wind:0,power:0,sweep:0}
 const t=(a.age+ (a.past||0)),span=a.span
 const lift=ease(.01*span,.64*span,t-delay)
 const swing=ease(.652*span,.99*span,t-delay*.49)
 const settle=ease(.056,.721,t-span-delay*.12)
 const release=Math.sin(PI*ease(span-.052,span+.689,t-delay*.17))
 const wind=lift*(1.-settle)
 return {gather:lift*(1.-swing),drive:swing*(1.-settle),release,wind,
    power:sin(PI*ease(.76*span,span+.318,t-delay*.2)),sweep:sin(PI*swing)}
}
function palm(i,t,b,d,a){
 const j=i>>1,s=i%2?1:-1,F=j===0,M=j===1,U=j===2,O=b.opened,V=b.rebirth
 const broken=F&&d?.[s>0?'right':'left']===0
 const p=t*(.863+.053*j)+j*2.39+s*.71
 const main=a?.side===s,k=a?.kind
 const {gather:g,drive:h,release:f,wind:w,power,sweep}=gesture(a,.049*j+(main?-.038:.077))
 let x=(F?16.9+4.8*O:M?23.3+2.3*O:12.7+4.59*O)+(F?2.73:2.27)*sin(p)+.96*cos(p*1.83+.91)
 let y=(F?-2.1+O*12.6:M?10.9-O*17.09:20.1+5.55*O)+2.36*cos(p)+.97*sin(p*1.61)
 let z=(F?13.7-3.04*O:M?1.8:-1.9)+3.13*cos(p*1.24)+V*3.12
 let roll=(F?-.21:M?-.69:-.43)+.18*cos(p+.24)+O*(F?-.54:M?-.98:.64)
 let pitch=.1+.175*sin(p),yaw=-.19+.16*sin(.68*p),curl=.13+.121*cos(p+.21)
 let charge=.18+.71*power
 if(F&&broken){
    y-=8.3*(1-O);z-=8.7*(1-O);x+=2.61*(1-O)
    curl+=(1-O)*1.17;roll-=.97*(1-O)
 }
 if(k==='cleave'){
    if(main&&F){
       // Raised, edge-on hand, then the blade travels down and towards the player.
       x+=-4*g-6*h-3.1*sweep;y+=18*g-5*h+2.88*f;z+=-2*g+14*h+3.67*sweep
       roll+=.39*g-1.86*h;pitch+=-.59*g+.41*h;yaw+=-.67*w
       curl+=.27*g-.14*h;charge+=w
    }else{
       x+=(main?1.85:-3.9)*g+1.61*h;y+=(U?2.98:3.04)*g-4*h
       z+=1.63*w;roll+=(main?.28:-.46)*g;curl+=.69*w
    }
 }else if(k==='floor'){
    // Scoop low, palms facing up, then lift the entire row.
    const active=O>.61?M:F
    x+=(active?-4.6:2.38)*g+2.63*h
    y+=active?-6.6*g+9.68*h+2*f: -3.58*g+4.2*h
    z+=active?1.11*g+11.03*h:1.91*h
    pitch+=active?-1.09*g-.73*h:.47*g
    roll+=active?1.07*g+.44*h:.32*h;curl+=.84*g-.16*h
    charge+=(active?1:.29)*w
 }else if(k==='rain'){
    x+=(U?-4.65:2.34)*g-(U?1.684:2.7)*h
    y+=(U?5.42:7.52)*g-(U?6.5:4.12)*h
    z+=-1.454*g+(U?11.17:5.177)*h
    roll+=(U?.785:.23)*g+(-1.16-.42*j)*h
    pitch+=-.47*g+1.07*h;curl+=.81*g-.09*h;charge+=(U?1:.44)*w
 }else if(k==='shock'){
    // Mirror the two sides to form a ball, then spring both wrists apart.
    x+=((F?8.46:12.3)-x)*g+(F?5.45:2.63)*h
    y+=((U?14.56:M?-1.14:4.82)-y)*g+2.59*h
    z+=(F?6.15:3.46)*g+(F?15.08:8.36)*h
    yaw-=.67*g;curl+=1.04*g-.08*h;roll+=1.24*g-.6*h;charge+=w
 }else if(k==='well'){
    const angle=t*1.81+j*tauThird+s*.16
    x+=(-4.66+2.88*cos(angle))*w+5.91*h
    y+=sin(angle)*4.23*w+(U?-5.11:2.9)*w
    z+=(F?5.75:3.25)*w+3.41*cos(angle)*w
    roll+=(-.73+s*.47+sin(angle+.4)*.41)*w;pitch+=.51*cos(angle)*w
    yaw+=-.965*g-.54*h;curl+=.71*g+.44*h;charge+=.82*w
 }else if(k==='wheel'){
    // Six offset palms wind up clockwise, then strike down three axes.
    const q=1.24*g-1.06*h,arm=(j===0?.18:j===1?-.86:1.01)+s*q
    x+=(24.2*cos(arm)-x)*w*.74+2.16*sweep
    y+=(7.8+23.8*sin(arm)-y)*w*.88
    z+=3.9*g+(7.8+3.1*(2-j))*h+2.2*sweep
    roll+=s*q-.71*h;pitch+=.44*g-.41*h;yaw-=.74*g+.33*h
    curl+=.77*g-.22*h;charge+=w
 }else if(k==='eclipse'||k==='pupil'){
    // Gather a sphere on the first beat, crush it with all six palms on the return.
    const closing=k==='pupil'
    const contraction=closing?h:g
    x+=((F?10.84:7.51)-x)*contraction+(closing?3.2*g:5.36*h)
    y+=((F?1.3:M?-8.72:12.27)-y)*contraction
    z+=5.88*g+(F?13.68:10.29)*h+4.67*sweep
    roll+=(F?.37:M?1.34:-1.06)*w
    yaw-=.88*contraction;pitch+=(U?.71:M?-.69:.18)*w
    curl+=.91*contraction-.21*sweep;charge+=w
 }else if(k==='mudra'){
    const h1=(s>0?1:-1)*(a.up||1)*(a.side||1)
    x+=-4.2*g-6.42*h+(U?3:0)*sweep
    y+=h1*(9.6*g-5.14*h)+(M?-3.2:U?2.7:0)*w
    z+=-1.91*g+(13-j*2.21)*h+4.2*sweep
    roll+=h1*(.7*g-1.15*h);pitch+=-.42*g+.63*h;yaw-=.35*w
    curl+=.63*g-.15*h;charge+=w
 }else if(k==='split'){
    const high=F||U
    x+=2.44*g-6.51*h-1.6*sweep
    y+=(high?7.5:-6.8)*g+(high?-4.37:4.35)*h
    z+=-3.11*g+(U?4.1:12.28)*h;roll+=(high?.66:-.53)*w;pitch+=(high?.93:-.87)*w;curl+=.37*g
    charge+=(U?.29:1.1)*w
 }
 const opening=1-ease(.02+.035*j,1.97+.17*j,t)
 x-=opening*(F?6.72:7.3);y+=opening*(U?-12.53:6.32);z-=opening*7.75
 curl+=opening*.86;roll+=opening*1.03
 const shrug=F?(d?.flex?.[i]||0):0
 z-=shrug*2.9;y+=shrug*1.36
 return {x:s*x,y,z,sign:s,attack:h,fracture:broken?1-O:0,hit:broken,swivel:p,roll:s*roll,pitch,yaw:s*yaw,curl:clamp(curl,0,1.33),charge}
}
const tauThird=2*PI/3
const bodyKeys=['x','y','s','yaw','pitch','roll','scale','strike','wind']
const armKeys=['x','y','z','attack','fracture','roll','pitch','yaw','curl','charge']
// Retarget on interruptions, rather than teleporting back to idle when a
// palm shatters mid-swipe or a phase ends mid-cast.
export function remember(r,span=.66){
 const d=r.mini
 if(d?.body)d.from={pose:d.body,at:d.t,s:r.s,span}
}
export function rahuPose(t,s,x,y,phase,d){
 const rise=ease(.03,2.71,t),opened=phase===1?ease(.042,2.28,d.phaseTime):phase===2?1:0
 const rebirth=phase===2?ease(.066,2.26,d.phaseTime):0
 const a=d?.attack||d?.ghost
 const {gather,drive,release,wind,power}=gesture(a)
 const side=a?.side||1
 const hand=a?.kind==='cleave',well=a?.kind==='well'||a?.kind==='wheel'||a?.kind==='eclipse',up=a?.kind==='floor'
 const recoil=d?.kick||0
 const wave=sin(t*.677-.94)+.24*cos(t*1.277)
 const cx=x*.224+(10.9+4.98*opened+4.2*rebirth)*wave*(.42+.58*rise)+(hand?side*(3.6*gather-5.28*drive):0)
 const cy=15.76+2.56*sin(t*.882)+.172*(y-14)+19*(1-rise)+(up?-4.62:3.1)*gather+(up?4.97:-2.64)*drive+3.71*opened+3.19*rebirth
 const depth=97.2+131*(1-rise)+7.12*cos(t*.662)-8.3*rebirth+9.4*gather-(hand?18.9:well?6.16:12.7)*drive+4.45*release+3.31*recoil
 const yaw=.78*atan2(x-cx,depth)+.174*cos(.91*t)+side*(hand?.261*gather-.186*drive:.11*gather)
 const roll=.1*sin(.66*t)+.05*sin(.94*t)*opened+side*(hand?-.178*gather+.119*drive:well?.216*wind:.051*drive)
 const pitch=.039*cos(.864*t)-.102*recoil-.144*gather+.127*drive-.043*release
 const heart={x:0,y:1.55+opened*4.35-rebirth*6.11+.44*sin(2*t),z:8.61+opened*2.24+rebirth*5.8}
 const b={x:cx,y:cy,s:s+depth,yaw:clamp(yaw,-.68,.68),pitch,roll,scale:1+.081*opened+.055*rebirth,opened,rebirth,rise,strike:power,wind,arms:[],down:0,heart}
 for(let i=0;i<6;i++)b.arms.push(palm(i,t,b,d,a))
 const src=d?.from
 if(src&&t-src.at<src.span){
    const f=ease(0,src.span,t-src.at),o=src.pose
    for(const k of bodyKeys)b[k]=mix(o[k]+(k==='s'?s-src.s:0),b[k],f)
    for(const [i,q] of b.arms.entries())for(const k of armKeys)q[k]=mix(o.arms[i][k],q[k],f)
 }
 return b
}
// One chain for the palm socket and the wrist, with a stable outward elbow
// pole. Telescoping only occurs near full extension; the forearm cannot flip.
export function handAxes(q){
 const a=cos(q.roll),b=sin(q.roll),c=cos(q.pitch),d=sin(q.pitch),u=cos(q.yaw),v=sin(q.yaw)
 return (x,y,z)=>{
    const X=x*a-y*b,Y=x*b+y*a,Z=d*Y+c*z
    return {x:q.x+u*X+v*Z,y:q.y+c*Y-d*z,z:q.z-v*X+u*Z}
 }
}
export function elbow(S,W,side,j){
 let x=W.x-S.x,y=W.y-S.y,z=W.z-S.z
 const D=max(.01,hypot(x,y,z))
 x/=D;y/=D;z/=D
 const px=side*(j===1?1.45:1),py=j===2?-.26:j===1?-.741:-1.19,pz=-.81
 const dot=x*px+y*py+z*pz
 const a=px-x*dot,b=py-y*dot,c=pz-z*dot
 const length=11.92+j*.61
 const flex=Math.sqrt(9+Math.log1p(Math.exp(clamp((length*length-D*D*.25)*.165,-45,35)))/.165)
 // Near a pole crossing gradually extend the joint instead of normalizing a vanishing vector.
 const scale=flex/Math.sqrt(.47+a*a+b*b+c*c)
 return {x:S.x+.493*D*x+scale*a,y:S.y+.493*D*y+scale*b,z:S.z+.493*D*z+scale*c}
}
export function brokenPose(d,s){
 const b=d.deathPose,u=d.dead,shock=ease(0,.51,u),sink=ease(.54,4.09,u),fall=ease(.16,3.6,u)
 const B={...b,s:s+d.deathDistance+11*shock+48*sink,y:b.y+6*shock-23*sink,
    yaw:b.yaw-.32*fall,roll:b.roll+.45*sink,pitch:b.pitch-.32*shock+.88*sink,
    scale:b.scale*max(.009,1-ease(1.97,4.33,u)),down:sink,wind:b.wind*(1-shock),strike:0}
 B.arms=b.arms.map((q,i)=>{
    const recoil=ease(.019*i,.64+.019*i,u),fade=ease(.46+.093*i,2.61+.113*i,u)
    return {...q,x:q.x+q.sign*(9.1*recoil-(8+1.88*i)*fade),y:q.y+4.1*recoil-(q.y+21)*fade,
      z:q.z-6.62*recoil-6.11*fade,roll:q.roll-1.45*q.sign*fade,pitch:q.pitch+.741*fade,curl:q.curl+.647*fade,
      charge:q.charge*(1-shock),attack:0}
 })
 return B
}
