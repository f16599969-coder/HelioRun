// L-57 & N-00. All fragments use the shared world-space ribbon batch, so
// arcs are occluded by the hulls, the enemy and the ocean just like shots.
import {clamp,mix,smooth} from './noise.js'
import {novaTime,sequences} from './weapons.js'

const {PI,cos,sin,min,max}=Math,tau=PI*2
const violet=[1.08,.135,3.36],orchid=[2.28,.286,2.84],pearl=[2.46,1.53,3.68]
const jade=[.016,2.74,1.88],lagoon=[.028,1.32,1.87],mint=[.951,3.72,2.87]
const signs=[-1,1]
const ease=q=>smooth(clamp(q))

// Keep tracking moving weak points while the bolt is airborne, including
// secondary locks in the convoy. A lost lock finishes at its last position.
function follow(r,sample){
 if(sample?.key==null)return sample
 const focus=(r.duel||r.dragon||r.mini||r.relay)?.target
 if(focus?.key===sample.key)return focus
 return r.relay?.spots?.find(p=>p.key===sample.key)||sample
}

export function swarmArtillery(line,star,burst,arc){
 // Two independently hinged pairs of wings catch the light at the crest of
 // each beat. The centre remains a small, hot speck even when seen edge on.
 function firefly(x,y,z,w,phase,lift,k){
    const flap=sin(phase),roll=cos(phase*.36)*.28+lift
    for(const s of signs){
       for(let j=0;j<2;j++){
          const length=w*(j?.63:1)*(.899+.101*flap)
          const h=(j?-.35:.37)+.36*flap+s*roll
          const u=x+s*length,v=y+h*length,d=z+length*(j?.85:-.19)
          const a=x+s*length*.39,b=y+(h*.51+(j?-.163:.147))*length,c=z+w*(j?.6:.157)
          line(x,y,z,u,v,d,.213*w,.043*w,j?orchid:pearl,.89*k)
          line(x,y,z,a,b,c,.073*w,.297*w,violet,k)
          line(a,b,c,u,v,d,.241*w,.019*w,orchid,k)
       }
    }
    line(x,y-.26*w,z+.82*w,x,y+.11*w,z-.62*w,.061*w,.179*w,pearl,1.21*k,1)
    star(x,y,z,.417*w,pearl,k)
 }
 function seekers(r,v){
    for(let i=0;i<3;i++){
       const side=i===2?0:i===0?-1:1
       const duration=.151+.021*i,age=(v.t-i*.009)/duration
       if(age<0||age>1.64)continue
       const p=v.targets.length?follow(r,v.targets[i%v.targets.length]):null
       const a=r.x+side*.891,b=r.y+(side?.29:.21),c=-r.s-3.355
       const x=p?.x??v.x+side*7,y=p?.y??v.y+(!side?5.3:.8),z=p?-p.s+(v.blocked?7:1.67):-v.s-156
       if(z>=c)continue
       const wave=sin(v.s*.091+i*2.39996),scale=clamp((c-z)*.013,.36,1.21)
       const power=v.power===2?1.32:1,fade=1-ease((age-1)*1.58)
       if(age<.48)star(a,b,c,.77,orchid,1-age*2)
       const end=clamp(age),start=max(0,age-.66)
       let u,h,d,lastWidth
       for(let j=0;j<=16;j++){
          const q=j/16,l=mix(start,end,q),k=sin(l*PI)*scale
          const xx=mix(a,x,l)+k*(side*(6.8+wave*2.7)+1.71*sin(wave+5.1*l))
          const yy=mix(b,y,l)+k*((side?2.9:7.58)+wave*1.34+side*1.64*cos(l*6.92))
          const zz=mix(c,z,l),w=(.11+.51*q)*power*scale
          if(j){
             line(u,h,d,xx,yy,zz,lastWidth,w,violet,fade*q*.932*power)
             line(u,h,d,xx,yy,zz,lastWidth*.375,w*.375,orchid,fade*q*.913)
             if(j%3===1)star(xx+k*sin(i+j)*.751,yy+k*cos(j)*.71,zz,.419*scale,pearl,fade*q)
          }
          u=xx;h=yy;d=zz;lastWidth=w
       }
       if(age<1)firefly(u,h,d,(.34+end*1.13)*power*scale,v.t*44+i*1.72,side*.226,1)
       if(p&&age>=1){
          if(!(v.impacted&(1<<i))){v.impacted|=1<<i;burst(x,y,z,12,22,orchid,false,true)}
          const size=scale*(age-1)*6
          star(x,y,z,3.26*scale,pearl,fade*fade)
          arc(x,y,z,size,i*2,.93*PI,.826,orchid,.251,fade,12)
       }
    }
 }
 function rails(r,v){
    if(v.t>.348)return
    const charge=v.power===2?1.391:1
    const p=follow(r,v.targets[0])
    const x=p?.x??v.x,y=p?.y??v.y+.51,z=p?-p.s+(v.blocked?7:1.68):-v.s-153
    const b=r.y+.371,c=-r.s-3.32
    if(z>=c)return
    const age=v.t/.117,head=1-(1-clamp(age))**1.63
    const fade=1-ease((v.t-.084)/.264),scale=clamp((c-z)*.013,.45,1.1)
    for(const s of signs){
       const a=r.x+s*1.692
       if(v.t<.14){
          star(a,b,c,1.28,mint,fade)
          arc(a,b,c,.17+v.t*4.61,0,tau,1,jade,.112,1-v.t/.14,21)
       }
       let X=a,Y=b,Z=c
       for(let j=1;j<=22;j++){
          const q=j/22,l=head*q,h=s*scale*sin(PI*l)
          const u=mix(a,x,l)+h*1.06,w=mix(b,y,l),d=mix(c,z,l)
          const th=(.237+l*.9)*charge,energy=fade*(.89+.22*sin(l*57-age*8.95))
          line(X,Y,Z,u,w,d,th,th*1.05,lagoon,energy*.72)
          line(X,Y,Z,u,w,d,th*.358,th*.375,mint,energy*1.23)
          if(j%5!==0){
             const offs=s*.31+h*.83
             line(X+offs,Y,Z,u+offs,w,d,th*.248,th*.173,jade,fade*.84)
          }
          X=u;Y=w;Z=d
       }
       if(age<1)star(X,Y,Z,2.7*scale*charge,mint,fade)
       for(let j=0;j<5;j++){
          const q=j*.141+.069
          if(q>head)continue
          const u=mix(a,x,q)+s*scale*sin(PI*q)*1.06,w=mix(b,y,q),d=mix(c,z,q)
          const h=1-clamp((head-q)*1.03)
          const angle=age*3.83+j*1.42
          for(let n of signs)arc(u,w,d,(.321+q*1.66)*(.7+.6*age),angle+n*PI*.5,PI*.722,.83,jade,.272,(.36+h)*fade,10)
       }
    }
    if(p&&age>=1){
       if(!v.hit){v.hit=true;burst(x,y,z,32,38,jade,false,true)}
       star(x,y,z,5.24*scale,mint,fade*fade)
       arc(x,y,z,(1-fade)*7*scale,0,tau,.594,jade,.44,fade,41)
    }
 }
 function shot(r,v,dt){
    v.t+=dt
    if(v.model===7){
       if(v.t>.339)return
       seekers(r,v)
    }else rails(r,v)
 }

 // Each winged beacon climbs from a shoulder, hangs for a moment then dives.
 // The endpoint, including a lock on a moving target, meets a damage beat.
 function rain(r,t,[x,y,z],beats){
    const range=clamp((-r.s-z)/101,.387,1.27)
    for(let i=0;i<beats.length;i++){
       const delta=t-beats[i]
       if(delta>.212||delta<-.937)continue
       const s=i%2?1:-1,j=(i>>1),slot=(j*5)%9
       const emergence=max(0,beats[i]-.934)
       const rise=ease((t-emergence)/min(.265,beats[i]-.237))
       if(!rise)continue
       const a=t*4.33+i*2.39996
       const h=rise*range,side=(slot/8)
       const homeX=r.x+s*(1.39+h*(5.54+side*11.2+cos(a)))
       const homeY=r.y+.441+h*(8.4+sin(a)*.96+3.44*cos(side*2.39))
       const homeZ=-r.s-3.49-h*(15.53+side*7.92+cos(a)*1.62)
       const w=range*(1.09+.16*sin(a+2.3))
       if(delta<-.257){
          firefly(homeX,homeY,homeZ,w*rise,t*27+i,.32*s,.82*rise)
          for(let k=1;k<=5;k++){
             const n=k*.225
             const X=homeX-s*n*h,Y=homeY-n*h*3,Z=homeZ+n*h*3
             star(X+sin(a+k)*.387,Y,Z,.253*w,orchid,rise*(1-n*.71))
          }
          continue
       }
       const q=clamp(1+delta/.257),fade=1-ease(delta/.212)
       let X,Y,Z,W
       for(let k=0;k<=23;k++){
          const u=k/23,l=mix(clamp(1+(delta-.185)/.257),q,u),f=sin(PI*l)*range
          const U=mix(homeX,x,l)+f*s*(6.5+cos(i*5.3)*3.2)
          const H=mix(homeY,y,l)+f*(13+sin(i*2.39)*6.94)
          const D=mix(homeZ,z,l)-f*6
          const A=range*(.23+u*1.114)
          if(k){
             line(X,Y,Z,U,H,D,W,A,violet,fade*(.165+u*.892))
             line(X,Y,Z,U,H,D,W*.327,A*.327,orchid,fade*u*1.32)
             if(k%3){
                const offset=f*(1-u*.716)
                line(X+offset*cos(i+k),Y+offset*sin(i-k),Z,U,H,D,.052,A*.221,pearl,fade*u*.73,1)
             }
          }
          X=U;Y=H;Z=D;W=A
       }
       if(delta<0){
          firefly(X,Y,Z,w*(1+1.74*q),a*2.12,s*(.32-.87*q),1.2)
          star(X,Y,Z,range*(1.32+q*2.86),pearl,1.24)
       }else{
          const size=range*(.994+delta*47)
          for(const d of signs)arc(x,y,z+1,size,i*1.73+d*PI*.5,2.114,.898,violet,.43,fade*.75,14)
       }
    }
    // Residual motes spiral upwards from the wingtips. Avoid a persistent
    // bright trail crossing the centre of the sight.
    const strength=ease(t*4.8)*ease(r.nova*3.6)
    for(const s of signs){
       // The two lobes of each photon sail follow the same broad sweep as
       // the articulated fore- and hindwings, with a travelling glint.
       for(let i=0;i<2;i++){
          const phase=t*7.4+i*1.6,breath=.76+.22*sin(phase)
          for(let side of signs){
             let X,Y,Z,W
             for(let k=0;k<=31;k++){
                const q=k/31,h=sin(PI*q),pulse=(.5+.5*cos(phase*2.3-q*5.74))**6
                const U=r.x+s*(2.5+strength*q*(i?7.08:9.49)+.264*h*side)
                const H=r.y+1.06+strength*(q*(i?.34:5.46)+h*(side*(i?.818:1.17)+breath-.646)+q*q*sin(phase)*.91)
                const D=-r.s-(i?-.22:.81)-strength*(q*(i?2.06:6.15)+side*h*1.64)
                const A=.013+(.115+.112*pulse)*h
                if(k){
                   line(X,Y,Z,U,H,D,W,A,side>0?violet:orchid,strength*(.36+.8*pulse))
                   if(k%3===1)star(U,H,D,.16+.246*pulse,pearl,strength*(.08+.92*pulse))
                }
                X=U;Y=H;Z=D;W=A
             }
          }
       }
       for(let j=0;j<52;j++){
          const u=(t*1.36+j*.618033989)%1,k=sin(PI*u)
          const a=j*6.84+t*8.39
          const X=r.x+s*(3.91+u*12+k*(.9+cos(a)))
          const Y=r.y+u*9.43+k*(sin(a)+.96)
          const Z=-r.s-u*24.7-k*.88
          const w=.118+.236*u
          line(X,Y,Z,X+s*w,Y+w*(.31+cos(j)),Z-w*1.41,w*.36,w*.79,j%3?orchid:pearl,k*strength,1)
       }
    }
 }

 // Draw on an inclined orbital plane, never as a screen-space overlay.
 // Separate inbound streams and shock fronts share an unobstructed centre.
 function well(r,t,[x,y,z],beats){
    const range=clamp((-r.s-z)/102,.332,1.42)
    const strength=ease(t/.21)*ease(r.nova/.321)
    const tilt=sin(t*3.36)*.291
    const ct=cos(tilt),st=sin(tilt)
    function orbit(radius,angle,span,thick,energy,color,ratio,fall,steps){
       let X,Y,Z,W
       for(let j=0;j<=steps;j++){
          const q=j/steps,a=angle+span*q,R=radius*(1-fall*q)
          const u=R*cos(a),v=R*sin(a)
          const U=x+u*ct-v*ratio*st,H=y+u*st+v*ratio*ct,D=z+v*(1-ratio*ratio)**.5
          const A=range*thick*(.392+.61*sin(PI*q))
          if(j)line(X,Y,Z,U,H,D,W,A,color,energy*(.46+.57*sin(PI*q)))
          X=U;Y=H;Z=D;W=A
       }
    }
    for(let i=0;i<beats.length;i++){
       const end=beats[i],start=i?beats[i-1]:0
       const dt=t-end
       if(t<start||dt>.35)continue
       const last=i===beats.length-1
       const gain=range*(last?1.22:.88+i*.086)
       if(dt<=0){
          const u=clamp((t-start)/(end-start)),q=u**1.9
          const energy=ease(u*5.43)*(.631+.371*u)
          const size=gain*(2.89+(1-q)*23.72)
          const angle=t*3.56+q*2.69
          for(let j=0;j<6;j++){
             const a=angle+j*tau/6,k=j%2?1:-1
             orbit(size,a,.831,.359+.431*q,energy,jade,.742,0,12)
             orbit(size*1.093,a,.75,.316,energy*.813,lagoon,.742,0,9)
             orbit(size*1.43,a,-1.734,.731,energy*.762,j%2?jade:lagoon,.792,.32,18)
             for(let h=0;h<5;h++){
                const f=a+h*.154
                const X=ct*cos(f)-st*.742*sin(f),Y=st*cos(f)+ct*.742*sin(f),Z=.67*sin(f)
                const r0=size*1.018,r1=size*(h===0?1.132:1.06)
                line(x+X*r0,y+Y*r0,z+Z*r0,x+X*r1,y+Y*r1,z+Z*r1,.097*range,.251*range,mint,energy)
             }
             // Flecks torn off the outer ring stream inwards before release.
             for(let h=0;h<7;h++){
                const u=(.163*h+.13*j+t*1.96)%1
                const A=a+h*1.7+k*u*1.94,R=size*(1.28-.99*u)
                const U=x+R*cos(A),H=y+.776*R*sin(A),D=z+.489*R*sin(A)
                line(U,H,D,U-(U-x)*.085,H-(H-y)*.085,D+.274,.049*range,.362*range,jade,energy*2.1*sin(PI*u),1)
             }
          }
          // The twin coils on the bow feed opposite edges of the field.
          for(const s of signs){
             let X=r.x+s*1.692,Y=r.y+.351,Z=-r.s-3.44
             for(let j=1;j<=35;j++){
                const h=j/35,k=sin(PI*h),a=h*5.71+t*6.85
                const U=mix(r.x+s*1.692,x+s*size*.97,h)+s*k*(5.5+1.61*cos(a))*range
                const H=mix(r.y+.351,y+size*st*s,h)+k*(2.16+sin(a)*2.58)*range
                const D=mix(-r.s-3.44,z,h)
                const p=(j*.061-t*4)%1
                const w=range*(.216+.41*h)
                line(X,Y,Z,U,H,D,w,w,j%3?jade:mint,energy*(.37+.63*cos(p*tau)**6))
                X=U;Y=H;Z=D
             }
          }
       }else{
          const q=dt/.35,fade=(1-q)**2
          const size=gain*(1.94+41.62*q**.78)
          arc(x,y,z+2,size,0,tau,.793,jade,range*(last?1.092:.84),fade,64)
          for(let j=0;j<4;j++)orbit(size*1.205,j*PI*.5-1.66*q,1.29,.561,fade,mint,.423,0,16)
          star(x,y,z+2,gain*(last?12.1:7.73),mint,fade**3)
       }
    }
    for(let i=0;i<3;i++){
       const a=-t*4.77+i*tau/3
       orbit(range*18.6,a,1.942,.786,strength*.791,lagoon,.224,.491,24)
       orbit(range*18.6,a+.129,1.514,.297,strength*.666,mint,.264,.441,21)
    }
 }
 function update(t,r,to){
    if(to[2]>=-r.s-3.5)return
    const cast=r.ship===7?rain:well
    cast(r,novaTime-r.nova,to,sequences[r.ship])
 }
 return {shot,update}
}
