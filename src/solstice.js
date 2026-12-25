import {clamp,smooth} from './noise.js'
const {sin,cos,PI,abs,exp}=Math,TAU=2*PI
const snow=[.77,2.4,3.1],bolt=[.08,.63,3.93],ion=[.08,1.71,3.57],
  fuse=[3.7,.251,.013],shell=[4.18,1.36,.132],white=[3.81,2.69,1.06],ruby=[3.98,.192,.019],sun=[3.82,1.48,.175]
export function solstice(line,star,burst,arc){
 function chain(A,B,seed,spread,light,alpha,thick=1){
   let prev=A
   for(let j=1;j<=22;j++){
     const h=j/22,d=spread*sin(h*PI),a=j*2.614+seed+sin(j*7+seed*3.6)
     const q=[A[0]+h*(B[0]-A[0])+d*(.41*cos(a)+.56*sin(a*2.62)),
       A[1]+h*(B[1]-A[1])+d*(.56*sin(a)+.43*cos(a*1.37)),A[2]+h*(B[2]-A[2])]
     line(...prev,...q,(.062+.171*h)*thick,(.07+.171*h)*thick,light,alpha)
     line(...prev,...q,(.23+.68*h)*thick,(.26+.68*h)*thick,bolt,.27*alpha)
     if(j%5===2)line(...q,q[0]+1.42*d*sin(a),q[1]-d*1.29*cos(a),q[2]-d,.122*thick,.002,ion,.83*alpha)
     prev=q
   }
 }
 function feather(p,q,w,fade){
   const [x,y,z]=p,[u,v,h]=q
   line(x,y,z,u,v,h,.034*w,.32*w,sun,fade)
   line(u,v,h,u+.21*(u-x),v+.21*(v-y),h+.21*(h-z),.32*w,.013*w,white,fade)
   for(let d of [-1,1])for(let j=1;j<=3;j++){
     const f=j*.232,b=.44*w*d*sin(f*PI)
     line(x+(u-x)*(f+.22),y+(v-y)*(f+.22),z+(h-z)*(f+.22),
       x+(u-x)*f+b,y+(v-y)*f+b*.24,z+(h-z)*f,.16*w,.016, j===2?white:ruby,.86*fade)
   }
 }
 function shot(r,v,dt){
   v.t+=dt
   const id=v.model,t=v.t,duration=id===4?.095:id===5?.167:.207
   const h=clamp(t/duration),power=clamp(1-(t-duration)/.103)
   if(!power)return
   const n=Math.max(id===4?2:6,v.targets.length)
   for(let j=0;j<n;j++){
     const d=j%2?1:-1,k=j>>1
     let hit=v.targets[j%v.targets.length]
     const live=(r.mini||r.dragon||r.duel)?.target
     if(live&&live.key===hit?.key)hit=live
     const X=hit?.x??r.x+d*(5.1+6*k),Y=hit?.y??r.y+(k-1)*3.8+3.2,Z=-(hit?.s??r.s+134)+(v.blocked?8:0)
     const x=r.x+d*(id===4?2.28:id===5?1.616:2.26+.311*k),y=r.y+(id===6?.83-.38*k:.13),z=-r.s-(id===5?3.06:1.04)
     if(Z>z)continue
     if(id===4){
        const A=[x,y,z],B=[X,Y,Z]
        chain(A,B,j*79+Math.floor(t*43)*2.4,1.52+.48*v.power,snow,power*.84,v.power===2?1.7:1.2)
        arc(x,y,z,.141+.31*h,t*6,TAU,1,ion,.028,power,14)
        star(X,Y,Z,1.43+1.05*power,snow,power)
     }else if(id===5){
        const f=clamp(h*1.521-k*.228)
        if(!f)continue
        const bx=.49*d*sin(PI*f)*cos(2*PI*k/3),by=.61*sin(2*PI*k/3)*sin(PI*f)
        const u=x+(X-x)*f+bx,vv=y+(Y-y)*f+by,w=z+(Z-z)*f
        const a=Math.max(0,f-.266),thick=.276+.147*v.power
        line(x,y,z,u,vv,w,.061,.276,fuse,power*.54)
        line(x+(X-x)*a+bx,y+(Y-y)*a+by,z+(Z-z)*a,u,vv,w,.135,thick,shell,power,1)
        if(f<.999){star(x,y,z,.831*(1.-f),shell,power);star(u,vv,w,thick*2.31,white,power)}
     }else{
        const f=clamp(h*1.13-k*.065),angle=1.09-k*1.21
        const at=e=>{
           const rise=sin(PI*e)*(6.05+.71*v.power)
           return [x+(X-x)*e+d*rise*(.981+.37*cos(angle+.72*e)),y+(Y-y)*e+rise*(.73+sin(angle+.71*e)),z+(Z-z)*e]
        }
        let p=at(0)
        for(let l=1;l<=13;l++){
           const q=at(f*l/13)
           line(...p,...q,.038+.007*l,.048+.008*l,k===1?ruby:sun,power*.76)
           p=q
        }
        feather(at(Math.max(.001,f-.148)),p,1+.33*v.power,power)
     }
     if(hit&&!v.hit&&t>=duration*.886)burst(X,Y,Z+1,23,21,id===4?ion:id===5?fuse:sun,false,id===4)
   }
   if(t>=duration*.886)v.hit=true
 }
 function thunder(t,r,to,h,fade){
    const a=clamp(h/.441),size=smooth(a)*6.42
    const x=r.x,y=r.y+.43,z=-r.s-5.67,cycle=Math.floor(h*17)
    let prev=null
    for(let j=0;j<=8;j++){
      const w=j*PI/4+t*.81,u=x+size*cos(w),v=y+size*.783*sin(w),p=[u,v,z]
      if(prev)chain(prev,p,cycle*.5+j,.43,ion,.77*fade)
      if(j<8){
        if(a===1&&j%2===cycle%2)chain(p,to,j+cycle,4.42,ion,fade*1.14,1.446)
        star(...p,1.01,snow,fade)
        arc(...p,.411,w,TAU,1,ion,.082,fade,18)
      }
      prev=p
    }
    if(a===1){
      const [X,Y,Z]=to
      for(let k=0;k<4;k++){
        const q=(k*.25+h*1.56)%1
        arc(X,Y,Z+2,1+q*18,q*3.,TAU,1,k%2?snow:bolt,.24+.67*q,(1-q)*fade,42,.067)
      }
    }
 }
 function battery(t,r,to,h,fade){
    const a=smooth(clamp(h/.603)),x=r.x,y=r.y,z=-r.s-4.2
    for(let j=0;j<10;j++){
      const d=j%2?1:-1,k=j>>1
      const u=x+d*(4.54+k*1.16)*a,v=y+1.03+(k-1)*1.37*a,w=z-1.45*k
      const drop=h-.62-k*.41
      const pulse=exp(-Math.max(0,drop)*4.1)*Number(drop>=0)
      const p=[u,v,w]
      for(let i=0;i<4;i++)arc(...p,.68*a+.21*pulse,i*PI*.5+t,.91,1,shell,.081,a*fade,10)
      arc(...p,.394,0,TAU,1,fuse,.121,a*fade,14)
      line(...p,...to,.031,.227,fuse,a*fade*.344)
      if(!pulse)continue
      star(...p,pulse*2.1,white,fade)
      line(...p,...to,.424,1.38,shell,pulse*fade)
      const F=clamp(drop/.153)
      if(F<1){
        const q=[u+(to[0]-u)*F,v+(to[1]-v)*F,w+(to[2]-w)*F]
        line(...p,...q,.094,1.23,white,pulse*fade)
        star(...q,2.71,shell,fade)
      }
      arc(...to,1+24*(1-pulse),j*3,TAU,.87,fuse,.895,pulse*fade,32,.029)
    }
 }
 // An orrery opens into a constellation of feathers, which collapse onto
 // the target in nine beats. A hollow centre keeps the selected weak point visible.
 function ascension(t,r,to,h,fade){
   const charge=smooth(clamp(h/.56)),travel=smooth(clamp((h-1.823)/.53))
   const start=[r.x,r.y+2.83,-r.s-14.6],C=start.map((p,k)=>p+(to[k]-p)*travel)
   const [x,y,z]=C
   const R=(1.1+4.27*charge)*(1+1.69*travel)
   for(let k=0;k<3;k++){
     const angle=t*(k%2?1.528:-.71)
     const rr=R*(.915+.093*k)
     for(let j=0;j<12;j++){
       const a=angle+j*PI/6
       arc(x,y,z,rr,a,k===1?.494:.332,1,k===1?white:sun,.096+.21*travel,fade*(k===1?.88:.62),8)
       if(k===1){
         const L=.87+.19*(j%3===0)
         line(x+rr*cos(a)*.941,y+rr*sin(a)*.941,z,x+rr*cos(a)*L,y+rr*sin(a)*L,z,.066,.027,sun,fade)
       }
     }
   }
   const spread=R*charge
   for(const d of [-1,1]){
     for(let k=0;k<9;k++){
        const e=k/8,a=e*1.422-.693+.12*sin(4.1*t+e)
        const launch=clamp((h-.497-k*.215)/.314)
        const point=(f)=>{
           const bend=sin(f*PI),offset=sin(a)*1.11+f*f*.65
           return [x+d*(cos(a)*.89+f*(1.23-.282*e)+bend*.11)*spread,
             y+(offset-.35*f-.24*bend)*spread,z+spread*(.16-.68*f)]
        }
        const from=point(0),tip=point(1)
        if(launch<.999){
          feather(from,tip,.94*charge*(1+travel),fade*(1-launch*.96))
          let p=from
          for(let i=1;i<=9;i++){
            const q=point(i/9)
            line(...p,...q,.063,.086,k%3===0?white:sun,fade*(1-launch))
            p=q
          }
        }
        if(launch>0&&launch<1){
           let last=tip
           for(let i=1;i<=18;i++){
             const f=i/18*launch,b=sin(PI*f)
             const p=tip.map((u,j)=>u+(to[j]-u)*f+(j===0?d*5.21:j===1?4.75:0)*b)
             line(...last,...p,.08,.23,i<12?ruby:sun,fade*(.35+.65*i/18))
             last=p
           }
           star(...last,1.731,white,fade)
        }
     }
   }
   if(h>1.96){
     const a=clamp((h-1.96)/.42)
     star(...to,26*a,white,fade*.87)
     for(let k=0;k<5;k++)arc(...to,Math.max(.02,a-.072*k)*27,1.3*k,TAU,1,k%2?sun: ruby,.31+.46*a,fade,64,.023)
   }
 }
 function update(t,r,to){
   const h=2.55-r.nova,f=smooth(clamp(r.nova*4.9))
   if(r.ship===4)thunder(t,r,to,h,f)
   if(r.ship===5)battery(t,r,to,h,f)
   if(r.ship===6)ascension(t,r,to,h,f)
 }
 return {shot,update}
}

