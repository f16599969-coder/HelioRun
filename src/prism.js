import * as T from 'three'
import {clamp, mix, smooth, rng} from './noise.js'
import {jewels, attraction} from './course.js'
import {art} from './material-bank.js'
import prismURL from '../assets/prism.png'

const TAU=Math.PI*2
const cyan=[.06,2.46,3.84], gold=[3.66,1.33,.069], white=[3.42,3.72,3.59]
const random=rng(7446)
const sparks=Array.from({length:104},()=>[random()*TAU,.34+.77*random(),random(),random(),random()])

// The alpha-cut crystal uses the original artwork. Three-dimensional arcs,
// orbiting shards, capture threads and the wake live independently of its face.
function crystals(parent){
 const texture=art(1,prismURL,{color:true})
 const shader=new T.ShaderMaterial({
   uniforms:{prism:{value:texture},clock:{value:0}},
   transparent:true,depthWrite:false,
   vertexShader:`
   varying vec3 info;
   varying vec2 u;
   void main(){
     info=instanceColor;
     u=uv;
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
   fragmentShader:`
   uniform float clock;
   uniform sampler2D prism;
   varying vec3 info;
   varying vec2 u;
   void main(){
     vec2 q=(u-.5)*3.6;
     vec2 tex=.5+.5*q;
     vec4 gem=texture2D(prism,clamp(tex,.0,1.));
     if(max(abs(q.x),abs(q.y))>1.)gem.a=0.;
     float d=dot(q,q);
     float fade=exp(-1.92*d);
     float crosshair=exp(-abs(q.y-.06)*77.-q.x*q.x*1.75);
     float ray=pow(.5+.5*cos(atan(q.y,q.x)*6.-info.z*2.-clock*2.4),6.)*exp(-2.36*d);
     float glint=pow(.5+.5*sin(info.z+2.2*clock+3.82*(q.y-.46*q.x)),30.);
     vec3 halo=mix(vec3(.005,.61,1.),vec3(1.36,.38,.01),info.x);
     float a=clamp(.51*fade+.35*ray+.71*crosshair,0.,1.);
     vec3 lit=gem.rgb*vec3(.87,.93,1.09);
     lit+=glint*gem.rgb*.61;
     lit+=vec3(1.38,1.35,1.29)*(.41+.78*info.y)*exp(-d*42.);
     lit+=vec3(.61,.24,.042)*info.x*gem.r;
     lit+=crosshair*vec3(.58,.87,1.2)*(.28+info.y*.4);
     float mask=smoothstep(.025,.78,gem.a);
     vec3 color=mix(halo*(.51+info.y*.37)+vec3(ray+crosshair),lit,mask);
     gl_FragColor=vec4(color,mix(a,1.,mask));
   }`
 })
 const faces=new T.InstancedMesh(new T.PlaneGeometry(),shader,24)
 faces.setColorAt(0,new T.Color())
 faces.frustumCulled=false;faces.renderOrder=5
 faces.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parent.add(faces)
 const obj=new T.Object3D(),c=new T.Color()
 let count=0
 function face(x,y,z,size,amber,pull,angle,t){
   obj.position.set(x,y,z)
   obj.scale.setScalar(size*3.6)
   obj.rotation.set(.16*Math.sin(t*2+angle),.31*Math.cos(t*2.3+angle),.13*Math.sin(t*1.95+angle))
   obj.updateMatrix()
   faces.setMatrixAt(count,obj.matrix)
   faces.setColorAt(count++,c.setRGB(amber,pull,angle))
 }
 return {face,done(t){
   faces.count=count
   if(count)faces.instanceColor.needsUpdate=faces.instanceMatrix.needsUpdate=true
   shader.uniforms.clock.value=t;count=0
 }}
}

// All trails share one vertex buffer. Each new cross-section turns in world
// space, using the normal of the projected path for a clean tapered edge.
function stream(parent){
 const capacity=7100,p=new Float32Array(capacity*3),c=new Float32Array(p.length)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('color',new T.BufferAttribute(c,3).setUsage(T.DynamicDrawUsage))
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=6
 parent.add(mesh)
 const idx=new Uint16Array(capacity*3)
 g.setIndex(new T.BufferAttribute(idx,1).setUsage(T.DynamicDrawUsage))
 let count=0,n=0,X=0,Y=0
 function sample(x,y,z,w,color,value,first=false){
   if(count>=capacity-2)return
   const a=count,b=a*3
   const dx=x-X,dy=y-Y,scale=w/Math.max(1e-5,Math.hypot(dx,dy))
   p[b]=x-dy*scale;p[b+1]=y+dx*scale;p[b+2]=z
   p[b+3]=x+dy*scale;p[b+4]=y-dx*scale;p[b+5]=z
   c[b]=c[b+3]=color[0]*value
   c[b+1]=c[b+4]=color[1]*value
   c[b+2]=c[b+5]=color[2]*value
   if(!first){
     idx[n++]=a-2;idx[n++]=a-1;idx[n++]=a;idx[n++]=a
     idx[n++]=a-1;idx[n++]=a+1
   }
   count+=2;X=x;Y=y
 }
 function done(){
   g.setDrawRange(0,n)
   if(n){
     for(const attr of [g.attributes.position,g.attributes.color,g.index]){
       attr.clearUpdateRanges()
       attr.addUpdateRange(0,attr===g.index?n:3*count)
       attr.needsUpdate=true
     }
   }
   count=n=0
 }
 return {sample,done}
}
function dust(parent){
 const obj=new T.Object3D(),c=new T.Color()
 const m=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({fog:false,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),840)
 m.frustumCulled=false;m.renderOrder=7
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parent.add(m)
 let count=0
 return {add(x,y,z,w,len,angle,color,k,depth=w){
   if(count>=840||k<=0||w<.002)return
   obj.position.set(x,y,z);obj.rotation.z=angle
   obj.scale.set(len,w,depth);obj.updateMatrix()
   m.setMatrixAt(count,obj.matrix)
   m.setColorAt(count++,c.setRGB(color[0]*k,color[1]*k,color[2]*k))
 },done(){
   m.count=count
   if(count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
   count=0
 }}
}

export function glints(parent){
 const cluster=new T.Group();parent.add(cluster)
 cluster.userData.arrival=1
 const crystal=crystals(cluster),line=stream(cluster),dusts=dust(cluster)
 const hits=[]
 let prevS=-1,prevCount=0
 return (t,r)=>{
   cluster.visible=r.world===1
   if(!cluster.visible){hits.length=0;prevS=-1;return}
   if(r.s<prevS||Math.abs(r.s-prevS)>23||prevCount>r.pearls)hits.length=0
   else if(r.pearls>prevCount&&r.pickup>0)hits.push({t,x:r.x,y:r.y,s:r.s,double:r.pearls-prevCount>1})
   prevCount=r.pearls;prevS=r.s
   const boost=r.magnet
   // Farther prisms are submitted first so the nearest is always on top.
   let end=r.gemIndex
   while(end<jewels.length&&jewels[end].s-r.s<=274)end++
   for(let i=end-1;i>=r.gemIndex;i--){
     const g=jewels[i],d=g.s-r.s
     if(d<=0)continue
     const a=attraction(r,g),side=g.low?-1:g.high?1:(i%2?1:-1)
     const phase=i*2.4%TAU,spin=phase+t*2.7
     const size=(2.06+.095*Math.cos(spin)+.54*Math.sin(a*3.14159))*smooth(clamp((274-d)/48))*(.08+.92*smooth(clamp((1-a)*1.72)))
     const amber=g.high?1:g.low?0:.43
     const color=g.high?gold:cyan
     // Opposite routes curl around the cockpit from opposite directions.
     let x,y
     const bend=2.16+.93*boost
     const y0=g.y+(g.low?.49:0)+.2*Math.cos(spin)
     function position(u){
       const loft=Math.sin(u*Math.PI)
       x=mix(g.x,r.x+.24*side,u)+side*bend*loft
       y=mix(y0,r.y+.34,u)+loft*(1.26+.97*Math.cos(phase+u*3.6))
     }
     position(a)
     crystal.face(x,y,-g.s,size,amber,a,phase,t)
     // Two oppositely phased crescent satellites sweep behind and in front.
     for(let side of [-1,1]){
       for(let k=0;k<=14;k++){
         const q=k/14,h=q*q
         const ang=spin+side*1.571+q*1.9,rad=size*(1.14+.05*q)
         const u=Math.cos(ang)*rad,v=Math.sin(ang)*rad
         const px=x+u*.944-v*.252,py=y+u*.289+v*.861,pz=-g.s-.27*u+.34*v
         line.sample(px,py,pz,.041*size*q,color,.9*h,k===0)
         if(k===14)dusts.add(px,py,pz,.074*size,.157*size,ang+1.91,white,1)
       }
     }
     if(a<.0001)continue
     const rise=smooth(clamp(a*12)),scale=rise*(.97+.5*boost)
     // A short luminous helix trails the incoming gem in the ship's frame.
     for(let j=-1;j<=1;j++){
       for(let k=0;k<=22;k++){
         const q=k/22,u=a*q
         position(u)
         const phi=spin*2.4-u*9.2
         const radius=j*Math.sin(q*Math.PI)*(.51+.59*a),z=-g.s-(a-u)*7.25
         const px=x+radius*Math.cos(phi),py=y+radius*Math.sin(phi)
         const tint=j?j>0?cyan:gold:white
         line.sample(px,py,z,(j?.067:.123)*q*scale,tint,(j?.55:.84)*q*scale,k===0)
         if(j&&k%2===0){
           const seed=phase+k*4.671+spin*.45
           const w=.034+.025*Math.cos(k+t*9)
           dusts.add(px+.36*Math.cos(seed),py+.35*Math.sin(seed*2.4),z,w,.105,phi,tint,.86*q*scale)
         }
       }
     }
   }
   // A short-lived expanding shock front and a fan of ignited splinters.
   // A separate history for each pickup keeps overlaps at MAX speed intact.
   for(let j=hits.length-1;j>=0;j--){
     const b=hits[j],u=(t-b.t)/.438
     if(u>=1||u<0){hits.splice(j,1);continue}
     const fade=1-u,ease=1-fade*fade,ox=mix(b.x,r.x,.78),oy=mix(b.y,r.y,.78)+.34
     const z=-r.s-1.4+ease*4.32
     for(let l=0;l<4;l++){
       const R=.48+(5.6+l%2*.96)*ease
       for(let k=0;k<=20;k++){
         const q=k/20,phi=l*Math.PI*.5+q*1.39+u*3.4
         const x=ox+Math.cos(phi)*R,y=oy+Math.sin(phi)*R*.53
         line.sample(x,y,z+.36*Math.sin(phi*2),.094*fade*Math.sin(q*Math.PI),l%2?cyan:gold,.89*fade,k===0)
       }
     }
     const power=b.double?1.24:1
     for(const [angle,len,kind,f,h] of sparks){
       const radius=(.46+ease*len*6.66)*power
       const a=angle+u*.54
       const x=ox+radius*Math.cos(a),y=oy+radius*Math.sin(a)*(.42+.32*f)-u*u*.83
       const w=(.02+h*.048)*fade
       dusts.add(x,y,z+(kind-.59)*3.65,w,w*(1.41+6.74*f),a,kind<.45?cyan:kind<.87?gold:white,fade*1.35,.057)
     }
   }
   if(boost>.02)for(let i=0;i<76;i++){
     const u=(i/76+t*1.12)%1,phi=i*2.39996-u*3.1
     const rad=1.27+6*(1-u)**1.3
     const x=r.x+rad*Math.cos(phi),y=r.y+.46+rad*.54*Math.sin(phi)
     dusts.add(x,y,-r.s-10*(1-u),.045,.149,phi+.96,i%2?cyan:gold,boost*Math.sin(u*Math.PI),.223)
   }
   crystal.done(t);line.done();dusts.done()
 }
}
