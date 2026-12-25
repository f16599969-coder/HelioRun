import * as T from 'three'
import {gates,hazards,finish} from './course.js'
import {rng,clamp,hazeGLSL} from './noise.js'
const tau=Math.PI*2
// A batch holds both metal (positive palette entries) and light pipes (negative).
function parts(){
 const p=[],shade=[]
 function quad(a,b,c,d,k){
  p.push(...a,...b,...c,...a,...c,...d)
  for(let i=0;i<6;i++)shade.push(k)
 }
 function band(r,width,z,depth,start,arc,k,n=Math.ceil(arc*15)){
   const at=(a)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
     const d=r+u*width*.5
     return [Math.cos(a)*d,Math.sin(a)*d,z+v*depth*.5]
   })
   let last=at(start)
   quad(...last,k)
   for(let i=1;i<=n;i++){
     let next=at(start+arc*i/n)
     for(let j=0;j<4;j++){const m=(j+1)%4;quad(last[j],last[m],next[m],next[j],k)}
     last=next
   }
   quad(...last,k)
 }
 function box(x,y,z,w,h,d,k,theta=0){
   const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[
    x+Math.cos(theta)*a*w/2-Math.sin(theta)*b*h/2,y+Math.sin(theta)*a*w/2+Math.cos(theta)*b*h/2,z-d/2])
   const q2=q.map(a=>[a[0],a[1],a[2]+d])
   quad(...q,k);quad(...q2,k)
   for(let i=0;i<4;i++){let j=(i+1)%4;quad(q[i],q[j],q2[j],q2[i],k)}
 }
 function geo(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('code',new T.Float32BufferAttribute(shade,1))
   return g
 }
 return {geo,band,box}
}
function gateShape(){
 const {geo,band,box}=parts()
 band(1.061,.122,0,.071,0,tau,.28)
 band(1.002,.051,.012,.084,0,tau,-1)
 band(1.115,.012,.041,.043,0,tau,-1)
 for(let i=0;i<12;i++){
   const a=tau*i/12
   band(1.079,.072,.047,.038,a+.008,.494,i%3?1.45:.28)
   band(1.044,.013,.071,.012,a+.016,.464,-2)
   band(1.15,.027,0,.027,a+.018,.442,-1)
   for(let j=0;j<6;j++)band(1.079,.034,.074,.023,a+j*.027+.02,.01,j===0?-2:.35,1)
   if(i%3===0){
     band(1.13,.224,.012,.179,a-.103,.206,.34)
     band(1.147,.206,.055,.155,a-.065,.13,1.61)
     band(1.132,.205,.14,.011,a-.018,.036,-1,1)
     band(.986,.039,.086,.036,a-.103,.206,-2)
   }
 }
 return geo()
}
function arcShape(type){
 const random=rng(17423+type)
 const {geo,band,box}=parts()
 const count=type===1?18:36,interval=tau/count
 for(let i=0;i<count;i++){
   let a=i*interval
   if(type!==0&&((i>count*.26&&i<count*.41)||(i>count*.02&&i<count*.13)))continue
   if(type===2&&random()>.76)continue
   let thick=type===0?.088:.13
   let r=1+(type===0?0:(random()-.5)*.067)
   const v=(type===0?.986:.92)*interval
   let w=thick*(.77+random()*.46)
   const z=type===0?0:random()*.055
   band(r,w,z,.125,a,v,.52)
   band(r-.038,.012,z+.065,.011,a,v*.93,-3)
   band(r+.013,.043,z+.069,.026,a,v*.973,.94)
   band(r+.036,.004,z+.084,.009,a,v*.965,2.)
   if(i%3===0)band(r+.074,.02,z,.11,a,v*.69,1.6)
   if(i%2===0)band(r-w*.49,.017,z,.085,a,v*.87,-3)
   for(let j=0;j<6;j++){
     const v2=v/6
     band(r-.002,.019,z+.084,.011,a+v2*j+.001,v2*.77,random()>.83?-3:.3+random(),1)
     band(r+.028,.037,z+.087,.009,a+v2*j+.001,.0029,.22,1)
   }
 }
 band(.897,.0042,-.024,.016,0,tau,-3,168)
 if(type===0)band(1.139,.017,.012,.021,0,tau,.44,160)
 return geo()
}
function spike(){
 const {box,geo}=parts()
 box(0,0,0,1.35,10,1.3,.45);box(.76,-.99,0,.29,8.02,1.51,1.35)
 box(-.54,.91,.01,.51,8.29,1.41,.75)
 box(.43,.72,.677,.048,8.53,.08,-3)
 box(.19,2.76,.679,.045,3.34,.08,-3)
 box(-.23,1.6,.71,.22,.84,.08,-3)
 box(.57,2.71,-.18,.41,5.16,1.01,.22)
 box(-.29,5.24,.19,.44,.39,.49,.28)
 box(-.28,5.46,.19,.38,.034,.48,-3)
 box(-.28,5.72,.19,.038,.5,.056,1.3)
 for(let side of [-1,1]){
   box(side*.7,-.16,.67,.095,9.7,.12,.33)
   box(side*.62,.12,.72,.028,7.29,.09,1.74)
   box(side*.677,1.67,0,.087,5,.13,-3)
   box(side*.711,3.36,0,.172,.021,1.43,-3)
 }
 for(let j=0;j<9;j++)box(0,j-4.54,0,1.41,.035,1.398,.26)
 for(let i=0;i<13;i++){
   box(-.32,i*.25-2.33,.748,.61,.12,.083,i%5?.26:-3)
 }
 return geo()
}
function marker(){
 const {box,geo}=parts()
 box(0,.83,0,.26,1.68,.41,.82);box(0,.13,0,.77,.43,.83,.39)
 box(0,1.49,0,.29,.46,.44,-1);box(0,.72,.22,.081,.79,.032,-1)
 return geo()
}
function redShape(bar){
 const {box,geo}=parts()
 if(bar){
   box(0,0,0,47,1.82,1.22,.29)
   for(const sign of [-1,1]){
     box(0,sign*.93,.03,47,.19,1.41,-4)
     box(sign*21,0,0,2.81,5,2.77,.9)
     for(let i=0;i<18;i++)box(sign*(1.2*i+.61),0,.685,.21,1.27,.139,-4,.5*sign)
   }
 }else{
   box(0,10,0,3.68,24,3.38,.4)
   box(0,11,1.78,2.03,23.7,.41,.85)
   box(0,9,2.031,.26,23,.17,-4)
   for(const sign of [-1,1]){
     box(sign*1.82,10,0,.31,24,3.62,-4)
     box(sign*1.3,10,1.59,.31,24,.39,1.7)
     for(let j=0;j<9;j++)box(sign*.83,j*2.43+.51,2.083,1.4,.249,.092,-4,sign*.53)
   }
   box(0,22.37,0,3.93,.61,3.47,-4)
 }
 return geo()
}
function alloy(map){
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{
   tex:{value:map},time:{value:0},power:{value:1},tint:{value:new T.Color(.022,2.83,4.3)}},
   vertexShader:`
   attribute float code;
   varying vec3 P,local;
   varying float M;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    P=world.xyz;local=position;M=code;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
   fragmentShader:`
   uniform sampler2D tex;
   uniform float time,power;
   uniform vec3 tint;
   varying vec3 P,local;
   varying float M;
   ${hazeGLSL}
   void main(){
     if(P.y<-.01)discard;
     vec3 n=normalize(cross(dFdx(P),dFdy(P)));
     vec3 V=normalize(cameraPosition-P);
     float key=max(0.,dot(n,normalize(vec3(-.41,.54,-1.))));
     float rim=pow(1.-abs(dot(n,V)),2.);
     vec4 pat=texture2D(tex,P.xy*.144+P.yz*.045);
     vec3 base=(vec3(.036,.060,.092)*(.56+.52*n.y)+vec3(.61,.37,.2)*key);
     base*=max(M,0.)*(.46+pat.a*.97);
     vec3 col=base+rim*vec3(.16,.21,.23);
     col=air(col,P);
     if(M<-.1){
       vec3 c=tint*power*(.93+.07*sin(atan(local.y,local.x)*8.-time*4.));
       if(M< -1.5)c=vec3(1.4,2.8,3.)*power;
       if(M< -2.5)c=vec3(3.34,1.08,.131);
       if(M< -3.5)c=vec3(4.28,.026,.041)*(.83+.17*sin(time*10.+P.y*2.));
       col=mix(col,c,exp(-length(cameraPosition-P)*.0023));
     }
     gl_FragColor=vec4(col,1.);
   }`})
}
// A soft band against the hard machined ring, fading over the last two metres.
function field(){
 return new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{tint:{value:new T.Color()},power:{value:1},time:{value:0}},
  vertexShader:`varying vec2 coord;
   void main(){coord=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 coord;uniform vec3 tint;uniform float power,time;
   void main(){
     float r=length(coord);
     float aura=exp(-abs(r-1.0)*12.)*.29+exp(-abs(r-1.0)*3.4)*.049;
     float sweep=fract(r*4.-time*.93);
     aura+=(1.-smoothstep(.95,.972,r))*smoothstep(.3,.92,r)*pow(sweep,10.)*.031;
     gl_FragColor=vec4(tint*aura*power,1.);
   }`})
}
export function track(scene,map){
 const common=alloy(map),lamp=marker(),column=spike(),arcs=[0,1,2].map(arcShape)
 const group=new T.Group();scene.add(group)
 const art=[],red=[],rings=[],random=rng(777)
 function add(geo,x,y,s,w,h,d,rot=0,angle=0,kind=art){
   const m=new T.Mesh(geo,common)
   m.position.set(x,y,-s);m.rotation.set(0,angle,rot,'YXZ');m.scale.set(w,h,d)
   group.add(m);kind.push({m,s,rot,arc:arcs.includes(geo),mark:geo===lamp})
   return m
 }
 for(let i=0;i<136;i++){
   const z=i*27+24
   for(let side of [-1,1])add(lamp,side*37.82,0,z,1.22,1.4,1.3)
 }
 for(const [s,x,y,r,type,ang,theta] of [
    [82,-4,2,68,1,.19,.67],[490,27,1,65,2,-.63,1.3],
    [780,0,3,55,0,.14,1],[889,4,5,46,1,-.3,2.6],
    [1090,10,6,55,2,-.18,3.2],[1314,-1,7,32,0,0,.16],
    [1402,-1,8,34,0,0,.45],[1490,1,7,32,0,0,.05],
    [1850,3,12,47,1,.5,.4],[2113,-12,2,53,2,.24,.04],
    [2426,2,5,57,1,-.62,1.1],[2600,0,8,42,0,.51,2.4],
    [2754,-16,10,57,2,.41,3.5],[3060,-3,3,49,1,.49,2],
    [3210,2,7,56,2,-.6,.25],[3350,0,6,62,0,.2,.4]
 ]){
   const size=Math.max(r,55+Math.abs(x))
   add(arcs[type],x,y,s,size,size,size,theta,ang)
 }
 for(let i=0;i<50;i++){
   const side=i%2?-1:1,z=i*73+54,slope=(random()-.5)*.41
   let h=1.91+random()*4.33
   for(let j=0;j<1+(i%3);j++){
     const r=h*(1-j*.24)
     let bank=side*(48+random()*13+j*4)
     if(i%4!==3)add(column,bank,r*3.84,z+9*j,r*.78,r,r,slope,side*.38)
   }
 }
 const form=gateShape(),plane=new T.PlaneGeometry(3.4,3.4)
 for(let i=0;i<5;i++){
   const m=new T.Mesh(form,alloy(map)),f=new T.Mesh(plane,field())
   f.material.forceSinglePass=true;f.renderOrder=5
   m.add(f);group.add(m);rings.push({m,f})
 }
 const bars=[redShape(false),redShape(true)]
 for(const h of hazards)add(bars[+h.bar],h.x,h.y,h.s,h.bar?1:h.r/2.1,1,1,0,0,red)
 return (t,r,menu)=>{
   group.visible=r.world===0;if(!group.visible)return
   common.uniforms.time.value=t
   for(let {m,s,rot,arc,mark} of art){
     const d=s-r.s
     m.visible=d>(arc?-63:-22)&&d<(arc?710:mark?296:460)&&(!mark||!menu)
     if(menu&&arc)m.visible=false
     if(menu&&!arc&&(s<65||s>270||m.position.x>0))m.visible=false
     if(m.visible&&arc)m.rotation.z=rot+t*.023*Math.sign(Math.sin(s))
   }
   for(let {m,s} of red)m.visible=!r.cleared?.[s]&&!menu&&!r.free&&s-r.s<216&&s-r.s> -6
   for(let i=0;i<rings.length;i++){
     const {m,f}=rings[i],g=gates[r.next+i-1]
     m.visible=!!g&&!r.free&&!menu&&g.s-r.s<270&&(i!==0||g.s-r.s> -20)
     if(!m.visible)continue
     m.position.set(g.x,g.y,-g.s);m.scale.setScalar(g.r)
     m.rotation.z=t*.23*(g.id%2?1:-1)+g.id*.27
     const inLine=Math.hypot(g.x-r.x,g.y-r.y)<=g.r
     const intensity=i<=1?1:i===2?.53:.25
     const u=m.material.uniforms
     u.time.value=f.material.uniforms.time.value=t
     u.power.value=intensity
     if(g.id===gates.length-1&&!inLine)u.tint.value.setRGB(4.6,1.88,.06)
     else if(i<=1&&inLine)u.tint.value.setRGB(.03,4.8,2.18)
     else u.tint.value.setRGB(.012,2.21,5.14)
     f.material.uniforms.tint.value.copy(u.tint.value)
     f.material.uniforms.power.value=intensity*clamp((g.s-r.s)*.18)
   }
 }
}
