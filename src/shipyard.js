import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {sin,cos,PI}=Math,TAU=2*PI
export const graphite=0x1c202d,black=0x090a14,gun=0x4e5665,silver=0xc5ccd0,gold=0xf9bf63,brass=0xa16c34
// Material index is baked into a vertex attribute. An articulated panel, including
// its small inserts, fasteners and inlays, costs only one draw call.
export function finish(maps){
 const poke={value:0},power={value:0}
 const mat=new T.MeshStandardMaterial({metalness:1,roughness:.39,side:T.DoubleSide,vertexColors:true,
    ...(maps&&{roughnessMap:maps.alloy,normalMap:maps.patina,normalScale:new T.Vector2(.17,.17)})})
 mat.name='Flight enamel and machined metal'
 mat.onBeforeCompile=s=>{
   s.uniforms.uPower=power;s.uniforms.uHit=poke
   s.vertexShader='attribute vec3 plate;varying vec3 surface;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurface=plate;')
   s.fragmentShader='uniform float uPower,uHit; varying vec3 surface;\n'+s.fragmentShader
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(surface.y+(roughnessFactor-.24)*.46,.095,.84);')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=surface.x;')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*surface.z*(1.+1.17*uPower)+vec3(.62,.035,.002)*uHit;')
 }
 mat.userData.poke=poke;mat.userData.power=power
 return mat
}
const paint=[[.77,.29,0],[.38,.215,0],[.48,.09,.045],[.19,.18,2.46],[.1,.21,5.8],[.65,.403,0],[.6,.22,.88],
 [.94,.246,0],[.61,.38,0],[.64,.25,0],[.145,.148,.047],[.935,.197,0],[.236,.201,0],[.457,.257,0],[.44,.335,0],[.9,.14,0],[.32,.17,.28],[.6,.325,0]]
