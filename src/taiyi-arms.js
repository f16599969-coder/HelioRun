// Ω–01 / 九曜星裁. Live-target guidance keeps moving seals and hearts at the
// sword tip, even during the change from cruise to maximum pursuit speed.
import {clamp,smooth} from './noise.js'
import {swordPath} from './starblade.js'
import {sequences,novaTime} from './weapons.js'
const {sin,cos,PI}=Math,tau=PI*2
const navy=[.042,.338,2.866],ice=[1.32,2.721,3.74],sky=[.086,1.36,3.62],gilt=[3.52,1.86,.33]
const ease=q=>smooth(clamp(q))
const targets=(r,p)=>{
 if(p?.key==null)return p
 const boss=r.duel||r.dragon||r.mini||r.relay
 return boss?.spots?.find(a=>a.key===p.key)||(boss?.target?.key===p.key?boss.target:p)
}
export function imperial(line,star,burst,arc){
 // A self-luminous triangular blade with a solid core and a swept guard.
 function lance(A,B,radius,power,gold=false){
    const [x,y,z]=A,[u,v,w]=B
    const a=Math.atan2(v-y,u-x)+PI*.5,n=cos(a)*radius,m=sin(a)*radius
    const mid=[x+.22*(u-x),y+.22*(v-y),z+.22*(w-z)]
    line(...A,...B,radius*.53,radius*.047,navy,.85*power)
    line(...A,...B,radius*.198,radius*.029,ice,1.3*power)
    for(const s of [-1,1]){
       const P=[mid[0]+s*n*.417,mid[1]+s*m*.417,mid[2]]
       line(...P,...B,radius*.111,radius*.018,sky,.98*power)
       line(x+s*n,y+s*m,z,...mid,radius*.043,radius*.213,gold?gilt:ice,power)
       line(...A,...P,radius*.052,radius*.081,ice,.68*power)
    }
    star(...mid,radius*.893,ice,power)
 }
 function shot(r,v,dt){
    v.t+=dt
    const t=v.t,group=v.targets||[],cooldown=clamp((.354-t)/.16)
    if(!cooldown)return
    for(let i=0;i<3;i++){
       const p=targets(r,group[i%Math.max(1,group.length)]),side=[-1,1,0][i]
       const phase=clamp((t-i*.017)/.148),lift=i===2
       if(!phase)continue
       const X=p?.x??(r.x+side*4.808),Y=p?.y??r.y+(lift?4:.1),Z=-(p?.s??r.s+146)+(v.blocked?6:.5)
       const base=r.x+side*.702,height=r.y+(lift?.853:0)
       const u=h=>[base+(X-base)*h+side*4.38*sin(h*PI),height+(Y-height)*h+(lift?5.7:.79)*sin(h*PI),-r.s-1.85+(Z+r.s+1.85)*h]
       const q=clamp(phase-.136),power=cooldown*(v.power===2?1.08:.827)
       for(let j=0;j<9;j++){
          const h=clamp(q-.51*(1-j/9)),d=clamp(q-.51*(1-(j+1)/9))
          if(h===d)continue
          line(...u(h),...u(d),.009+.022*j,.018+.022*j,j<6?navy:sky,power*(.18+.093*j))
       }
       lance(u(q),u(phase),(.28+phase*.47)*(lift?1.24:1),power)
       if(phase===1&&p){
          const k=clamp((t-.148-i*.017)/.174)
          if(!(v.bloom&(1<<i))){v.bloom|=(1<<i);burst(X,Y,Z,15,18,sky,false,true)}
          arc(X,Y,Z+1,.64+k*3.791,i*2.084+k,.54*PI,.94,sky,.167,(1-k)*.811,15)
          star(X,Y,Z+1,1.27+k,ice,(1-k)*power*.76)
       }
    }
 }
 function update(t,r,to){
    const age=novaTime-r.nova,[x,y,z]=to,last=sequences[9][8]
    const dist=clamp((-r.s-z)/91,.38,1.36),fade=ease(age*5.13)*ease(r.nova*3.95)
    const whirl=age*.52+1.12*ease((age-1.22)/.82),gather=ease((age-1.46)/.619)
    const release=clamp((age-last)/.47)
    const radius=dist*(16.6+5.71*ease(age/.42)-17.4*gather+54.1*release**.66)
    // A segmented sun dial around the live weak point. The radial ticks
    // close in three waves, leaving the centre transparent for the HUD.
    for(let i=0;i<9;i++){
       const a=i*tau/9-whirl,b=i*tau/9+whirl,R=radius
       arc(x,y,z+4,R,a,.63,1,sky,.24*dist,fade*.91,13)
       arc(x,y,z+4,R*1.043,a,.337,1,ice,.11*dist,fade*.77,8)
       arc(x,y,z+4,R*1.181,b,.55,1,gilt,.165*dist,fade*.76,11)
       const S=[x+R*cos(b),y+R*sin(b),z+4],J=[x+1.28*R*cos(b),y+1.28*R*sin(b),z+4]
       line(...S,...J,.313*dist,.034,ice,fade)
       star(...J,1.01*dist,gilt,fade)
       for(const j of [-1,1])line(...J,x+1.136*R*cos(b+j*.063),y+1.136*R*sin(b+j*.063),z+4,.106*dist,.026,sky,fade)
    }
    for(let i=0;i<9;i++){
       const q=swordPath(r,to,i)
       if(!q)continue
       const {width:w,point:P,life:v,tip,fly}=q,k=i===8
       line(...tip,...P(.71),w*.39,w*.49,sky,.266*v)
       star(...P(.75),w*(k?2.69:1.84),ice,.88*v)
       for(const s of [-1,1]){
          line(...P(.619,s*1.44),...P(.764),w*.021,w*.081,gilt,v)
          line(...tip,...P(.68,s*.416),w*.044,w*.075,ice,v)
          const D=P(.753)
          arc(...D,w*1.46,(s<0?PI:0)+age*.79,1.67,1,sky,.092*w,.74*v,11)
       }
       // The train is reconstructed from the origin in the player's
       // moving frame; it cannot race back into the lens during MAX.
       if(fly>0){
         for(const s of [-1,1]){
           let A=P(.35,s*.32)
           for(let n=1;n<=14;n++){
             const p=swordPath(r,to,i,age-n*(k?.013:.016))
             if(!p)break
             const a=n/14,B=p.point(.35,s*.32)
             line(...A,...B,w*(.23-.16*a),w*(.22-.16*a),s<0?navy:sky,v*(1-a)*.87)
             A=B
           }
         }
         star(...tip,w*(k?1.87:.99),ice,v*fly)
       }
       if(age>sequences[9][i]&&!k){
         for(let n=0;n<15;n++){
             const a=2.4*n+i,u=(1-v)*(8+8*sin(a*2.63)**2)*dist
             line(x+u*.3*cos(a),y+u*.3*sin(a),z+1,x+u*cos(a),y+u*sin(a),z+3+u*.4,.146,.022,n%3?sky:gilt,v)
         }
       }
    }
    if(release>0){
       const h=release,g=h**.62
       const flash=(1-h)**2
       for(let i=0;i<132;i++){
          const a=i*2.39996,f=(9+45*sin(i*1.72)**2)*dist
          const p=u=>[x+f*u*cos(a),y+f*u*sin(a),z+3+f*u*.57]
          line(...p(g*.64),...p(g),.316,.017,i%6?sky:gilt,fade)
       }
       // A slanted cut through the core, followed by a shallow shock front.
       for(const s of [-1,1]){
          const k=dist*(14+g*68)
          line(x,y,z+4,x+s*k*.332,y+s*k,z+8,3.12*flash,.13,ice,fade)
          line(x,y,z+5,x+s*k,y-.061*s*k,z+7,.74*flash,.025,gilt,fade)
       }
       arc(x,y,z+4,g*62*dist,.31,tau,.319,ice,.55,fade,96,.014)
       arc(x,y,z+3,g*44*dist,.44,tau,1,sky,.43,fade,88)
       star(x,y,z+4,flash*18,ice,fade)
    }
 }
 return {shot,update}
}
