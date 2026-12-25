import * as T from 'three'
import {node,batch,begin,end,add,ray,bright,solid,pulsePlane,tau,fading,gateGlow} from './stagekit.js'
import {clamp,rng} from './noise.js'
import {relayMark,moonray} from './relay.js'
import {karst} from './karst.js'
const {sin,cos,max,abs,pow,PI}=Math
// A single closed, continuously deforming foil. The stroke travels from
// the thick shoulders to the thin trailing edge of both fins.
function swimmer(root){
 const g=new T.BufferGeometry(),pos=[],uv=[],ix=[],N=88,M=36
 for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
   pos.push(0,0,0);uv.push(2*i/N-1,tau*j/M)
   const k=i*(M+1)+j
   if(i*j)ix.push(k,k-1,k-M-1,k-1,k-M-2,k-M-1)
 }
 const P=new T.Float32BufferAttribute(pos,3)
 g.setAttribute('position',P);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
 const ink=new T.ShaderMaterial({
    uniforms:{t:{value:0},echo:{value:0}},side:T.DoubleSide,
    vertexShader:`varying vec2 q;varying vec3 n,v;
    void main(){q=uv;vec4 a=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*normal;v=cameraPosition-a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}`,
    fragmentShader:`varying vec2 q;varying vec3 n,v;uniform float t,echo;
    void main(){
      float u=abs(q.x),x=cos(q.y),h=sin(q.y);
      float ridge=abs(dot(normalize(n),normalize(v)));
      float light=.21+.67*abs(dot(normalize(n),normalize(vec3(.6,.72,-.33))));
      float line=sin(15.*u+3.*x+1.6*sin(5.*x-4.*u));
      float dots=length(fract(vec2(u*18.,x*5.+u*2.+.45*line))-.5);
      float a=exp(-54.*abs(h))+.85*exp(-23.*abs(u-.97))+.46*exp(-13.*abs(line))+.82*(1.-smoothstep(.04,.16,dots));
      vec3 c=mix(vec3(.008,.074,.19),vec3(.016,.64,.61),.42+.4*line)*light;
      c+=vec3(.091,1.26,1.18)*(a+pow(1.-ridge,3.)*.72)*(.86+echo);
      c+=vec3(2.5,1.32,.36)*(exp(-43.*abs(x-.85+.04*line))+.45*exp(-82.*abs(u-.09)));
      c+=vec3(.39,1.,1.)*exp(-7.*abs(x-2.45*fract(t*.5-u*.22)+1.2))*echo;
      gl_FragColor=vec4(c,1.);
    }`
 })
 const fish=node(root,g,ink,'月汐 · 光鳐')
 fish.frustumCulled=false
 const silk=batch(root,new T.CylinderGeometry(1,1,1,6),bright(),125)
 const eyes=batch(root,new T.SphereGeometry(1,14,8),bright(),10)
 for(const h of [-1,1]){
    add(eyes,[2.6,1.62,.32],h*1.69,.47,-2.81,.44,.28,.91)
    add(eyes,[.15,1.7,1.6],h*.85,.54,1.06,.21,.24,1.91)
 }
 end(eyes)
 return (t,w)=>{
   ink.uniforms.t.value=t;ink.uniforms.echo.value=w
   for(let i=0;i<=N;i++){
     const u=abs(2*i/N-1),m=pow(1-u,1.46),c=1.21*Math.exp(-u*u*39)
     for(let j=0;j<=M;j++){
       const a=tau*j/M,x=cos(a),span=4.39*m+c+.961*sin(PI*u)
       const z=x*span+u*2.06+u*u*2.3-.55+c*.73
       const b=sin(t*2.83-3.4*u-.28*z)
       P.setXYZ(i*(M+1)+j,(2*i/N-1)*(14.48-.97*u*b*b),.85*sin(a)*sin(PI*u)*(1-u)+(.51+1.11*c)*sin(a)*m+.42*m*(1-x*x)+u**1.52*(1.69+4.94*b),z)
     }
   }
   P.needsUpdate=true;g.computeVertexNormals()
   begin(silk)
   for(const s of [-1,0,1]){
      let x=s*.39,y=.02,z=3
      for(let i=1;i<=34;i++){
        const f=i/34,X=s*(.39+f*2.85)+1.426*f*sin(7*f-t*2.74),Y=-.25*f+f*1.07*sin(10*f-2.71*t+s),Z=3+f*(s?13:19)
        ray(silk,s?[.14,1.71,1.48]:[2.63,1.63,.39],x,y,z,X,Y,Z,.147-.104*f)
        x=X;y=Y;z=Z
      }
   }
   end(silk)
 }
}
export function sylvan(scene,map,sky){
 const root=node(scene),school=node(root),main=swimmer(school)
 const land=karst(root,map,sky)
 const fronds=batch(root,new T.SphereGeometry(1,14,7),solid(0xffffff,.13,.56),310)
 const specks=batch(root,new T.OctahedronGeometry(),bright(),580)
 const threads=batch(root,new T.CylinderGeometry(1,1,1,5),bright(),252)
 const water=pulsePlane(root,1740,1740,`uniform sampler2D mirror,noiseMap;uniform vec3 ship;uniform mat4 refView;
 void main(){
   vec3 d=normalize(P-cameraPosition);
   vec2 a=vec2(P.x,P.z+65536.)*.033;float z=length(P-cameraPosition);
   vec2 n=texture2D(noiseMap,a*.184+time*.044).gb+texture2D(noiseMap,.47*a-time*.068).bg-1.;
   vec2 m=texture2D(noiseMap,vec2(.37,1.62)*a+vec2(.036*time,0.)).gb-.5;
   float V=clamp(-d.y,0.,1.);
   vec4 v=refView*vec4(P,1.);
   vec2 q=.5*v.xy/v.w+.5;
   vec2 shift=(n*.012+m*.014)*(1.-.6*V);
   vec3 reflected=texture2D(mirror,clamp(q+shift,.001,.999)).rgb;
   float spec=pow(max(0.,dot(normalize(vec3(.177,.294,-1.)),normalize(vec3(d.x,-d.y,d.z)+vec3(n*.21,0.)))),240.);
   float fres=pow(1.-V,3.);
   vec3 col=mix(vec3(.002,.034,.043)*(.81+.56*n.y),reflected*vec3(.76,.93,.937),.31+.59*fres);
   float f=abs(abs(P.x-ship.x)-.34*max(0.,P.z-ship.z)-1.1);
   col+=vec3(.09,1.,.86)*exp(-1.7*f)*(1.2+n.x)*smoothstep(-1.,3.,P.z-ship.z)*exp(-ship.y*.36);
   col+=vec3(.33,.74,.78)*spec*.64+vec3(.0,.016,.014)*(1.+n.y);
   gl_FragColor=vec4(mix(col,vec3(.114,.416,.446),smoothstep(310.,764.,z)),1.);
 }`,{...scene.userData.lakeReflection,noiseMap:{value:map},ship:{value:new T.Vector3()}},false)
 scene.userData.lake=water.mesh
 water.mesh.rotation.x=-PI/2;water.mesh.material.transparent=false;water.mesh.material.depthWrite=true;water.mesh.renderOrder=0
 const halo=gateGlow(root)
 return (t,r,menu)=>{
   root.visible=r.world===12
   if(!root.visible)return
   const d=r.relay,S=r.s-64800,live=d&&relayMark(r).live,p=moonray(S),w=(d?.echo||0)*.72+(d?.burst||0)
   const leave=clamp((S-3500)/300)
   school.position.set(p.x-34*leave,p.y+1+27*leave,-r.s-46-7*cos(t*.54))
   school.rotation.set(.21-.54*p.pitch+.092*cos(t*2.83),.12*sin(t*.8),-.69*p.roll-.68*leave,'YXZ')
   main(t,w)
   halo.mesh.visible=!!d&&!!live
   halo.mesh.position.set(p.x,p.y,-r.s-26);halo.mesh.scale.setScalar(11.7)
   halo.u.time.value=t;halo.u.tint.value.setRGB(2.13,1.32,.274)
   water.mesh.position.set(0,-.37,-r.s-331);water.u.time.value=t
   water.u.ship.value.set(r.x,r.y,-r.s)
   land(t,r)
   begin(fronds,specks,threads)
   const rand=rng(386)
   for(let i=0;i<168;i++){
      const X=(i%2?-1:1)*(23+rand()*68),Z=-r.s-((rand()*317-r.s%317+317)%317-13)
      const a=.42+rand()*1.55
      if(i<85){
        add(fronds,0x15796a,X,-.248,Z,a,.112,a*.85,0,i)
        for(let j=0;j<4;j++)add(specks,[.142,2.56,1.62],X+.3*cos(1.57*j),.026,Z+.3*sin(1.57*j),.149,.426,.23,.72*cos(1.57*j),0,.72*sin(1.57*j))
      }
      add(specks,i%4?[.35,1.94,1.28]:[2.54,1.75,.37],X*sin(i*70.4),rand()*41+sin(t+i),Z,.112+.071*sin(i+t*3))
   }
   if(d)for(let i=0;i<88;i++){
     const f=i/88,a=i*2.39996+t*1.35,x=p.x+(6+f*3)*cos(a),y=p.y+sin(a)*(2.53+f*3.06),z=-r.s-39+39*f
     const c=live||d.burst?[3,1.75,.24]:[.053,1.62,1.36]
     ray(threads,c,x,y,z,x+.12*cos(a),y+.072*sin(a),z+.31+.93*w,.042+.027*w)
   }
   end(fronds,specks,threads)
 }
}
