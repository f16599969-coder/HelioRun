import * as T from 'three'
import {rng,noise} from './noise.js'
import cliffFile from '../assets/cliffs.png'
import pearlFile from '../assets/pearl.png'

// The terraces of the cherry sea. Each island is a pair of geometry batches
// (solid and spray). A given profile can be instanced at a variety of scales.
const TAU=Math.PI*2
const palette=new Map()
function rgb(c){
 if(!palette.has(c))palette.set(c,new T.Color(c))
 return palette.get(c)
}
function batch(){
 const P=[],C=[],UV=[]
 function vert(point,colour,k,u,v){
   const {r,g,b}=rgb(colour)
   P.push(...point);C.push(r,g,b,k);UV.push(u,v)
 }
 function quad(a,b,c,d,col,k=0,u0=0,v0=0,u1=1,v1=1){
   vert(a,col,k,u0,v0);vert(b,col,k,u1,v0);vert(c,col,k,u1,v1)
   vert(a,col,k,u0,v0);vert(c,col,k,u1,v1);vert(d,col,k,u0,v1)
 }
 function tri(a,b,c,col,k=0){
   vert(a,col,k,0,0);vert(b,col,k,1,0);vert(c,col,k,.5,1)
 }
 function box(x,y,z,w,h,d,col,k=0){
   const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,lo=y-h/2,hi=y+h/2
   const q=[[a,lo,l],[a,lo,r],[b,lo,r],[b,lo,l]]
   const p=q.map(([x,_,z])=>[x,hi,z])
   for(let i=0;i<4;i++){let j=(i+1)&3;quad(q[i],q[j],p[j],p[i],col,k)}
   quad(...p,col,k);quad(...q,col,k)
 }
 // Tapered timber, branches and architectural finials.
 function rod(a,b,r0,r1,col,k=0,n=4){
   const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
   const U=new T.Vector3(0,0,1)
   if(Math.abs(axis.z)>.94)U.set(0,1,0)
   U.cross(axis).normalize()
   const V=new T.Vector3().crossVectors(U,axis)
   let p,q
   for(let i=0;i<=n;i++){
     const t=(i+.5)*TAU/n
     const v=U.clone().multiplyScalar(Math.cos(t)).addScaledVector(V,Math.sin(t)).toArray()
     const A=v.map((x,j)=>a[j]+x*r0),B=v.map((x,j)=>b[j]+x*r1)
     if(i){
       if(r1)quad(p,A,B,q,col,k);else tri(p,A,b,col,k)
     }
     p=A;q=B
   }
 }
 function geometry(){
   if(!P.length)return null
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(P,3))
   g.setAttribute('pigment',new T.Float32BufferAttribute(C,4))
   g.setAttribute('uv',new T.Float32BufferAttribute(UV,2))
   g.computeBoundingSphere()
   return g
 }
 return {box,quad,tri,rod,geometry}
}

const wood=0xc23f34,shadow=0x591f34,ink=0x19243d,edge=0xb76a48,
      gild=0xffbd5c,teal=0x174858,light=0xff913c,lamp=0xff571d

