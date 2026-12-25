import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {rng,clamp} from './noise.js'
import {art} from './material-bank.js'
import artwork from '../assets/reactor.png'

const tau=Math.PI*2, span=43, unit=span/1774
const matte = (color,metalness=.63)=>new T.MeshStandardMaterial({color,metalness,roughness:.34})
const glow=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)})
function attach(group,shape,material,z=0){
 const m=new T.Mesh(shape,material)
 m.position.z=z
 group.add(m)
 return m
}

// Build individual hard plates in local hinge coordinates. The cut lines below
// follow the vent gaps in the original, uncropped 1774 x 887 sheet.
const upper=[[0,165],[140,244],[245,272],[330,311],[450,333],[590,363]]
const lower=[[0,325],[150,385],[312,414],[440,429],[590,438]]
const flat=y=>[[0,y],[590,y]]
const seams=[flat(0),upper,lower,flat(622)]
function sample(path,x){
 for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[c,d]=path[i]
   if(x<=c)return b+(d-b)*(x-a)/(c-a)
 }
 return path[path.length-1][1]
}
function relief(w,h,get){
 const g=new T.PlaneGeometry(1,1,w,h),p=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<p.count;i++){
   const [x,y,z,u,v]=get(uv.getX(i),1-uv.getY(i))
   p.setXYZ(i,x,y,z);uv.setXY(i,u/1774,1-v/887)
 }
 g.computeVertexNormals()
 return g
}
function plates(body,u){
 const skin=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:u,
   vertexShader:`
     varying vec2 v; varying vec3 N;
     void main(){v=uv;N=normalMatrix*normal;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
     varying vec2 v; varying vec3 N;
     uniform sampler2D metal;
     uniform float t,hit,phase,charge;
     void main(){
       vec4 p=texture2D(metal,v);
       if(p.a<.43)discard;
       vec3 c=p.rgb;
       vec2 q=(v-vec2(.5,.548))*vec2(43.,21.5);
       float r=length(q);
       float iron=abs(normalize(N).x);
       float eye=1.-smoothstep(2.,2.38,r);
       float pulse=sin(t*5.-r*.7);
       float vent=smoothstep(.11,.67,c.r-.9*c.g)*smoothstep(.21,.88,c.r);
       float wave=exp(-pow(abs(r-6.-13.*fract(t*.51))*.65,2.));
       c*=vec3(1.13,1.11,1.18)+vec3(.9,.65,.41)*iron;
       c+=vec3(.05,.126,.18)*smoothstep(.25,.8,iron);
       c+=vec3(2.7,.26,.024)*vent*(.71+wave*1.5+.37*pulse+.44*phase);
       c+=vec3(.84,.137,.013)*eye*(.8+.23*pulse)*p.r;
       c+=vec3(1.14,.035,.004)*(phase*vent*.41+.42*hit*hit);
       c+=vec3(.45,.32,.17)*hit*hit*p.r;
       c+=charge*vent*vec3(.97,.04,.87);
       gl_FragColor=vec4(c,1.);
     }
   `
 })
 const hull=relief(46,60,(u,v)=>{
   const px=590+594*u,py=887*v,x=(px-887)*unit,y=(401-py)*unit,r=Math.hypot(x,y)
   const z=.18+3.46*Math.exp(-.037*r*r)+.68*Math.exp(-.7*(r-5.59)**2)
   return [x,y,z,px,py]
 })
 attach(body,hull,skin)
 const wings=[]
 for(const side of [-1,1]){
   for(let j=0;j<3;j++){
     const cy=[283,396,457][j]
     const plate=relief(27,13,(u,v)=>{
       const px=u*590,x=(590-px)*unit,top=sample(seams[j],px),low=sample(seams[j+1],px)
       const py=top+v*(low-top)
       const z=.43*Math.sin(v*Math.PI)-x*.19+.49*Math.sin(x*.4)
       return [side*x,(cy-py)*unit,z,side<0?px:1774-px,py]
     })
     const hinge=new T.Group()
     hinge.position.set(side*277*unit,(401-cy)*unit,-.58)
     body.add(hinge)
     attach(hinge,plate,skin)
     wings.push({side,j,hinge})
   }
 }
 return wings
}

