import * as T from 'three'
import {node} from './stagekit.js'
import {clamp,smooth} from './noise.js'

// A closing corolla of carved feathers around a molten core. The shell uses
// the heart's transform, so impacts still reach its surface during a moult.
const vs=`
 uniform float time,open,hurt,breakage;
 attribute vec4 row;
 varying vec3 P;
 varying vec2 v;
 varying float seed,rank;
 void main(){
   v=uv;
   float x=uv.x,u=uv.y;
   float base=row.x,d=row.y,j=row.z;
   seed=row.w;rank=j;
   float s=seed*24.;
   float f=(u-.102*x*x)*(.949-.135*j);
   float arc=mix(-1.503+.089*j,1.629-.763*j,f);
   float y=sin(arc);
   float twirl=(.42+.39*j)*f+.066*sin(5.54*f+s)-.28*sin(2.13*f);
   float turn=base+twirl;
   float flame=sin(7.4*f+time*1.83+s);
   float edge=pow(max(.0,1.-u*u*u),.811);
   float angle=turn+d*x*edge*(1.036+.242*sin(2.42*u)-.311*breakage);
   float drift=open*(.867+.157*j)+breakage*.216;
   float loose=(.84+.12*sin(s))*u*u;
   float radius=cos(arc)*(.789-.121*y)+.044*j+(.016+j*.064)*f;
   radius+=.033*(1.-x*x)+.032*exp(-14.*abs(x));
   radius+=loose*(.12+.071*j+.093*flame+hurt*.18+drift*(1.72+.54*j));
   radius=max(.0,radius);
   float h=y*1.23+.17*f*f*f+loose*(.113*flame+.071*sin(3.*time+s)-drift*(.26+j*.367));
   vec3 p=vec3(sin(angle)*radius,h,cos(angle)*radius);
   vec4 w=modelMatrix*vec4(p,1.);
   P=w.xyz;
   gl_Position=projectionMatrix*viewMatrix*w;
 }`
const fs=`
 uniform float time,open,hurt,breakage;
 varying vec3 P;
 varying vec2 v;
 varying float seed,rank;
 void main(){
   float u=v.y,x=abs(v.x);
   float split=u-.139*x-.064*sin(x*3.142)+.049*seed;
   float lines=.5+.5*cos(132.*split+sin(67.*split));
   float wave=.5+.5*cos(17.*split+46.*seed-4.4*time);
   float filigree=max(exp(-42.*x),exp(-37.*abs(x-.878)));
   float ember=length(vec2(v.x*1.167,(u-.71+.079*x)*6.78));
   float border=exp(-34.*abs(ember-.696))+.8*exp(-3.2*ember);
   float scroll=pow(max(0.,cos(24.*split)),24.)*.24;
   vec3 N=normalize(cross(dFdx(P),dFdy(P)));
   vec3 V=normalize(cameraPosition-P);
   float fres=pow(1.-max(0.,dot(V,N)),2.57);
   float nl=max(0.,dot(N,normalize(vec3(-.34,.767,.427))));
   float sun=pow(max(0.,dot(N,normalize(vec3(.65,.31,.73)+V))),43.);
   vec3 col=mix(vec3(.044,.004,.019),vec3(.462,.011,.018),pow(u,1.47));
   col*=.261+.87*nl+.29*lines+.23*wave;
   col+=vec3(.118,.013,.037)*fres+vec3(1.1,.461,.071)*sun;
   col+=vec3(1.39,.427,.059)*(filigree*1.2+border+scroll)*(.37+.42*nl+.31*wave);
   float rim=smoothstep(.844,1.,x)*.72+pow(u,8.);
   float run=pow(.5+.5*cos(13.*u-time*4.1+19.*seed),11.);
   col+=vec3(2.79,.761,.051)*(.202+.27*wave+.71*breakage+open)*(rim+.29*run);
   col+=vec3(1.2,.147,.022)*(hurt*.571+open*.77+breakage*.185);
   gl_FragColor=vec4(col,1.);
 }`
export function solarHusk(parent){
 const u={time:{value:0},open:{value:0},hurt:{value:0},breakage:{value:0}}
 const flower=node(parent);flower.name='日茧 · 凤翎'
 const ring=new T.BufferGeometry(),pos=[],uv=[],data=[],idx=[]
 const n=22,k=12
 for(let j=0;j<3;j++){
    const m=9+j*2
    for(let a=0;a<m;a++){
       const rotation=(a+j*.375)*Math.PI*2/m,seed=Math.abs(Math.sin(a*1713+j*36.71))
       for(let s=0;s<=n;s++)for(let i=0;i<=k;i++){
          const p=pos.length/3
          pos.push(0,0,0)
          uv.push(i*2/k-1,s/n)
          data.push(rotation,Math.PI/m,j,seed)
          if(i<k&&s<n)idx.push(p,p+1,p+k+1,p+k+1,p+1,p+k+2)
       }
    }
 }
 ring.setIndex(idx)
 ring.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 ring.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 ring.setAttribute('row',new T.Float32BufferAttribute(data,4))
 const lamella=node(flower,ring,new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,side:T.DoubleSide}))
 lamella.frustumCulled=false
 const heart=node(flower,new T.SphereGeometry(1,42,32),new T.ShaderMaterial({uniforms:u,
   vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float time,open,hurt,breakage;varying vec3 p;
   void main(){
     float flow=.5+.5*sin(9.*p.x+7.*p.z+sin(p.y*9.-time*2.4)+13.*p.y-time*3.58);
     vec3 c=mix(vec3(1.46,.116,.013),vec3(4.13,2.31,.456),flow*.81+.19*breakage);
     gl_FragColor=vec4(c*(.69+.23*sin(time*3.91)+.624*open+.381*hurt),1.);
   }`}))
 heart.scale.set(.733,1.158,.733)
 return (t,b,d,phase)=>{
    const cast=b.shell
    flower.visible=cast>.082&&!d?.dead
    if(!flower.visible)return
    u.time.value=t;u.open.value=1.-smooth(clamp((cast-.114)/.84))
    u.hurt.value=d.flash||0
    u.breakage.value=phase===2?1:clamp(1-(d.target?.hp??84)/84)
    flower.position.set(b.x,b.y,-b.s)
    flower.rotation.set(-.076+.071*Math.sin(t*1.836),.582*t+.13*Math.sin(t*1.741),.062*Math.cos(t*2.378),'YXZ')
    flower.scale.setScalar(b.scale*smooth(clamp((cast-.081)/.709))*(1.+.023*Math.sin(3.82*t)+.046*u.hurt.value))
 }
}