// A square hip roof with four concave splines at the eaves and a gilded ridge.
function pagoda(b,x,y,z,size,floors,detail,wide=1){
 const {rod,quad,tri,box}=b
 const base=size*.92
 box(x,y+.083*size,z,base*1.66*wide,size*.23,1.66*base,0x38324a)
 box(x,y+.205*size,z,base*1.74*wide,size*.048,1.74*base,edge)
 y+=size*.224
 for(let level=0;level<floors;level++){
   const w=size*(1-level*.081),h=w*(level?.63:.73)
   const X=.53*w*wide,Z=.53*w
   const roofY=y+h,peak=roofY+w*(level===floors-1?.54:.385)
   const tip=level===floors-1
   const wallCol=level%2?0xffb45e:0xff9132
   box(x,y+h*.43,z,X*2,h*.86,Z*2,shadow)
   box(x,y+h*.79,z,X*2.42,h*.085,Z*2.42,wood)
   box(x,y+h*.9,z,X*2.69,h*.18,Z*2.69,ink)
   if(detail){
     box(x,y+.03*w,z,X*2.74,.069*w,Z*2.74,shadow)
     box(x,y+.064*w,z,X*2.78,.015*w,Z*2.78,gild,.24)
   }
   for(let face=0;face<4;face++){
     const sign=face<2?1:-1
     function local(u,v,d){
       return face%2?[x+sign*d*w*wide,y+v*w,z-sign*u*w]:[x+sign*u*w*wide,y+v*w,z+sign*d*w]
     }
     const wn=face%2?5:Math.round(5*wide)
     // A shader lattice keeps the glowing paper panels legible at a distance.
     quad(local(-.52,.115,.534),local(.52,.115,.534),local(.52,h/w*.724,.534),local(-.52,h/w*.724,.534),wallCol,3,0,0,wn,1)
     if(detail){
       for(let i=0;i<=wn;i++){
         const f=1.055*(i/wn-.5)
         rod(local(f,.0,.54),local(f,h/w*.91,.54),w*.032,w*.032,wood)
       }
       for(let i=0;i<7;i++){
         const f=1.29*(i/6-.5)
         rod(local(f,.053,.664),local(f,.194,.664),w*.017,w*.015,wood)
       }
       for(let h of [.11,.173]){
         rod(local(-.69,h,.66),local(.69,h,.66),w*.012,w*.012,h>.14?gild:wood,h>.14?.28:0)
       }
       for(let i=0;i<5;i++){
         const u=(i-2)*.28
         rod(local(u,h/w*.76,.61),local(u,h/w*.943,.829),.034*w,.057*w,edge)
       }
     }
     const count=detail?12:6
     // Local parameter t runs from ridge to eave. The final corner turns up.
     function eave(p,t){
       const extent=tip?.028+.972*t:.317+.683*t
       const u=p*extent
       const elevation=(peak-roofY)*(1-t)**1.9+.22*w*Math.abs(u)**3.6
       return local(u,(roofY+elevation-y)/w,extent)
     }
     let last
     for(let i=0;i<=count;i++){
       const p=2*i/count-1
       const verts=[eave(p,0),eave(p,.45),eave(p,1)]
       verts.push(verts[2].map((v,k)=>k===1?v-w*.063:v))
       verts.push(local(p*.64,h/w*.943,.64))
       if(last){
         quad(last[0],verts[0],verts[1],last[1],teal,4,i-1,0,i,.45)
         quad(last[1],verts[1],verts[2],last[2],teal,4,i-1,.45,i,1)
         quad(last[2],verts[2],verts[3],last[3],edge,.16)
         quad(last[3],verts[3],verts[4],last[4],ink)
         if(detail)rod(last[2],verts[2],w*.016,w*.016,gild,.92,3)
       }
       last=verts
     }
     const a=eave(1,1),q=eave(1,.45)
     const c=local(1.09,(a[1]-y)/w+.139,1.09)
     rod(q,a,.033*w,.024*w,gild,.27)
     rod(a,c,.036*w,0,gild,.61)
     const bot=local(1,h/w-.292,1)
     rod(a,bot,w*.007,w*.008,shadow,0,3)
     const topL=local(1,h/w-.077,1)
     rod(bot,topL,w*.037,w*.059,lamp,2.05,5)
     if(detail){
       rod(topL,local(1,h/w-.014,1),.076*w,0,gild,.6,5)
       rod(bot,local(1,h/w-.477,1),w*.015,0,wood,.3,3)
     }
   }
   y=peak-w*.155
 }
 const r=size*(1-floors*.081)
 rod([x,y,z],[x,y+r*.42,z],r*.24,.025*r,ink,0,7)
 rod([x,y+.25*r,z],[x,y+r*1.13,z],r*.05,0,gild,.79,6)
 for(let j=0;j<4;j++){
   const h=y+(.36+j*.128)*r
   rod([x,h,z],[x,h+.056*r,z],(.136-j*.019)*r,.049*r,gild,.56,6)
 }
}

