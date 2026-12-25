import * as T from 'three'
import {rng,noise,clamp,mix} from './noise.js'

// The Court of the Molten Sun. The coordinate 0 of each coast module
// is the inner shoreline. Local x grows towards the outer mountains.
const {sin,cos,PI,pow}=Math,TAU=PI*2
function sculpt(){
 const P=[],V=[],I=[]
 function point(p,kind=0,s=0,t=0,k=0){P.push(...p);V.push(kind,s,t,k);return P.length/3-1}
 function face(a,b,c,d){I.push(a,b,c);if(d!==undefined)I.push(a,c,d)}
 function quad(a,b,c,d,kind=0,k=0){face(point(a,kind,0,0,k),point(b,kind,1,0,k),point(c,kind,1,1,k),point(d,kind,0,1,k))}
 function solid(q,r,kind=0,k=0){
   for(let i=0;i<4;i++)quad(q[i],q[(i+1)&3],r[(i+1)&3],r[i],kind,k)
   quad(...r,kind,k);quad(...q,kind,k)
 }
 function box(x,y,z,w,h,d,kind,k=0,w1=w,slope=0){
   const panel=(a,d,y,offset)=>[[x-a/2+offset,y,z-d/2],[x+a/2+offset,y,z-d/2],[x+a/2+offset,y,z+d/2],[x-a/2+offset,y,z+d/2]]
   solid(panel(w,d,y-h/2,0),panel(w1,d*w1/w,y+h/2,slope),kind,k)
 }
 function toGeo(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(P,3))
   g.setAttribute('style',new T.Float32BufferAttribute(V,4))
   g.setIndex(I)
   return g
 }
 return {point,face,quad,solid,box,toGeo}
}
function outcrop(b,r,x,y,z,w,h,d,lean=0,cols=7){
 const angle=r()*TAU,offset=r()*.22,tones=.33+r()*.7
 const top=[],bottom=[],cap=[]
 for(let i=0;i<cols;i++){
   const a=angle+i*TAU/cols,l=.71+r()*.48,dx=w*cos(a)*l,dz=d*sin(a)*l
   const Y=h*(1-offset*(.65+cos(a))-.077*r())+y
   const X=x+lean
   bottom.push(b.point([x+dx,y,z+dz],0,0,0,tones))
   top.push(b.point([X+dx*.75,Y,z+dz*.84],0,0,0,tones))
   cap.push(b.point([X+dx*.56,Y+h*.032,z+dz*.55],0,0,0,tones))
 }
 const tip=b.point([x+lean,y+h*(1-offset*.35),z],0,0,0,tones)
 for(let i=0;i<cols;i++){
   let j=(i+1)%cols
   b.face(bottom[i],bottom[j],top[j],top[i])
   b.face(top[i],top[j],cap[j],cap[i])
   b.face(cap[i],cap[j],tip)
 }
}
// A ragged curtain of molten rock fed by tributaries on the slopes.
// Its parabolic final drop meets a glowing fan lying on the water.
function lava(b,r,X,Y,Z,w,DX,DZ){
 const n=19,rows=15
 const v=new Array(n+1).fill(0)
 const f=r()*25
 for(let j=0;j<=rows;j++){
   const t=j/rows
   let prev
   for(let i=0;i<=n;i++){
     const a=i/n,u=a*2-1
     const lip=t<.35?Math.sin(t*4.48):1
     const x=X+DX*lip+1.8*noise(a*7+f,1+t*3)+.55*sin(a*26)-.8
     const y=Y*(1-pow(t,1.65))-.18+(1-t)*(1-t)*(r()-.5)
     const z=Z+DZ*lip+w*u*(1+.35*sin(5.5*t+f)-.4*t+.23*sin(13*t+f))
     const p=b.point([x,y,z],1,a,t,f)
     if(i*j)b.face(prev,v[i],p,p-1)
     prev=v[i];v[i]=p
   }
 }
 const xx=X+DX,zz=Z+DZ
 for(let k=0;k<3;k++){
   const a=w*(k===0?2:1.26),lift=.046+k*.025
   const c=[xx+(r()-.5)*w*1.21,lift,zz+(r()-.5)*w]
   const p=b.point(c,2,.5,.5,f+k)
   let old
   for(let j=0;j<=23;j++){
     const x=cos(TAU*j/23),z=sin(TAU*j/23)
     const v=b.point([c[0]+x*a,lift,c[2]+z*a*1.37],2,x*.5+.5,z*.5+.5,f+k)
     if(j)b.face(p,old,v)
     old=v
   }
 }
 for(let i=-1;i<=1;i++){
   const x=xx-1,z=zz+i*w*.94,a=1.6*w+3
   const A=[x-a,-.12,z-a*.25],B=[x+a,-.12,z+a*.25]
   const C=[x+a,2*a,z+a*.25],D=[x-a,2*a,z-a*.25]
   b.mist.quad(A,B,C,D,5,f+i)
   b.mist.quad([x,0,z-a],[x,0,z+a],[x,1.7*a,z+a],[x,1.7*a,z-a],5,f+i*2)
 }
}
function cliff(seed,high){
 const b=sculpt(),r=rng(seed);b.mist=sculpt()
 const f=high?1:.56
 for(let i=0;i<23;i++){
   const x=32+r()*72,y=(20+x*.62+r()*65)*f
   outcrop(b,r,x,-7,r()*134-67,18+r()*17,y,20+r()*16,14,6)
 }
 // A stepped ledge underneath, its columns partly overhanging the water.
 for(let i=0;i<38;i++){
   const z=(r()-.5)*146
   const x=14+r()*14+(Math.abs(z) > 31?-10:0)
   const h=(34+x*.45-9*Math.abs(z/71)+15*noise(z*.055,1)+9*r())*f
   outcrop(b,r,x,-4,z,5+5*r(),h,5+6*r(),2,6)
 }
 for(let i=0;i<35;i++){
   const z=(r()-.5)*142
   outcrop(b,r,Math.abs(z)<27?5+10*r():2+r()*12,-2,z,2+5*r(),4+r()**2*23*f,3+7*r(),4,5)
 }
 const h=f*48
 outcrop(b,r,23,-4,0,19,h+4,24,0,9)
 lava(b,r,17,h-.95,1,7.85,-22.6,-2.2)
 lava(b,r,15,h-3,13,2.85,-20,-2)
 lava(b,r,16,h-5,-12,1.8,-21.3,-3)
 return [b.toGeo(),b.mist.toGeo()]
}
function volcano(seed){
 const r=rng(seed),b=sculpt(),N=51,M=16
 const f=r()*25,Y=105+r()*39
 const top=[]
 for(let j=0;j<=M;j++){
   for(let i=0;i<=N;i++){
     const a=i*TAU/N,t=j/M,ca=cos(a),sa=sin(a)
     const u=ca*6+3*t,v=sa*6+2*t
     const k=noise(f+u,v),jitter=noise(2.7*u+f,v*3)
     const R=14+t*(73+51*t)*(1+.51*k)+5*k+3*jitter
     const y=Y*(1-pow(t,.78))+(1-t)*16*(noise(ca*4,sa*4)-.5)+14*k+5*jitter-15
     const p=b.point([R*ca,y,R*sa],6,i/N,t,f)
     if(i*j)b.face(p-N-2,p-N-1,p,p-1)
     if(!j)top.push(p)
   }
 }
 const centre=b.point([0,Y-8,0],6,.5,-.1,f)
 for(let i=0;i<N;i++)b.face(top[i],top[i+1],centre)
 return b.toGeo()
}