// Annular mechanisms with solid bearings, titanium housings and emissive seams.
function wheel(parent,r,z,n,shell,edge,fire,spokes){
 const root=new T.Group()
 root.position.z=z
 parent.add(root)
 const dark=[],silver=[],hot=[]
 const add=(g,list,a,depth=0)=>list.push(g.rotateZ(a).translate(0,0,depth).toNonIndexed())
 const arc=(rad,width,fraction)=>new T.TorusGeometry(rad,width,6,12,tau/n*fraction)
 const rib=(size,h,w,dx,ang)=>new T.BoxGeometry(size,h,w).rotateZ(ang).translate(r+dx,0,0)
 for(let i=0;i<n;i++){
   const a=i*tau/n
   if(spokes){
     add(arc(r,.39,.82),dark,a)
     add(arc(r-.46,.069,.91),hot,a,.19)
     add(arc(r,.105,.55),hot,a,.39)
     add(arc(r+.42,.075,.5),silver,a+.16)
     add(rib(2.9,.62,.75,-.24,-.46),dark,a,.12)
     add(rib(2.07,.24,.28,.15,-.46),silver,a,.51)
     add(rib(1.64,.102,.18,.22,-.46),hot,a,.67)
     add(rib(.39,.31,.28,-.31,.2),silver,a+.15,.49)
   }else{
     add(rib(.49,.205,.32,0,-.51),silver,a)
     add(rib(.27,.135,.18,-.03,-.51),hot,a+.033,.19)
   }
 }
 if(dark.length)attach(root,mergeGeometries(dark),shell)
 attach(root,mergeGeometries(silver),edge)
 attach(root,mergeGeometries(hot),fire)
 return root
}
// Four sliding shock absorbers keep the split wing spars physically connected.
function linkages(parent,wings){
 const axles=new T.InstancedMesh(new T.CylinderGeometry(.278,.278,1,10),matte(0x393544),4)
 const collars=new T.InstancedMesh(new T.CylinderGeometry(.369,.369,1,10),matte(0xa27548),8)
 const coils=new T.InstancedMesh(new T.CylinderGeometry(.296,.296,1,10),glow(3.9,.16,.008),12)
 parent.add(axles,collars,coils)
 axles.frustumCulled=collars.frustumCulled=coils.frustumCulled=false
 const m=new T.Object3D(),axis=new T.Vector3(0,1,0),delta=new T.Vector3()
 const a=new T.Vector3(),b=new T.Vector3()
 function anchor(pos,w,x,y){
   const cy=[283,396,457][w.j],dist=(590-x)*unit
   pos.set(w.side*dist,(cy-y)*unit,-dist*.19+.49*Math.sin(dist*.4)-.065)
   pos.applyQuaternion(w.hinge.quaternion).add(w.hinge.position)
 }
 function draw(mesh,i,at,h){
   m.position.lerpVectors(a,b,at);m.scale.y=h
   m.updateMatrix()
   mesh.setMatrixAt(i,m.matrix)
 }
 return ()=>{
   for(let i=0;i<4;i++){
     const j=i%2,index=j+(i>1?3:0),x=j?347:292
     anchor(a,wings[index],x,j?394:244)
     anchor(b,wings[index+1],x,j?472:330)
     const len=delta.subVectors(b,a).length()
     m.quaternion.setFromUnitVectors(axis,delta.normalize())
     draw(axles,i,.5,len)
     draw(collars,i*2,.13,.5);draw(collars,i*2+1,.87,.5)
     for(let q=0;q<3;q++)draw(coils,i*3+q,.38+.12*q,.094)
   }
   axles.instanceMatrix.needsUpdate=collars.instanceMatrix.needsUpdate=coils.instanceMatrix.needsUpdate=true
 }
}

function plasma(body,u){
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:u,
   vertexShader:`
     varying vec2 v;
     void main(){v=position.xy;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
     varying vec2 v;
     uniform float t,phase,hit,charge;
     void main(){
       float a=atan(v.y,v.x),r=length(v);
       float b=.076*sin(a*11.+t*3.)+.043*cos(a*21.-t*7.)+.055*sin(a*7.-t*6.);
       float band=abs(r-1.72-b);
       float flare=(.6+.38*sin(t*11.5+sin(t*4.3)))+.88*hit+.3*phase;
       float slit=exp(-11.*abs(v.x)-pow(abs(v.y)*.82,4.));
       float ring=exp(-band*12.)+.31*exp(-band*3.);
       float streak=exp(-abs(v.y)*24.-abs(v.x)*.4);
       float light=exp(-.8*r);
       vec3 c=vec3(1.81,.389,.027)*(ring+streak*.185+light*.058);
       c+=vec3(4.63,1.71,.407)*slit;
       c*=.68+.51*flare;
       c+=vec3(1.8,.81,.42)*(streak+.49*light)*hit;
       gl_FragColor=vec4(c,1.-smoothstep(5.,10.,r));
     }
   `
 })
 const m=attach(body,new T.PlaneGeometry(20,20),mat,4.06)
 m.renderOrder=2
}

