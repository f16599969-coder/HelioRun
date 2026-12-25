import {clamp,smooth} from './noise.js'
import {novaTime,sequences,frostBeats} from './weapons.js'
import {swordPath} from './starblade.js'
const {PI,sin,cos,exp}=Math,tau=PI*2
// Saturated core, rim and planform for each individual hull. Keep both
// ends of a cast in the same family as its guns, wake and wing lights.
const marks=[
 [[3.73,.97,.065],[3.6,2.27,.71],6,.35,1.23],
 [[.039,1.62,3.11],[1.49,2.97,3.61],3,.72,1.04],
 [[3.7,.29,.043],[3.7,1.7,.31],4,.89,1.17],
 [[.037,2.46,1.13],[.59,3.3,1.89],5,.43,.95],
 [[.044,.73,3.17],[.67,2.65,3.71],4,.54,1.17],
 [[3.65,.36,.041],[3.7,1.7,.22],3,.41,1.36],
 [[3.85,1.35,.072],[3.83,2.76,.85],7,.64,1.21],
 [[1.31,.19,3.6],[2.74,1.28,3.42],4,.94,1.08],
 [[.034,2.45,1.85],[.83,3.24,2.77],3,.66,1.03],
 [[.054,1.26,3.61],[1.25,2.69,3.72],4,.76,1.07],
 [[3.74,1.31,.101],[3.91,2.89,1.038],5,.86,1.06]
]
const ease=v=>smooth(clamp(v))
export function signets(line,star,arc){
 return (r,to)=>{
   if(!r.nova)return
   const id=r.ship||0,age=novaTime-r.nova
   const [ink,white,n,tilt,size]=marks[id]
   const [x,y,z]=to,D=clamp((-z-r.s)/91,.38,1.43)
   const beats=id>1?sequences[id]:id?frostBeats:[.32,2.18]
   const launch=beats[0],last=beats[beats.length-1],dial=age/launch
   const u=ease(dial),release=ease((age-launch)/.42)
   const scene=r.dragon||r.mini||r.duel
   const visibility=(scene?.attack?.shape!=null?.63:scene?.attack?.kind==='star'?.53:1)
   const charge=ease(dial*3.41)*(1-release)*visibility
   if(charge>.001){
      for(const side of [-1,1]){
         // An opening fan sweeps from the engine roots to the wingtip.
         const origin=[r.x+side*1.18,r.y+.19,-r.s-.45]
         for(let j=0;j<n;j++){
            const a=j/(n-1),q=ease(dial*1.34-.31*a),W=(8.33-2.21*a)*q*size
            const amp=charge*(.72+.28*sin(dial*6.28-a*1.26))
            const blade=id===9?swordPath(r,to,j*2+(side>0?1:0)):null
            let A=origin
            const tip=blade?.point(0)
            for(let k=1;k<=10;k++){
               const v=k*.1,bend=sin(v*PI)
               let x=origin[0]+side*(W*v+1.74*bend)
               let y=origin[1]+W*v*(tilt*a-.18)+1.32*bend*q
               let z=origin[2]-(4.88+3.65*a)*v+release*(-13.1*v)
               if(tip){
                 const h=v*v
                 x=origin[0]+(tip[0]-origin[0])*v+side*(1.9-j*.33)*bend
                 y=origin[1]+(tip[1]-origin[1])*h+.53*bend
                 z=origin[2]+(tip[2]-origin[2])*v
               }
               const B=[x,y,z],w=(.053+.111*bend)*(.86+.17*a)
               line(...A,...B,w,w*.84,j%3?ink:white,amp*(.51+.3*bend))
               A=B
            }
            star(...A,(.23+.42*u)*size,white,amp)
            if(!tip)line(...A,A[0]+side*.82,A[1]+a*1.43,A[2]-2.25,.239,.013,ink,amp)
         }
         // Ionized fragments pull inwards, then flash out in one beat.
         for(let i=0;i<29;i++){
            const a=i*2.36,phase=(dial*.84+i*.618)%1,k=1-phase
            const V=(k*7.6+release*9.89)*size
            const pos=t=>[origin[0]+side*(1.81+t*(1.12+.54*cos(a))),
                           origin[1]+.61+t*.61*sin(a),origin[2]-t*(.91+.43*sin(a+1.22))]
            line(...pos(V+1.05),...pos(V),.015,.084,i%4?ink:white,charge*sin(PI*phase),1)
         }
         star(...origin,.62+1.18*exp(-14*Math.abs(age-launch)),white,charge)
      }
   }
   if(id===9)return
   // Finish with a travelling petal wave on the socket. Avoid successive
   // full-frame flashes for fast multiple hits, especially along the ground.
   const u0=(age-last+.045)/(novaTime-last+.045)
   if(u0<=0||u0>=1)return
   const h=clamp(u0),f=h**.67,A=(1-ease(h))*.92*visibility
   const R=D*(2.34+41*f),m=n+3
   for(let i=0;i<m;i++){
      const a=tau*i/m+id*.385+h*.42
      const p=(angle,R,k)=>[x+R*cos(angle),y+R*sin(angle)*.96,z+D*k]
      const length=.82*tau/m
      arc(x,y,z+5*D,R,a,length,.96,ink,.316*size*D,A,12)
      arc(x,y,z+D*6,R*1.03,a,length*.76,.96,white,.132*size*D,A,9)
      const K=p(a,R*1.27,8)
      for(const s of [-1,1])line(...p(a+s*.117,R*.776,3),...K,.117*D,.047,white,A)
      star(...K,D*1.46,ink,A)
   }
   for(let k=0;k<79;k++){
      const a=k*2.4+id*.1,v=.23+sin(k*1.771)**2
      const X=R*v*cos(a),Y=R*v*sin(a)
      line(x+X*.71,y+Y*.71,z+1.86*D,x+X,y+Y,z+D*(3.+v*13),
        (.14+.18*D)*A,.03,k%4?ink:white,A,1)
   }
   star(x,y,z+3,(1-h)*D*8.33,white,A)
 }
}
