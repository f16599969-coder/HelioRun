import {mechanisms} from './seraph-machines.js'
import * as T from 'three'
import {clamp,smooth,rng} from './noise.js'

// Celestial adjudicator. Each rigid assembly is a single mesh. Coordinates in
// metres, with the reactor facing +Z. The emitters share the gameplay sockets.
const {sin,cos,PI}=Math,TAU=2*PI
const coal=[.016,.023,.045],iron=[.044,.079,.147],steel=[.132,.174,.29],copper=[.41,.162,.037],gold=[.87,.415,.086],pearl=[.46,.55,.76]
const plasma=[4.8,.32,.017],sun=[3.12,1.65,.44],blue=[.22,1.42,2.48],red=[2.76,.027,.011]
function batch(parent,mat,name){
 const pos=[],colors=[],finish=[]
 const random=rng(1771)
 let grain=0,ax=1,ay=0
 let c=1,s=0
 function rotate(a=0){c=cos(a);s=sin(a)}
 function tri(A,B,D,C,height=-1){
   for(const p of [A,B,D]){
     const [x,y,z]=p
     pos.push(x*c-y*s,y*c+x*s,z);colors.push(...C)
     finish.push(x*ax+y*ay,y*ax-x*ay,height<0?height:p===D?height:0,grain)
   }
 }
 function quad(a,b,d,e,C){tri(a,b,d,C);tri(d,e,a,C)}
 // Forged bevelled plates, ordered around a centroid. Top can slope along both axes.
 function plate(points,z,h,C,trim=iron,b=.12,sx=0,sy=0){
   let mx=0,my=0;const n=points.length
   for(let [x,y] of points){mx+=x/n;my+=y/n}
   const base=[],rim=[],face=[],center=[mx,my,z]
   // Tangent angle follows the longest axis of each blade. Milling and wear
   // stay attached to the plate, including when the pinion folds back.
   grain=random()
   let maxD=1e-7
   for(const [x,y] of points){
     const dx=x-mx,dy=y-my,d=Math.hypot(dx,dy)
     if(d>maxD){maxD=d;ax=dx/d;ay=dy/d}
   }
   for(let [x,y] of points){
     const v=z+(x-mx)*sx+(y-my)*sy
     base.push([x,y,v-h]);rim.push([x,y,v-h*.34])
     face.push([x+(mx-x)*b,y+(my-y)*b,v])
   }
   for(let i=0;i<n;i++){
     let j=(i+1)%n
     quad(base[i],base[j],rim[j],rim[i],coal)
     quad(rim[i],rim[j],face[j],face[i],trim)
     const [x,y]=face[i],dx=face[j][0]-x,dy=face[j][1]-y
     const height=Math.abs(dx*(my-y)-dy*(mx-x))/Math.max(.001,Math.hypot(dx,dy))
     tri(face[i],face[j],center,C,height)
     if(i>0&&i<n-1)tri(base[0],base[j],base[i],iron)
   }
 }
 function ray(x,y,u,v,w,d,z,h,C,trim=iron){
   const r=.5/Math.hypot(u-x,v-y),a=(v-y)*r,b=(x-u)*r
   plate([[x+a*w,y+b*w],[u+a*d,v+b*d],[u-a*d,v-b*d],[x-a*w,y-b*w]],z,h,C,trim)
 }
 function ring(x,y,r,w,z,h,C,n=56,start=0,end=TAU,edge=iron){
   grain=random();ax=1;ay=0
   let a,b,D,E
   for(let j=0;j<=n;j++){
     const k=start+(end-start)*j/n,dx=cos(k),dy=sin(k)
     const p=[x+dx*r,y+dy*r,z],q=[x+dx*(r-w),y+dy*(r-w),z]
     const f=[x+dx*(r+h*.16),y+dy*(r+h*.16),z-h],g=[x+dx*(r-w-h*.16),y+dy*(r-w-h*.16),z-h]
     if(j){quad(a,p,q,b,C);quad(p,a,D,f,edge);quad(b,q,g,E,edge)}
     a=p;b=q;D=f;E=g
   }
 }
 function done(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('alloy',new T.Float32BufferAttribute(colors,3))
   g.setAttribute('forge',new T.Float32BufferAttribute(finish,4))
   g.computeVertexNormals()
   const m=new T.Mesh(g,mat);m.name=name;parent.add(m);return m
 }
 return {rotate,plate,ring,ray,done}
}
// One small tile shared by all parts. Tiling, orientation and grain phase
// vary per panel. Mips suppress sparkling on foreshortened gold edges.
function milling(){
 const n=512,data=new Uint8Array(n*n*4),random=rng(312519)
 for(let y=0;y<n;y++){
   let groove=.13+.74*random(),cut=.17+.61*random()
   for(let x=0;x<n;x++){
     const i=4*(y*n+x)
     groove=groove*.946+random()*.054
     if(random()<.037)groove=random()
     if(random()<.097)cut=random()
     data[i]=255*(.57*groove+.31*cut+.12*random())
     data[i+1]=255*random()
     data[i+2]=255*(.22*groove+.78*random())
     data[i+3]=255
   }
 }
 for(let k=0;k<1820;k++){
   const x0=random()*n,y0=random()*n,w=5+random()**3*91,angle=(random()-.5)*(k%3?.066:1.93)
   const brightness=random()*.8+.2
   for(let j=0;j<w;j++){
     const i=4*(Math.floor(x0+j)%n+((Math.floor(y0+j*angle)+n)%n)*n)
     const f=brightness*sin(PI*j/w)
     data[i+3]=Math.min(data[i+3],255*(1-f*.78))
     data[i]=Math.max(data[i],255*f)
   }
 }
 const map=new T.DataTexture(data,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true
 map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
function surface(u){
 return new T.ShaderMaterial({uniforms:{...u,lathe:{value:milling()}},side:T.DoubleSide,
 vertexShader:`
 attribute vec3 alloy;attribute vec4 forge;
 varying vec3 tint,N,P,localPos;varying vec4 uvData;
 void main(){
   localPos=position;tint=alloy;uvData=forge;
   vec4 world=vec4(position,1.);vec3 n=normal;
   #ifdef USE_INSTANCING
     world=instanceMatrix*world;
     mat3 axis=mat3(instanceMatrix);
     n=axis*(n/vec3(dot(axis[0],axis[0]),dot(axis[1],axis[1]),dot(axis[2],axis[2])));
   #endif
   N=normalMatrix*n;
   vec4 p=modelViewMatrix*world;P=p.xyz;gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`
 varying vec3 tint,N,P,localPos;varying vec4 uvData;
 uniform sampler2D lathe;
 uniform float t,hit,rage,shock,ward,charge;
 uniform vec3 socketPos;
 // Analytic reflection lobes model an occluded horizon, violet clouds,
 // the sun gap and the narrow golden arc of the broken ring.
 vec3 reflection(vec3 R,float rough){
   float fres=R.y+.13*R.x;
   float w=.017+rough*rough*.24;
   float strip=abs(fres-.12+.11*sin(R.x*4.95+.47));
   float gap=max(.0,1.-abs(R.x+.42)*1.34);
   float rim=max(.0,1.-abs(R.x-.36)*1.56);
   float hot=pow(max(.0,dot(R,normalize(vec3(-.562,.33,.82)))),17.);
   vec3 env=mix(vec3(.017,.009,.049),vec3(.241,.29,.59),smoothstep(-.18,.12,fres));
   env=mix(env,vec3(.026,.018,.151),smoothstep(.11,.67,R.y));
   env+=vec3(.24,.14,.44)*exp(-7.*abs(fres+.29));
   env+=vec3(1.3,.66,.18)*(hot*.86+gap*exp(-strip/(w*3.7)));
   env+=vec3(5.17,3.1,1.1)*exp(-strip/w)*(.12+.88*gap);
   env+=vec3(1.7,2.58,3.91)*exp(-abs(R.y+.31*R.x+.15-.27*sin(R.x*3.8))/w)*(.17+.83*rim);
   env+=vec3(.57,.9,1.7)*exp(-abs(fres+.33)/w);
   env+=vec3(.9,.3,.13)*exp(-abs(R.x-.4+.22*R.y)/w);
   return env;
 }
 void main(){
   vec3 v=normalize(-P),n=normalize(N);if(dot(v,n)<0.)n=-n;
   float grain=uvData.w,dist=uvData.z;
   float fr=step(-.05,dist),band=fr*exp(-12.*abs(dist));
   vec2 uv=uvData.xy/vec2(9.,8.)+vec2(grain,grain*.57);
   vec4 micro=texture2D(lathe,uv);
   vec4 patina=texture2D(lathe,uv*.26);
   float abrasion=(micro.r-.5)*1.52+(patina.r-.5)*.59+(micro.g-.5)*.62;
   float etch=1.-micro.a;
   float heat=step(tint.b,tint.r);
   float gold=heat*smoothstep(.38,.86,tint.r);
   float coal=1.-smoothstep(.065,.19,tint.b+tint.r);
   float silver=smoothstep(.19,.46,tint.r)*(1.-heat);
   float seam=fr*exp(-abs(dist-.116)*52.);
   float wear=smoothstep(.51,.87,patina.b*.5+micro.r*.3+etch*.46+band*.45);
   float rough=clamp(.27+.08*(grain-.5)+coal*.24-gold*.12+abrasion*.18+etch*.1,.083,.71);
   float bevel=1.-fr;
   // Rolled edges retain a varying bright line while recessed lips darken.
   vec3 bent=vec3(.13*sin(localPos.x*.57+grain*12.),.145*cos(localPos.y*1.06+grain*12.),0.);
   float grind=.037*abrasion+etch*.041;
   vec3 normal=normalize(n+bent*(.95+.61*bevel)+vec3(grind*.68,grind,0.));
   vec3 ref=reflect(-v,normal);
   vec3 env=reflection(ref,rough);
   float light=max(.0,dot(normal,normalize(vec3(-.54,.75,.45))));
   float fres=pow(1.-clamp(dot(normal,v),.0,1.),3.);
   float relief=clamp(.82+localPos.z*.085+.12*sin(localPos.y*.73-localPos.x*.22),.4,1.);
   float occlusion=(1.-.72*band-.41*seam)*mix(1.,.74,bevel)*relief*(1.-coal*.29);
   vec3 conductor=mix(tint,tint*vec3(1.17,1.13,.9),heat);
   conductor=mix(conductor,vec3(.55,.59,.68),wear*.56);
   vec3 spec=mix(conductor,vec3(.98,.91,.83),fres*.84);
   float smoothness=(1.-rough*.83);
   vec3 col=conductor*(.042+light*(.11+.08*silver))+env*spec*smoothness;
   col=col*occlusion*(.86+abrasion*.27+grain*.24-etch*.42);
   col+=fres*vec3(.12,.27,.67)*(.4+.6*light);
   col+=conductor*vec3(1.,.71,.48)*(.03+.34*wear);
   col+=vec3(1.34,1.51,1.85)*etch*(.048+.31*max(.0,env.g-.09));
   // Gold leaf and bevels receive the solar rim over a gunmetal substrate.
   col+=heat*(vec3(.174,.067,.011)+vec3(.37,.17,.015)*max(.0,normal.y))*relief*(.64+.69*gold);
   col+=vec3(.73,.32,.07)*bevel*pow(light,4.);
   col*=mix(vec3(1.),vec3(1.14,.76,.61),rage*.77);
   col+=vec3(.95,.097,.008)*rage*(.012+.7*fres+.11*bevel*env.r);
   float aura=pow(max(0.,1.-length(localPos.xy)*.154),2.);
   col+=vec3(.84,.14,.012)*aura*max(.0,-n.y+.26);
   if(max(max(tint.r,tint.g),tint.b)>1.1){
     float conduit=pow(.51+.49*cos(1.68*localPos.x+.61*localPos.y-19.*charge),5.);
     col=mix(tint,tint*vec3(1.43,.58,.34),rage)*(.73+.19*sin(t*5.4+P.x*.6+P.y));
     col+=vec3(2.94,1.17,.16)*charge*(.21+1.07*conduit);
   }
   col+=vec3(.12,.25,.44)*ward*fres;
   vec3 contact=(viewMatrix*vec4(socketPos,1.)).xyz-P;
   float flash=hit*(.013+.063*fres+1.13*exp(-length(contact)*.29));
   gl_FragColor=vec4(max(vec3(.003),col)+vec3(1.5,.38,.051)*(flash+shock*5.),1.);
 }`})
}
// Each wing is an armoured, swept pinion with overlapping, separately bevelled vanes.
function wing(root,m,k){
 const {plate,ring,ray,done}=batch(root,m,'Seraph / pinion '+k)
 plate([[-1,-1],[3,-2],[11,-1.3],[21,1.1],[24,3.6],[12,2.4],[4,2]],-.31,1.12,coal,copper)
 ray(-.1,.54,20,1.9,1,.32,.18,.38,gold,copper)
 for(let i=0;i<6;i++){
   const x=1.2+i*2.56,y=.033*x+.012*x*x,z=i*.191
   const L=6.77+.88*i,drop=4.11-.91*i
   const top=(i>3?1.65:1.11),w=i===5?1.61:1
   const tip=[x+L,y-drop]
   plate([[x-.4,y+.59],[x+L*.29,y-2.18],[tip[0],tip[1]-.65],[x+L*.71,y+top],[x+1.51,y+1.75]],z+.02,.65,iron,copper,.11,.018,.06)
   plate([[x+.26,y+.55],[x+1.9,y-1.34],tip,[x+L*.66,y+top-.23],[x+2.01,y+1.39]],z+.42,.46,i%3===0?iron:pearl,gold,.13,-.021+sin(x)*.077,.04+i*.061)
   ray(x+1.93,y-1.46,x+L,y-drop,.39*w,.015,z+.59,.18,gold,copper)
   ray(x+1.04,y+.28,x+L*.74,y-drop*.55,.38,.02,z+.95,.08,iron)
   ray(x+1.42,y+.18,x+L*.53,y-drop*.45,.15,.035,z+1.02,.11,i%2?plasma:blue)
   ray(x+2,y+1.14,x+L*.59,y+top-.44,.096,.061,z+.94,.11,iron)
   // Recessed vents and insulated conductors between the nested flight vanes.
   if(i>1){
     ray(x+2.05,y+.79,x+L*.66,y+top-.38,.41,.13,z+1.08,.14,coal,copper)
     for(let j=0;j<4;j++){
       const p=x+2.33+.39*j,a=y+.8+.022*j
       ray(p,a-.13,p+.17,a+.137,.135,.099,z+1.17,.16,j===0?gold:steel)
     }
     ray(x+4.4,y+.85,x+L*.622,y+top-.35,.065,.076,z+1.17,.068,blue)
   }
   for(let j=0;j<3;j++){
     const a=x+2.1+j*.33,v=y+.68-.025*drop*j
     ray(a,v,a+.31,v+.28,.167,.14,z+1.03,.19,j===0?copper:iron)
   }
 }
 ray(0,1.25,11,2.79,1.54,.84,1.37,.5,iron,gold)
 ray(11,2.79,19,5.5,.84,.055,1.37,.5,gold,copper)
 ray(1,1.48,10.9,2.91,.27,.08,1.52,.15,sun)
 for(let j=0;j<9;j++)ray(2+j,1.12+j*.142,2.41+j,1.64+j*.142,.23,.13,1.56,.26,j%3?copper:plasma)
 plate([[-.6,-.18],[1.32,-1.21],[6.54,.2],[3.3,2.2],[.09,2.8]],1.79,.8,pearl,gold,.14,-.15,.05)
 ring(.6,.66,.94,.62,2.25,.67,iron,16)
 ring(.6,.66,.83,.11,2.37,.14,gold,24)
 ring(.6,.66,.52,.51,2.49,.14,k===1?blue:plasma,16)
 ring(.6,.66,.39,.35,2.51,.04,coal,12)
 ring(.6,.66,.28,.251,2.58,.08,steel,6)
 ring(.6,.66,.121,.115,2.59,.125,k===1?blue:plasma,8)
 // Exposed counter-spine terminates in an independent swept blade.
 plate([[10.7,3.07],[15,3.55],[23.71,7.07],[18.97,6.13],[12.39,4.6]],.3,.61,iron,gold,.19,.11,.17)
 ray(15.2,4.91,23.78,7.11,.28,.027,1.25,.25,gold,copper)
 ray(14.6,4.52,19.86,6.01,.12,.027,1.42,.17,k===1?blue:sun)
 for(let v=0;v<5;v++)ray(10.64+v*.79,2.52+v*.17,11.04+v*.83,4.2+v*.17,.18,.14,1.23,.32,v%2?copper:steel)
 // Distinct primary, secondary and swept-down wingtip silhouettes.
 if(k===0){
   plate([[6.,2.95],[15.1,6.2],[22.46,10.88],[17.26,9.07],[11.,6.1]],-.49,1.15,steel,gold,.14,.11,-.12)
   ray(11.3,6.08,22.51,10.93,.41,.008,.41,.22,gold,copper)
   ray(10.43,5.48,20.94,9.95,.27,.023,.25,.21,sun)
 }else if(k===2){
   plate([[2.,-.88],[8.2,-1.4],[18.3,-6.7],[8.,-4.5]],-.37,1.1,iron,copper,.18,.12,.12)
   ray(8.2,-4.5,18.3,-6.7,.29,.02,.58,.28,gold)
   ray(6.2,-3.4,17.6,-6.37,.17,.02,.69,.12,plasma)
 }
 return done()
}
function halo(root,m,outer){
 const {plate,ring,ray,rotate,done}=batch(root,m,'Seraph / orrery')
 const R=outer?14.8:11.51
 ring(0,0,R,.28,.18,.46,gold,120)
 ring(0,0,R-.38,.17,.16,.21,outer?sun:plasma,120)
 ring(0,0,R+.66,.092,-.16,.22,gold,120)
 for(let j=0;j<12;j++){
   rotate(j*PI/6)
   ring(0,0,R+.26,.58,.28,.22,iron,9,.071,.414)
   ring(0,0,R+.11,.16,.39,.1,outer?sun:blue,8,.094,.336)
   for(let v=0;v<5;v++){
     rotate(j*PI/6+v*PI/30);ray(R-.65,0,R-(v===0?1.91:.99),0,.12,.13,.4,.21,gold)
   }
   rotate(j*PI/6)
   plate([[R-1.1,0],[R+.2,-.66],[R+(outer?(j%3?2:3.37):1.54),0],[R+.2,.66]],.55,.8,gold,copper)
   plate([[R-.59,0],[R+.2,-.27],[R+1.25,0],[R+.2,.27]],.67,.24,outer?plasma:sun)
 }
 const wheel=done();wheel.position.set(0,3.1,outer?-8.5:-5.2)
 return wheel
}
function body(root,m){
 const {plate,ray,ring,done}=batch(root,m,'Seraph / reliquary')
 ring(0,0,5.66,5.63,1.89,3.33,coal,32)
 ring(0,0,4.1,.61,3.48,1.44,gold,64,0,TAU,copper)
 ring(0,0,3.83,.47,3.51,.45,iron)
 ring(0,0,3.28,.15,3.78,.18,plasma)
 for(let s of [-1,1]){
   function face(points,...args){plate(points.map(([x,y])=>[s*x,y]),...args)}
   face([[.5,3],[2,-3],[9,-1],[15,1.6],[12,4],[5,5]],.33,2.2,iron,copper)
   ray(s*4.1,.5,s*13,2,1.79,1.12,1.18,.8,gold)
   for(let i=0;i<4;i++){
     const x=4.5+i*1.82
     ray(s*x,1.15+i*.33,s*(x+1.2),4.25-i*.03,.8,.57,1.5,.7,i%2?copper:gold)
     ray(s*(x+.1),1.61+i*.33,s*(x+.86),3.68-i*.02,.18,.14,1.89,.4,plasma)
   }
   face([[2,2],[3.6,-1.54],[4.1,-5.4],[8.32,.53],[6.12,4.13]],2.89,1.64,steel,gold,.18,-s*.32,.34)
   face([[3.7,2.1],[4.4,-1.76],[7.71,2.8],[10.85,9.95],[5.4,5.4]],3.71,1.3,gold,copper,.11,s*-.17,.17)
   face([[4.1,2.39],[4.63,.14],[6.85,2.89],[9.83,8.4],[5.48,4.65]],4.07,.55,iron,pearl)
   ray(5.08*s,1.63,s*8.65,6.85,.26,.014,4.4,.26,sun)
   face([[.41,3.58],[2.65,2.35],[7.45,5.81],[4.45,5.1],[2.86,6.35]],4.1,1.7,pearl,gold,.14,-s*.09,.12)
   face([[.76,3.68],[2.36,3.22],[4.94,5.02],[5.79,10.79],[3.27,6.61]],2.3,.9,gold,copper)
   face([[1,-3.3],[2.39,-9.26],[6.74,-1.79],[3.69,-1.02]],3.48,1.22,pearl,gold,.14,-s*.28,-.15)
   ray(s*3.7,-2.1,s*2.64,-7.1,.46,.08,3.93,.24,iron)
   ray(s*4.53,-2.81,s*2.48,-8.77,.83,.069,4.02,.62,coal,gold)
   ray(s*4.33,-3.4,s*2.55,-8.57,.25,.061,4.06,.22,steel,copper)
   ray(s*3.64,-4.5,s*2.76,-7.83,.11,.028,4.27,.24,sun)
   ray(s*3.25,-3.88,s*2.27,-8.39,.27,.04,4.26,.32,copper,gold)
   for(let i=0;i<4;i++){
     const q=3.82-i*.32,k=-3.88-i*.71
     ray(s*q,k,s*(q+.81),k-.47,.25,.12,4.36,.24,i%2?iron:steel,copper)
   }
   ray(s*4.3,-2.3,s*5.62,-6.11,.89,.03,3.53,.76,gold)
   // Plunging articulated steel vanes on the cheek armour and buried
   // heat exchangers above them. The midline remains clear for the lens.
   face([[3.24,-4.38],[4.44,-5.91],[8.11,-.76],[7.43,.72],[5.13,-1.7]],1.9,.89,coal,gold,.14,-s*.27,.06)
   for(let j=0;j<5;j++){
     const x=5.39+j*.48,y=-4.63+j*.71
     ray(s*x,y,s*(x+1.6),y+1.47,.47,.21,2.71-j*.18,.43,j%2?steel:iron,copper)
     ray(s*(x+.09),y+.22,s*(x+.66),y+.8,.12,.093,2.78-j*.18,.13,j%2?plasma:gold)
   }
   for(let j=0;j<6;j++){
     const x=5.36+j*.57,y=2.85+j*.74
     ray(x*s,y,s*(x+.69),y+.37,.43,.27,4.32,.23,coal,copper)
     ray(x*s,y,s*(x+.51),y+.25,.114,.092,4.39,.15,j%3?steel:sun)
   }
   ring(s*13,2,2.54,2.47,2.32,2.7,coal,24)
   ring(s*13,2,2.52,.31,2.89,.62,gold,24)
   ring(s*13,2,1.91,.15,2.67,.21,copper,24)
   ring(s*13,2,1.38,.17,2.59,.18,iron,24)
   ring(s*13,2,.85,.09,2.61,.19,red,16)
   for(let j=0;j<10;j++){
     const a=j*TAU/10
     ray(s*13+1.96*cos(a),2+1.96*sin(a),s*13+1.19*cos(a+.33),2+1.19*sin(a+.33),.57,.22,2.78,.21,steel,copper)
   }
   for(let j=0;j<12;j++){
     const a=j*PI/6
     ring(s*13,2,2.74,.69,3.13,.36,j%3===0?gold:steel,3,a,a+.403)
     ring(s*13,2,2.39,.13,3.28,.34,j%3===0?sun:copper,3,a,a+.31)
     if(j%2===0){
       const x=13*s+cos(a+.2)*2.76,y=2+sin(a+.2)*2.76
       ring(x,y,.31,.29,3.35,.39,coal,8)
       ring(x,y,.231,.22,3.41,.14,pearl,6)
       ring(x,y,.144,.137,3.47,.14,iron,6)
     }
   }
   face([[2.26,-4.21],[2.88,-5.06],[4.84,-2.27],[3.76,-2.21]],4.23,.4,iron,copper)
   ray(s*3.52,-2.71,s*2.64,-4.26,.16,.041,4.36,.18,plasma)
   face([[.66,3.73],[3.65,4.08],[5.96,7.04],[3.03,5.34]],4.05,.86,coal,gold)
   face([[1.62,3.79],[3.58,4.31],[5.13,6.04],[3.22,4.8]],4.21,.53,plasma,copper)
   ray(s*1.32,3.31,s*4.77,4.43,.056,.17,4.42,.25,gold)
   for(let j=0;j<4;j++){
     const a=s*(4.41+.41*j),y=1.56+.44*j
     ray(a,y,a+s*.56,y+.16,.19,.11,4.53,.24,steel)
   }
 }
 plate([[-1.8,-3.69],[0,-12.84],[1.8,-3.69],[0,-2.66]],3.88,2.1,gold,copper,.16,0,-.071)
 plate([[-1,-4.11],[0,-10.17],[1,-4.11],[0,-3.46]],4.21,.49,coal,steel)
 ray(0,-4.39,0,-9,.36,.044,4.5,.49,sun)
 return done()
}
function iris(root,u,radius,key){
 const socket={...u,heart:{value:key===3?1:0},hit:{value:0},impact:{value:0},mode:{value:0},engaged:{value:0}}
 const lens=new T.Mesh(new T.SphereGeometry(1,38,21),new T.ShaderMaterial({
   uniforms:socket,vertexShader:`
   varying vec3 local;
   void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
   varying vec3 local;uniform float t,hit,rage,mode,engaged,ward,charge,impact,heart,blink;
   uniform vec2 gaze;
   void main(){
     // A living inner iris, independent from the hit socket. Reflections remain
     // still on the cornea while the pupil scans beneath the curved surface.
     if(heart>.5){
       vec2 uv=local.xy;
       float rr=length(uv), z=sqrt(max(.001,1.-rr*rr));
       vec2 field=uv-gaze*(.65+.35*z);
       float dist=length(field), phi=atan(field.y,field.x);
       float f=phi+.043*sin(phi*8.+dist*3.+t)+.018*cos(phi*13.-dist*5.-t);
       float fibers=.52+.21*cos(57.*f+sin(dist*14.))+.14*cos(103.*f-dist*9.)+.12*sin(29.*f+dist*7.+t*.72);
       float breathe=.91+.09*sin(t*2.21)+.05*sin(t*5.4);
       float pupil=length(field*vec2(2.42/breathe+2.1*charge+.81*impact,1.))-.505*breathe;
       vec3 iris=mix(vec3(.24,.048,.008),vec3(1.62,.59,.061),fibers);
       iris+=vec3(1.76,.342,.015)*exp(-4.8*abs(dist-.62))*fibers;
       iris*=.81+charge*.36+rage*.22;
       iris=mix(iris,iris*vec3(1.18,.71,.44),rage);
       iris+=vec3(2.62,1.09,.22)*exp(-36.*abs(pupil));
       iris+=vec3(1.86,.71,.15)*(exp(-53.*abs(rr-.85))+.4*exp(-43.*abs(rr-.95)));
       iris*=1.-.86*smoothstep(.85,1.,rr);
       vec3 live=mix(vec3(.009,.004,.014)+vec3(.048,.009,.003)*abs(field.y),iris,smoothstep(-.02,.013,pupil));
       float eyelid=abs(uv.y+.045*sin(uv.x*4.))-(1.04-.33*uv.x*uv.x)*(1.-.96*blink-.065*impact);
       live=mix(live,vec3(.054,.014,.008),smoothstep(-.05,.04,eyelid));
       live+=vec3(.88,.29,.04)*exp(-42.*abs(eyelid));
       float glint=length((uv-vec2(-.279,.374))*vec2(.8,1.5));
       vec3 sheen=vec3(3.2,2.86,2.18)*exp(-134.*glint*glint);
       sheen+=vec3(2.1,1.71,1.38)*exp(-35.*length(uv-vec2(-.048,.296)));
       sheen+=vec3(.42,.55,.85)*pow(1.-z,2.)+vec3(.29,.22,.141)*exp(-42.*abs(uv.y+.4*uv.x*uv.x-.67))*smoothstep(-.5,.55,-uv.x);
       vec3 finalCol=live*(.64+.39*mode+.15*engaged)+sheen+engaged*hit*vec3(.69,.23,.031)*smoothstep(.03,.4,pupil);
       gl_FragColor=vec4(finalCol,1.);
       return;
     }

     vec2 xy=local.xy;float a=atan(xy.y,xy.x);
     float r=length(xy),z=max(.002,local.z);
     float inner=length(xy*vec2(2.42+.28*sin(t*2.82)+1.94*charge+1.7*impact,1.));
     float disk=smoothstep(.49,.533,inner);
     float spin=a-.28*r+.11*sin(a*6.-r*4.+t*.63)+.047*sin(a*13.+t*.79-r*6.);
     float strand=sin(37.*spin+r*6.-t*.8)+.62*cos(87.*spin-r*8.+t)+.54*sin(51.*a+r*5.+sin(3.*a)*2.);
     // Solar filaments follow the cornea and converge at the pupil.
     float filaments=.21+.5*pow(.51+.48*sin(27.*a+strand),3.)
                     +.34*pow(.51+.48*cos(43.*spin+t*2.+r*1.5),5.);
     float turbulence=cos(42.*r+4.*cos(4.*a+t*1.8)+t*9.+strand);
     float fire=exp(-7.*abs(.537-inner))+1.5*exp(-66.*abs(r-.813))+2.3*exp(-94.*abs(r-.946));
     float sear=max(0.,1.-.68*r-.22*strand);
     float flare=exp(-43.*abs(.51-inner));
     vec3 hot=mix(vec3(2.3,.119,.003),vec3(2.62,.042,.002),rage);
     vec3 base=hot*filaments*sear*max(.21,.91-r);
     base+=fire*vec3(2.12,.7,.16)*(.68+.22*turbulence);
     base+=flare*vec3(4.,1.8,.47);
     base+=max(0.,strand)*vec3(1.8,.43,.017)*exp(-4.*abs(r-.69));
     base*=disk;
     base+=vec3(5.2,2.35,1.15)*exp(-length(xy*vec2(5.5,1.))*15.);
     base+=exp(-72.*abs(xy.y))*vec3(.89,.31,.031);
     // A disengaged eye closes behind a physical-looking radial shutter.
     float vane=fract((a+r*.89)*2.54648);
     float rim=.29+smoothstep(.046,.14,vane)*(1.-.48*vane);
     float stepper=(1.-smoothstep(.041,.08,vane))*smoothstep(.31,.64,r);
     vec3 cold=vec3(.034,.056,.11)*rim*max(.13,r);
     cold+=vec3(.18,.24,.37)*stepper*r;
     cold+=vec3(.053,.19,.43)*(2.*exp(-88.*abs(r-.33))+exp(-50.*abs(r-.89)));
     cold+=vec3(.13,.41,1.)*max(0.,1.-3.7*r)*.48;
     base*=1.+.67*charge;
     base=mix(cold,base,mode);
     base=mix(base,vec3(.41,.61,1.15)*(.32+.54*fire),ward*.72*mode);
     vec3 reflection=vec3(2.47,2.19,1.8)*exp(-32.*length(xy-vec2(-.39,.48)));
     reflection+=vec3(.51,.63,1.15)*exp(-50.*abs(xy.y+.4*xy.x*xy.x-.59))*max(.0,1.-1.91*abs(xy.x+.34));
     reflection+=vec3(.28,.32,.55)*pow(1.-z,2.);
     gl_FragColor=vec4(base*(.83+.45*engaged)+reflection
                        +engaged*hit*vec3(2.8,1.1,.26)*(.11+.76*fire),1.);
   }`
 }))
 lens.scale.set(radius,radius,radius*.42);root.add(lens)
 const fire=new T.Mesh(new T.PlaneGeometry(radius*5.3,radius*5.3),new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:socket,
   vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
   varying vec2 q;uniform float t,hit,engaged;
   void main(){
      float r=length(q),a=atan(q.y,q.x);
      float b=.5+.5*cos(a*6.-t*3.);
      float g=exp(-14.*abs(r-.358))*.22+exp(-6.*r)*.064;
      g+=pow(max(.0,1.-abs(q.x)),4.)*exp(-190.*abs(q.y))*.84;
      float edge=exp(-233.*abs(r-.65-.068*fract(t*.94)))*(.3+.7*b)*(1.-fract(t*.94));
      g+=exp(-190.*abs(r-.557))*smoothstep(.38,.75,b);
      gl_FragColor=vec4((vec3(3.38,.56,.024)*g+vec3(2.,1.96,.6)*edge)*(1.+hit),engaged);
   }`
 }))
 root.add(fire);fire.renderOrder=2
 return (x,y,z,visible,hot,engaged)=>{
   lens.visible=visible;fire.visible=visible&&engaged
   if(!visible)return
   lens.position.set(x,y,z);fire.position.set(x,y,z+radius*.48)
   const struck=u.side.value?u.side.value===key:engaged
   socket.hit.value=struck?u.hit.value:0;socket.impact.value=struck?u.impact.value:0
   socket.mode.value=typeof hot==='number'?hot:(hot?1:0);socket.engaged.value=engaged?1:0
 }
}
function fragments(root){
 const rand=rng(6151)
 const geo=new T.OctahedronGeometry(),mat=new T.MeshBasicMaterial({color:new T.Color(4.4,1.12,.16)})
 const sparks=new T.InstancedMesh(geo,mat,420)
 sparks.frustumCulled=false;root.add(sparks)
 const seeds=Array.from({length:420},(_,j)=>[j%2?1:-1,rand(),rand(),rand(),rand(),rand()])
 const o=new T.Object3D()
 return (t,life,broken,d)=>{
   const hit=d.lastHit,live=!life&&hit&&hit.age>=0&&hit.age<.207
   let n=0
   sparks.visible=life>0||broken[0]||broken[1]||!!live
   if(!sparks.visible)return
   // A precise strike spits hot metal onto a short ballistic arc. The fuel
   // jets leave the edge of the optic exposed at the exact hit position.
   if(live){
     const wing=Math.abs(hit.side)===1,crown=hit.side===2
     const x=wing?hit.side*13:crown?5*sin(d.t*1.12):0,y=wing?2:crown?8:0
     const f=hit.age/.207,size=hit.critical?1:.53
     for(let i=0;i<(hit.critical?26:11);i++){
       const [,b,c,v,w]=seeds[i]
       const a=i*2.39996+(d.hits||0)*.69
       const r=(wing?1.97:crown?2.09:3.64)+3.89*f*b*size
       o.position.set(x+cos(a)*r,y+sin(a)*r-f*f*.67,5.54+v*f*3)
       const width=.037+.031*w
       o.scale.set((.23+c*.57)*(1-f)*size,width*(1-f),width)
       o.rotation.z=a;o.updateMatrix();sparks.setMatrixAt(n++,o.matrix)
     }
   }
   if(life||broken[0]||broken[1])for(const [s,b,c,d,w,h] of seeds){
     const age=life>0?(life-h*.43)*.82:(t*(.5+d)+h)%1
     if(age<0||age>1)continue
     if(!life&&(!broken[s<0?0:1]||w>.25))continue
     const angle=c*TAU,speed=life?36+44*b:3+9*b
     const x=life?s*w*18:s*13
     o.position.set(x+age*speed*cos(angle),2+age*speed*sin(angle)-age*age*19,4+(d-.5)*age*speed)
     const k=(life?.238:.096)*(.33+b)*(1.-age)
     o.scale.set(k*(2.7+w*2),k,k);o.rotation.z=angle;o.updateMatrix();sparks.setMatrixAt(n++,o.matrix)
   }
   sparks.count=n;sparks.instanceMatrix.needsUpdate=true
 }
}
export function createSeraph(parent){
 const root=new T.Group();root.name='天穹裁决者';root.visible=false;parent.add(root)
 root.userData.arrival=5
 const u={gaze:{value:new T.Vector2()},blink:{value:0},side:{value:0},charge:{value:0},impact:{value:0},socketPos:{value:new T.Vector3()},t:{value:0},hit:{value:0},rage:{value:0},ward:{value:0},shock:{value:0}}
 const m=surface(u),shell=body(root,m),wheels=[halo(root,m,true),halo(root,m,false)]
 const wings=[0,1,2].map(k=>{
   const left=wing(root,m,k),right=left.clone()
   root.add(right);left.scale.x=-1
   return [left,right]
 })
 const center=iris(root,u,3.33,3)
 const sockets=[iris(root,u,1.77,-1),iris(root,u,1.77,1),iris(root,u,1.87,2)]
 const crown=batch(root,m,'Seraph / diadem')
 crown.ring(0,0,2.8,.61,0,.69,gold,32)
 crown.ring(0,0,2.28,.38,.19,.49,iron,32)
 for(let j=0;j<8;j++){
   crown.rotate(PI*j/4)
   crown.ray(2.25,0,j%2?3.36:4.02,0,.71,.013,.34,.46,sun,copper)
 }
 for(let i=0;i<24;i++){
   crown.rotate(PI*i/12)
   crown.ring(0,0,2.79,.68,.28,.19,i%3?iron:gold,3,.035,.21)
   crown.ray(2.69,.25,2.46,.45,.14,.12,.45,.27,i%3?gold:coal)
   if(i%3===0){
     crown.ray(2.43,0,i%6?3.43:4.82,0,.45,.024,.49,.23,gold,copper)
     crown.ray(2.71,0,i%6?3.23:3.98,0,.21,.051,.54,.16,iron)
   }
 }
 crown.rotate()
 crown.ring(0,0,2.15,.16,.43,.28,copper,48)
 crown.ring(0,0,2.01,.083,.53,.08,blue,48)
 const diadem=crown.done()
 const ward=new T.Mesh(new T.SphereGeometry(3.48,32,24),new T.ShaderMaterial({
   uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec3 q;void main(){q=position/3.48;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
   varying vec3 q;uniform float t;
   void main(){
     float e=1.-max(0.,q.z);
     vec2 tile=fract(vec2(q.x+q.y,q.y-q.x)*2.8);
     float grid=1.-smoothstep(.012,.059,min(tile.x,tile.y));
     float glow=.19+grid*.39+pow(e,3.)*2.11+.41*pow(.5+.5*cos(q.y*9.-t*9.),5.);
     gl_FragColor=vec4(vec3(.29,.52,1.17)*glow,.79);
   }`
 }))
 root.add(ward)
 const ring=batch(root,m,'Seraph / turbine')
 for(let i=0;i<24;i++){
    ring.rotate(i*PI/12)
    ring.plate([[3.03,0],[3.59,-.55],[4.37,-.39],[3.86,.33]],3.83,.41,i%3?copper:pearl,gold)
    ring.ray(3.86,-.21,3.45,.02,.17,.075,3.97,.16,i%4?sun:plasma)
 }
 for(let i=0;i<36;i++){
   ring.rotate(i*PI/18)
   ring.ring(0,0,3.72,.26,4.16,.43,i%3?iron:gold,2,0,.14)
   ring.ray(3.47,.07,3.42,.38,.11,.081,4.19,.14,i%4?gold:sun)
 }
 ring.rotate()
 ring.ring(0,0,3.398,.23,4.08,.41,coal,72)
 ring.ring(0,0,3.26,.05,4.19,.19,plasma,72)
 const turbine=ring.done(),sparks=fragments(root)
 const operate=mechanisms(root,m,batch,{coal,iron,steel,copper,gold,pearl,plasma,sun})
 let previous=null,phase=0,fracture=[0,0],scars=[0,0]
 // Separate data for the map portrait. No attack, target, or challenge state
 // is advanced while the pilot is choosing a destination.
 const portrait={t:0,left:1,right:1,body:{x:0,y:0,s:0,vx:0,vy:0}}
 return (t,dt,r,cam=null,menu=false)=>{
   const showcase=!!cam&&r.world===5
   const d=showcase?portrait:r.duel,b=d?.body,p=d?.target
   const life=r.core===0?r.escape:0
   root.visible=showcase||!!(!menu&&r.world===5&&!r.free&&b&&life<1.78)
   if(!root.visible)return
   if(showcase){
     portrait.t=t;b.x=r.x+8.5*cos(t*.661);b.y=r.y+3.28*sin(.883*t);b.s=r.s+47
     b.vx=-6*sin(t*.661);b.vy=2.9*cos(t*.883)
   }
   if(previous!==d){previous=d;phase=r.phase;fracture=[0,0];scars=[0,0]}
   phase+=(r.phase-phase)*(1.-Math.exp(-dt*3.35))
   const open=smooth(clamp(phase)),rage=smooth(clamp(phase-1))
   const scatter=smooth(clamp(life*.773))
   const hit=d.lastHit,impact=hit&&hit.age<.16?clamp(1-hit.age/.16):0
   const age=d.attack?.duration?clamp(1.-d.attack.ttl/d.attack.duration):0
   const kick=smooth(clamp((age-.7)/.14))*(1.-smooth(clamp((age-.84)/.16)))
   const charge=smooth(clamp(age*1.52))*(1.-smooth(clamp((age-.78)/.22)))
   const bank=clamp((b.vx||0)/22,-1,1),liftSpeed=clamp((b.vy||0)/12,-1,1)
   const gaze=u.gaze.value,fix=1-Math.exp(-dt*(charge>0?12:6.7))
   const glance=(.5+.5*sin(d.t*2.27))**18
   const sx=(r.x-b.x)*.022+(r.vx||0)*.003+glance*.12*sin(d.t*4.1)
   const sy=(r.y-b.y)*.017+.044*sin(d.t*1.83)
   gaze.x+=(clamp(sx,-.35,.35)-gaze.x)*fix
   gaze.y+=(clamp(sy,-.225,.225)-gaze.y)*fix
   const cycle=(d.t+.09*sin(d.t*.84))%5.69
   u.blink.value=Math.max((1-charge)*Math.exp(-(((cycle-3.28)/.083)**2)),d.grace?Math.exp(-(((d.grace-1.53)/.146)**2)):0)
   u.side.value=hit?.side||0;u.charge.value=charge;u.impact.value=impact
   if(p){
     u.socketPos.value.set(p.x,p.y,-p.s)
     if(hit&&hit.age<.21&&hit.side!==undefined){
       if(Math.abs(hit.side)===1)u.socketPos.value.set(b.x+hit.side*13,b.y+2,-b.s+4)
       else if(hit.side===2)u.socketPos.value.set(b.x+5*sin(d.t*1.12),b.y+8,-b.s+4)
       else if(hit.side===3)u.socketPos.value.set(b.x,b.y,-b.s+4)
     }
   }
   u.t.value=t;u.hit.value=r.hitCore**2;u.rage.value=rage;u.ward.value=r.barrier?1:0;u.shock.value=life?Math.exp(-life*4):0
   // On the finishing hit the combat rail stops tracking. Keep the shattered
   // wings in view long enough to read their retreat, even at maximum boost.
   const drift=life&&Number.isFinite(d.exit)?Math.max(0,r.s-d.exit+520):0
   if(showcase){
     // Place the eye above the displayed hull, centred in the unmasked right column.
     const ar=cam.aspect,wide=ar>1,depth=46.2+1.15*cos(t*.62)
     const f=depth*Math.tan(cam.fov*PI/360)
     root.position.set(f*ar*((wide?.356:0)+.017*sin(t*.57)),f*((wide?.409:.58)+.024*cos(t*1.03)),-depth)
     root.position.applyQuaternion(cam.quaternion).add(cam.position)
     root.rotation.set(-.093+.052*sin(t*.86),-.162+.151*sin(t*.697),.051*cos(t*.88),'YXZ')
     root.scale.setScalar(f*(wide?Math.min(.0182,.01045*ar):.0137*ar))
   }else{
     root.position.set(b.x,b.y+scatter*5,-b.s-.72*drift)
     root.rotation.set(0,0,0);root.scale.setScalar(1)
   }
   const shrink=1.-smooth(clamp((life-.06)*1.66))
   const broken=[d.left<=0,d.right<=0]
   for(let i=0;i<2;i++){
     const a=broken[i]&&r.phase===0
     scars[i]+=((a?1:0)-scars[i])*(1-Math.exp(-dt*5.6))
     if(a)fracture[i]=Math.min(2,fracture[i]+dt)
     else fracture[i]=0
   }
   shell.scale.setScalar(Math.max(.0001,shrink))
   shell.rotation.y=sin(t*.69)*.018*open
   turbine.rotation.z=t*.7+rage*2.34+sin(t*4.)*.08+charge*.94
   turbine.scale.setScalar(.97*shrink+.0001)
   wheels.forEach((v,k)=>{
     v.rotation.set((k?.39:.07)*sin(t*.71)+scatter*1.78+liftSpeed*.29,.33*cos(t*.69+k)+k*.51+.26*bank,(k?-1:1)*(.13+.08*k)*t+open-.67*rage+scatter*6,'YXZ')
     v.scale.setScalar((1.+open*.08-rage*.16)*(1.-scatter)+.0001)
     v.position.y=3.1+scatter*12
   })
   for(let k=0;k<3;k++)for(let i=0;i<2;i++){
     const part=wings[k][i],s=i?1:-1
     const recoil=scars[i]
     const snap=sin(Math.min(PI,fracture[i]*6.93))
     const a=[.36,.022,-.475][k]+sin(t*1.71+k*.83)*.078-.11*recoil+.14*recoil*k
       +charge*[.094,-.009,-.143][k]+.155*bank*s+liftSpeed*.067-kick*.092
     const sweep=k===0?.254:k===1?.139:-.035
     const lift=k===2?-.078:k===0?.088:-.108
     const height=[3,1,-.74][k]
     part.position.set(s*([4.05,7.77,4.89][k]+scatter*(24+11*k)),height+scatter*(2-k)*31,-k*.81-scatter*(13-k*16))
     part.rotation.set(.034*sin(t*.94+i)+life*k,s*(.095+open*.25-rage*.42+.1*sin(t*1.61+k)+scatter*4.9+recoil*(.46+.23*k)+.36*snap+.146*s*bank+.19*kick),s*(a+open*sweep-rage*(sweep-lift)-life*(1.77+k)),'ZYX')
     part.scale.set(s*(k===0?1.15:k===1?1:.84)*(1.-scatter)*(1.-recoil*.21),1.-scatter,1.-scatter)
   }
   const centerLive=r.phase===2
   center(centerLive&&p?p.x-b.x:0,centerLive&&p?p.y-b.y:0,centerLive&&p?b.s-p.s:4,life<.086,showcase?.92:centerLive?1:(.28+.32*charge),centerLive&&!r.barrier)
   for(let i=0;i<2;i++){
     const s=i?1:-1,engaged=r.phase===0&&p&&(p.x-b.x)*s>0
     sockets[i](engaged?p.x-b.x:s*13,engaged?p.y-b.y:2,engaged?b.s-p.s:4,!broken[i]&&r.phase===0&&life===0,engaged?1:.47,engaged&&!r.barrier)
   }
   const engaged=r.phase===1&&p
   diadem.visible=life===0&&r.phase!==2
   diadem.position.set(engaged?p.x-b.x:0,engaged?p.y-b.y:8,engaged?b.s-p.s-.33:1.7)
   diadem.rotation.z=t*.67;ward.visible=!!(engaged&&r.barrier);ward.position.copy(diadem.position)
   const q=diadem.position
   sockets[2](q.x,q.y,q.z+.33,diadem.visible,engaged,engaged&&!r.barrier)
   operate(t,d,r.phase,open,rage,diadem,charge,kick,bank,shrink,life)
   sparks(t,life,broken,d)
 }
}
