import * as T from 'three'
import {clamp} from './noise.js'
export const tau=Math.PI*2
const obj=new T.Object3D(),color=new T.Color(),A=new T.Vector3(),V=new T.Vector3(),axis=new T.Vector3(0,1,0)
export const light=(rgb,props={})=>new T.MeshBasicMaterial({color:0xffffff,fog:false,...props,...(rgb?{color:new T.Color(...rgb)}:{})})
export const bright=()=>light(null,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.97})
export const solid=(color=0xffffff,metalness=.52,roughness=.33)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
export function node(p,g,m,name){
 const o=g?new T.Mesh(g,m):new T.Group()
 p.add(o);if(name)o.name=name;return o
}
export function batch(root,geometry,mat,n){
 const m=new T.InstancedMesh(geometry,mat,n)
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 m.frustumCulled=false;m.count=0;root.add(m);return m
}
export function push(m,c){
 if(m.count>=m.instanceMatrix.count)return
 obj.updateMatrix();m.setMatrixAt(m.count,obj.matrix)
 if(c!==undefined)m.setColorAt(m.count,Array.isArray(c)?color.setRGB(...c):color.setHex(c))
 m.count++
}
export function add(m,c,x,y,z,w,h=w,d=w,ax=0,ay=0,az=0){
 obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(ax,ay,az,'YXZ');push(m,c)
}
export function ray(m,c,x,y,z,u,v,w,r){
 A.set(x,y,z);V.set(u,v,w).sub(A)
 const length=V.length();if(length<.0001)return
 obj.position.copy(A).addScaledVector(V,.5)
 obj.quaternion.setFromUnitVectors(axis,V.normalize())
 obj.scale.set(r,length,r);push(m,c)
}
export function begin(...meshes){for(const m of meshes)m.count=0}
export function end(...meshes){
 for(const m of meshes){
   m.visible=m.count>0
   if(m.visible){
     m.instanceMatrix.needsUpdate=true
     if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
 }
}
export function pulsePlane(parent,w,h,fragment,values={},additive=true){
 const u={time:{value:0},power:{value:1},...values}
 const mesh=node(parent,new T.PlaneGeometry(w,h),new T.ShaderMaterial({
   uniforms:u,depthWrite:false,side:T.DoubleSide,transparent:true,forceSinglePass:true,
   blending:additive?T.AdditiveBlending:T.NormalBlending,
   vertexShader:`varying vec2 p,U;varying vec3 P;
   void main(){p=position.xy;U=uv;vec4 a=modelMatrix*vec4(position,1.);P=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}`,
   fragmentShader:'varying vec2 p,U;varying vec3 P;uniform float time,power;\n'+fragment
 }))
 mesh.renderOrder=2
 return {mesh,u}
}
export function gateGlow(parent){
 return pulsePlane(parent,2,2,`uniform vec3 tint;
 void main(){
   float d=length(p),a=atan(p.y,p.x);
   float rim=exp(-31.*abs(.76-d))+.33*exp(-7.*abs(.76-d));
   float run=fract(time*.75);
   float circle=exp(-52.*abs(d-run*.73))*(1.-run);
   float dash=smoothstep(.64,.69,fract(a*3.81972+time*.3));
   float rays=.88+.12*sin(a*12.+time*2.);
   gl_FragColor=vec4(tint,(rim*rays+.17*circle+.68*dash*exp(-75.*abs(d-.833))+.042*(1.-d))*power);
 }`,{tint:{value:new T.Color(.071,1.86,1.3)}})
}
export function fading(d,far=450,near=-12){
 return clamp((d-near)/16)*clamp((far-d)/68)
}
