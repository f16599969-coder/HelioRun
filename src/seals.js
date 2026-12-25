import {strikeView} from './strike-view.js'
import {pincer,spineTip} from './sting-rig.js'
import * as T from 'three'
import {solarHusk} from './solar-husk.js'
import {heartSocket} from './phoenix-flight.js'
import {socket,safeZone} from './guardians.js'
import {rng,clamp,smooth} from './noise.js'
import {add,ray,batch,node,begin,end,tau,solid,bright,pulsePlane} from './stagekit.js'
const {sin,cos,PI,min,max,abs,exp}=Math
const ice=[.22,1.717,3.62],ion=[.043,2.91,2.12],amethyst=[1.66,.213,3.21],
 scarlet=[3.32,.053,.113],gold=[3.366,1.32,.159],white=[3.17,2.497,1.052]
const kind={claw:0,venom:1,shard:2,slash:3,tide:4,wake:4,blaze:5,soar:6}
const danger=`uniform float method,span,slope,age,clear;
  void main(){
    if(P.y<-.11||P.y>57.)discard;
    float r=length(p);
    float q=method<.5?abs(p.x)-span:
       method<1.5?r-span:
       method<2.5?abs(p.y)-span:
       method<3.5?abs(p.y-p.x*slope)-span:
       method<4.5?span-r:
       method<5.5?p.y:-p.y;
    bool bubble=method>3.5&&method<4.5;
    float border=abs(q);
    float rim=exp(-6.1*border);
    float haze=exp(-.836*border);
    float inside=1.-smoothstep(-.16,.014,q);
    float a=atan(p.y,p.x);
    float range=1.-smoothstep(42.,79.,r);
    float dash=.4+.6*smoothstep(.71,.75,fract(p.x*.37+p.y*.29+time*.57));
    float scan=exp(-22.*abs(fract(border*.116-.44*time)-.5));
    float pulse=smoothstep(.42,.88,age)*(.59+.41*sin(25.*time));
    vec3 color=mix(vec3(2.741,.018,.064),vec3(3.2,.126,.017),pulse);
    float fill=(.034+.029*pulse+.037*dash+.064*scan)*inside;
    vec3 signal=color*(.94*rim+.178*haze+.41*dash*rim+fill);
    if(bubble){
      float chance=.47+.53*smoothstep(.126,.223,fract((a+3.14)*3.82-time*.29));
      vec3 safe=mix(vec3(.038,.845,2.374),vec3(.051,2.89,1.912),clear);
      signal=safe*(rim+.377*haze+.36*chance*exp(-7.*abs(.59-q)));
      signal+=safe*(.178*exp(-3.28*abs(r-span*(1.-age)))+.035*(1.-inside));
      signal+=vec3(.104,.421,1.349)*inside*(.063+.074*scan+.049*dash);
    }
    if(max(inside,1.-step(5.,border))<.001&&!bubble)discard;
    gl_FragColor=vec4(signal,power*range);
  }`