function cinders(parent,fire){
 const count=166, random=rng(304),tmp=new T.Object3D()
 const geo=new T.OctahedronGeometry(1)
 const dust=new T.InstancedMesh(geo,fire,count)
 dust.frustumCulled=false
 dust.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parent.add(dust)
 const pool=Array.from({length:count},()=>({
   a:random()*tau,speed:.36+.52*random(),time:random(),size:.047+.085*random(),
   vz:random()*5-4,orbit:random()<.67,drift:(random()-.43)*2
 }))
 return (t,phase,hit)=>{
   for(let i=0;i<count;i++){
     const b=pool[i],life=(b.time+t*b.speed)%1
     const a=b.a+b.drift*life+.16*t
     const radius=b.orbit?9.01+life*(3.71+phase*1.19):2.23+life*(7.9+phase*1.33)
     const scale=b.size*Math.sin(life*Math.PI)*(b.orbit?.64+phase*.26:.62+hit)
     tmp.position.set(radius*Math.cos(a),radius*Math.sin(a),(b.orbit?-1.2:3.67)+b.vz*life)
     tmp.rotation.set(0,0,a+b.drift*.48)
     tmp.scale.set(scale*(1.94+life*1.93),scale*.64,scale)
     tmp.updateMatrix();dust.setMatrixAt(i,tmp.matrix)
   }
   dust.instanceMatrix.needsUpdate=true
 }
}

export function createReactor(){
 const body=new T.Group()
 const map=art(4,artwork,{color:true})
 const u={metal:{value:map},t:{value:0},phase:{value:0},hit:{value:0},charge:{value:0}}
 const armor=new T.Group()
 body.add(armor)
 const wings=plates(armor,u),couple=linkages(armor,wings)
 const steel=matte(0xaaa5a5,.76),iron=matte(0x341928),fire=glow(4.7,.53,.027)
 const caseback=attach(armor,new T.CylinderGeometry(5.5,5.05,5.4,48),iron,-1.81)
 caseback.rotation.x=Math.PI/2
 const annulus=wheel(armor,9.21,-3.35,10,iron,steel,fire,true)
 attach(annulus,new T.TorusGeometry(8.39,.11,5,90),steel)
 const bearing=wheel(armor,2.63,3.49,25,iron,steel,fire,false)
 attach(bearing,new T.TorusGeometry(2.37,.085,6,64),iron)
 attach(bearing,new T.TorusGeometry(2.95,.082,6,64),steel)
 plasma(armor,u)
 const update=cinders(armor,fire)
 let last=-1,fold=0,stage=0
 return {body,animate(t,damage=0,r={}){
   const dt=Math.max(0,t-last),k=last<0||dt>.4?1:1-Math.exp(-9*dt)
   last=t
   const pulse=clamp(damage/.88),phase=r.phase||0
   stage+=(phase-stage)*k
   fold+=((r.barrier?1:0)-fold)*k
   u.t.value=t;u.phase.value=stage;u.hit.value=pulse;u.charge.value=fold
   fire.color.setRGB(3.79+stage*.84+pulse*1.3,.65-stage*.2+pulse*.54,.035+.67*fold)
   const turn=Math.sin(t*1.26)
   armor.rotation.set(.055*Math.cos(t*1.73),-.13*turn,.073*turn)
   armor.position.z=-.44*pulse*pulse
   annulus.rotation.z=t*.38+stage*.73
   annulus.rotation.x=.22*Math.sin(t*1.15)
   bearing.rotation.z=-t*1.77-.7*stage
   for(const {side,j,hinge} of wings){
     const thrust=Math.sin(t*2.33-j*.6)
     const spread=(1-j)*(.06*stage+.113*fold)
     hinge.rotation.z=side*(spread+thrust*.05-pulse*pulse*.028)
     hinge.rotation.y=side*(.08*thrust+.043*j-.28*fold)
     hinge.rotation.x=.045*Math.sin(t*2.4+j)
   }
   couple()
   update(t,stage,pulse)
 }}
}