export function atelier(parent,mat,label){
 const shapes=[]
 const up=new T.Vector3(0,1,0)
 const base=new T.Vector3(),p=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion(),M=new T.Matrix4()
 function add(src,col,type=0){
   const g=src.index?src.toNonIndexed():src
   if(mat.userData.rework){
      if(type<2){
         if(col===gold||col===0xeac477||col===0xe5a752)type=11
         else if(col===silver)type=7
         else if(col===black)type=8
         else if(col===0xf4f6ed||col===0xb8dfd6)type=12
         else if(col===0x087069||col===0x0c4748)type=10
         else if(col===0xa91118||col===0xf32816)type=13
      }
   }
   const c=new T.Color(col),attr=g.attributes.position,n=attr.count,rgb=new Float32Array(n*3),profile=new Float32Array(n*3),uv=new Float32Array(n*2)
   if(!g.attributes.normal)g.computeVertexNormals()
   const norms=g.attributes.normal
   for(let i=0;i<n;i++){
     rgb.set([c.r,c.g,c.b],i*3);profile.set(paint[type],i*3)
     const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),u=Math.abs(norms.getX(i)),v=Math.abs(norms.getY(i)),w=Math.abs(norms.getZ(i))
     uv[i*2]=(u>v&&u>w?z:x)*.38;uv[i*2+1]=(v>u&&v>w?z:y)*.38
   }
   g.setAttribute('uv',new T.BufferAttribute(uv,2))
   if(mat.userData.rework)g.setAttribute('finishId',new T.BufferAttribute(new Uint8Array(n).fill(type),1))
   g.setAttribute('plate',new T.BufferAttribute(profile,3));g.setAttribute('color',new T.BufferAttribute(rgb,3))
   shapes.push(g)
 }
 function block(c,x,y,z,w,h,d,a=0,b=0,r=0,type=0){
   add(new T.BoxGeometry(w,h,d).rotateX(a).rotateZ(r).rotateY(b).translate(x,y,z),c,type)
 }
 function orb(c,x,y,z,w,h,d,type=0,count=20){
   add(new T.SphereGeometry(1,count,Math.ceil(count*.65)).scale(w,h,d).translate(x,y,z),c,type)
 }
 function ring(c,x,y,z,rad,r,type=0,angle=0,length=TAU,rx=0,ry=0,n=48){
   add(new T.TorusGeometry(rad,r,7,Math.max(4,Math.floor(n*length/TAU)),length).rotateZ(angle).rotateX(rx).rotateY(ry).translate(x,y,z),c,type)
 }
 function bar(c,A,B,width=0.02,type=0,tip=width,n=6){
   base.set(...A);p.set(...B).sub(base)
   const len=p.length();if(len<.0001)return
   base.addScaledVector(p,.5)
   M.compose(base,rot.setFromUnitVectors(up,p.normalize()),scale.set(1,1,1))
   add(new T.CylinderGeometry(tip,width,len,n).applyMatrix4(M),c,type)
 }
 function poly(vertices,c,type=0){
   const g=new T.BufferGeometry()
   // Subdivide only the broad, visible surfaces for improved baked shadow detail.
   if(mat.userData.rework&&vertices.length<=300&&type!==3&&type!==4){
      const v=[]
      const cut=(a,b,c,k)=>{
         const dist=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2
         const l=dist(a,b),m=dist(b,c),n=dist(c,a)
         if(k===0||Math.max(l,m,n)<.174){v.push(a,b,c);return}
         if(m>l&&m>=n)[a,b,c]=[b,c,a]
         else if(n>l&&n>m)[a,b,c]=[c,a,b]
         const x=[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5]
         cut(a,x,c,k-1);cut(x,b,c,k-1)
      }
      for(let i=0;i<vertices.length;i+=3)cut(vertices[i],vertices[i+1],vertices[i+2],5)
      vertices=v
   }
   g.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3))
   g.computeVertexNormals()
   add(g,c,type)
 }
 function sheet(c,points,y,thick=.1,bevel=.035,edge=gun,type=0,sx=0,sz=0,axis=0){
   // Top, shoulder and keel are independent bevel loops. Y is height at
   // the polygon centroid so the slope follows the intended surface.
   const count=points.length
   const mid=points.reduce((a,v)=>[a[0]+v[0]/count,a[1]+v[1]/count],[0,0])
   const at=([a,b],shrink,h)=>{
     const x=a+(mid[0]-a)*shrink,z=b+(mid[1]-b)*shrink
     const t=y+h+(x-mid[0])*sx+(z-mid[1])*sz
     return axis===1?[t,x,z]:axis===2?[x,z,t]:[x,t,z]
   }
   const upper=points.map(v=>at(v,bevel,thick*.5))
   const shoulder=points.map(v=>at(v,0,thick*.174))
   const lower=points.map(v=>at(v,bevel*.73,-thick*.5))
   const caps=[],sides=[],lip=[]
   for(let i=0;i<count;i++){
      const j=(i+1)%count
      lip.push(upper[i],upper[j],shoulder[i],shoulder[i],upper[j],shoulder[j])
      sides.push(shoulder[i],shoulder[j],lower[i],lower[i],shoulder[j],lower[j])
   }
   const triangles=T.ShapeUtils.triangulateShape(points.map(v=>new T.Vector2(...v)),[])
   for(const [a,b,d] of triangles){
      caps.push(upper[b],upper[a],upper[d]);sides.push(lower[a],lower[b],lower[d])
   }
   poly(caps,c,type)
   if(mat.userData.rework&&thick>.055&&bevel>.024){
      const trace=points.map(v=>at(v,bevel*.83,thick*.478))
      const glint=[],bead=[]
      for(let i=0;i<count;i++){
         const j=(i+1)%count
         glint.push(upper[i],upper[j],trace[i],trace[i],upper[j],trace[j])
         bead.push(trace[i],trace[j],shoulder[i],shoulder[i],trace[j],shoulder[j])
      }
      poly(glint,mat.userData.jade?0xffe7ac:0xc1c8d0,15);poly(bead,edge)
   }else poly(lip,edge)
   poly(sides,type>=3&&type<=4?edge:mat.userData.jade?0x163639:graphite)
 }
 function loft(c,sections,n=10,type=0,start=PI/n){
   const ps=[],faces=[]
   for(const [z,w,y,h,x=0] of sections){
     const row=[]
     for(let i=0;i<n;i++){
       const a=i*TAU/n+start
       row.push([x+cos(a)*w,y+sin(a)*h,z])
     }
     ps.push(row)
   }
   for(let a=1;a<ps.length;a++)for(let i=0;i<n;i++){
      const j=(i+1)%n,A=ps[a-1],B=ps[a]
      faces.push(A[i],A[j],B[i],A[j],B[j],B[i])
   }
   for(let i=1;i<n-1;i++)faces.push(ps[0][0],ps[0][i+1],ps[0][i],ps.at(-1)[0],ps.at(-1)[i],ps.at(-1)[i+1])
   poly(faces,c,type)
 }
 function done(){
   const g=mergeGeometries(shapes,false)
   const mesh=new T.Mesh(g,mat);mesh.name=label;parent.add(mesh);shapes.length=0;return mesh
 }
 return {bar,block,orb,ring,sheet,loft,poly,done}
}
export function pivot(parent,name,x=0,y=0,z=0){
 const q=new T.Group()
 q.position.set(x,y,z);q.name=name;parent.add(q);return q
}
// Integrate light along the part of the camera ray inside the engine plume.
// Density fades at the boundary, so no bright cone edges appear at grazing angles.
export function plasma(parent,x,y,z,r,accent,jade=false){
 const mat=new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.FrontSide,
   uniforms:{flame:{value:new T.Color(accent)},time:{value:0},surge:{value:0},jade:{value:+jade}},
   vertexShader:`varying vec3 pos,lookFrom;
    void main(){
       pos=position;lookFrom=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`uniform float time,surge,jade;uniform vec3 flame;varying vec3 pos,lookFrom;
    void main(){
      vec3 D=normalize(pos-lookFrom);
      vec3 d=mix(vec3(-1.),vec3(1.),step(vec3(0.),D))/max(abs(D),vec3(.00001));
      vec3 t=max((vec3(-1.,-1.,0.)-pos)*d,(vec3(1.)-pos)*d);
      float dist=min(t.x,min(t.y,t.z));
      vec3 stepVec=D*(dist/12.);
      vec3 v=pos+stepVec*.5;
      float glow=0.,ion=0.;
      for(int i=0;i<12;i++){
        float z=clamp(v.z,0.,1.);
        float wave=sin(z*32.-time*8.);
        float h=1.-z;
        float f=.117+h*(.449+.081*wave);
        float r=length(v.xy+.029*vec2(wave,cos(z*41.+time*11.))*z)/f;
        float band=max(0.,1.-r*r);
        float edge=max(0.,1.-abs(.73-r)*5.);
        glow+=h*h*(.53*band+edge*.33+.08*exp(-r*r))*(.84+.16*wave);
        ion+=band*band*h*h*h*(1.+.57*wave);
        v+=stepVec;
      }
      vec3 hot=mix(vec3(1.,.62,.239),vec3(.397,1.,.863),jade);
      vec3 color=(flame*glow+hot*ion*.673)*(.046+surge*.351)*dist;
      gl_FragColor=vec4(color,1.);
    }`})
 const geo=new T.BoxGeometry(2,2,1).translate(0,0,.5)
 const nozzle=new T.Mesh(geo,mat)
 nozzle.name='Volumetric afterburner';nozzle.userData.fx=true;nozzle.position.set(x,y,z);parent.add(nozzle)
 return (t,p)=>{
   mat.uniforms.time.value=t;mat.uniforms.surge.value=p
   const length=r*(4.7+13*p+.38*sin(t*48+x))
   const span=r*(1.18+.31*p)
   nozzle.scale.set(span,span,length);nozzle.rotation.x=.021*sin(5*t+x)
 }
}

