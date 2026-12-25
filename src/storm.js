import * as T from 'three'
import {rng,clamp} from './noise.js'

// The moving squall passes once per storm cycle. The city, sky and plasma
// channel all use the same envelope; a long cool afterglow follows the strike.
const TAU=2*Math.PI, {sin,cos}=Math
export function strike(t){
 const cycle=Math.floor((t+1.7)/7.83)
 return {cycle,age:t+1.7-cycle*7.83-1.07-.86*sin(cycle*4.144)}
}
export function stormFlash(t){
 const {age}=strike(t)
 return Math.max(0,.95*Math.exp(-Math.abs(age)*14)+.48*Math.exp(-Math.abs(age-.242)*12)+.17*Math.exp(-Math.abs(age-.29)*3.2))
}
const navy=[.012,.027,.066],titanium=[.063,.109,.18],glass=[.016,.056,.099],
   pearl=[.45,1.32,2.2],ice=[.013,1.16,2.82],blue=[.13,.28,2.19],
   pink=[2.28,.016,.63],red=[3.05,.057,.13],lilac=[1.11,.26,2.4],gold=[2.72,.94,.15]
// Parametric facades use a stable floor grid rather than screen-space noise.
function material(map){
 return new T.ShaderMaterial({
   side:T.DoubleSide,
   uniforms:{clock:{value:0},flash:{value:0},rainTex:{value:map}},
   vertexShader:`attribute vec4 ink;
     varying vec4 vInk;
     varying vec3 vN;
     varying vec3 pos;
     varying vec2 q;
     varying float depthFog;
     void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       vInk=ink;q=uv;pos=p.xyz;
       vN=mat3(modelMatrix)*normal;
       float d=length(p.xyz-cameraPosition);
       p.y-=301.*smoothstep(618.,737.,abs(p.z-cameraPosition.z));
       depthFog=1.-exp(-.00345*max(d-17.,0.));
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
   fragmentShader:`varying vec4 vInk;
     varying vec3 vN;
     varying vec3 pos;
     varying vec2 q;
     varying float depthFog;
     uniform sampler2D rainTex;
     uniform float clock,flash;
     float hash(vec2 v){
       vec3 a=fract(v.xyx*vec3(.1031,.11369,.13787));
       a+=dot(a,a.yzx+19.19);
       return fract((a.x+a.y)*a.z);
     }
     void main(){
       vec3 N=normalize(vN);
       vec3 V=normalize(cameraPosition-pos);
       float d=length(cameraPosition-pos);
       float side=dot(abs(N),vec3(.73,.47,.23));
       float e=vInk.a;
       vec3 col=vInk.rgb;
       if(e<.5){
         vec2 p=vec2(N.z*pos.x-N.x*mod(pos.z,1024.),pos.y);
         float sheen=texture2D(rainTex,p*vec2(.027,.009)).r;
         float rim=pow(1.-clamp(abs(dot(V,N)),0.,1.),3.);
         col*=(.18+.52*side)*(.51+sheen*.63);
         float eave=exp(-min(q.y,1.-q.y)*68.);
         vec3 wet=mix(vec3(.019,.054,.137),vec3(.09,.024,.105),smoothstep(.53,.81,sheen));
         col+=wet*pow(sheen,1.9)*(.65+rim*2.)+vec3(.023,.052,.104)*eave;
         col+=vec3(.024,.056,.124)*(rim*.77+flash*.85)*side;
         if(e<-.5){
           vec2 grid=vec2(p.x*.71,pos.y*.49);
           grid.x+=floor(e)*.67;
           vec2 win=floor(grid),fv=abs(fract(grid)-.5);
           float band=hash(floor(win/vec2(5.,2.)));
           float light=hash(win);
           float lit=(.17+.57*band)*smoothstep(.36,.73,light);
           float haze=smoothstep(114.,309.,d);
           vec2 aa=clamp(fwidth(grid)*.45,.001,.15);
           vec2 b=1.-smoothstep(vec2(.412,.193)-aa,vec2(.412,.193)+aa,fv);
           float panes=mix(b.x*b.y,.245,haze)*step(.18,band);
           vec3 lamp=mix(vec3(.045,.38,.96),vec3(.44,.93,1.64),band);
           if(e< -1.5)lamp=mix(vec3(.142,.22,.86),vec3(1.2,.17,.47),band);
           if(e< -2.5)lamp=mix(vec3(.31,.145,.07),vec3(1.31,.43,.12),band);
           col+=lamp*(panes*lit+.009*band);
           float slit=1.-smoothstep(.014,.026,abs(fract(grid.y/5.)-.14));
           col+=lamp*slit*.22;
         }
       }else if(e<1.5){
         col*=.8+.21*sin(.143*pos.y+.075*pos.z-2.1*clock);
       }else if(e<2.5){
         col*=.35+.74*smoothstep(.07,.23,sin(5.*clock+pos.z*.18));
       }else if(e>3.5){
         vec2 p=q*2.-1.;
         float r=length(p);
         if(r>1.)discard;
         float ang=atan(p.y,p.x);
         float t=clock*sign(pos.x);
         float polar=ang*5.09296;
         float blades=smoothstep(.17,.32,fract(polar+r*2.-t*2.));
         float segments=smoothstep(.12,.19,fract(polar));
         float nodes=step(.67,fract(.25*polar+t*.88));
         float coils=exp(-43.*abs(r-.856));
         float cores=exp(-14.*abs(r-.34));
         float hub=exp(-13.*r);
         float rotor=step(.43,r)*step(r,.806);
         vec3 metal=vec3(.022,.048,.093);
         vec3 inner=vec3(2.3,.26,.06);
         vec3 light=col;
         col=metal*(.47+rotor*(blades+.42)+segments*.7);
         col+=light*(coils*(.08+segments*1.72)+exp(-77.*abs(r-.965))*.91);
         col+=light*(exp(-118.*abs(r-.748))*nodes*2.+exp(-74.*abs(r-.536))*.74)*blades;
         col+=inner*(cores*(.56+.49*blades)+hub*3.)+vec3(.51,.72,1.)*pow(1.-r,7.);
         col+=exp(-96.*abs(r-.124))*vec3(.97,.83,.54);
         col+=vec3(.17,.39,.74)*rotor*step(.87,fract(polar+r*2.-t*2.));
       }else{
         vec2 p=q*2.-1.;
         vec2 a=vec2(p.x,p.y*2.);
         float k=sin(clock*.57+pos.z*.003);
         float orbit=length(a-vec2(.0,.42*k));
         vec2 xy=a-vec2(.0,.42*k);
         float phi=atan(xy.y,xy.x);
         float net=0.;
         for(int i=0;i<4;i++){
           float j=float(i);
           float w=.44+j*.123+.085*cos(phi*4.+clock*1.73+j);
           net+=exp(-55.*abs(orbit-w));
         }
         float v=1.-smoothstep(.39,.42,orbit);
         float cut=.39+.61*smoothstep(.0,.4,sin(p.y*56.-clock*2.5));
         float border=smoothstep(.945,.974,max(abs(p.x),abs(p.y)));
         vec3 hi=vec3(.2,1.6,2.1);
         col=col*(.09+.34*exp(-orbit*2.)+net*.7+v*cut*.72)+hi*(border*.65+.6*exp(-42.*abs(orbit-.426)));
         col*=.83+.17*sin(pos.y*7.+clock*3.);
       }
       float f=depthFog*(.89+.11*exp(-.086*max(pos.y,0.)));
       vec3 haze=mix(vec3(.058,.169,.337),vec3(.019,.057,.183),smoothstep(.0,95.,pos.y));
       haze+=vec3(.073,.112,.23)*flash;
       haze+=vec3(.089,.009,.1)*exp(-abs(pos.y)*.065)*(.54+.45*cos(pos.z*.016));
       col=mix(col,haze,f);
       gl_FragColor=vec4(col,1.);
     }`
 })
}
// All solid forms in a city block share one indexed geometry.
function assembly(){
 const points=[],hues=[],uv=[],idx=[]
 function quad(a,b,c,d,ink,e=0){
   const start=points.length/3
   points.push(...a,...b,...c,...d)
   for(let i=0;i<4;i++)hues.push(...ink,e)
   idx.push(start,start+1,start+2,start,start+2,start+3)
   uv.push(0,0,1,0,1,1,0,1)
 }
 function box(x,y,z,w,h,d,c,e=0,top=1,shift=0,skew=0){
   let a=x-w*.5,b=x+w*.5,r=z+d*.5,l=z-d*.5,u=y-h*.5,v=y+h*.5
   let A=[[a,u,l],[b,u,l],[b,u,r],[a,u,r]]
   let B=A.map(([i,j,k])=>[(i-x)*top+x+shift,v,(k-z)*top+z+skew])
   for(let i=0;i<4;i++){let j=(i+1)%4;quad(B[i],B[j],A[j],A[i],c,e)}
   quad(...B,c,e);quad(...A,c,e)
 }
 function plate(x,y,z,w,h,d,c,e,corner=.19,taper=.87){
   let f=w*.5,k=d*.5,g=corner*Math.min(w,d)
   const ring=[[f,k-g],[f-g,k],[-f+g,k],[-f,k-g],[-f,-k+g],[-f+g,-k],[f-g,-k],[f,-k+g]]
   const A=ring.map(([a,b])=>[x+a,y,z+b])
   const B=ring.map(([a,b])=>[x+a*taper,y+h,z+b*taper])
   for(let i=0;i<8;i++){
     const j=(i+1)%8
     quad(A[i],A[j],B[j],B[i],c,e)
   }
   for(const R of [A,B]){
     quad(R[0],R[3],R[4],R[7],c)
     quad(R[0],R[1],R[2],R[3],c)
     quad(R[4],R[5],R[6],R[7],c)
   }
 }
 function finish(){
   const g=new T.BufferGeometry()
   for(const [name,a,n] of [['position',points,3],['ink',hues,4],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,n))
   g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
   return g
 }
 return {quad,box,plate,finish}
}

function highrise(b,sign,z,random,accent,near){
 const {box,plate,quad}=b
 const tint=random()<.41?accent:random()<.6?ice:blue
 const flavor=random(),glazing=flavor<.15?-3:flavor<.47?-2:-1
 const w=near?13+random()*18:25+random()*43
 const deep=near?10+random()*20:19+random()*37
 const side=near?51+random()*33:112+random()*73
 const x=sign*(side+w*.5),i=sign*side
 const h=near?13+random()**2*102:55+random()*174
 const trim=random()*.14+.08
 const k=.82+random()*.18
 plate(x,-3,z,w,h+4,deep,glass,glazing,trim,k)
 const crown=h*.78
 plate(x,crown,z,w*(k+.085),h*.18,deep*(k+.082),navy,glazing,trim,.975)
 plate(x,crown-.7,z,w*(k+.102),.55,deep*(k+.1),tint,1,trim,1)
 const terminal=random()*h*.23
 plate(x,h+1,z,w*.62,terminal+1,deep*.62,navy,-1,.28,.67)
 if(flavor>.5){
   box(x,h+terminal+10,z,.64,18,.66,titanium,0,.36)
   box(x,h+terminal+19,z,1.04,1.4,1.04,red,2)
 }
 if(!near)return
 plate(x,1,z,w+1.4,5,deep+1.3,navy,0,.15,.96)
 plate(x,1.4,z,w+1.9,.42,deep+1.5,tint,1,.15,.99)
 const spine=x+w*.5*(1-2*trim)*.84
 for(let t=0;t<2;t++){
   const p=t?spine:x-w*.5*(1-2*trim)*.84
   box(p,crown*.5,z+deep*.455,1.4,crown+5,deep*.19,titanium)
   box(p,crown*.5,z+deep*.556,.5,crown-2,.46,t?ice:tint,1)
   box(i,crown*.5,z+(t?1:-1)*deep*.29,2,crown,1.4,navy)
   box(i-sign*1.03,crown*.5,z+(t?1:-1)*deep*.29,.33,crown*.88,.72,tint,1)
 }
 if(h>45&&random()<.64){
   const y0=10+random()*6,y1=y0+Math.min(44,h*.52)
   const edge=Math.min(17,.84*deep)
   const j=i-sign*1.71
   quad([j,y0,z-edge*.5],[j,y0,z+edge*.5],[j,y1,z+edge*.5],[j,y1,z-edge*.5],random()<.6?pink:ice,3)
   const r=deep*.566+z
   quad([x-.23*w,y0,r],[x+.23*w,y0,r],[x+.23*w,y1,r],[x-.23*w,y1,r],tint,3)
 }else if(h>32){
   for(let n=0;n<4;n++)
     plate(x,crown-2.2*n-5,z,w+1.2,.31,deep+1, n===0?pearl:tint,1,trim,.99)
 }
}
// Vast viaducts carry trains above the flight path. Blue pairs, asymmetric
// suspension spans and cable fans mark the different sections of the city.
function viaduct(b,z,c,a){
 const {box,plate}=b
 const height=57+a*14
 box(0,height,z,206,3,11,navy)
 box(0,height+2.55,z,206,1.8,5.1,glass,-1)
 for(let j=0;j<2;j++){
   box(0,height+j*3.6-1.37,z+5.63,206,.31,.21,j?blue:c,1)
   box(0,height-1.63,z+(j?3.97:-3.97),206,.33,.58,ice,1)
 }
 for(let j=-5;j<6;j++){
   box(j*15,height-.3,z,1.5,4.66,12,navy,0,1,2.7)
   box(j*15,height-2.7,z+2,1,.51,4,j%2?pink:ice,1)
 }
 for(let sign of [-1,1]){
   let x=sign*62
   plate(x,-2,z,22,8,27,navy,0)
   plate(x,2,z,23,.67,28,c,1)
   box(x,26,z,13,53,16,glass,-1,.82,-sign*6)
   box(x,29,z+8.53,1.28,49,.29,c,1,.89,-sign*5.7)
   box(x,33,z+8.53,.91,42,.37,pearl,1,.81,-sign*5.7)
   box(x,42,z,7,15,14,navy,0,1,-sign*4)
   box(sign*55,47,z,7.75,7.2,12,glass,0,.93,-sign*7)
   plate(x,height+1,z,6.8,44,8,navy,0,.2,.33)
   box(x,height+18,z+2.7,.61,33,3.24,c,1)
   box(x,height+45,z,1.52,1.23,1.5,red,2)
   for(let j=0;j<7;j++){
     const width=12+j*7.6,h=16+j*3.7
     box(x-sign*width,height+h*.5+2.9,z+2,.42,h,.42,pearl,0,1,sign*width)
   }
 }
}
function block(index){
 const rand=rng(52991+index*111),b=assembly(),{box,plate}=b
 const neon=[pink,lilac,ice,blue,gold,pink,ice,lilac][index%8]
 for(let side of [-1,1]){
   // Irregular reaches of coastline open to show the distant panorama.
   for(let i=0;i<9;i++){
     if(index===6&&i<7)continue
     if(index===5&&i>3)continue
     if(index%4!==2&&rand()<.18)continue
     if(index%4===1&&side<0&&i<5)continue
     highrise(b,side,-i*40-21+rand()*12,rand,neon,true)
   }
   for(let i=0;i<7;i++)highrise(b,side,-i*51-11,rand,neon,false)
   // Flood barriers and parallel light rails are meant to be seen at speed.
   let p=51*side
   for(let i=0;i<6;i++){
     let z=-i*60-30
     if(rand()<.32)continue
     box(p,1,z,7,5,57,navy)
     box(p,3.5,z,4,.64,55,titanium)
     box(p-side*3.67,1.69,z,.37,.42,56,neon,1)
     box(p-side*3.9,2.8,z,.36,.27,57,ice,1)
     for(let j=0;j<4;j++){
       box(p,3.5,z+j*14-21,.55,6.7,.54,titanium)
       box(p-side*.5,6.85,z+j*14-21,2.63,.53,.89,pearl,1)
     }
   }
   // Skytrain track parallel to the water. Cantilever brackets and balustrades.
   if(index!==5&&index!==6&&(index+(side===1?1:0))%4!==0){
     let lane=53.6*side,h=side<0?19:28
     box(lane,h,-180,10,1.54,360,navy)
     box(lane-side*5.1,h+.19,-180,.43,.41,360,side>0?ice:pink,1)
     for(let i=0;i<6;i++){
       let z=-31-i*60
       box(lane,h*.5,z,3,h,4,titanium,0,.83,side*1.3)
       plate(lane,h-4,z,6,3.75,7,navy,0,.16,1.73)
       box(lane-side*2.8,h-3.7,z,.43,1,4,neon,1)
     }
   }
 }
 if(index===6){
   const z=-67
   box(0,81,z,193,6,21,navy)
   box(0,78,z+10.8,189,.78,.83,ice,1)
   box(0,82,z+10.8,189,.39,.83,pink,1)
   for(let dir of [-1,1]){
     const x=dir*83,y=40,R=34
     plate(x,-3,z-4,62,16,52,navy,0,.17,.91)
     plate(x,3,z-4,62,.63,53,pink,1,.17,.94)
     plate(x,10,z-5,59,74,38,navy,-1,.18,.91)
     plate(x,79,z,28,32,26,glass,-1,.19,.58)
     plate(x,85,z,26,2.1,30,ice,1,.19,.97)
     plate(x,107,z,21,.64,22,pink,1)
     box(x,117,z,1.4,24,1,pearl,1)
     for(let u of [-1,1]){
       const out=x+u*27
       box(out,40,z+3,3,44,9,titanium)
       box(out,40,z+8.5,.72,46,.8,pink,1)
     }
     for(let j=0;j<32;j++){
       const a=j*TAU/32,h=(j+1)*TAU/32
       const point=(a,d,s)=>[x+sin(a)*d,y+cos(a)*d,z+s]
       b.quad(point(a,R,19),point(h,R,19),point(h,R,-5),point(a,R,-5),j%4?navy:titanium)
       b.quad(point(a,R+.28,14),point(h,R+.28,14),point(h,R+.28,13),point(a,R+.28,13),ice,1)
       b.quad(point(a,R,19),point(h,R,19),point(h,R-2,21),point(a,R-2,21),j%4?titanium:navy)
       b.quad(point(a,R-2,21),point(h,R-2,21),point(h,R-2,16),point(a,R-2,16),j%3?navy:ice,j%3?0:1)
     }
     b.quad([x-R,y-R,z+16],[x+R,y-R,z+16],[x+R,y+R,z+16],[x-R,y+R,z+16],ice,4)
   }
 }
 if(index%3===1)viaduct(b,-252,neon,index%2)
 return b.finish()
}
function traffic(root){
 const count=42,anchor=new T.Object3D()
 const geometry=new T.BoxGeometry()
 const cars=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({fog:false}),count*5)
 root.add(cars);cars.frustumCulled=false;cars.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const tint=new T.Color(),seeds=rng(1665)
 const train=Array.from({length:count},(_,n)=>({dir:n%2?1:-1,z:seeds()*520,y:seeds()*22,w:seeds()*1.5+1,offset:seeds(),s:seeds()*26+22}))
 return (t,r)=>{
   let i=0
   function car(x,y,z,w,h,d,c){
     anchor.position.set(x,y,z);anchor.scale.set(w,h,d);anchor.updateMatrix()
     cars.setMatrixAt(i,anchor.matrix)
     cars.setColorAt(i++,tint.setRGB(...c))
   }
   for(let j=0;j<train.length;j++){
     const a=train[j],dir=a.dir
     const cross=j<12
     const x=cross?dir*((a.z+a.s*t)%256-128):dir*(49.14+a.offset*3.7)
     const y=cross?49+a.y:(dir>0?31:21)+a.offset*2.4
     const z=cross?-r.s-((a.z-r.s%520+520)%520):-r.s-((a.z-r.s%520+dir*a.s*t%520+1040)%520)+16
     let k=a.w*clamp((520+r.s+z)/140)
     const lit=dir>0?red:ice
     if(cross){
       car(x,y,z,k*3,k*.69,k*1.47,titanium)
       car(x-dir*4*k,y,z,8*k,.17*k,.41*k,lit)
       car(x+dir*1.55*k,y,z,k*.42,.39*k,1.44*k,pearl)
     }else{
       car(x,y,z,1.3*k,.72*k,3*k,navy)
       car(x,y+.32*k,z,1.04*k,.32*k,1.92*k,glass)
       car(x,y,z+1.56*k,1.54*k,.33*k,.21*k,lit)
       car(x+dir*.59*k,y,z+dir*4*k,.106*k,.092*k,k*8,lit)
       car(x-dir*.59*k,y,z+dir*4*k,.106*k,.092*k,k*8,lit)
     }
   }
   cars.count=i;cars.instanceMatrix.needsUpdate=cars.instanceColor.needsUpdate=true
 }
}


// Camera-relative, velocity-stretched rain. The water-level droplets leave
// brief rings, animated independently at the fixed point where they land.
function showers(root){
 const n=matchMedia('(pointer:coarse)').matches?1460:2800
 const rand=rng(53002)
 let g=new T.BufferGeometry()
 const seed=new Float32Array(n*2*3),pair=new Float32Array(n*2)
 for(let i=0;i<n;i++){
   const p=[rand(),rand(),rand()]
   seed.set(p,i*6);seed.set(p,i*6+3);pair[2*i]=1
 }
 g.setAttribute('position',new T.BufferAttribute(seed,3))
 g.setAttribute('end',new T.BufferAttribute(pair,1))
 const u={t:{value:0},anchor:{value:new T.Vector3()},velocity:{value:0},flash:{value:0}}
 const mat=new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:u,
   vertexShader:`uniform float t,velocity,flash;
     uniform vec3 anchor;
     varying vec3 color;
     attribute float end;
     void main(){
       float speed=1.+.26*position.x;
       float d=fract(position.z+anchor.z/63.)*63.;
       float x=fract(position.x-t*.088)*74.-37.;
       float y=fract(position.y-t*speed*.938)*44.-19.;
       float k=fract(102.33*position.z+position.x*223.);
       float r=1.-end;
       vec3 p=vec3(x,y,-d+5.)+anchor;
       p+=vec3(-.25,-1.04,velocity*.011)*r*(.38+k*.7);
       float a=(.038+k*.146)*smoothstep(.0,.6,p.y)
         *smoothstep(0.,6.,d)*(1.-smoothstep(38.,62.,d));
       color=vec3(.39,.71,1.12)*a*(1.3-.95*end)*(.94+flash);
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}`
 })
 const rain=new T.LineSegments(g,mat)
 rain.frustumCulled=false;rain.renderOrder=5;root.add(rain)
 const ripples=new T.Mesh(new T.PlaneGeometry(112,100).rotateX(-Math.PI/2),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:u,
   vertexShader:`varying vec3 P;void main(){
     vec4 p=modelMatrix*vec4(position,1.);
     P=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
   }`,
   fragmentShader:`uniform float t,flash;varying vec3 P;
     float hash(vec2 p){vec3 h=fract(vec3(p.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
     void main(){
       vec2 p=P.xz*.54;
       vec2 id=floor(p);
       float k=hash(id);
       vec2 dis=fract(p)-.5-(vec2(k,hash(id+41.))-.5)*.6;
       float q=fract(t*(.92+.8*k)+k*12.);
       float a=length(dis)-.17*q;
       float ring=1.-smoothstep(.0,.022+fwidth(a)*.52,abs(a));
       float fade=1.-smoothstep(13.,42.,distance(cameraPosition,P));
       gl_FragColor=vec4(vec3(.19,.38,.78)*fade*.53*ring*(1.-q)*(1.+flash),1.);
     }`
 }))
 ripples.renderOrder=2;root.add(ripples)
 return (t,r,f)=>{
   u.t.value=t;u.anchor.value.set(r.x,r.y,-r.s);u.velocity.value=r.velocity||0;u.flash.value=f
   ripples.position.set(r.x,.026,-r.s-19)
 }
}
function lightning(root){
 const groups=[]
 for(let j=0;j<5;j++){
   const rand=rng(91131+j)
   const g=new T.BufferGeometry(),pts=[],c=[]
   function branch(x,y,z,dx,dy,spread,n,lv){
     let X=x,Y=y,Z=z
     for(let i=0;i<n;i++){
       const u=(i+1)/n,px=x+dx*u+(rand()-.5)*spread,py=y+dy*u,pz=z+(rand()-.5)*9
       const w=(lv?1.8:.53)*(1-u*.59)
       const p=[X-w,Y,Z],q=[X+w,Y,Z],a=[px-w,py,pz],b=[px+w,py,pz]
       pts.push(...p,...a,...q,...q,...a,...b)
       for(let k=0;k<6;k++)c.push(lv?1:.31)
       if(lv&&i>3&&i<n-8&&rand()<.145)branch(px,py,pz,rand()*88-44,-rand()*57,4,15,0)
       X=px;Y=py;Z=pz
     }
   }
   branch(0,192,0,(rand()-.5)*114,-156,10,43,1)
   g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   g.setAttribute('charge',new T.Float32BufferAttribute(c,1))
   const m=new T.Mesh(g,new T.ShaderMaterial({
     transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{power:{value:0}},
     vertexShader:`attribute float charge;varying float v;void main(){v=charge;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`uniform float power;varying float v;void main(){gl_FragColor=vec4(vec3(2.32,3.63,5.47)*v*power,1.);}`
   }))
   groups.push(m);m.visible=false;root.add(m)
 }
 let prior=null
 return (t,r,flash)=>{
   const {cycle,age}=strike(t)
   const m=groups[cycle%5]
   if(prior!==m&&prior)prior.visible=false
   m.visible=flash>.095
   if(m.visible){
     m.material.uniforms.power.value=flash
     m.position.set((cycle%2?1:-1)*(64+21*sin(cycle*3.26)),0,-r.s-226+age*r.velocity)
   }
   prior=m
 }
}

export function createStorm(scene,map){
 const root=new T.Group()
 root.visible=false
 scene.add(root)
 const body=material(map)
 const trains=traffic(root),rain=showers(root),bolts=lightning(root)
 const blocks=Array.from({length:9},(_,i)=>{
   const m=new T.Mesh(block(i),body)
   m.frustumCulled=false;root.add(m);return m
 })
 return (t,r,active)=>{
   root.visible=active
   if(!active)return
   const f=stormFlash(t)
   body.uniforms.clock.value=t;body.uniforms.flash.value=f
   for(let b of blocks)b.visible=false
   const first=Math.floor((r.s-6960-61)/360)
   for(let j=first;j<=first+3;j++){
     const id=(j+9)%9,dist=6960+j*360
     if(dist-r.s>735)continue
     const m=blocks[id];m.position.z=-dist
     m.scale.x=(j>=9?-1:1);m.visible=true
   }
   trains(t,r);rain(t,r,f);bolts(t,r,f)
 }
}
