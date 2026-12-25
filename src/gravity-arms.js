// The two lens reactors project conjugate curves. They meet at the pinned
// joint, even when the encounter has advanced tens of metres since firing.
import {corePos} from './course.js'
import {clamp,smooth} from './noise.js'
import {novaTime,sequences} from './weapons.js'
import {riftField,collapseTime} from './rift.js'
const {sin,cos,PI,exp}=Math,T=2*PI
const amber=[2.99,.696,.073],gold=[3.32,1.768,.29],pearl=[3.78,2.863,1.43]
const source=(r,s)=>r.wells?.[s>0?1:0]||{x:r.x+s*1.63,y:r.y,z:-r.s}
const ease=x=>smooth(clamp(x))
export function gravityArms(line,star,burst,arc,project){
 function draw(path,a,b,count,ink,w,p,tail=.11){
   let head=path(a)
   for(let i=1;i<=count;i++){
     const f=i/count,m=tail+(1-tail)*f,pt=path(a+(b-a)*f)
     line(...head,...pt,w*(m-(1-tail)/count),w*m,ink,p*m)
     head=pt
   }
   return head
 }
 function shot(r,v,dt){
   v.t+=dt
   const t=v.t,f=clamp(t/.193),life=1-ease((t-.19)/.134)
   if(!life)return
   const d=r.duel||r.dragon||r.mini||r.relay
   for(let s=-1;s<=1;s+=2){
     const u=v.targets?.[s===1?1:0]||v.targets?.[0],p=u?.id===-1&&r.world===4&&r.core?corePos(r.s,r):(u?.key!=null?d?.spots?.find(q=>q.key===u.key):null)||u
     const x=p?.x??r.x+4*s,y=p?.y??r.y+2,z=-(p?.s??r.s+157)+(v.blocked?6.9:1)
     const start=source(r,s)
     const heavy=v.power>1||r.rift
     const power=life*(heavy?1.06:.897)
     const range=Math.max(0,start.z-z),radius=clamp(range/86,.4,1.39)
     if(z>start.z-.1)continue
     function beam(h){
       const a=5.36*h-1.28+.52*cos(r.seconds*3.16)+t*2.4,j=sin(h*PI)*radius
       return [start.x+(x-start.x)*h+s*4.56*j*cos(a),
          start.y+(y-start.y)*h+s*2.21*j*sin(a),start.z+(z-start.z)*h]
     }
     const end=ease((t-.185)/.132),k=clamp(f-.828+.821*end)
     const head=beam(f),w=(heavy?1.21:1)*(.35+.81*f)
     // The black cut has an emissive double edge. Thin illuminated threads
     // orbit the cut, merge at its tip and disperse on the actual socket.
     project?.(beam,k,f,power,heavy?1.143:1,s*t*47+(r.shots||0)%5)
     const halo=q=>{
       const a=q*13.66+s*47.3*t,pt=beam(q)
       const rad=.0138*(q*range+7)*sin((q-k)/(f-k||1)*PI)
       pt[0]+=rad*cos(a);pt[1]+=rad*sin(a)
       return pt
     }
     draw(halo,k,f,32,s===1?gold:amber,w*.213,power*.82,.25)
     const size=(.37+1.171*f)*radius
     if(f<1){
        const [X,Y,Z]=head
        const a=s*(t*27+1.14)
        arc(X,Y,Z,size*.85,a,4.93,.68,gold,.44*w,power,24)
        arc(X,Y,Z,size*.63,-a,3.86,.81,pearl,.27*w,power,18)
        star(X+size*.68*cos(a),Y+size*.46*sin(a),Z,size*1.16,pearl,power*.85)
        const wave=ease(f*2)
        if(wave<1)arc(start.x,start.y,start.z-.41,.41+1.14*wave,s*wave*4,4.35,.86,gold,.142,(1-wave)*power,27)
     }else if(p){
        const g=clamp((t-.193)/.13),M=radius*(.63+6.12*g)
        if(!v.hit)burst(x,y,z+1.6,56,29,gold,false,'auric')
        v.hit=true
        arc(x,y,z+1,M,.11+s*2+g*3.3,2.61,.87,s===1?pearl:amber,.386,life,23)
        star(x,y,z+2,M*1.21,pearl,power*(1-g))
     }
   }
 }
 function update(t,r,to){
    const a=novaTime-r.nova,end=sequences[10][9],k=ease(a/.436),c=ease((a-1.634)/.47),v=clamp((a-end)/.443)
    const [x,y,z]=to,D=clamp((-r.s-z)/96,.41,1.55),R=(12+17*k)*(1-.938*c)+64*v**.74
    const fade=k*ease(r.nova/.39),clear=r.mini?.attack||r.dragon?.attack||r.duel?.attack
    const intensity=fade*(clear?.68:1)
    for(const s of [-1,1]){
       const M=s===1?gold:amber,start=source(r,s)
       // A twisted infinity knot with depth separation at both crossings.
       function loop(q,u=0){
          const h=q*T,dx=sin(h),dy=.48*sin(2*h)
          const b=.48*sin(a*2.19)+u,radius=D*R
          return [x+radius*(dx*cos(b)-dy*sin(b)),y+radius*(dx*sin(b)+dy*cos(b)),z+radius*(.46*cos(h)+.08)]
       }
       const l=a*.664*s
       draw(loop,l-.58,l,79,M,.92*D,intensity,.18)
       draw(q=>loop(q,.09*s),l-.48,l,74,pearl,.19*D,.69*intensity)
       star(...loop(l),3.2*D,pearl,intensity)
       function path(h){
         const theta=s*1.49+5.5*h-a*3.2
         const radius=sin(PI*h)**1.2*(8.7+2*sin(a*7.16))*D*(1-.78*c)
         return [start.x+(x-start.x)*h+s*sin(theta)*radius,
             start.y+(y-start.y)*h+cos(theta)*.82*radius,start.z+(z-start.z)*h]
       }
       if(a<end+.041){
         draw(path,0,1,56,M,.86*D,intensity*.49,.21)
         for(let i=0;i<10;i++){
           const h=1+(a-sequences[10][i])/.322
           if(h<=0||h>1.32)continue
           const energy=(1-ease((h-1)/.32))*intensity
           const e=clamp(h),point=draw(path,clamp(h-.32),e,21,pearl,.21+.67*e,energy)
           star(...point,.24+e*1.87,pearl,energy*.79)
         }
       }
       const open=ease((a-1.68)/.424)*(1-v)**2
       if(open){
          // Collapse both trajectories into a single shearing lens.
          const d=R*D
          line(x+s*74*D,y+s*7*D,z+4,x,y,z+5,.021,2.1*D,M,open)
          line(x+s*69*D,y+s*6.53*D,z+4,x,y,z+5,.014,.65*D,pearl,open)
          arc(x,y,z+2,d+6,s*2.16+a,4.93,.85,M,.63*D,open,61)
          arc(x,y,z+3,d+9,s*2.16-a,3.76,.86,pearl,.27*D,open,47)
          star(x,y,z+4,14*D,M,open)
       }
    }
 }
 function cage(r,to){
    const age=r.rift.age,[x,y,z]=to,t=riftField(r)
    const D=clamp((-r.s-z)/93,.44,1.59)
    const c=ease((age-collapseTime+.6)/.6),v=clamp((age-collapseTime)/.51)
    const shock=exp(-Math.max(0,age-(r.rift.impact??-4))*12)
    const R=D*(32-10*t-20*c+74*v**.81)
    const level=t*(r.nova?.4:1)*(r.mini?.attack?.shape!=null?.68:1)
    for(let i=0;i<6;i++){
        const a=i*T/6+age*.42+1.27*c,m=i%2?gold:amber
        const X=x+R*cos(a),Y=y+R*sin(a),Z=z+6*D*sin(2*a)
        const power=level*(.54+.43*shock)
        star(X,Y,Z,2.16*D,m,power)
        arc(x,y,z+3*D,R*1.065,a,.55,.98,m,.208*D,level,17)
        arc(x,y,z+4*D,R,a,.87,.98,m,.34*D,power,20)
        const twist=h=>[X+(x-X)*h+sin(h*PI)*cos(a+1.59)*4*D,Y+(y-Y)*h+sin(h*PI)*sin(a+1.59)*4*D,Z+(z+5-Z)*h]
        for(let j=0;j<9;j++){
          const q=(((age*1.8182+j/9)%1)+1)%1
          if(q>.82)continue
          line(...twist(q),...twist(q+.066),.32*D,.12*D,m,power*1.01)
        }
        if(age<.89&&age>.033){
           const wave=clamp(age*1.47)
           const start=source(r,cos(a))
           const path=h=>[start.x+(X-start.x)*h,start.y+(Y-start.y)*h,start.z+(Z-start.z)*h]
           const K=draw(path,clamp(wave-.62),wave,11,m,.51*D,(1-ease((age-.64)/.25))*.81)
           star(...K,1.36*D,pearl,t)
        }
    }
    if(v>0){
       arc(x,y,z+7,R+2,0,T,.96,pearl,.76*D,(1-v)**1.74,103)
       star(x,y,z+4,24*D,pearl,(1-v)**3)
       for(let i=0;i<76;i++){
         const a=i*2.399,h=(.31+.73*((i*.9512)%1))*R
         line(x+cos(a)*h*.62,y+sin(a)*h*.62,z+2,x+cos(a)*h,y+sin(a)*h,z+4,.031,.28*D,i%4?gold:pearl,(1-v)**2)
       }
    }
 }
 return {shot,update,cage}
}