// Broken columnar basalt and slate, shaped in rings with a tilted cap.
function stone(b,random,x,y,z,rx,depth,rz,detail,top=true){
 const n=detail?21:9
 const d=Array.from({length:n},()=>random()*.23+.87)
 const j=Array.from({length:n},()=>random()-.5)
 const curve=[[.01,.77],[.0,1],[.14,.95],[.5,.66],[.79,.35],[1,.018]]
 const tilt=(random()-.5)*.53
 let prev
 for(let k=0;k<curve.length;k++){
   const [drop,scale]=curve[k]
   const q=d.map((u,i)=>{
     const t=i*TAU/n+.08*drop
     const r=u*scale*(1+.123*Math.sin(i*74.22+k*1.76))
     return [x+rx*(r*Math.cos(t)+tilt*drop),y-depth*(drop+.088*j[i]*scale),z+rz*r*Math.sin(t)]
   })
   for(let i=0;i<n;i++){
     const a=(i+1)%n
     if(!prev){
       if(top)b.tri(q[i],q[a],[x,y+.024*depth,z],0x33635d,6)
     }else{
       b.quad(prev[i],prev[a],q[a],q[i],k===1?0x447260:0x494359,k===1?6:5)
     }
   }
   prev=q
 }
}

const shades=[0xff98b5,0xffabbe,0xff91b3,0xfe6488,0xffb6da]
function crown(b,random,x,y,z,w,h,d,col,detail){
 const n=detail?7:5
 const p=[]
 for(let i=0;i<n;i++){
   const t=TAU*i/n
   const r=.86+random()*.38
   p.push([x+w*r*Math.cos(t),y+(random()-.5)*h*.98,z+d*r*Math.sin(t)])
 }
 for(let i=0;i<n;i++){
   const j=(i+1)%n
   b.tri(p[i],p[j],[x,y+h,z],col,7)
   b.tri(p[i],p[j],[x,y-h,z],col,7)
 }
}
function cherry(b,random,x,y,z,H,detail,pine=false){
 const a=[x,y-H*.12,z],q=[x+(random()-.5)*H*.44,y+.4*H,z],a2=[q[0]+H*.12,y+H*.72,z]
 b.rod(a,q,.076*H,.051*H,0x40283d)
 b.rod(q,a2,.053*H,.024*H,0x543147)
 const branches=detail?7:5
 for(let i=0;i<branches;i++){
   const t=i*2.4
   const r=H*(.58-.46*i/branches),v=.41+.58*i/branches
   const tip=[q[0]+r*Math.cos(t),y+H*v,q[2]+r*Math.sin(t)]
   const from=i<branches*.56?q:a2
   const knuckle=[from[0]*.43+tip[0]*.57,tip[1]-.137*H,from[2]*.43+tip[2]*.57]
   b.rod(from,knuckle,H*.031,H*.021,0x543147,0,3)
   b.rod(knuckle,tip,H*.021,H*.007,0x543147,0,3)
   const n=detail?7:3
   for(let j=0;j<n;j++){
     const a=TAU*j/(n-1),offset=(j?random()*.249+.041:0)*H
     let v=tip[1]+(random()-.49)*H*.184
     const u=tip[0]+offset*Math.cos(a),w=tip[2]+offset*Math.sin(a)
     const col=pine?(random()>.5?0x225851:0x1c4146):shades[Math.floor(random()*shades.length)]
     const r=(.127+random()*.113)*H*(detail?1:1.36)
     crown(b,random,u,v,w,r,r*(pine?.34:.8),r,col,detail)
     if(!detail||pine)continue
     // Outlying petals around the silhouette. These are small triangle clusters.
     for(let k=0;k<9;k++){
       const angle=random()*TAU,ux=u+Math.cos(angle)*r,uz=w+Math.sin(angle)*r
       const uy=v+(random()-.5)*r*1.08
       const size=(.1+.26*random())*r
       b.tri([ux-size,uy,uz],[ux+size,uy+.9*size,uz-size],[ux+.27*size,uy-size,uz],col,6)
     }
   }
 }
}

// A fanned ribbon leaves the lip, splits into strands and breaks into sea mist.
function falls(b,x,y,z,width,drift){
 const steps=15
 function edge(t,sign){
   const arc=Math.pow(t,.67)
   return [x+drift*arc+width*(.44+.22*t)*sign,y+.26-t*y,z+arc*width*.83]
 }
 for(let i=0;i<steps;i++){
   const a=i/steps,d=(i+1)/steps
   b.quad(edge(a,-1),edge(a,1),edge(d,1),edge(d,-1),0xffffff,1,0,a,1,d)
 }
 const baseX=x+drift,baseZ=z+width*.83
 for(let j=0;j<3;j++){
   let x0=baseX+width*(j-1)*.56
   let h=width*(.9+j*.172)
   const f=baseZ+width*(j*.47-.38)
   b.quad([x0-h,.06,f],[x0+h,.06,f],[x0+h,h*.81,f],[x0-h,h*.81,f],0xffffff,2)
 }
 const R=width*1.87
 b.quad([baseX-R,.071,baseZ-R],[baseX+R,.071,baseZ-R],[baseX+R,.071,baseZ+R],[baseX-R,.071,baseZ+R],0xffffff,3)
}

