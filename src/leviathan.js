import * as T from 'three'
import body from '../assets/fluke.bin'
import skin from '../assets/fluke.jpg'
import reliefMap from '../assets/fluke-relief.jpg'
import orm from '../assets/fluke-orm.jpg'
import shade from '../assets/fluke-ao.bin'
import {sculpture,unpack,surfaceFrame} from './bestiary.js'
import {art,skinData} from './material-bank.js'
import {node,tau} from './stagekit.js'
import {clamp,smooth,rng} from './noise.js'
const {sin,cos,PI,max,min}=Math
// Original Grab3D humpback. The flukes, pectoral fins and head move on
// independent axes. Both passes clip below the real waterline.
export function humpbacks(root,noise){
 const geometry=new T.BufferGeometry()
 skinData(6,body,shade,(packed,occlusion)=>{
   const temp=sculpture(packed)
   geometry.setIndex(temp.index)
   for(const [name,attr] of Object.entries(temp.attributes))geometry.setAttribute(name,attr)
   geometry.setAttribute('visibility',new T.BufferAttribute(unpack(occlusion),1,true))
 })
 const maps={skin:{value:art(6,skin,{flip:false,color:true})},reliefTex:{value:art(6,reliefMap,{flip:false})},orm:{value:art(6,orm,{flip:false})},foam:{value:noise}}
 const vertexShader=`
   attribute float visibility;varying float ao;
   uniform float t,dive,jump;
   varying vec3 P,N,rest;
   varying vec2 U;
   mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   void main(){
     U=uv;ao=visibility;
     vec3 p=position-vec3(0.,2.365,0.);
     p.y-=.084*p.z;
     vec3 n=normal;
     float tail=smoothstep(.1,6.9,-p.z);
     float fin=smoothstep(1.11,3.97,abs(p.x))*smoothstep(-.21,.97,p.z)*(1.-smoothstep(2.83,3.32,p.z));
     float phase=1.925*t+p.z*.482;
     // An upward fluke drive provides the impulse. After the crest the
     // keel leads, the caudal peduncle follows and the flukes fold under.
     float wave=sin(phase)*.199-.241;
     float lag=jump-.094*max(0.,-p.z);
     float raise=.211*exp(-8.*(lag-.24)*(lag-.24));
     float arch=.235*exp(-2.61*(lag-1.37)*(lag-1.37));
     float sink=.316*smoothstep(2.25,3.34,lag);
     float lift=mix(wave,-.212+raise+arch-sink,smoothstep(0.,.39,jump));
     vec2 root=vec2(-.134,-1.12);
     p.yz=root+turn(lift*tail)*(p.yz-root);
     n.yz=turn(lift*tail*1.29)*n.yz;
     float paddle=sign(p.x)*mix(.277+.213*cos(t*1.46+sign(p.x)*.511),
           .241+.342*sin(jump*1.56+sign(p.x)*.291)-.193*smoothstep(1.57,2.68,jump),dive)*fin;
     p.xy=turn(paddle)*p.xy;
     n.xy=turn(paddle)*n.xy;
     p.x+=(.108*sin(.99*t+.6*p.z)*tail+.024*sin(t*.88)*p.z)*(1.-.89*dive);
     rest=p;
     vec4 pos=modelMatrix*vec4(p,1.);P=pos.xyz;
     N=normalize(mat3(modelMatrix)*n);
     gl_Position=projectionMatrix*viewMatrix*pos;
   }`
 const fragmentShader=`
   uniform sampler2D skin,reliefTex,orm,foam;
   varying float ao;
   uniform float t,restrained,freed;
   varying vec3 P,N,rest;
   varying vec2 U;
   ${surfaceFrame}
   void main(){
      vec3 base=texture2D(skin,U).rgb;
      vec3 detail=texture2D(reliefTex,U).rgb;
      vec3 surface=texture2D(orm,U).rgb;
      vec3 n=relief(normalize(N),P,U,detail,.865);
      if(P.y<-.038)discard;
      vec3 L=normalize(vec3(.58,.84,-.38)),V=normalize(cameraPosition-P);
      vec3 rimL=normalize(vec3(-.867,.26,.62));
      float ndl=max(0.,dot(L,n));
      float edge=pow(1.-clamp(dot(n,V),0.,1.),3.);
      float facing=clamp(.58+.413*n.y,0.,1.);
      float roughness=surface.g;
      float spray=texture2D(foam,P.xz*.071+vec2(t*.042,.0)).r;
      float foamLine=1.-smoothstep(-.047,.68+.59*spray,P.y);
      vec3 albedo=base*vec3(.88,1.09,1.12)+vec3(.0017,.007,.013);
      vec3 sky=mix(vec3(.044,.144,.27),vec3(.22,.615,.873),facing);
      vec3 c=albedo*(sky+vec3(1.413,1.24,1.14)*ndl+vec3(.287,.63,.832)*max(.0,dot(rimL,n)))*surface.r;
      vec3 refl=reflect(-V,n);
      float aurora=pow(max(0.,1.-abs(refl.y-.273+.083*cos(refl.x*8.))),8.);
      c+=vec3(.009,.038,.063)*(.15+.86*facing)*(.39+aurora*.92);
      c+=vec3(.078,.494,.613)*edge*(.69+facing*.28);
      c+=vec3(1.57,1.28,1.05)*pow(max(0.,dot(normalize(V+L),n)),87.+101.*roughness);
      c+=vec3(.24,.67,.73)*pow(max(0.,dot(normalize(V+rimL),n)),78.);
      c+=vec3(.027,.315,.51)*freed*(.056+edge)*(.17+spray);
      float band=abs(abs(rest.z-.13)-1.54);
      float cable=1.-smoothstep(.046,.066,band);
      c=mix(c,vec3(.034,.019,.041),restrained*cable);
      c+=vec3(2.076,.078,.042)*restrained*(.1+.9*exp(-66.*abs(band-.059)))*exp(-4.*band);
      c*=.266+.734*ao;
      c=mix(c,vec3(.32,.94,1.18)*(.43+spray*.76),foamLine*.82);
      float distance=length(cameraPosition-P);
      c=mix(c,vec3(.091,.237,.35),1.-exp(-max(distance-33.,0.)*.00146));
      gl_FragColor=vec4(c,1.);
   }`
 return function create(){
   const u={...maps,t:{value:0},restrained:{value:0},dive:{value:0},jump:{value:0},freed:{value:0}}
   const mesh=node(root,geometry,new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader}),'座头鲸')
   const tether=new T.Vector3()
   mesh.frustumCulled=false
   return {mesh,u,tether,
     turn(t,x,y,z,scale,heading,pitch,roll,dive=0,tied=0,freed=0,jump=0){
       mesh.visible=!!geometry.index
       u.t.value=t;u.dive.value=dive;u.jump.value=jump;u.restrained.value=tied;u.freed.value=freed
       mesh.position.set(x,y,z);mesh.scale.setScalar(scale)
       mesh.rotation.set(-pitch,heading,roll,'YXZ')
       mesh.updateMatrix()
       tether.set(0,1.02,1.67).applyMatrix4(mesh.matrix)
     }
   }
 }
}
function waterPlume(root,noise,count,small){
 const data=new T.InstancedBufferGeometry(),rng1=rng(count)
 const quad=new T.PlaneGeometry(2,2)
 data.index=quad.index
 data.setAttribute('position',quad.attributes.position)
 data.setAttribute('a',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},rng1),4))
 data.instanceCount=count
 const u={age:{value:0},size:{value:1},mist:{value:noise},height:{value:1}}
 const cloud=node(root,data,new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   attribute vec4 a;uniform float age,size,height;
   varying vec2 U; varying float alpha,heat;
   void main(){
      vec2 b=position.xy;U=b;heat=a.z;
      float t=age-a.x*.41;
      float life=.49+1.21*a.y;
      float f=clamp(t/life,0.,1.);
      vec2 dir=vec2(cos(a.w*6.283),sin(a.w*6.283));
      float radius=(.54+.55*a.z)*(.231+f*.97);
      vec3 p=vec3(dir.x*radius,4.*f*(1.-f)*height*(.18+a.y*a.y*.89),dir.y*radius)*size;
      p.x+=f*size*.167;
      vec4 q=modelViewMatrix*vec4(p,1.);
      alpha=step(0.,t)*pow(1.-f,.85)*(.36+.64*a.z);
      ${small?`q.xy+=b*vec2(.005+.007*a.x,.012+.023*a.y)*size*(1.-.54*f);`:`
       q.xy+=b*size*(.121+.264*f)*(.49+.51*a.y);
       alpha*=.65;
      `}
      gl_Position=projectionMatrix*q;
   }`,
  fragmentShader:`
    varying vec2 U;varying float alpha,heat;
    uniform sampler2D mist; uniform float age;
    void main(){
       float v=1.-dot(U,U);
       if(v<.01||alpha<.002)discard;
       float coverage=${small?'smoothstep(.0,.56,v)':'smoothstep(.17,.81,texture2D(mist,U*.23+heat+vec2(.0,.18*age)).a*v+.29*v)'};
       gl_FragColor=vec4(mix(vec3(.153,.644,.824),vec3(1.01,1.85,2.18),heat),alpha*coverage);
    }`
 }))
 cloud.renderOrder=2.63
 cloud.frustumCulled=false
 return (x,z,t,s,h)=>{
    cloud.visible=t>0&&t<2.16
    if(!cloud.visible)return
    cloud.position.set(x,.12,z)
    u.age.value=t;u.size.value=s;u.height.value=h
 }
}
export function impact(root,noise){
 const spray=waterPlume(root,noise,834,true),mist=waterPlume(root,noise,99,false)
 const u={noiseMap:{value:noise},clock:{value:0},power:{value:0},hue:{value:0}}
 const sheet=node(root,new T.PlaneGeometry(2,2).rotateX(-PI/2),new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
    varying vec2 p;
    void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
    varying vec2 p; uniform float clock,power,hue;uniform sampler2D noiseMap;
    void main(){
       vec2 uv=p*.43;
       float d=length(p);
       float f=texture2D(noiseMap,uv+vec2(.04*clock,0.)).a;
       float g=texture2D(noiseMap,p*1.6+vec2(0.,-.11*clock)).r;
       float k=d+.15*(f-.36)+.034*g;
       float froth=smoothstep(.17,.64,f*.62+g*.61)*exp(-17.*abs(k-.54));
       float rim=(exp(-81.*abs(k-.67))+exp(-123.*abs(k-.404))*.44)*smoothstep(.08,.56,g);
       float core=exp(-12.*d*d)*smoothstep(.39,.74,g);
       vec3 c=mix(vec3(.449,1.361,1.69),vec3(.012,1.463,1.62),hue);
       gl_FragColor=vec4(c,power*min(1.,rim*.72+froth*1.68+core*.67));
    }`
 }))
 sheet.renderOrder=1.14
 return (x,z,age,size=20,height=.84,bonus=false)=>{
    sheet.visible=age>=0&&age<3.87
    if(sheet.visible){
      sheet.position.set(x,.083,z)
      const f=1-Math.exp(-max(0,age)*1.14)
      sheet.scale.setScalar(size*(.29+1.58*f))
      u.power.value=clamp(1.13-.385*age)
      u.clock.value=age;u.hue.value=+bonus
    }
    spray(x,z,age,size,height);mist(x,z,age,size,height)
 }
}