function field(parent){
 const shock=pulsePlane(parent,192,168,danger,{
    method:{value:0},span:{value:0},slope:{value:0},age:{value:0},clear:{value:0}
 })
 const {mesh,u}=shock
 mesh.renderOrder=3;mesh.frustumCulled=false
 return (t,r,d)=>{
   const a=d?.attack||d?.ghost
   mesh.visible=!!a&&a.shape==null
   if(!mesh.visible)return
   const age=clamp(a.age/a.span),past=a.past||0
   const delta=47*(1-age)**1.31-past*33
   mesh.position.set(a.x,a.y,-r.s-delta)
   u.method.value=kind[a.kind];u.span.value=a.radius;u.age.value=age
   u.time.value=t;u.slope.value=a.slope;u.clear.value=+safeZone(a,r.x,r.y)
   u.power.value=smooth(clamp(6.7*age))*(1.-smooth(clamp(past/.334)))
 }
}
function beacon(parent){
 const {mesh,u}=pulsePlane(parent,2,2,`uniform vec3 tint;
   void main(){
     float r=length(p),angle=atan(p.y,p.x);
     float g=.5+.5*cos(6.*angle+time*1.7);
     float ray=exp(-16.*abs(p.y))+.57*exp(-16.*abs(p.x));
     float v=exp(-6.*r)+ray*.484*exp(-3.6*r)+.27*g*exp(-11.*r);
     gl_FragColor=vec4(tint,v*power);
   }`,{tint:{value:new T.Color()}})
 mesh.renderOrder=4
 return (t,pos,width,rgb,power=1)=>{
    mesh.visible=!!pos&&width>0
    if(!mesh.visible)return
    mesh.position.set(pos.x,pos.y,-pos.s+.24);mesh.scale.setScalar(width)
    u.time.value=t;u.power.value=power;u.tint.value.setRGB(...rgb)
 }
}
export function sealEffects(root,w){
 const egg=w===11?solarHusk(root):null,drawStrike=w===11?strikeView(root,11):null
 const planes=field(root),gleam=beacon(root),flare=beacon(root)
 const glass=bright()
 const beam=batch(root,new T.CylinderGeometry(.642,1,1,5),glass,1172)
 const streak=batch(root,new T.CylinderGeometry(.072,1,1,4),glass,873)
 const dot=batch(root,new T.IcosahedronGeometry(1,0),glass,698)
 const ring=batch(root,new T.TorusGeometry(1,.019,5,72),glass,77)
 const metal=batch(root,new T.TorusGeometry(1,.0267,6,52),solid(0xffffff,.74,.306),54)
 const lamp=batch(root,new T.SphereGeometry(1,24,14),glass,53)
 const iris=batch(root,new T.SphereGeometry(1,16,9),solid(0xffffff,.66,.292),14)
 const sparks=batch(root,new T.OctahedronGeometry(),solid(0xffffff,.543,.26),424)
 const all=[beam,streak,dot,ring,metal,lamp,iris,sparks]
 const rand=rng(75202)
 const seeds=Array.from({length:401},()=>[rand(),rand(),rand(),rand(),rand()])
 const gem=(b,p,c,k)=>add(b,c,p.x,p.y,-p.s,k)
 const join=(m,c,p,q,s)=>ray(m,c,p.x,p.y,-p.s,q.x,q.y,-q.s,s)
 // The two streamers are behind the fleeing guardian. They shorten with
 // the real gap so they cannot wash over the cockpit at interception.
 function slipstream(t,r,b,c){
   const u=c.run,v=c.turn
   if(u<.002)return
   const x=b.x,y=b.y+(w===9?3.51:25.7),z=-b.s+5,ink=w===9?amethyst:ion
   for(const s of [-1,1]){
      const width=w===9?13:9.8
      for(let j=0;j<4;j++){
         let X=x+s*width,Y=y+j*.64,Z=z+4
         for(let k=1;k<=21;k++){
            const f=k/21,turn=j*1.57-5.84*t+f*8.48,R=1+f*2.13
            const A=x+s*(width+f*9+R*cos(turn)),B=y+2.5*f+R*sin(turn),C=z+4+f*min(c.gap*.68,90)
            ray(streak,j===0?ice:ink,X,Y,Z,A,B,C,u*(1-f)*(.43+.14*cos(k*.64-t*14)))
            X=A;Y=B;Z=C
         }
      }
   }
   for(let j=0;j<55;j++){
     const a=seeds[j][0]*tau,h=(seeds[j][2]+t*1.15)%1
     const R=(w===9?24:17)*(1+h*.69)
     const X=x+cos(a)*R,Y=y+sin(a)*R*.42,Z=z+15+h*min(110,c.gap*.71)
     if(Y<.5)continue
     ray(streak,ink,X,Y,Z,X+cos(a)*2,Y+sin(a),Z+9*u,.121*u*sin(PI*h))
   }
   // An open bracket instead of a solid, targetable weak point.
   for(let j=0;j<4;j++){
      for(let i=0;i<8;i++){
        const a=j*PI/2+PI*.155+i*.073+t*.32,R=31
        ray(beam,ice,x+R*cos(a),y+R*sin(a),z-14,x+R*cos(a+.075),y+R*sin(a+.075),z-14,.262*v)
      }
   }
 }
 function clawFX(t,b,d,phase){
   const dead=d?.dead||0
   const c=phase?scarlet:ice
   const world=(...p)=>socket(b,...p)
   for(let j=0;j<2;j++){
     const side=j?1:-1,alive=!d||(j?d.right>0:d.left>0)
     // Short vent plumes follow the body. Dust fans back across the ground.
     if(!root.userData.inChart)for(let k=0;k<4;k++){
       const a=world(side*(.524+.044*k),.109,.496-.417*k)
       const rush=d?.chase?.run||0
       const q={x:a.x+side*(1.34+.86*rush),y:max(.07,a.y-(2.7+1.16*rush)),s:a.s-1.71-1.6*rush}
       join(streak,amethyst,a,q,.421+.324*rush)
       gem(dot,a,c,.446)
       for(let n=0;n<4;n++){
         const h=(k*.531+n*.25+t*.841)%1
         const R=h*3.17
         const X=a.x+side*(5.1+R*.93)+R*cos(n*2.4),Y=.043+1.6*sin(h*PI),Z=-a.s+R*sin(n*2.4)+h*8
         add(dot,c,X,Y,Z,.094*(1-h))
         ray(streak,amethyst,X,Y,Z,X+side*R*.56,Y+.31*h,Z+1.9*h,.113*(1-h))
       }
     }
     for(let k=0;k<3;k++){
       const p=world(side*(.104+.088*k),.556+k*.049,1.308-.132*k)
       gem(iris,p,0x100817,.515-.087*k)
       p.s-=.308
       gem(lamp,p,scarlet,.315-.034*k)
     }
     if(alive&&!phase){
       const [px,py,pz]=pincer(b,side),p=world(px,py,pz)
       add(metal,0x39284e,p.x,p.y,-p.s,3.231,3.23,3.23,b.pitch,b.yaw,t*.89*side)
       add(ring,amethyst,p.x,p.y,-p.s+.047,3.076,3.076,3.076,b.pitch,b.yaw)
       for(let k=0;k<4;k++){
         const f=k*PI/2+t*side*.891
         const q=world(px+.38*cos(f),py+.38*sin(f),pz+.02)
         gem(sparks,q,0xffc477,.463)
       }
     }
   }
   const q=world(0,.693,1.17)
   if(phase){gem(iris,q,0x1f1429,2.32);q.s-=1.51;gem(lamp,q,scarlet,1.546);gem(dot,q,white,.794)}
   // Follow the stinger's actual swept tip and leave a violet electrical wake.
   const tail=a=>world(...spineTip(a,d?.wind||0))
   const head=tail(t)
   if(!dead)gem(lamp,head,amethyst,.89+(d?.wind||0)*1.19)
   for(let j=0;j<22;j++){
     const p=tail(t-j*.023),q=tail(t-(j+1)*.023)
     join(beam,j%3?amethyst:ice,p,q,.22*(1-j/22))
   }
   for(const x of d?.cracks||[])if(x.age<1.55){
     const a=x.age,p=world(...pincer(b,x.side))
     for(let i=0;i<77;i++){
       const [b,g,w,s,k]=seeds[i]
       const u=p.x+40*a*(b-.5),y=p.y+(31*g-7)*a-24*a*a,z=-p.s+36*a*w
       add(sparks,i%2?0x672483:0x589ace,u,y,z,.613*(1.-a/1.55),1.671*s,.431,t*6+k,t*i,g)
       if(i%2)ray(streak,c,u,y,z,u+(b-.5)*2,y+g,z+1.281,.134*(1.-a/1.55))
     }
   }
 }

 function jellyFX(t,b,d,phase){
    const haze=phase?amethyst:ice
    for(let i=0;i<26;i++){
      const angle=i*tau/26+.076*sin(t*1.461+i)
      const radius=1.736*(1.+b.lift)
      const q=socket(b,cos(angle)*radius,4.286-b.lift*1.8,sin(angle)*radius)
      gem(dot,q,i%2?ion:haze,.142+.16*sin(t*2.74+i)**2)
      // A longitudinal wave trails each contraction of the bell.
      let p=q
      for(let j=1;j<=17;j++){
        const f=j/17,drift=(1.73+.439*cos(f*PI*2+t*1.367))*(1.-.55*f)
        const a=angle+f*1.827+f*.369*sin(t*2.82-4.46*f)
        const k=(1.-f)*radius+drift*f
        const end=socket(b,k*cos(a)+f*.361*sin(t*1.71+2.55*f),
          4.274-(3.34+.91*sin(11*i))*(1.-.122*cos(t+3*f))*f-b.lift*1.8,k*sin(a))
        join(beam,i%4===0?ion:haze,p,end,.078-.062*f)
        if(j===17||j%7===0)gem(dot,end,i%3?ion:haze,.111*(1.+f))
        p=end
      }
    }
    const q=socket(b,0,5.1-b.lift*1.8,1.809*(1+b.lift))
    const active=d?.shieldDown>0
    gem(iris,q,active?0x88305c:0x2b2768,1.701)
    q.s-=1.093;gem(lamp,q,active?gold:ion,1.175)
    add(ring,active?white:ion,q.x,q.y,-q.s,2.816,2.816,2.816,.151*cos(2.*t),.258*sin(2.*t))
    for(let j=0;j<12;j++){
       const a=t*1.56+j*2.39,F=.617+.28*sin(t*2.18+j)
       const p=socket(b,1.771*cos(a),4.3-b.lift*1.83,.87*sin(a))
       gem(dot,p,ion,F*.361)
    }
 }
 function flameFX(t,b,d,phase){
   const cast=d?.egg||0
   const center=socket(b,...heartSocket(b))
   if(cast>.03){
     // Flakes peel from successive rows as the shell opens.
     for(let i=0;i<87;i++){
        const [k,f,j,q,h]=seeds[i],v=(k+t*(.37+.21*q))%1
        const a=f*42-.49*t-1.34*v
        const R=cast*(7.91+5.61*h+3.46*v+13*(1.-cast))
        const x=b.x+R*cos(a),z=-b.s+R*sin(a)
        const y=b.y+cast*(-8.7+v*(17+12*j))
        const w=cast*(.077+.156*f)*sin(PI*v)
        add(sparks,i%4?0xffad2f:0xff470c,x,y,z,w*.91,w*5,w*.57,a*.136,11*v+q*31,.51*cos(t*1.54+q*24))
        ray(streak,f>.26?gold:scarlet,x,y,z,x+.61*sin(a),y-.9,z-.53*cos(a),w)
     }
   }
   for(let j=0;j<67;j++){
     const [a,b,c,f,k]=seeds[j]
     const u=(a+t*(.385+b*.179))%1
     const x=center.x+43*(c-.5)*(1+u),y=center.y+22*(b-.52)+18*u,z=-center.s+31*u-15
     ray(streak,f>.46?gold:scarlet,x,y,z,x+u*.962,y+.68+1.83*k,z+1.971,(.042+.172*k)*sin(PI*u))
   }
 }
 function pickup(t,r,p){
    const {x,y,s}=p
    for(let i=0;i<3;i++){
       const a=i*.69+t*.711
       add(ring,i===1?white:gold,x,y,-s,7.95,7.95,7.95,.291*sin(a),.387*cos(a))
    }
    const w=t*2.27
    const at=(h,b)=>{
       const u=(h-.5)*9.4,v=b*1.741*sin(h*PI)+h*h*.66
       return {x:x+.49*u+.916*v*cos(w),y:y+.91*u-.42*v*cos(w),s:s+v*sin(w)}
    }
    join(beam,white,at(0,0),at(1,0),.185)
    for(let i=0;i<19;i++){
       const f=.033+i*.045
       for(const side of [-1,1])join(beam,i%3?gold:white,at(f,0),at(f+.137,side),.169)
    }
 }
 function warning(t,r,d,a){
    const {x,y,age,span:duration,slope}=a,f=clamp(age/duration),z=-r.s-47*(1-f)**1.31
    const light=kind[a.kind]===4?ion:scarlet
    const g=smooth(clamp(f*5))
    if(a.kind==='tide'||a.kind==='wake'){
      const R=a.radius
      for(let i=0;i<32;i++){
        const phi=t*1.22+i*tau/32
        const u=x+R*cos(phi),v=y+R*sin(phi)
        add(dot,light,u,v,z,g*.174)
        const q=1.+.281*sin(phi*6+t)
        ray(streak,ice,u,v,z,u+cos(phi)*q,v+sin(phi)*q,z-.64,.093*g)
      }
      for(let k=0;k<5;k++){
        const u=(t*.651+k*.2)%1
        add(ring,k%2?ion:ice,x,y,z-11*u,R*(1-.35*u),R*(1-.35*u),R*(1-u),0,0,u)
      }
    }else if(a.kind==='venom'){
      add(ring,light,x,y,z,a.radius,a.radius,a.radius)
      for(let i=0;i<6;i++){
        const theta=t*2.63+i*PI/3,R=a.radius*(1.-f)
        ray(streak,amethyst,x+cos(theta)*R,y+sin(theta)*R,z,x+.95*R*cos(theta),y+.95*R*sin(theta),z-12,.68*g)
      }
    }else{
      const vertical=a.kind==='claw',angle=a.kind==='slash'?slope:0
      const solo=a.kind==='blaze'||a.kind==='soar'
      for(const side of (solo?[0]:[-1,1])){
        for(let i=0;i<49;i++){
          const off=(i-24)*1.88
          const u=x+(vertical?side*a.radius:off),v=y+(vertical?off:side*a.radius+angle*off)
          if(v<-.23||v>51)continue
          const height=sin(4.1*i+t*7.5)
          ray(streak,light,u,v,z,u+height*.536,v+.31*height,z-1.4-3.1*abs(height),g*.151)
        }
      }
    }
 }


 function scatter(u,b,w){
    const c=w===9?amethyst:w===10?ion:gold
    const x=b.x,y=b.y+(w===9?5:w===10?24:0),z=-b.s
    for(let i=0;i<4;i++){
      const h=clamp((u-.14*i)/1.683)
      if(h<=.01||h>=1.)continue
      const R=5+48*(1-(1.-h)**2)
      add(ring,c,x,y,z-i*2.41,R,R*(i%2?.52:1),R*(1-h),.4*i,.1*i)
    }
    seeds.forEach(([a,m,n,k,l],i)=>{
      const h=u-.571*a,life=h/(1.379+m*1.243)
      if(h<0||life>=1)return
      const rad=(.21+.91*l)*(2.62+41*(1.-exp(-h*.987)))
      const x0=x+cos(75*k)*rad,y0=y+sin(75*k)*rad*.611+(w===9?-h*h*8.4:7.63*h),z0=z+sin(n*4)*rad
      const R=(.342+a*.44)*sin(life*PI)
      if(w!==10)add(sparks,w===11?0xffb436:0x9264db,x0,y0,z0,.67*R,2.7*R,.711*R,h+k,8*h,l*26.)
      add(dot,i%3?c:white,x0,y0,z0,R*.64)
      ray(streak,c,x0,y0,z0,x0-3.71*cos(k*75),y0-2.33*sin(k*75),z0-3.6*n,R*.23)
    })
 }
 return (t,r,d,b)=>{
   const dead=d?.dead||0
   begin(...all)
   planes(t,r,d)
   if(drawStrike){
      const a=d?.attack||d?.ghost
      const wings=a?.shape!=null?[-1,1].map(s=>{
         const q=socket(b,s*(1.69-.61*b.fold),.29+.52*sin(b.stroke),.36)
         return {x:q.x,y:q.y,z:r.s-q.s}
      }):null
      drawStrike(t,r,a,wings)
   }
   egg?.(t,b,d,r.phase)
   gleam(t,d?.target,d?.target?(3.79+2.11*(d?.flash||0)):0,w===9?amethyst:w===10?ion:gold,.68)
   flare(t,null,0,gold)
   if(dead<.966){
     if(w===9)clawFX(t,b,d,r.phase)
     else if(w===10)jellyFX(t,b,d,r.phase)
     else flameFX(t,b,d,r.phase)
   }
   if(dead&&w===11){
     const glow=.208*exp(-7.11*dead)+.676*exp(-29.*(b.descent-1.)*(b.descent-1.))
     flare(t,{x:b.x,y:max(b.y,-1.41),s:b.s-2.6},19+15*min(dead,2),gold,glow)
   }else if(dead){
     scatter(dead,b,w)
     flare(t,{x:b.x,y:b.y+(w===9?4:w===10?27:0),s:b.s-6},40+dead*14,w===9?amethyst:w===10?ion:gold,2.81*exp(-1.759*dead))
   }
   if(d?.chase&&!d.chase.pending)slipstream(t,r,b,d.chase)
   if(d?.pickup)pickup(t,r,d.pickup)
   if(d?.attack&&d.attack.shape==null)warning(t,r,d,d.attack)
   if(d?.trace){
     const q=d.trace,p=d.spots.find(p=>p.key===q.to.key)||
       {...q.to,s:r.s+(q.to.s-q.startS)},h=clamp(q.age/.32)
     const f=1.-smooth(clamp((q.age-.367)/.329))
     for(let i=0;i<3;i++){
       let A={x:r.x,y:r.y+.39,s:r.s+3.1}
       for(let j=1;j<=28;j++){
          const u=h*j/28,off=sin(PI*u)*4.92,a=t*6.7+i*tau/3+u*8.62
          const B={x:r.x+u*(p.x-r.x)+off*cos(a),y:r.y+u*(p.y-r.y)+off*sin(a),s:r.s+3.+u*(p.s-r.s-3.)}
          join(beam,w===10?ion:w===9?amethyst:gold,A,B,(.212+.391*u)*f);A=B
       }
     }
   }
   end(...all)
 }
}