function island(profile,detail){
 const {seed,w,y,depth,floors,size,flow,trees}=profile
 const b=batch(),spray=batch(),random=rng(seed)
 stone(b,random,0,y,0,w,depth,w*.88,detail)
 const rn=rng(seed+396)
 for(let i=0;i<(detail?37:16);i++){
   const a=i*2.4,r=(.74+rn()*.32)*w,rad=w*(.043+.2*rn())
   const drop=rn()**2
   stone(b,rn,Math.cos(a)*r*(1-.51*drop),y+.086*w-depth*.67*drop,Math.sin(a)*r*.889*(1-.54*drop),rad,depth*(.19+.33*rn()),rad*.71,false)
 }
 if(y>depth*.92){
   const rn=rng(seed+193)
   for(let j=0;j<15;j++){
     const a=j*2.4,r=(.63+rn()*.79)*w,rad=w*(.019+.067*rn())
     stone(b,rn,Math.cos(a)*r,y-(.39+.64*rn())*depth,Math.sin(a)*r,rad,rad*(1.3+2.2*rn()),rad,false)
   }
 }
 let rand=rng(seed+126)
 if(floors)pagoda(b,0,y+.016*depth,-w*.11,size,floors,detail,profile.wide||1)
 for(let i=0;i<trees;i++){
   let t=i*2.4+seed*.53
   const d=w*(floors?.795:.713)*(.91+.1*rand())
   const h=w*((floors?.325:.54)+.29*rand())
   cherry(b,rng(seed*11+i),d*Math.cos(t),y,d*Math.sin(t)*.93,h,detail,rand()<(profile.pine||.12))
 }
 if(!floors)cherry(b,rng(seed+248),0,y+.02*depth,-.13*w,1.32*w,detail)
 if(flow){
   falls(spray,-w*.57,y,w*.78,w*.52,-w*.43)
   falls(spray,-w*.97,y-.035*w,w*.48,w*.137,-w*.277)
   falls(spray,w*.77,y,w*.655,w*.18,w*.31)
 }
 return [b.geometry(),spray.geometry()]
}

// Two high viaducts link the terraces. The carved arch leaves room to climb.
function bridge(detail,high){
 const b=batch(),mist=batch()
 const span=73,clearance=high?59:53
 const gold=0xff9453
 function profile(x){return clearance+5.8-7.5*(x/span)**2}
 function soffit(x){return clearance+1.67-19.3*(x/span)**2}
 const steps=32
 let p
 for(let i=0;i<=steps;i++){
   const x=-span+i*2*span/steps,y=profile(x),lo=soffit(x)
   const q={x,y,lo}
   if(p){
     b.quad([p.x,p.y,-5],[x,y,-5],[x,y,5],[p.x,p.y,5],ink)
     b.quad([p.x,p.lo,-5],[x,lo,-5],[x,lo,5],[p.x,p.lo,5],shadow)
     for(const side of [-1,1]){
       const Z=5*side
       b.quad([p.x,p.y,Z],[x,y,Z],[x,lo,Z],[p.x,p.lo,Z],wood)
       b.rod([p.x,p.lo,Z],[x,lo,Z],.52,.52,edge,.35)
       b.rod([p.x,p.y,Z],[x,y,Z],.53,.53,ink)
       b.rod([p.x,p.y+1.8,Z],[x,y+1.8,Z],.21,.21,gold,.45)
       b.rod([x,lo,Z],[x,y+2.25,Z],.31,.29,shadow)
       b.rod([x,y+2.24,Z],[x,y+2.64,Z],.37,0,gild,.66)
       const part=u=>[p.x+(x-p.x)*u,((p.lo+p.y)*(1-u)+(lo+y)*u)*.5,Z+side*.11]
       const diamond=part(.5)
       b.quad(part(.17),[diamond[0],diamond[1]+1.34,diamond[2]],part(.83),[diamond[0],diamond[1]-1.34,diamond[2]],edge,.46)
       b.rod([p.x,p.y-.72,Z],[x,y-.72,Z],.16,.16,gild,.63)
       b.rod([p.x,p.lo+.65,Z],[x,lo+.65,Z],.16,.16,gild,.56)
       if(detail)b.rod([p.x,p.y+.76,Z],[x,y+.76,Z],.16,.16,wood)
       if(i%2===0){
         const drop=i%4===0?4.8:3.2
         b.rod([x,lo,Z],[x,lo-drop,Z],.066,.048,shadow)
         b.rod([x,lo-drop,Z],[x,lo-drop+1.8,Z],.62,.77,lamp,2.23,6)
         b.rod([x,lo-drop,Z],[x,lo-drop-1.81,Z],.14,0,wood,.28)
       }
     }
   }
   p=q
 }
 for(const side of [-1,1]){
   const x=side*span
   const y=profile(x)
   b.box(x,y-2,0,19,5,24,ink)
   for(const dx of [-4.7,4.7])for(const z of [-5,5]){
     b.rod([x+dx,-.5,z],[x+dx,y,z],4.4,2.5,shadow,0,6)
     for(let h of [4,14,35])b.rod([x+dx,h,z],[x+dx,h+.91,z],4,4,edge,.54,6)
   }
   pagoda(b,x,y,0,high?13:16,high?4:2,detail)
   if(!high)falls(mist,x-side*3,y-4,13,5.6,-4*side)
 }
 if(high)pagoda(b,0,profile(0),0,10.5,2,detail,1.6)
 return [b.geometry(),mist.geometry()]
}

