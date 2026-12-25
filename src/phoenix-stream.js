import * as T from 'three'
import {clamp,smooth} from './noise.js'
const {sin,cos,PI}=Math
// Each strip starts at a skinned primary and winds down its actual flight
// history. Expansion is in world units; the individual strands obey scene depth.
const feathers=10,sections=27
const vs=`
  attribute vec3 tangent;
  attribute float vane;
  uniform float weight;
  varying vec2 strip;
  varying float id;
  void main(){
     strip=uv;id=vane;
     vec3 d=normalize(tangent);
     vec3 crosswind=cross(cameraPosition-position,d);
     vec3 side=crosswind*inversesqrt(max(.001,dot(crosswind,crosswind)));
     float radius=(.79+.27*sin(21.46*id))*(.794+weight*1.09);
     float w=radius*(.32+.68*sin(3.14159*pow(strip.y,.77)));
     gl_Position=projectionMatrix*viewMatrix*vec4(position+w*side*strip.x,1.);
  }`
const fs=`
  uniform float time,weight,gain;
  varying vec2 strip;
  varying float id;
  void main(){
     float q=strip.y;
     float f=24.*q-7.*time+id*1.387;
     float x=strip.x+(.05+.147*q)*(sin(f)+.413*sin(1.873*f));
     float width=max(.032,fwidth(x));
     float filament=max(.0,1.-smoothstep(.0,width+.14,abs(x)));
     float drift=.5+.5*cos(1.628*f+17.*x);
     float halo=pow(1.-min(abs(x),1.),2.26);
     float fade=(1.-smoothstep(.0,1.,q))*(.79+.21*sin(11.6*id));
     vec3 core=vec3(2.86,1.21,.119)*filament*min(1.,.17/width);
     vec3 heat=vec3(1.347,.117,.01)*halo*(.28+.24*drift);
     gl_FragColor=vec4(core+heat,fade*gain*(.49+.51*weight));
  }`
export function createStream(parent){
 const count=feathers*(sections+1)*2
 const geo=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
 const tangent=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(2*count),2)
 const vane=new T.BufferAttribute(new Float32Array(count),1)
 const tris=[]
 const u={weight:{value:0},time:{value:0},gain:{value:0}}
 const mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u,side:T.DoubleSide,transparent:true,forceSinglePass:true,blending:T.AdditiveBlending,depthWrite:false})
 for(let k=0;k<feathers;k++)for(let i=0;i<=sections;i++){
    const n=(k*(sections+1)+i)*2
    uv.setXY(n,-1,i/sections);uv.setXY(n+1,1,i/sections)
    vane.setX(n,k);vane.setX(n+1,k)
    if(i<sections)tris.push(n,n+1,n+2,n+1,n+3,n+2)
 }
 geo.setIndex(tris)
 geo.setAttribute('position',xyz);geo.setAttribute('uv',uv)
 geo.setAttribute('tangent',tangent);geo.setAttribute('vane',vane)
 const glints=new T.Mesh(geo,mat)
 glints.frustumCulled=false;glints.visible=false
 glints.name='翼锋 · 烈风';parent.add(glints)
 const spine=Array.from({length:sections+1},()=>new T.Vector3())
 const d=new T.Vector3(),avg=new T.Vector3()
 return (t,b,sample,visible)=>{
    const weight=clamp(.317*b.heat+.364*b.gather+.691*b.thrust+.812*b.unveil+.393*b.pullout+.224*b.recoil)
    const gain=(.121+.779*weight)*(1.-smooth(clamp(b.shell*1.63)))*(1.-smooth(clamp(b.dead*1.386)))
    glints.visible=visible&&gain>.004
    if(!glints.visible)return
    u.time.value=t;u.gain.value=gain;u.weight.value=weight
    for(let k=0;k<feathers;k++){
       const lane=k%5,sign=k<5?-1:1,index=k<5?k:k+1
       const span=(.166+.168*weight)*(1.-.091*lane)
       const force=.796+.339*weight+.271*b.cleave*sign*b.side
       const tilt=.669*sin(b.yaw)+.22*sin(b.fanYaw)
       for(let i=0;i<=sections;i++){
          const f=i/sections,lag=span*f
          const point=sample(spine[i],index,t,lag)
          const drift=lag*force*(48-3.18*lane)
          const wave=.914*lag*sin(k*1.44+f*8-t*4.52)
          point.x+=drift*(sign*(.249-.033*lane)-tilt)+wave
          point.y+=drift*(.159+.061*cos(4.917*k)+.194*b.plunge)+.941*wave
          point.z-=b.s+drift
       }
       // Filter just the interior. The first sample must stay bolted to
       // the very tip, however sparsely a mobile GPU renders the turn.
       for(let j=0;j<2;j++){
          d.copy(spine[0])
          for(let i=1;i<sections;i++){
             avg.addVectors(d,spine[i+1]).multiplyScalar(.5)
             d.copy(spine[i]);spine[i].lerp(avg,.618)
          }
       }
       for(let i=0;i<=sections;i++){
          const at=(k*(sections+1)+i)*2
          const p=spine[i]
          d.subVectors(spine[Math.min(i+1,sections)],spine[Math.max(i-1,0)])
          if(d.lengthSq()<.000001)d.set(0,0,-1)
          for(let j=at;j<at+2;j++){
             xyz.setXYZ(j,p.x,p.y,p.z)
             tangent.setXYZ(j,d.x,d.y,d.z)
          }
       }
    }
    xyz.needsUpdate=tangent.needsUpdate=true
 }
}