// Broken rays in concentric voussoir courses. All relief is physical so
// the gold surfaces and dark recesses pass by with different parallax.
function arch(seed,broken){
 const b=sculpt(),r=rng(seed)
 const R=87,span=92
 function slab(lo,hi,a,ang,d,w,kind,drop=0){
   const rim=(theta,t,f)=>[cos(theta)*t,span*sin(theta)*t/R-drop,f]
   const panel=z=>[rim(a,lo,z),rim(a,hi,z),rim(a+ang,hi,z),rim(a+ang,lo,z)]
   b.solid(panel(d-w),panel(d+w),kind,r())
 }
 for(let i=0;i<46;i++){
   const a=i*PI/46,step=PI/46
   if(broken&&i>10&&i<36)continue
   const fall=broken?5*sin(a*4)+r()*1.6:1.4*r()
   const base=R*1.061
   slab(R,base+6,a,step*.991,0,5.4,3,fall)
   slab(R+.3,R+2,a,step*.978,.3,6.8,4,fall)
   slab(R+2,R+3,a,step*.966,.3,6.2,7,fall)
   slab(R+7,R+9,a,step*.989,0,6.6,4,fall)
   slab(R+9,R+10,a,step*.988,.3,6.1,7,fall)
   slab(R+3.2,R+6.8,a+.0035,step*.89,5.5,1,3,fall)
   if(i%2===1){
     slab(R+8,R+18,a-.024,step+.045,0,7.5,3,fall)
     slab(R+14,R+17,a-.033,step+.064,0,8,4,fall)
     slab(R+18,R+21,a-.026,step+.05,0,6,3,fall)
     if(i%4===1){
       const m=R+20,e=m+16+r()*21
       const blade=z=>[[cos(a-.016)*m,sin(a-.016)*m*1.06-fall,z],[cos(a+.08)*m,sin(a+.08)*m*1.06-fall,z],[cos(a+.037)*e,sin(a+.037)*e*1.06-fall,z],[cos(a+.029)*e,sin(a+.029)*e*1.06-fall,z]]
       b.solid(blade(-4),blade(4),4)
     }
   }
 }
 for(let sign of [-1,1]){
   const x=sign*(R+4)
   for(let i=0;i<4;i++)b.box(x,3.1*i-1,0,43-i*5.4,3.1,51-i*5,i%2?3:4)
   b.box(x,11,0,23,.84,31,7)
   for(let i=0;i<24;i++)outcrop(b,r,x+r()*30-15,-4,26*(r()*2-1),r()*9,5+r()*15,r()*7)
 }
 return b.toGeo()
}
function terrace(seed,split=false){
 const b=sculpt(),r=rng(seed)
 for(let i=0;i<46;i++){
   let z=r()*79-40
   outcrop(b,r,7+r()*50,-4,z,3+r()*15,7+r()*16,4+r()*10,i%7,6)
 }
 for(let i=0;i<6;i++)b.box(29,i*1.9,0,57-i*4,1.94,69-i*2,i%2?3:4)
 const num=split?4:2
 for(let i=0;i<num;i++){
   const z=split?12*i-18:29*i-14
   const h=(split?41:104)*(r()*.61+.46)
   const x=18+(1-i%2)*11
   const w=split?6:12
   const drift=split?0:(r()-.44)*18
   b.box(x,11,z,w*1.65,2,w*1.65,4)
   b.box(x,13,z,w*1.44,2,w*1.44,3)
   b.box(x,14+h*.5,z,w,h,w,3,0,w*.62,drift)
   for(let k=0;k<7;k++){
     let v=k/7,W=w*(1-.38*v)*1.12
     b.box(x+drift*v,14+h*v,z,W,k%2?.92:1.63,W,k%2?4:3)
     b.box(x+drift*v,14+h*v+.7,z,W*.982,.29,W*.982,7)
   }
   for(let j of [-1,1]){
     const strip=(a,c,t)=>[x+(drift*t)+a*w*(1-.38*t),14+h*t,z+c*w*(1-.38*t)]
     b.quad(strip(-.52,j*.063,0),strip(-.52,-j*.063,0),strip(-.52,-j*.063,1),strip(-.52,j*.063,1),7,0)
   }
   b.box(x+drift,h+14,z,w*.93,1.61,w*.93,4)
   b.box(x+drift,h+15,z,w*.81,.62,w*.81,7)
   b.box(x+drift,h+16,z,w*.71,1.18,w*.71,3)
   b.box(x+drift,h+16+w*.7,z,w*.71,w*1.4,w*.71,4,0,.2)
 }
 if(split){
   for(let j=0;j<8;j++){
     const z=7.4*j-26
     b.box(12,18,z,3,17,3,4)
     b.box(12,26,z,4.1,.75,4.1,3)
     b.box(12,27,z,3.82,.67,3.82,7)
   }
   b.box(12,28.7,0,6,3.1,59,3)
   b.box(12,30.3,0,6.62,.61,60,4)
 }
 return b.toGeo()
}