// The far karst stacks are a separate, light-weight skyline. Its motion
// relative to the pagodas carries the scale even directly under a bridge.
function stacks(seed){
 const rand=rng(seed),b=batch()
 function needle(x,z,h,w,near){
   const n=near?11:7,height=near?9:6
   const seed0=rand()*97
   const offset=rand()-.55
   let prev
   for(let k=0;k<=height;k++){
     let f=1-(1-k/height)**1.56
     const centre=x+w*offset*(1.-f)
     const q=[]
     for(let i=0;i<n;i++){
       let t=TAU*i/n
       const ripples=noise(Math.cos(t)*1.88+seed0,Math.sin(t)*2.1+f)
       const shade=noise(i*43.1+seed0,k*.74)
       const rough=.44+.62*ripples+.42*shade
       const r=.01+w*rough*(1.46-.91*f)*(1-f**5)**.44
       q.push([centre+Math.cos(t)*r,-5+(h+5)*f+(shade-.5)*h*.114,z+Math.sin(t)*r])
     }
     if(prev)for(let k=0;k<n;k++){
       const i=(k+1)%n
       b.quad(prev[k],prev[i],q[i],q[k],0x49455d,5)
     }
     prev=q
   }
 }
 for(let i=0;i<16;i++){
   const side=i%2?1:-1,d=135+rand()**1.18*276,x=d*side,z=rand()*330
   const h=(14+.403*d)*(.36+rand()*.85),w=14+rand()*23
   needle(x,z,h,w,true)
   for(let j=0;j<5;j++){
     const r=w*(.24+.51*rand())
     const X=x+side*w*(rand()-.29)*2.22,Z=z+(rand()-.5)*w*2.43
     const y=h*(.31+rand()*.72)
     needle(X,Z,y,r,false)
     // A few improbably placed pines, with a flattened crown and a leaning trunk.
     const size=1.9+rand()*7.41
     const dx=(rand()-.5)*size
     b.rod([X,y-size*.43,Z],[X+dx,y+size*.58,Z],size*.088,size*.028,0x27192e,0,3)
     for(let m=0;m<3;m++){
       const u=X+dx*(1.-.3*m)+(rand()-.5)*size*1.2
       const wid=size*(.38+.39*rand())
       crown(b,rand,u,y+size*(.57-.24*m),Z,wid,.31*size,wid,0x203948,false)
     }
   }
 }
 return [b.geometry(),null]
}

const vs=`
attribute vec4 pigment;
varying vec4 base;
varying vec3 P;
varying vec2 q;
void main(){
 base=pigment;q=uv;
 vec4 world=modelMatrix*vec4(position,1.);
 P=world.xyz;
 gl_Position=projectionMatrix*viewMatrix*world;
}`

