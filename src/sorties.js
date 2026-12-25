import * as T from 'three'
import {rescues,enemies,enemyPos,rescueAt} from './course.js'
import {rng,clamp} from './noise.js'

export const escortOffset=()=>innerWidth<=innerHeight?4.18:5.93
const paint=(hex)=>new T.MeshStandardMaterial({color:hex,roughness:.26,metalness:.62})
const glow=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b),fog:false})
const skin=paint(0xf5bb42),frame=paint(0x29324e),lamp=glow(.09,2.68,2.36),flare=glow(3.3,1.82,.25)
function part(p,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);p.add(m);return m
}
function hawk(parent){
 const hull=new T.Group();parent.add(hull)
 part(hull,new T.OctahedronGeometry(),skin).scale.set(.68,.41,2.11)
 part(hull,new T.OctahedronGeometry(),frame,0,.26,-.41).scale.set(.39,.34,1.05)
 for(let side of [-1,1]){
   const a=part(hull,new T.BoxGeometry(2.1,.13,1.04),skin,side*1.03,0,.13)
   a.rotation.set(0,-side*.44,side*.1)
   part(hull,new T.BoxGeometry(.43,.42,1.61),frame,side*.66,.08,.38)
   part(hull,new T.BoxGeometry(.32,.3,.25),lamp,side*.66,.1,1.15)
   const fin=part(hull,new T.BoxGeometry(.1,.76,.76),skin,side*1.87,.31,.52)
   fin.rotation.set(.47,0,-side*.43)
   part(hull,new T.BoxGeometry(.15,.09,.5),flare,side*2,.62,.74)
 }
 return hull
}
function beacon(parent){
 const frame=new T.Group();parent.add(frame)
 for(let i=0;i<4;i++){
   const a=Math.PI*.5*i
   for(const d of [-1,1]){
     const m=part(frame,new T.BoxGeometry(4.3,.47,.32),lamp,Math.cos(a)*8.4-d*Math.sin(a)*1.62,Math.sin(a)*8.4+d*Math.cos(a)*1.62)
     m.rotation.z=a-d*Math.PI/4
   }
 }
 return frame
}
function stones(parent){
 const geo=new T.IcosahedronGeometry(1,3),p=geo.attributes.position
 const v=new T.Vector3()
 for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i)
   v.multiplyScalar(.91+.11*Math.sin(v.x*9+v.y*6)*Math.cos(v.y*7+v.z*13)+.08*Math.sin(v.z*6))
   p.setXYZ(i,v.x,v.y,v.z)
 }
 geo.computeVertexNormals()
 const molten=new T.ShaderMaterial({uniforms:{t:{value:0}},
  vertexShader:`varying vec3 P,N,V;
    void main(){P=position;V=(modelMatrix*vec4(P,1.)).xyz;N=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(V,1.);}`,
  fragmentShader:`uniform float t;varying vec3 P,N,V;
   void main(){
    vec3 d=normalize(cameraPosition-V),n=normalize(N);
    float e=1.-max(.0,dot(n,d));
    vec3 q=P*5.+sin(P.yzx*13.)*.16+sin(P.zxy*23.)*.066;
    float f=abs(sin(q.x+cos(q.y))+cos(q.y+sin(q.z*1.9))+sin(q.z));
    float g=exp(-10.*f);
    vec3 c=vec3(.019,.009,.014)+vec3(.31,.087,.04)*max(.0,n.y);
    c+=vec3(3.4,.51,.028)*(pow(e,3.)*.82+g*(.88+.22*sin(t*7.)));
    c+=vec3(1.6,1.35,.3)*g*g;
    gl_FragColor=vec4(c,1.);
   }`})
 const bodies=[0,1,2,3].map(()=>part(parent,geo,molten))
 const trails=new T.InstancedMesh(new T.OctahedronGeometry(),flare,520)
 trails.frustumCulled=false;parent.add(trails)
 const a=new T.Object3D(),random=rng(1985),fire=Array.from({length:127},()=>[random(),random(),random()])
 return (t,r)=>{
   let i=0,k=0
   molten.uniforms.t.value=t
   for(const stone of enemies){
     const d=stone.s-r.s
     if(!stone.rock||d>435||d<=-8||!r.hp[stone.id]||i>=bodies.length)continue
     const b=bodies[i++],pos=enemyPos(stone,r.s)
     b.visible=true;b.position.set(pos.x,pos.y,-stone.s)
     const size=7.04*clamp((435-d)/86)*(.74+.26*r.hp[stone.id]/stone.hp)
     b.rotation.set(stone.id+.81*t,t*.69,t*.47)
     b.scale.setScalar(size)
     for(const [u,v,h] of fire){
       const f=(u+t*(.35+h*.56))%1,R=size*(.35+v*.7)*(1-.46*f),z=6.283*h
       const L=(3.2+h*2.67)*f*size,dir=stone.id%2?-1:1
       a.position.set(pos.x+Math.cos(z)*R+dir*L*.416,pos.y+L,-stone.s+R*Math.sin(z))
       const w=size*(1-f)*(.014+.04*v)
       a.scale.set(w,w*(3+v*6),w);a.rotation.z=-dir*.39
       a.updateMatrix();trails.setMatrixAt(k++,a.matrix)
     }
   }
   for(;i<bodies.length;i++)bodies[i].visible=false
   trails.count=k;trails.instanceMatrix.needsUpdate=true
 }
}
export function sorties(parent){
 const group=new T.Group(),storm=new T.Group(),lava=new T.Group()
 parent.add(group);group.add(storm,lava)
 const pickup=hawk(storm),icon=beacon(storm),scouts=[hawk(group),hawk(group)]
 const trails=scouts.map(()=>part(group,new T.ConeGeometry(.125,4,8),lamp))
 const meteors=stones(lava)
 return (t,r)=>{
   group.visible=r.world===2||r.world===3
   if(!group.visible)return
   lava.visible=r.world===3;storm.visible=r.world===2
   if(lava.visible)meteors(t,r)
   const craft=rescueAt(r)
   icon.visible=pickup.visible=!!craft
   if(craft){
     const fade=clamp((356-craft.s+r.s)/66)
     icon.position.set(craft.x,craft.y,-craft.s)
     icon.rotation.z=t*.89;icon.scale.setScalar(fade*(.98+.09*Math.sin(t*4)))
     pickup.position.set(craft.x,craft.y+.6*Math.sin(t*2.56),-craft.s)
     pickup.rotation.set(.05,.13*Math.sin(t),.34*Math.sin(t*2.3))
     pickup.scale.setScalar(fade*1.24)
   }
   for(let i=0;i<2;i++){
     const ship=scouts[i],tail=trails[i],side=i?1:-1
     ship.visible=tail.visible=r.allies>i
     if(!ship.visible)continue
     const settle=r.rescueTime*(r.allies===i+1?1:.23)
     ship.position.set(r.x+side*(escortOffset()+.39*Math.sin(t*1.56+i)+settle*3.6)-r.vx*.042,
       r.y+1.13+.42*Math.sin(t*1.85+i)+settle*2.8,-r.s-3.2-1.39*Math.sin(t*1.48+i)-settle*6)
     ship.scale.setScalar(.56);ship.rotation.set(.04,.03*side,-.15*side-r.vx*.014)
     tail.position.copy(ship.position);tail.position.z+=2.49;tail.rotation.x=Math.PI*.5
   }
 }
}
