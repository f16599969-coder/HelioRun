import {sorties} from './sorties.js'
import {glints} from './prism.js'
import {armory} from './armory.js'
import {createReactor} from './reactor.js'
import {createSeraph} from './seraph.js'
import {barrage} from './barrage.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {rng,clamp} from './noise.js'
import {skims,laneAt,jewels,enemies,enemyPos,bossStart,corePos,lockOn} from './course.js'
const TAU=2*Math.PI
const mat=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)})
const metal=(color)=>new T.MeshStandardMaterial({color,metalness:.59,roughness:.32,side:T.DoubleSide})
const temp=new T.Object3D()
function put(m,i,x,y,z,w,h,d,a,b,c){
 temp.position.set(x,y,z);temp.rotation.set(a,b,c)
 temp.scale.set(w,h,d);temp.updateMatrix()
 m.setMatrixAt(i,temp.matrix)
}
function instance(parent,g,m,count){
 const mesh=new T.InstancedMesh(g,m,count)
 mesh.frustumCulled=false;parent.add(mesh)
 return mesh
}
function wakes(parent){
 const group=new T.Group();parent.add(group)
 const mats=[mat(.04,2.36,1.7),mat(.86,2.18,1.68)]
 // Directional chevrons rise just above the water, leaving the actual wake readable.
 const arrow=instance(group,new T.BoxGeometry(),mats[1],140)
 const edge=instance(group,new T.OctahedronGeometry(),mats[0],160)
 const nodes=[]
 for(let [i,[start,end]] of skims.entries()){
   const p=[],uv=[],idx=[]
   for(let j=0;j<=96;j++){
     const s=start+(end-start)*j/96
     for(let side of [-1,1]){p.push(laneAt(s,i)+side*8.3,.065,-s);uv.push(.5+.5*side,j/96)}
     const a=j*2
     if(j<96)idx.push(a,a+1,a+2,a+2,a+1,a+3)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
   const mesh=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0}},
     vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 v;uniform float t;
     void main(){float x=abs(v.x-.5)*2.;float a=.045+smoothstep(.86,1.,x)*.24+smoothstep(.975,1.,x)*.69;
      float u=fract(v.y*9.+x*.072-t*.68);
      a+=.047*pow(u,4.);
      gl_FragColor=vec4(.045,1.45,1.,a);}
     `
   }))
   mesh.renderOrder=2;group.add(mesh);nodes.push(mesh)
 }
 return (t,r)=>{
   let k=0,l=0
   for(const [i,[a,b]] of skims.entries()){
     nodes[i].visible=a-r.s<292&&b>r.s-20
     if(!nodes[i].visible)continue
     nodes[i].material.uniforms.t.value=t
     for(let s=a;s<b;s+=14){
       if(s>r.s+259||s<r.s-13)continue
       for(let sign of [-1,1]){
         let x=laneAt(s,i)
         put(edge,k++,x+sign*8.27,.32,-s,.23,.59,.23,0,t,0)
         put(arrow,l++,x+sign*.99,.146,-s-2,2.69,.102,.38,0,-sign*.59,0)
       }
     }
   }
   edge.count=k;arrow.count=l;edge.instanceMatrix.needsUpdate=arrow.instanceMatrix.needsUpdate=true
 }
}
function add(group,g,m,x=0,y=0,z=0){
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);group.add(obj);return obj
}
function solid(group,base,shapes){
 const list=shapes.map(([g,x,y,z,a,b,c])=>{
   if(g.index)g=g.toNonIndexed()
   g.rotateX(a||0);g.rotateY(b||0);g.rotateZ(c||0);g.translate(x,y,z);return g
 })
 return add(group,mergeGeometries(list),base)
}
function blade(radius,start,end,half,rise,sign){
 const shape=new T.Shape()
 shape.moveTo(start*sign,-half)
 shape.lineTo(sign*(end*.74),rise-.61*half)
 shape.lineTo(sign*end,rise+half*.8)
 shape.lineTo(sign*(end*.69),rise+.94*half)
 shape.lineTo(sign*start,half)
 shape.closePath()
 return new T.ExtrudeGeometry(shape,{depth:radius,bevelThickness:radius*.21,bevelSize:radius*.14,bevelSegments:1,steps:1})
}
function sentinel(boss=false){
 const body=new T.Group(),rotor=new T.Group(),fins=new T.Group()
 const steel=metal(0x485370),edge=metal(0xa9bdca),shell=metal(0x17243c),red=mat(4.9,.018,.049),ember=mat(4,1.29,.15)
 body.add(rotor);body.add(fins)
 add(body,new T.IcosahedronGeometry(3.69,1),shell)
 add(body,new T.TorusGeometry(3.5,.79,10,48),steel,0,0,1.2)
 add(body,new T.TorusGeometry(3.81,.134,6,60),red,0,0,1.99)
 const eye=add(body,new T.IcosahedronGeometry(2.28,2),red,0,0,2.71)
 add(body,new T.TorusGeometry(2.36,.25,6,48),shell,0,0,3.02)
 const iris=add(body,new T.OctahedronGeometry(1),ember,0,0,4.82)
 iris.scale.set(.56,1.54,.41)
 const dark=[],lit=[],silver=[]
 const num=boss?12:6
 for(let i=0;i<num;i++){
   const a=i*TAU/num,x=Math.cos(a),y=Math.sin(a)
   dark.push([new T.BoxGeometry(2.2,1.64,1.96),x*4.95,y*4.95,.2,0,.29,a])
   silver.push([new T.BoxGeometry(1.81,1.39,.18),x*4.92,y*4.92,1.4,0,.29,a])
   lit.push([new T.BoxGeometry(1.47,.39,.29),x*4.95,y*4.95,1.69,0,.29,a])
   if(boss){
     dark.push([new T.TorusGeometry(6.53,.28,5,12,.471),0,0,.52,0,0,a])
     lit.push([new T.TorusGeometry(6.59,.1,5,10,.45),0,0,.81,0,0,a])
   }
 }
 solid(rotor,shell,dark);solid(rotor,red,lit);solid(rotor,edge,silver)
 const armor=[],caps=[],seams=[]
 for(const side of [-1,1]){
   const count=boss?4:2
   for(let j=0;j<count;j++){
     let h=(j-(count-1)*.5)*1.83
     let dy=h*(boss?2.23:1.82),wide=(boss?21:14)-Math.abs(h)*1.95
     armor.push([blade(1.32,2.8,wide,1.36,dy,side),0,h,-2.46,-.06,side*.12,0])
     caps.push([blade(.34,4.38,wide-.65,.62,dy,side),0,h+.44,-1.09,0,side*.12,0])
     seams.push([blade(.18,5.1,wide-1.35,.143,dy,side),0,h-.44,-.8,0,side*.12,0])
     if(boss){
       armor.push([new T.OctahedronGeometry(1.5),side*(wide-2),h+dy,-2.36])
       seams.push([new T.BoxGeometry(.29,1.6,.24),side*(wide-1.96),h+dy,-.5])
     }
   }
 }
 solid(fins,shell,armor);solid(fins,steel,caps);solid(fins,red,seams)
 if(boss){
   add(body,new T.TorusGeometry(9.1,.18,6,90),edge,0,0,-4)
   add(body,new T.TorusGeometry(9.49,.079,5,90),ember,0,0,-4)
 }
 return {body,animate(t,damage){
   rotor.rotation.z=t*(boss?.91:2.18)
   fins.rotation.z=Math.sin(t*1.87)*.111
   body.rotation.y=Math.sin(t)*.12
   const s=1+.07*Math.sin(t*7.8)+.16*damage
   eye.scale.setScalar(s)
   red.color.setRGB(3.49+damage*4,.017+damage*1.62,.055+damage*.78)
 }}
}
function combat(parent){
 const boss=createReactor(),foes=[sentinel(),sentinel(),sentinel()]
 boss.body.userData.arrival=4
 for(let q of [boss,...foes])parent.add(q.body)
 // A sliding hexagonal force field, with a thin Fresnel edge.
 const shield=add(boss.body,new T.SphereGeometry(1,56,36),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{clock:{value:0},energy:{value:0}},
   vertexShader:`varying vec3 local;varying float edge;
   void main(){
     local=position;
     vec4 view=modelViewMatrix*vec4(position,1.);
     edge=1.-clamp(dot(normalize(normalMatrix*normal),normalize(-view.xyz)),0.,1.);
     gl_Position=projectionMatrix*view;
   }`,
   fragmentShader:`varying vec3 local;varying float edge;uniform float clock,energy;
   void main(){
     vec2 p=local.xy*vec2(8.2,9.9);
     p.y+=clock*.63;
     vec2 size=vec2(1.732,1.);
     vec2 a=mod(p,size)-.5*size,b=mod(p+.5*size,size)-.5*size;
     vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
     float grid=max(dot(cell,vec2(.866,.5)),cell.y);
     float line=smoothstep(.45,.5,grid);
     float rim=pow(edge,1.6);
     float band=pow(.5+.5*cos(12.*local.y-clock*5.),14.);
     vec3 col=mix(vec3(.21,.023,.7),vec3(1.51,.55,3.5),clamp(rim*2.+band*.3+line*.34,0.,1.));
     gl_FragColor=vec4(col,energy*min(.96,.175+rim*.95+band*.19+line*.42));
   }`
 }),0,0,1)
 const particles=armory(parent),explosions=[],random=rng(118)
 const pink=mat(4.33,.018,.089)
 const aim=add(parent,new T.TorusGeometry(6.41,.17,6,40),pink)
 const warning=add(parent,new T.CircleGeometry(6.36,40),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{charge:{value:0}},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform float charge;void main(){
     float ring=length(v-.5)*2.;
     float c=exp(-68.*abs(ring-(1.-charge)));
     float line=step(.86,fract((v.x+v.y)*10.));
     gl_FragColor=vec4(1.5,.012,.04,.036+.133*line+.33*c+pow(charge,4.)*.48);
   }`
 }))
 const laser=add(parent,new T.CylinderGeometry(1,1,1,12),pink)
 const up=new T.Vector3(0,1,0),V=new T.Vector3()

 function beam(m,a,b,w){
   m.position.lerpVectors(a,b,.5)
   m.scale.set(w,Math.max(.01,a.distanceTo(b)),w)
   m.quaternion.setFromUnitVectors(up,V.subVectors(b,a).normalize())
 }
 const shards=instance(parent,new T.OctahedronGeometry(),mat(3.7,.78,.076),530)
 const shock=add(parent,new T.TorusGeometry(1,.016,6,72),mat(2.7,.74,.16))
 function action(type,target,r){
   particles.action(type,target,r)
   if(type!=='kill')return
   const big=target.id===-1
   const pos=new T.Vector3(target.x,target.y,-target.s)
   shock.position.copy(pos)
   const n=big?440:76
   for(let i=0;i<n;i++){
     const dir=new T.Vector3(random()-.5,random()-.5,random()-.5).normalize().multiplyScalar((big?42:17)*(.35+random()))
     explosions.push({pos:pos.clone(),dir,life:(big?1.49:.65)*(.29+random()*.71),age:0,scale:(.25+random())*(big?.76:.34)})
   }
 }
 function update(t,dt,r){
   let used=0
   for(const e of enemies)if(!e.rock&&e.s-r.s<345&&e.s>r.s+1&&r.hp[e.id]>0&&used<3){
     const unit=foes[used++],p=enemyPos(e,r.s)
     unit.body.visible=true;unit.body.position.set(p.x,p.y,-p.s)
     unit.body.scale.setScalar(.384*clamp((345-e.s+r.s)/66))
     unit.animate(t+e.id,1-r.hp[e.id]/e.hp)
   }
   while(used<foes.length)foes[used++].body.visible=false
   boss.body.visible=r.world===4&&r.s>bossStart-285&&r.core>0
   const p=corePos(r.s,r)
   if(boss.body.visible){
     boss.body.position.set(p.x,p.y,-p.s)
     boss.body.scale.setScalar(clamp((r.s-bossStart+285)/140))
     boss.animate(t,r.hitCore,r)
     shield.visible=r.barrier
     if(r.barrier){
       const power=clamp((1-(r.laser.s-r.s)/105)*6)
       shield.scale.set(10.7*power+.01,10.7*power+.01,8.3*power+.01)
       shield.material.uniforms.energy.value=power
       shield.material.uniforms.clock.value=t
     }
   }
   const l=r.laser
   aim.visible=warning.visible=laser.visible=!!l
   if(l){
     const q=clamp(1-(l.s-r.s)/105)
     // The warning surface travels from the core towards the flight plane.
     // Keep it in front of the shield, including at the start of the warning.
     aim.position.set(l.x,l.y,-r.s-.39*(l.s-r.s))
     warning.position.copy(aim.position)
     warning.material.uniforms.charge.value=q
     beam(laser,new T.Vector3(p.x,p.y,-p.s+4),aim.position,.06+q**6*1.05)
   }
   particles.update(t,dt,r)
   shock.visible=explosions.length>0&&explosions[explosions.length-1].age<.56
   if(shock.visible)shock.scale.setScalar(1+explosions[explosions.length-1].age*(r.core===0?64:16))
   let i=0
   for(let j=explosions.length-1;j>=0;j--){
     const b=explosions[j];b.age+=dt
     if(b.age>b.life){explosions.splice(j,1);continue}
     b.dir.y-=dt*9;b.pos.addScaledVector(b.dir,dt)
     const size=b.scale*(1-b.age/b.life)
     if(i<530)put(shards,i++,b.pos.x,b.pos.y,b.pos.z,size,size*.48,size*1.84,t*3+b.scale*18,b.age*7,b.age*8)
   }
   shards.count=i;shards.instanceMatrix.needsUpdate=true
 }
 function reset(){particles.reset();explosions.length=0}
 return {update,action,reset}
}
export function targets(scene){
 const parent=new T.Group();scene.add(parent)
 const finalBoss=createSeraph(scene),shots=barrage(parent),extra=sorties(parent),sea=wakes(parent),trails=glints(parent),battle=combat(parent)
 return {action:battle.action,reset:battle.reset,update(t,dt,r,menu,mapCamera=null){
   finalBoss(t,dt,r,mapCamera,menu)
   parent.visible=!r.free&&!menu
   if(!parent.visible)return
   shots(t,r);extra(t,r);sea(t,r);trails(t,r);battle.update(t,dt,r)
 }}
}