const fs=`
varying vec4 base;
varying vec3 P;
varying vec2 q;
uniform sampler2D cloud,cliff,pearl;
uniform float clock;
vec3 fogged(vec3 c,float d){
 vec3 direction=normalize(P-cameraPosition);
 float facing=pow(max(0.,-direction.z),9.);
 vec3 haze=mix(vec3(.212,.093,.255),vec3(.89,.312,.291),facing);
 haze=mix(haze,vec3(.513,.225,.366),smoothstep(290.,730.,d));
 float low=exp(-max(0.,P.y)*.074);
 haze+=vec3(.27,.166,.139)*low;
 float f=1.-exp(-d*(.00085+.00118*low)-d*d*.00000238);
 return mix(c,haze,f);
}`

const hard=fs+`
void main(){
 if(P.y<-.02)discard;
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));
 vec3 ray=P-cameraPosition;
 float d=length(ray);
 float kind=base.a;
 vec3 sun=normalize(vec3(-.54*sign(P.x),.59,-1.));
 float s=max(0.,dot(n,sun));
 vec3 sky=vec3(.31,.34,.56)*(.97+n.y*.53);
 vec3 c=base.rgb*(sky+vec3(1.65,.852,.37)*s);
 vec2 uv=vec2(P.x+P.z*.74,P.y-P.x*.13);
 if(kind<2.5){
   c+=base.rgb*kind;
 }else if(kind<3.5){
   vec2 p=abs(fract(q)-.5);
   float slat=1.-smoothstep(.421,.464,max(p.x,p.y));
   float lines=step(.46,abs(fract(q.x*4.)-.5))*.73+step(.453,abs(fract(q.y*3.)-.5))*.72;
   float distanceFade=smoothstep(90.,306.,d);
   float lit=mix(slat*(1.-min(1.,lines)),.59,distanceFade);
   c=base.rgb*(.13+lit*(1.15+.53*sin(floor(q.x)*5.37+P.z*.1)));
 }else if(kind<4.5){
   float under=step(n.y,.0);
   float tile=.74+.26*sin(q.x*25.132);
   c*=mix(tile,1.,smoothstep(48.,135.,d));
   c=mix(c,vec3(.024,.009,.029),under*.84);
 }else{
   vec4 a=texture2D(cloud,uv*.043);
   vec4 b=texture2D(cloud,uv*.219+a.rr*.054);
   if(kind<5.5){
     vec4 veins=texture2D(cloud,uv*vec2(.16,.015)+.13*a.rr);
     vec3 normal=normalize(n+(b.gbr-.5)*.97+(veins.gbr-.5)*.65);
     float light=smoothstep(.22,.91,dot(normal,sun));
     float cracks=smoothstep(.24,.66,veins.r*.71+a.r*.19+b.a*.31);
     vec2 wall=vec2(.77*P.x+P.z*.65,P.y-.06*P.x);
     vec3 coords=P*vec3(.033,.028,.033);
     vec3 wt=pow(abs(n),vec3(2.8));
     wt/=dot(vec3(1.),wt);
     float grain=texture2D(cliff,coords.zy).g*wt.x+texture2D(cliff,coords.xy).g*wt.z+texture2D(cliff,coords.xz).g*wt.y;
     float lichen=texture2D(cliff,wall*.093).g;
     float relief=pow(2.04*(.8*grain+.2*lichen),4.3);
     vec3 stone=base.rgb*(.18+cracks*1.65)*(.45+.86*b.r);
     c=stone*(sky*.9+light*vec3(2.9,1.61,.83));
     c+=vec3(.395,.117,.076)*pow(light,3.)*a.a;
     c*=.19+1.33*relief;
     c=mix(c,c*vec3(.18,.91,.41),.72*smoothstep(.48,.96,n.y+.6*a.a-.4));
     c*=.81+.19*smoothstep(.02,1.5,P.y);
     c+=vec3(.41,.36,.63)*(1.-smoothstep(.0,.43,P.y))*a.a;
   }else{
     float brightness=clamp((.45+a.r)*(.07+b.a*1.61),.36,1.65);
     c=base.rgb*(vec3(.64,.51,.81)*(.85+.35*n.y)+s*vec3(1.33,.76,.42))*brightness;
     c+=vec3(.18,.041,.035)*base.r*(.5+a.a);
     if(kind>6.5){
       vec4 leaves=texture2D(cloud,uv*.733);
       if(.4*leaves.r+.4*a.a+.2*b.a<.315)discard;
       c*=.35+smoothstep(.23,.72,leaves.r*.73+a.a*.46)*1.31;
       c+=base.rrr*vec3(.51,.11,.24)*smoothstep(.46,.75,leaves.a);
     }
   }
 }
 float rim=pow(1.-clamp(dot(n,normalize(-ray)),0.,1.),3.);
 c+=vec3(.17,.07,.037)*rim*max(0.,n.y);
 c=fogged(c,d);
 if(d>523.){
   // Match the sky's angular projection so far silhouettes fade out smoothly,
   // including their inverted views in the planar reflection.
   vec3 rd=normalize(ray);
   vec2 dir=vec2(atan(rd.x,-rd.z),asin(rd.y));
   vec2 st=vec2(.5,.015)+dir*vec2(.57,1.68);
   float density=texture2D(cloud,st*vec2(1.6,1.)+vec2(clock*.009,.0)).r;
   st.y+=.003*(density-.5);
   vec3 bg=texture2D(pearl,st).rgb*vec3(.955,.876,1.04);
   bg=mix(bg,vec3(.089,.007,.104),smoothstep(.95,1.24,st.y));
   bg+=vec3(.22,.078,.062)*exp(-3.5*abs(st.y-.19))*density;
   bg=mix(bg,vec3(1.1,.37,.315),1.-smoothstep(-.075,.085,st.y));
   c=mix(c,bg,smoothstep(523.,777.,d));
 }
 gl_FragColor=vec4(c,1.);
}`

