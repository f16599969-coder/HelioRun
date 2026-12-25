import {gravityArms} from './gravity-arms.js'
import {imperial} from './taiyi-arms.js'
import {swarmArtillery} from './chrysalis-arms.js'
import {solstice} from './solstice.js'
import {clamp,smooth} from './noise.js'
const {PI,cos,sin,pow,exp}=Math,tau=PI*2
const fire=[3.6,.171,.014],gold=[3.25,.941,.113],sun=[3.72,2.14,.65],jade=[.033,2.63,1.21],mint=[.471,2.63,1.83],pearl=[1.53,2.63,2.01]
export function artillery(line,star,burst,arc,project){
 const gravity=gravityArms(line,star,burst,arc,project)
 const starfall=imperial(line,star,burst,arc)
 const twin=swarmArtillery(line,star,burst,arc)
 const fleet=solstice(line,star,burst,arc)
 function shot(r,v,dt){
    if(v.model===10){gravity.shot(r,v,dt);return}
    if(v.model===9){starfall.shot(r,v,dt);return}
    if(v.model>=7){twin.shot(r,v,dt);return}
    if(v.model>=4){fleet.shot(r,v,dt);return}
    v.t+=dt
    const heavy=v.model===2
    const t=v.t,duration=heavy?.167:.225
    const age=clamp(t/duration),shade=clamp((duration+.126-t)*7.94)
    if(!shade)return
    const c=heavy?fire:jade,white=heavy?sun:pearl
    const n=heavy?2:Math.max(v.targets.length,3)
    for(let i=0;i<n;i++){
      const s=i%2?-1:1
      const sample=v.targets.length?v.targets[i%v.targets.length]:null
      const hit=sample?.key&&(r.duel||r.dragon||r.mini||r.relay)?.target?.key===sample.key?(r.duel||r.dragon||r.mini||r.relay).target:sample
      const x=hit?.x??v.x+(i<2?s*6:0),y=hit?.y??v.y+(!heavy&&i===2?5:0),z=-(hit?.s??v.s+159)+(v.blocked?7:0)
      const u=r.x+s*(heavy?2.36:1.54),w=-r.s-(heavy?1.83:1.05)
      const a=r.y+.21
      if(z>=w)continue
      if(heavy){
        if(t<.116){
          star(u,a,w,1.414,white,1-t/.116)
          arc(u,a,w,.244+4.1*t,0,tau,.93,gold,.096,1-t/.116,20)
        }
        const k=1-(1-age)**1.33
        const X=u+(x-u)*k,Y=a+(y-a)*k,Z=w+(z-w)*k
        const thick=v.power===2?.83:.67
        line(u,a,w,X,Y,Z,thick*.32,thick*1.8,fire,shade*.62)
        line(X+(u-X)*.28,Y+(a-Y)*.28,Z+(w-Z)*.28,X,Y,Z,thick*.71,thick*2.27,white,shade*.97,1)
        if(age<.998){
           star(X,Y,Z,thick*2.1,white,1.18)
           arc(X,Y,Z,thick*1.54,k*8,tau,1,fire,.47,shade,19)
        }
        for(let j=0;j<12;j++){
           const b=(k*j/12),f=b*.84,angle=j*2.4+s*t*51
           const q=u+(X-u)*b+1.32*k*cos(angle),p=a+(Y-a)*b+1.32*k*sin(angle)
           line(q,p,w+(Z-w)*b,q-.054*cos(angle),p-.054*sin(angle),w+(Z-w)*f,.109,.03,j%2?gold:fire,shade,1)
        }
      }else{
        // Three seekers depart at different azimuths, then turn onto the target.
        const phase=i*2.094+r.shots*.61
        const off=(v.power===2?9.8:7.3)
        let prev
        for(let j=0;j<=18;j++){
          const f=j/18,b=clamp(age*(1.29-i*.099)-.47*(1-f))
          const k=sin(PI*b)*off
          const next=[u+b*(x-u)+k*cos(phase+1.63*b),a+b*(y-a)+k*(.77+.86*sin(phase+1.63*b)),w+b*(z-w)]
          if(prev)line(...prev,...next,.076+f*.31,.068+f*.29,f>.82?white:c,shade*(.14+f))
          if(j===18)star(...next,1.04,white,shade)
          prev=next
        }
      }
      if(!v.hit&&t>=duration*.86&&hit){
         burst(x,y,z+2,heavy?56:17,heavy?31:21,heavy?gold:mint,false,!heavy)
      }
      if(t>duration*.93&&hit){
         const rad=(heavy?1.83:1.17)+(t-duration*.93)*(heavy?36:23)
         arc(x,y,z+2,rad,i*1.26,tau,.92,c,heavy?.45:.21,shade,26)
      }
    }
    if(t>=duration*.86)v.hit=true
 }
 function dragon(t,r,to){
    const age=2.55-r.nova,fade=smooth(clamp(r.nova*3.9)),charge=smooth(clamp(age/.48))
    const x=r.x,y=r.y+.43,z=-r.s-2.23
    const [X,Y,Z]=to
    const R=1.13+charge*1.51
    for(let j=0;j<6;j++){
       const a=t*3.5+tau*j/6
       const c=cos(a),s=sin(a)
       const u=x+c*R,v=y+s*R
       line(u,v,z,x+c*(R+.57),y+s*(R+.57),z-.49,.092,.019,gold,fade)
       arc(x,y,z-.25,R,a+.087,.86,1,j%2?fire:gold,.13,charge*fade,15)
       line(u,v,z,x+.07*c,y+.07*s,z-4.71,.038,.4,fire,(.32+charge*.45)*fade)
       if(j%2===0)star(u,v,z,.42,sun,fade)
    }
    if(age<.425)return
    const fuel=smooth(clamp((age-.425)*9.6)),heat=fade*fuel
    // A pair of glowing helices with protruding dorsal scales forms the two dragons.
    const center=(f,theta,scale=1)=>{
       const rad=(1.08+5.41*f+.75*sin(f*8.1))*(.42+.58*sin(f*PI))*scale
       return [x+(X-x)*f+cos(theta)*rad,y+(Y-y)*f+sin(theta)*rad,z+(Z-z)*f]
    }
    for(let s=0;s<2;s++){
       let prev
       for(let j=0;j<=95;j++){
          const f=j*fuel/95
          const a=PI*s+f*11.171-age*10.6
          const next=center(f,a)
          const w=.23+f*.81
          if(prev)line(...prev,...next,w*1.14,w*1.03,s?gold:fire,heat*.96)
          if(j%2===0){
             const end=center(f-.019,a-.27,1.32)
             line(...next,...end,w*.69,.02,j%4?fire:sun,heat)
             line(...next,...center(f-.049,a-.52,.71),w*.32,.031,fire,heat*.79)
          }
          prev=next
       }
    }
    const hit=center(fuel,0,0)
    line(x,y,z,...hit,.64,3.05,fire,.93*heat)
    line(x,y,z,...hit,.176,1.15,sun,.84*heat)
    for(let i=0;i<138;i++){
       const f=(age*1.31+i*.618)%1,a=i*2.4+t
       const k=1.71+sin(i*7.22)
       line(...center(f,a,k),...center(f+.051,a+.062,k),.013,.216,fire,heat*(.61+.3*sin(i)),1)
    }
    if(heat>.05){
       for(let j=0;j<3;j++)arc(X,Y,Z,2.86+(age*17+j*3.46)%10.38,t*2+j,.87*tau,.95,fire,.36,heat*.73,34)
       star(X,Y,Z+2,8.2,sun,heat)
    }
 }
 function swords(t,r,to){
    const age=2.55-r.nova,fade=smooth(clamp(r.nova*4.5))
    const x=r.x,y=r.y,z=-r.s-4.51,[X,Y,Z]=to
    const call=smooth(clamp(age/.44))
    for(let k=0;k<3;k++){
       const R=call*(3.26+k*1.86)
       for(let j=0;j<12;j++){
          const a=t*.52*(k===1?-1:1)+tau*j/12
          arc(x,y+1,z-.87*k,R,a,.462,.96,j%3?jade:pearl,.041,fade*.66,11)
          if(k===1)line(x+cos(a)*R,y+1+sin(a)*R,z-.87*k,x+cos(a)*(R+.21),y+1+sin(a)*(R+.21),z-.87*k,.073,.027,mint,fade)
       }
    }
    for(let i=0;i<36;i++){
      const j=i%12
      const a=(-.27+j*3.68/11)+(i<12?-.12:i<24?0:.12)+.15*sin(.86*t)
      const cohort=Math.floor(i/12)
      const rise=smooth(clamp((age-j*.013)/.31))
      const release=.34+((i*7)%11)*.17
      const f=clamp((age-release)/.299)
      const power=fade*rise*(1.-f*.33)
      const path=q=>{
        const R=(4.8+cohort*2.87)*rise*(1-q)+sin(PI*q)*(11.5-cohort*2)
        const angle=a+q*(cohort===1?-.66:.61)
        return [x+cos(angle)*R+(X-x)*q,y+.82+(Y-y-.82)*q+sin(angle)*R*.64,z-cohort*4.01*(1-q)+(Z-z)*q]
      }
      if(f>=1||!power)continue
      const A=path(f),B=path(f+.085)
      if(f>0){
        let v=A
        for(let k=1;k<10;k++){
          let w=path(Math.max(0,f-.037*k))
          line(...v,...w,.32,.26,jade,(1.-k/10)*power,.1);v=w
        }
      }
      const vec=(h,q)=>A.map((v,k)=>v+(B[k]-v)*q+(k===2?0:k===0?-sin(a):cos(a))*h)
      line(...vec(0,-.19),...B,.187,.039,pearl,power)
      for(const s of [-1,1]){
        line(...vec(s*.21,.02),...B,.179,.027,jade,power)
        line(...vec(s*.42,-.006),...vec(0,.079),.107,.196,mint,power)
      }
      star(...A,.44,pearl,power)
    }
    if(age>.64){
       const rad=((age-.64)*26)%8
       arc(X,Y,Z+2,rad+1,t,6.28,.91,jade,.27,fade*.91,26)
       star(X,Y,Z+2,6,pearl,fade)
    }
 }
 function update(t,r,target){
   const q=(r.duel||r.dragon||r.mini||r.relay)?.target||target
   const to=q?[q.x,q.y,-q.s+2]:[r.x,r.y+4,-r.s-109]
   if(r.rift)gravity.cage(r,to)
   if(r.nova&&r.ship===10)gravity.update(t,r,to)
   else if(r.nova&&r.ship===9)starfall.update(t,r,to)
   else if(r.nova&&r.ship>=7)twin.update(t,r,to)
   else if(r.nova&&r.ship>=4)fleet.update(t,r,to)
   if(r.nova&&r.ship===2)dragon(t,r,to)
   if(r.nova&&r.ship===3)swords(t,r,to)
   if((r.duel||r.dragon||r.mini||r.relay)?.reflected&&q){
      const f=(r.duel||r.dragon||r.mini||r.relay).reflected/.49
      line(r.x,r.y,-r.s-2,...to,.94,2.71,pearl,f)
      star(...to,11,jade,f);arc(...to,(1-f)*16,0,tau,1,mint,.41,f,34)
   }
 }
 return {update,shot}
}
