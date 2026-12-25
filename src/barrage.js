import * as T from 'three'
import {clamp,smooth} from './noise.js'
import {safeAt} from './duel.js'
// The collision shapes and their warning lights share an origin and a radius.
// At impact the warning lies on the actual Z plane of the player.
export function barrage(parent){
 const root=new T.Group();parent.add(root)
 const u={kind:{value:0},age:{value:0},radius:{value:0},good:{value:0},clock:{value:0}}
 const plane=new T.Mesh(new T.PlaneGeometry(195,125),new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:u,vertexShader:`varying vec2 p;varying float h;
   void main(){p=position.xy;vec4 w=modelMatrix*vec4(position,1.);h=w.y;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`varying vec2 p;varying float h;uniform float kind,radius,age,good,clock;
   void main(){
     if(h<0.)discard;
     vec2 a=abs(p);
     float d=kind<.5?length(p):kind<1.5?a.x:kind<2.5?a.y:kind<3.5?min(a.x,a.y):a.x;
     float edge=d-radius;
     float q=kind>3.5?-edge:edge;
     if(q>1.9)discard;
     vec3 tint=vec3(2.9,.017,.069);
     if(kind>3.5&&edge<.16)tint=vec3(.045,2.51,1.64);
     float fill=1.-smoothstep(-.016,.08,q);
     float glow=exp(-6.*abs(edge)),hair=exp(-22.*abs(edge));
     float travel=exp(-5.*abs(d-radius*(1.-age)));
     float dash=smoothstep(.85,.91,fract((p.x+p.y)*.57-clock*1.87));
     float pulse=.69+.31*cos(clock*18.);
     float alpha=fill*(.045+.071*dash+.042*age*age)+.5*glow+.41*hair+travel*.22;
     alpha*=smoothstep(0.,.09,age)*(1.-good*.34);
     gl_FragColor=vec4(tint*(.7+.28*age+.28*pulse),min(.93,alpha));
   }`
 }))
 plane.renderOrder=4;root.add(plane)
 const hot=new T.MeshBasicMaterial({color:new T.Color(3.2,.055,.09),transparent:true,opacity:1,blending:T.AdditiveBlending,depthWrite:false})
 const warm=new T.MeshBasicMaterial({color:new T.Color(4,1.19,.57),transparent:true,opacity:1,blending:T.AdditiveBlending,depthWrite:false})
 const trace=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6),hot,72)
 const heads=new T.InstancedMesh(new T.OctahedronGeometry(),warm,72)
 for(const b of [trace,heads]){b.frustumCulled=false;b.renderOrder=5;root.add(b)}
 const m=new T.Object3D(),a0=new T.Vector3(),v=new T.Vector3(),axis=new T.Vector3(0,1,0)
 return (t,r)=>{
   const d=r.duel,a=d?.attack
   root.visible=!!a
   if(!a)return
   const k=['pulse','column','row','cross','zone'].indexOf(a.kind)
   const f=clamp(1-a.ttl/a.duration),b=d.body
   u.kind.value=k;u.age.value=f;u.radius.value=a.r;u.good.value=safeAt(a,r.x,r.y)?1:0;u.clock.value=t
   const travel=smooth(clamp(1-a.ttl/.53))
   plane.position.set(a.x,a.y,-r.s-9*(1-travel))
   let j=0
   const aim=(x,y)=>{
     if(y<.04)return
     const side=x>b.x?1:-1
     const fromX=b.x+side*(a.kind==='pulse'?1.64:11),fromY=b.y+1.7
     a0.set(fromX,fromY,-b.s+4);v.set(x,y,-r.s+.1)
     const distance=v.distanceTo(a0)
     v.sub(a0).normalize()
     const len=travel>0?Math.min(distance*travel,12+16*(1-travel)):.999*distance
     m.position.copy(a0).addScaledVector(v,distance*(travel||1)-len*.5)
     m.quaternion.setFromUnitVectors(axis,v)
     const width=travel>0?.12+.09*travel:.014+.013*f
     m.scale.set(width,len,width);m.updateMatrix();trace.setMatrixAt(j,m.matrix)
     m.position.copy(a0).addScaledVector(v,distance*travel)
     m.scale.setScalar(travel>0?.43:.11)
     m.updateMatrix();heads.setMatrixAt(j++,m.matrix)
   }
   if(!k){
     for(let i=0;i<14;i++){let z=i*6.283/14+t*.65;aim(a.x+Math.cos(z)*a.r*.9,a.y+Math.sin(z)*a.r*.9)}
     aim(a.x,a.y)
   }else if(k===4){
     for(let i=-10;i<=10;i++)for(let l=0;l<3;l++)if(Math.abs(i*4)>a.r)aim(a.x+i*4,3+l*10)
   }else{
     if(k!==2)for(let i=-8;i<=8;i++)for(let sign of [-1,1])aim(a.x+sign*a.r*.87,a.y+3*i)
     if(k!==1)for(let i=-8;i<=8;i++)for(let sign of [-1,1])aim(a.x+4*i,a.y+sign*a.r*.87)
   }
   hot.opacity=travel>0?.84:.13*f;warm.opacity=travel>0?.82:.16*f
   trace.count=heads.count=j
   trace.instanceMatrix.needsUpdate=heads.instanceMatrix.needsUpdate=true
 }
}