const spray=fs+`
void main(){
 vec2 uv=q;
 float d=length(P-cameraPosition);
 vec3 c=vec3(.66,.819,1.);
 float a=0.;
 if(base.a<1.5){
   float u=q.x+.011*sin(q.y*41.-clock*4.+P.x*2.4);
   vec4 rnd=texture2D(cloud,vec2(u*1.579+P.x*.047,q.y*.096-clock*.028));
   vec4 bands=texture2D(cloud,vec2(u*5.8,q.y*.61-clock*.67));
   float strands=smoothstep(.17,.77,rnd.r*.69+bands.r*.51);
   float edges=1.-smoothstep(.28,.54,abs(u-.5)+.18*(rnd.a-.5));
   vec4 drops=texture2D(cloud,vec2(u*11.4,q.y*1.75-clock*1.33));
   strands*=.57+smoothstep(.26,.78,drops.a);
   a=edges*strands*(.81+.23*q.y)*(1.-.52*smoothstep(.72,.99,q.y));
   c=mix(vec3(.21,.43,.68),vec3(.96,.91,1.45),bands.a*1.12);
   c+=vec3(.54,.29,.18)*smoothstep(.43,.71,rnd.r)*(1.-q.y);
 }else if(base.a<2.5){
   vec4 foam=texture2D(cloud,uv*.51+vec2(clock*.044,-clock*.087));
   float l=length(vec2((uv.x-.5)*1.53,uv.y+.06));
   a=(1.-smoothstep(.06,.93,l))*(foam.r+.28)*.72;
 }else{
   float l=length(q-.5)*2.;
   float wave=l*23.-clock*8.+texture2D(cloud,P.xz*.071).r*5.;
   a=pow(max(0.,1.-l),1.45)*(.62+.31*sin(wave));
 }
 gl_FragColor=vec4(fogged(c,d),a*(1.-smoothstep(310.,627.,d)));
}`

