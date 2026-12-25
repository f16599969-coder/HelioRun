import * as T from 'three'
import {node} from './stagekit.js'
import {skinPoint} from './breach.js'
import {rng,clamp} from './noise.js'

// Each bead leaves a real vertex at a fixed instant on the breach. Compute
// the release positions once, then let the GPU integrate drag and gravity.
// Mirroring the local frame covers both directions without a second buffer.
export function sprayOffSkin(parent,whale){
 const geo=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2)
 geo.index=quad.index;geo.setAttribute('position',quad.attributes.position)
 const u={elapsed:{value:0}}
 const spray=node(parent,geo,new T.ShaderMaterial({
   uniforms:u,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
   vertexShader:`
    attribute vec4 release,velocity;
    uniform float elapsed;
    varying vec2 uvDrop;
    varying float bright;
    void main(){
      float t=max(0.,elapsed-release.w);
      float life=1.35-.37*velocity.w;
      float f=clamp(t/life,.0,1.);
      float drift=(1.-exp(-1.83*t))*.54645;
      vec3 p=release.xyz+velocity.xyz*drift;
      p.y-=10.64*t*t;
      vec3 v=velocity.xyz*exp(-1.83*t)-vec3(0.,21.28*t,0.);
      vec4 w=modelViewMatrix*vec4(p,1.);
      vec2 vel=(modelViewMatrix*vec4(v,0.)).xy;
      vec2 a=normalize(vel+vec2(.00001));
      float size=(.036+.073*velocity.w)*(1.-.46*f);
      w.xy+=(a*position.y*(1.+min(5.,length(vel)*.25))+vec2(a.y,-a.x)*position.x)*size;
      uvDrop=position.xy;
      bright=step(.0,p.y)*smoothstep(0.,.077,t)*(1.-f*f)*(.24+.63*velocity.w);
      gl_Position=projectionMatrix*w;
    }`,
   fragmentShader:`
    varying vec2 uvDrop;
    varying float bright;
    void main(){
      float f=max(0.,1.-dot(uvDrop,uvDrop));
      gl_FragColor=vec4(.43,.956,1.39,bright*f*f);
    }`
 }),'跃鲸 · 水珠')
 spray.frustumCulled=false;spray.renderOrder=3
 let ready=false
 function bake(v){
   const r=rng(6924),coord=[],speed=[]
   for(let i=0;i<4700;i++){
     const j=Math.floor(r()*v.count),x=v.getX(j),z=v.getZ(j),y=v.getY(j)-2.365-.084*z
     const tail=z< -4,fin=Math.abs(x)>1.46,extra=tail||fin
     const emit=tail?1.2+r()*2.263:fin?.86+r()*1.61:.421+r()**1.47*1.67
     const a=skinPoint(emit,-1,x,y,z)
     if(a.y<.04)continue
     const b=skinPoint(emit-.025,-1,x,y,z)
     const scale=extra?.95:.79,u=(r()-.5)*2
     coord.push(a.x,a.y,a.z,emit)
     speed.push(clamp((a.x-b.x)*36*scale,-17,21)+2.4*u,
        clamp((a.y-b.y)*15,-8,5)-r()*5,
        3.4*(r()-.5)+Math.sign(x)*(.54+r()*3.2),r()*(extra?1:.846))
   }
   geo.setAttribute('release',new T.InstancedBufferAttribute(new Float32Array(coord),4))
   geo.setAttribute('velocity',new T.InstancedBufferAttribute(new Float32Array(speed),4))
   geo.instanceCount=coord.length/4;ready=true
 }
 return (jump=0,side=1,scale=4,x=0,z=0)=>{
    if(!ready&&whale.geometry.index)bake(whale.geometry.attributes.position)
    spray.visible=ready&&jump>.39&&jump<3.9
    if(!spray.visible)return
    const k=scale*.25
    spray.position.set(x,0,z);spray.scale.set(-side*k,k,k);u.elapsed.value=jump
 }
}