const vs=`
attribute vec4 style;
varying vec3 P;
varying vec4 UV;
void main(){
  UV=style;
  vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
  // Sink distant modules softly into the horizon as they leave the instance window.
  float horizon=smoothstep(593.,837.,cameraPosition.z-instanceMatrix[3].z);
  p.y=mix(p.y,-1.,horizon);
  P=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const shared=`
uniform sampler2D tex;
uniform float clock;
varying vec3 P;
varying vec4 UV;
vec3 soot(vec3 color){
  vec3 delta=P-cameraPosition;
  float d=length(delta);
  float depth=1.-exp(-d*(.00136+.00113*exp(-.133*max(P.y,0.))));
  float back=pow(max(0.,-normalize(delta).z),26.);
  vec3 fog=mix(vec3(.145,.036,.039),vec3(.56,.11,.026),back);
  fog+=vec3(.68,.26,.028)*exp(-.059*max(P.y,0.))*(.21+back);
  return mix(color,fog,min(.95,depth));
}
vec3 lava(float heat){
  return vec3(.37,.01,.005)+vec3(2.11,.22,.004)*heat+
  vec3(1.81,.96,.093)*heat*heat*heat;
}
`
const fs=shared+`
void main(){
 if(P.y<-.04) discard;
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));
 vec2 uv=UV.yz;
 float typ=UV.x;
 float seed=UV.w;
 vec3 col=vec3(.0);
 float t=clock;
 if(typ<.5||typ>5.5&&typ<6.5){
   vec3 axis=abs(n);
   vec2 q=axis.y>.7?P.xz:axis.x>axis.z?P.zy:P.xy;
   q*=vec2(.86,.97);
   vec4 a=texture2D(tex,q*.036);
   vec4 b=texture2D(tex,q*vec2(.16,.22)+.146*a.rr);
   vec4 c=texture2D(tex,q*vec2(.41,.63));
   vec4 d=texture2D(tex,q*vec2(.079,.014)+.14*b.rr+.08*c.aa);
   float k=sin(seed)*.12+.4;
   vec3 N=normalize(n+((a.gbr-.5)*.85+(b.gbr-.5)*.77+(c.gbr-.5)*.35));
   float shine=dot(N,normalize(vec3(-sign(P.x)*.27,.57,-.84)));
   float occlusion=.36+.52*max(0.,n.y);
   vec3 dark=mix(vec3(.004,.002,.009),vec3(.105,.052,.052),a.r*.34+.38*b.r+.28*c.r);
   col=dark*vec3(.54,.73,1.16)*occlusion;
   col+=pow(max(0.,shine),4.)*vec3(.85,.212,.061)*(d.r+.18*b.r)*(.2+.8*occlusion);
   col*=pow(max(.1,b.r+c.r),3.44)*(.61+k);
   float vein=1.-smoothstep(.002,.021,abs(d.r+.17*c.a-.56));
   float crack=vein*smoothstep(.57,.72,a.r+.11*b.a);
   col+=crack*vec3(.6,.044,.003)*(.75+.25*sin(t*2.+q.x*.034));
   if(typ>5.5){
     float angle=uv.x*119.+seed+1.4*a.r+1.51*b.r+uv.y*sin(3.*seed+uv.y*11.)*2.65;
     float lobe=sin(angle+.63*d.g+1.5*a.r)+.64*sin(1.87*angle+seed+uv.y*4.);
     float melt=smoothstep(1.14,1.37,lobe+.45*b.r)*(1.-smoothstep(.14,.78,uv.y));
     melt=max(melt,1.-smoothstep(.016,.153,uv.y+.022*a.r));
     col+=lava(.28+.48*b.r+.19*sin(uv.y*44.-t*2.+angle))*melt;
   }
   col+=vec3(.31,.052,.006)*exp(-P.y*.94)*(.66+b.r*.59);
 }else if(typ<1.5){
   vec2 p=vec2(uv.x*1.91+seed,uv.y*1.34-t*.36);
   vec4 small=texture2D(tex,p*vec2(2.45,2.1)+vec2(0.,t*.048));
   vec4 big=texture2D(tex,p+small.rr*.076);
   float hot=smoothstep(.38,.66,big.r*.66+small.r*.34);
   float bank=smoothstep(.015,.235,min(uv.x,1.-uv.x)+.22*(small.r-.5));
   float cap=1.-smoothstep(.02,.22,uv.y);
   col=bank*lava(.093+.85*hot+.16*cap)+vec3(.38,.014,.001)*hot;
 }else if(typ<2.5){
   vec2 p=uv-.5;
   vec4 a=texture2D(tex,p*.77+vec2(0.,clock*.05+seed));
   float edge=length(p)+.13*(a.r-.5);
   if(edge>.48)discard;
   float k=.56+.33*a.r+.21*sin(56.*edge-clock*4.);
   col=lava(k)*(1.-smoothstep(.26,.51,edge));
 }else if(typ<4.5){
   vec2 p=vec2(P.x*.08+P.z*.064,P.y*.09);
   vec4 gr=texture2D(tex,p);
   vec4 rust=texture2D(tex,p*.27);
   vec3 N=normalize(n+(gr.gbr-.5)*.29);
   float light=max(0.,dot(N,normalize(vec3(-sign(P.x)*.41,.6,-.71))));
   float edge=1.-smoothstep(.009,.034,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
   vec2 q=abs(fract(vec2(uv.x*5.,uv.y*4.))-.5);
   float line=1.-smoothstep(.04,.079,abs(q.x+q.y-.36));
   float gold=clamp(typ-3.+edge*.74+line*.27,0.,1.);
   col=mix(vec3(.063,.022,.018),vec3(.311,.094,.034),gold);
   col*=pow(gr.r+rust.r,2.)*(.46+light*1.67);
   float grazing=pow(1.-abs(dot(N,normalize(cameraPosition-P))),3.);
   col+=vec3(.55,.19,.043)*(.44+gold)*grazing;
   col+=vec3(.13,.039,.004)*edge;
 }else{
   col=vec3(2.5,.72,.096)*(.76+.21*sin(clock*2.4+P.y*.2));
 }
 gl_FragColor=vec4(soot(col),1.);
}`
const steam=shared+`
void main(){
 vec2 uv=UV.yz;
 vec2 p=vec2(uv.x+.19*uv.y,uv.y-clock*.29)+UV.ww;
 vec4 a=texture2D(tex,p*.89),b=texture2D(tex,p*2.1+.16*a.rr+vec2(-.09*clock,.21*clock));
 float life=(1.-smoothstep(.03,1.,uv.y));
 float d=abs(uv.x-.5+.16*(b.r-.5));
 float density=(1.-smoothstep(.1,.31+.15*uv.y,d))*smoothstep(.34,.68,.6*a.r+.4*b.r);
 float alpha=density*life*.66;
 vec3 col=mix(vec3(1.88,.65,.19),vec3(.24,.115,.094),smoothstep(.0,.58,uv.y));
 if(P.y<0.)discard;
 gl_FragColor=vec4(soot(col),alpha);
}`


// Ash and falling ejecta move in world space, never across the camera plane.
function cinders(group){
 const random=rng(14058),n=520
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({
   transparent:true,fog:false,blending:T.AdditiveBlending,depthWrite:false}),n)
 const shots=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({
   transparent:true,fog:false,blending:T.AdditiveBlending,depthWrite:false}),42)
 for(const m of [sparks,shots]){
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.frustumCulled=false;m.renderOrder=8;group.add(m)
 }
 const orbit=Array.from({length:n},()=>[random(),random(),random(),random(),random()])
 const o=new T.Object3D(),C=new T.Color()
 for(let i=0;i<n;i++)sparks.setColorAt(i,C.setRGB(2+2*random(),.28+random(),.03))
 for(let i=0;i<42;i++)shots.setColorAt(i,C.setRGB(4.1,1.02,.079))
 return (t,r)=>{
   let ash=0,star=0
   for(const [a,b,c,d,e] of orbit){
     const x=136*(a-.5)+5*sin(c*62+t*1.4)
     const y=(b*66+t*(1.6+3*c))%66
     const f=(c*128-r.s%128+128)%128
     const k=clamp(f*.08)*clamp((128-f)*.04)*(.63+.37*sin(t*8+c*37))
     const radius=(.024+.097*d**3)*k
     o.position.set(x,y,-r.s-f)
     o.scale.set(radius*.61,radius,radius*(1.46+3*e+r.max*3.6))
     o.rotation.set(.1+.5*e,t*.11+.21*d,t*1.3)
     o.updateMatrix();sparks.setMatrixAt(ash++,o.matrix)
   }
   for(let i=0;i<42;i++){
     const [a,b,c,d,e]=orbit[i]
     const f=(c*830-r.s%830+830)%830
     const h=(a+t*(.1+d*.052))%1
     const x=(i%2?1:-1)*(116+b*205-h*66),y=(1-h)*297
     const flare=Math.sin(h*PI)*clamp(f/170)*clamp((830-f)/167)
     const w=(.31+e*.39)*flare
     o.position.set(x,y,-r.s-f-88)
     o.rotation.set(.13,0,i%2?-.292:.292)
     o.scale.set(w,(16+18*d)*flare,w)
     o.updateMatrix();shots.setMatrixAt(star++,o.matrix)
   }
   sparks.instanceMatrix.needsUpdate=shots.instanceMatrix.needsUpdate=true
 }
}
export function createCaldera(scene,map){
 const court=new T.Group()
 court.name='熔日遗庭';court.visible=false;scene.add(court)
 const uniforms={tex:{value:map},clock:{value:0}}
 const hard=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,side:T.DoubleSide})
 const steamMat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:steam,uniforms,side:T.DoubleSide,depthWrite:false,transparent:true,forceSinglePass:true})
 const cells=[]
 function bank(pair){
   const sea=[]
   for(const [i,g] of pair.entries()){
     const m=new T.InstancedMesh(g,i?steamMat:hard,26)
     m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
     m.renderOrder=i?3:0
     court.add(m);sea.push(m)
   }
   const pieces=[]
   cells.push({pieces,sea})
   return (z,x,scale=1,yaw=0,yScale=1)=>{
     const o=new T.Object3D()
     o.position.set(x,0,-z);o.rotation.y=yaw
     o.scale.set((x<0?-1:1)*scale,scale*yScale,scale)
     o.updateMatrix()
     pieces.push({z,matrix:o.matrix})
   }
 }
 const fallen=bank([terrace(782)]),colonnade=bank([terrace(953,true)])
 const high=bank(cliff(271,true)),low=bank(cliff(413,false))
 const broken=bank([arch(254,true)]),wheel=bank([arch(438,false)])
 const ridge=bank([volcano(771)]),summit=bank([volcano(937)])
 const r=rng(339),start=13440
 // Distinct chapters: lava cliffs, sun courts, open crater, arches,
 // the drowned colonnade and the last firefalls before the time gate.
 for(let sign of [-1,1]){
   for(let i=0;i<40;i++){
     let p=i*178+(sign===1?104:0)
     const z=start+p,x=sign*(224+64*r())
     const center=p>1930&&p<2790
     const tall=(center?1.4:.55)+r()*.41
     if(i%2===0||center)(sign>0?summit:ridge)(z,x,.86+r()*.12,0,tall)
   }
   let d=sign===1?88:178
   for(;d<6790;){
     const z=start+d
     const ruin=d>880&&d<1780||d>4230&&d<5290
     const open=d>1970&&d<2630||d>5950&&d<6260
     if(open){d+=270;continue}
     const isTemple=ruin?r()<.83:r()<.19
     const style=isTemple?r()<.42?fallen:colonnade:r()<(d>2600&&d<4100?.75:.49)?high:low
     const bankX=isTemple?59+r()*27:77+r()*24
     const yaw=(r()-.48)*.13
     const scale=isTemple?.65+r()*.61:.86+r()*.23
     style(z,sign*bankX,scale,yaw,.61+r()*.95)
     d+=isTemple?115+r()*42:165+r()*59
   }
 }
 for(const a of [705,1690,2810,3860,5310])broken(start+a,0,.91+r()*.35)
 for(const a of [1240,3270,4690,5800])wheel(start+a,0,.94+r()*.19)
 const bloom=cinders(court)
 return (t,r,active)=>{
   court.visible=!!active
   if(!active)return
   uniforms.clock.value=t
   for(const {pieces,sea} of cells){
     let n=0
     for(const {z,matrix} of pieces){
       const d=z-r.s
       if(d< -145||d>840)continue
       for(const m of sea)m.setMatrixAt(n,matrix)
       n++
     }
     for(const m of sea){
       m.visible=n>0;m.count=n
       if(n)m.instanceMatrix.needsUpdate=true
     }
   }
   bloom(t,r)
 }
}