export function createIsles(scene,map,pearl){
 const precinct=new T.Group()
 precinct.name='绯樱天阙'
 precinct.visible=false;scene.add(precinct)
 const rock=scene.userData.minerals||new T.TextureLoader().load(cliffFile)
 rock.wrapS=rock.wrapT=T.MirroredRepeatWrapping
 rock.anisotropy=4
 if(!pearl){
   pearl=new T.TextureLoader().load(pearlFile)
   pearl.colorSpace=T.SRGBColorSpace;pearl.wrapS=T.MirroredRepeatWrapping
 }
 const uniforms={cloud:{value:map},cliff:{value:rock},clock:{value:0},pearl:{value:pearl}}
 const mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:hard,uniforms,side:T.DoubleSide})
 const mist=new T.ShaderMaterial({vertexShader:vs,fragmentShader:spray,uniforms,side:T.DoubleSide,transparent:true,depthWrite:false})
 mist.forceSinglePass=true
 const designs=[
   {seed:33,w:19,y:19,depth:38,floors:4,size:11,trees:4,flow:true},
   {seed:61,w:17,y:4,depth:19,floors:0,trees:5},
   {seed:86,w:20,y:46,depth:30,floors:2,size:9,trees:4,wide:1.53,flow:true},
   {seed:427,w:22,y:5,depth:21,floors:5,size:14,trees:3,pine:.67},
   {seed:42,w:22,y:28,depth:21,floors:0,flow:true,trees:5},
   {seed:268,w:12,y:7,depth:13,floors:1,size:7,trees:4},
   {seed:127,w:18,y:57,depth:34,floors:3,size:10,trees:4,pine:.52}
 ]
 const pool=designs.map(p=>[island(p,true),island(p,false)])
 for(let high of [false,true])pool.push([bridge(true,high),bridge(false,high)])
 const cells=[]
 function place(parts,x,z,yaw,scale,type){
   const group=new T.Group()
   group.position.set(x,0,-z)
   group.rotation.y=yaw;group.scale.setScalar(scale)
   let lod
   for(let [solid,mistGeo] of parts){
     const layer=new T.Group()
     layer.add(new T.Mesh(solid,mat))
     if(mistGeo){
       const m=new T.Mesh(mistGeo,mist);m.renderOrder=2
       layer.add(m)
     }
     if(!lod){
       lod=new T.LOD();group.add(lod);lod.autoUpdate=false
     }
     lod.addLevel(layer,lod.levels.length===0?0:230)
   }
   group.visible=false;precinct.add(group)
   cells.push({group,lod,z,type,scale,x})
 }
 // Each stretch has a distinct silhouette. x values keep the central lane clear.
 for(let [n,x,z,rot=0,k=1] of [
   [1,70,3640],[0,-75,3730,.11,1.1],[2,104,3780,-.14,1.26],
   [3,76,3928,-.48,1.12],[4,-87,3985,.25,1.42],[5,-60,4093,.31,.92],
   [6,111,4140,-.09,1.51],[1,79,4235,-.18,1.37],[2,-82,4329,.24,1.18],
   [5,61,4395,-.42],[7,0,4520,.067],
   [0,103,4660,-.19,1.66],[1,-74,4710,.35,1.34],[4,79,4820,-.24],
   [3,-95,4938,.32,1.68],[6,82,4970,0,.96],[5,63,5084,-.3],
   [2,-88,5120,.21,1.24],[4,110,5248,-.45,1.68],[0,-67,5350,.39,.88],
   [1,80,5440,-.02,1.3],[2,122,5500,-.17,1.73],[6,-88,5553,.35,1.41],
   [1,-64,5696,.25,.9],[3,90,5765,-.28,1.34],[8,0,5950,-.11],
   [1,77,6080,-.3,1.28],[0,-94,6135,.47,1.46],[6,111,6240,-.09,1.44],
   [4,-120,6375,.25,1.86],[5,68,6435,-.14,1.1],[2,92,6550,-.41,1.34],
   [3,-75,6665,.32,1.14],[1,74,6720,-.13,1.22],[2,-115,6800,.24,1.89],
   [0,124,6890,-.28,1.76],[4,-85,7065,.22],[6,89,7195,-.13,1.23],
   [0,-126,7300,.16,1.81],[3,142,7400,-.26,2.2]
 ])place(pool[n],x,z,rot,k,0)
 const distant=Array.from({length:4},(_,i)=>[stacks(2285+i*23461)])
 for(let i=0;i<15;i++)place(distant[i%4],0,3900+i*330,0,1,1)
 return (t,r,visible)=>{
   precinct.visible=!!visible
   if(!visible)return
   uniforms.clock.value=t
   for(const {group,lod,z,type,scale,x} of cells){
     const d=z-r.s
     group.visible=d>(type?-70:-62)&&d<(type?1130:865)
     if(!group.visible||lod.levels.length===1)continue
     const full=d*d+(x-r.x)**2<(203+scale*19)**2
     lod.levels[0].object.visible=full;lod.levels[1].object.visible=!full
   }
 }
}
