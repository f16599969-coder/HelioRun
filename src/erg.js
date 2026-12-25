import * as T from 'three'
import sandUrl from '../assets/sand.jpg'
import baseUrl from '../assets/erg.png'
import rippleUrl from '../assets/erg-normal.png'
import grainUrl from '../assets/erg-rough.png'
import {art} from './material-bank.js'
import {shadow} from './missions.js'
import {rng,clamp,smooth} from './noise.js'
import {node,batch,begin,end,add} from './stagekit.js'
import {reliefGLSL,relief} from './relief.js'
// A separate light view records only the stone city, boats and sails.
// No global shadow flags or material recompilation in the other chapters.
export function shadowAtlas(scene){
 const size=matchMedia('(pointer:coarse)').matches?1024:2048
 const depth=new T.DepthTexture(size,size,T.UnsignedIntType)
 depth.minFilter=depth.magFilter=T.LinearFilter
 depth.compareFunction=T.LessEqualCompare
 const atlas=new T.WebGLRenderTarget(size,size,{depthTexture:depth})
 const light=new T.OrthographicCamera(-181,181,206,-206,2,747)
 const toward=new T.Vector3(.83,.61,-.51).normalize(),proj=new T.Matrix4()
 const onlyDepth=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 const centre=new T.Vector3(),r=new T.Vector3(),v=new T.Vector3()
 light.layers.set(3)
 light.position.copy(toward).multiplyScalar(380);light.lookAt(0,0,0)
 r.set(1,0,0).applyQuaternion(light.quaternion)
 v.set(0,1,0).applyQuaternion(light.quaternion)
 scene.userData.sunPrint=(renderer,s)=>{
   centre.set(0,15,-s-105)
   // Lock texels to the world so the contact shadows do not shimmer at MAX.
   for(const [unit,extent] of [[r,362],[v,412]]){
      const a=centre.dot(unit),pitch=extent/size
      centre.addScaledVector(unit,Math.round(a/pitch)*pitch-a)
   }
   light.position.copy(centre).addScaledVector(toward,380)
   light.updateMatrixWorld()
   proj.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
   const prev=scene.overrideMaterial,rt=renderer.getRenderTarget()
   scene.overrideMaterial=onlyDepth
   renderer.setRenderTarget(atlas)
   renderer.render(scene,light)
   renderer.setRenderTarget(rt);scene.overrideMaterial=prev
 }
 return {paper:{value:depth},sunView:{value:proj},pitch:{value:1/size}}
}
export const shadowGLSL=`
 uniform highp sampler2DShadow paper;
 uniform mat4 sunView;uniform float pitch;
 float occlusion(vec3 world,float bias){
    vec3 a=(sunView*vec4(world,1.)).xyz*.5+.5;
    float f=1.-smoothstep(.387,.49,max(abs(a.x-.5),abs(a.y-.5)));
    if(f<=.001)return 1.;
    a.z-=bias;
    float s=texture(paper,a);
    vec2 b=vec2(1.21,.45)*pitch;
    s+=texture(paper,a+vec3(b,0.));
    s+=texture(paper,a+vec3(-b,0.));
    s+=texture(paper,a+vec3(b.y,-b.x,0.));
    s+=texture(paper,a+vec3(-b.y,b.x,0.));
    return mix(1.,.2*s,f);
 }`
function grid(){
 // Near, middle and far bands share vertices, UVs, normals and lighting.
 const nx=212,nz=252,geo=new T.PlaneGeometry(2,1,nx,nz).rotateX(-Math.PI/2)
 const p=geo.attributes.position
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const v=i*2/nx-1,d=1-j/nz
   const x=96*v+108*v**3+538*v**9
   const s=247*d+234*d**3+736*d**8-64
   p.setXYZ((nx+1)*j+i,x,0,-s)
 }
 return geo
}
export function dunes(root,map,atlas){
 const texture=url=>art(7,url,{repeat:true,aniso:8})
 const u={...atlas,tex:{value:map},sand:{value:texture(sandUrl)},albedo:{value:texture(baseUrl)},
  ripple:{value:texture(rippleUrl)},grain:{value:texture(grainUrl)},tick:{value:0},jet:{value:new T.Vector3()},
  raceFront:{value:0},force:{value:0},right:{value:new T.Vector2()}}
 const mesh=node(root,grid(),new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
   vertexShader:`
    varying vec3 P,normalGround;varying float sunlit;
    ${reliefGLSL}
    void main(){
       P=(modelMatrix*vec4(position,1.)).xyz;
       vec2 xz=vec2(P.x,-P.z-36600.);
       float h=heightAt(xz);P.y=h;
       vec2 d=vec2(.38,0.);
       normalGround=normalize(vec3(heightAt(xz-d)-heightAt(xz+d),.76,heightAt(xz+d.yx)-heightAt(xz-d.yx)));
       float slope=-.3;
       for(int i=1;i<=5;i++){
         float k=1.8*float(i*i);
         slope=max(slope,(heightAt(xz+vec2(.83,.51)*k)-h)/k);
       }
       sunlit=1.-smoothstep(.55,.71,slope);
       gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
   fragmentShader:`
    uniform sampler2D tex,sand,albedo,ripple,grain;
    uniform vec3 jet;uniform vec2 right;uniform float tick,raceFront,force;
    varying vec3 P,normalGround;varying float sunlit;
    ${shadowGLSL}
    void main(){
       vec2 q=vec2(P.x,-P.z-36600.);
       vec3 V=cameraPosition-P;float d=length(V);V/=d;
       vec3 L=normalize(vec3(.83,.61,-.51)),N=normalize(normalGround);
       float near=1.-smoothstep(17.,86.,d);
       float across=1.-smoothstep(50.,280.,d);
       vec4 field=texture2D(tex,q*.0038);
       vec4 gust=texture2D(tex,q*.012+field.ga*.16);
       vec2 wind=mat2(.796,.605,-.605,.796)*(q+vec2(.7,.63)*sin(q.x*.241+q.y*.139)+vec2(-1.8,2.2)*gust.r+.72*field.ab);
       vec2 a=wind*vec2(.096,.133);
       vec2 b=mat2(.967,.256,-.256,.967)*wind*vec2(.031,.042)+gust.gb*.284;
       vec3 small=texture2D(albedo,a).rgb,large=texture2D(albedo,b).rgb;
       vec3 norm=texture2D(ripple,a).rgb*2.-1.;
       vec3 farN=texture2D(ripple,b).rgb*2.-1.;
       float grit=texture2D(sand,q*.57).r;
       float rough=texture2D(grain,a).r;
       float striae=smoothstep(.17,.79,field.a*.52+gust.r*.48+.148*gust.b);
       vec2 rgb=norm.xy*(.38+.48*near)*(.37+.841*striae)+farN.xy*(.69-.323*striae-.11*near);
       rgb=mat2(.796,-.605,.605,.796)*rgb;
       vec3 micro=normalize(N+vec3(rgb.x,.0,-rgb.y)*(.75+.55*near)+vec3(-.16,.05,.17)*(grit-.55)*near);
       float shade=occlusion(P,.00049)*sunlit;
       float light=max(0.,dot(micro,L));
       float lightFace=smoothstep(-.33,.46,dot(N,L));
       float crest=max(0.,1.-dot(N,V));
       float edge=P.z+raceFront+1.65*cos(P.x*.141)+1.1*gust.a;
       float eclipse=smoothstep(-1.45,1.85,edge);
       float shadow=shade*(1.-eclipse*.93);
       float grainMask=clamp(.79+(grit-.44)*.92*near+rough*.29,.48,1.46);
       vec3 color=mix(large,small,.19+.27*near+.34*striae);
       vec3 mineral=mix(vec3(.623,.194,.089),vec3(.965,.518,.217),smoothstep(.17,.82,field.r*.68+gust.r*.42));
       vec3 mineralMap=pow(max(vec3(.001),color*vec3(1.23,1.44,2.19)),vec3(3.16));
       vec3 diffuse=mineral*mineralMap*(.646+.53*gust.a)*(grainMask+.118);
       vec3 ambient=vec3(.106,.057,.067)+vec3(.134,.118,.135)*(.42+.58*N.y)*(.66+.34*field.r);
       vec3 body=diffuse*(ambient+shadow*(vec3(1.121,1.09,.943)*light+.119*lightFace));
       body+=vec3(.032,.028,.065)*(1.-shadow)*(.51+.46*field.a);
       body+=vec3(1.,.62,.29)*shadow*pow(max(0.,dot(micro,normalize(L+V))),19.)*(.031+.12*(1.-rough));
       body+=vec3(.153,.093,.051)*pow(clamp(crest,0.,1.),5.)*(.2+.76*shadow)*lightFace;
       float fleck=smoothstep(.626,.827,grit)*max(0.,1.-abs(rough-.44)*4.);
       body+=vec3(1.82,1.01,.35)*fleck*near*shadow;
       // Sediment carried in horizontal, wind-driven streamers.
       vec2 flow=vec2(q.x+.447*q.y,q.y-.447*q.x);
       float smoke=texture2D(tex,flow*vec2(.006,.063)+vec2(tick*.054,-tick*.003)+.025*gust.rg).r;
       float wisp=smoothstep(.541,.795,smoke)*smoothstep(.292,.73,field.a+.29*gust.g);
       body+=vec3(.149,.081,.044)*wisp*across*(.51+shadow);
       vec2 delta=P.xz-jet.xz;
       vec2 local=vec2(dot(delta,right),dot(delta,vec2(-right.y,right.x)));
       vec2 footprint=local-vec2(-1.32,.81)*jet.y;
       footprint.y-=.26*abs(footprint.x);
       float wing=exp(-dot(footprint*footprint,vec2(.108,1.65)));
       float hull=exp(-dot(footprint*footprint,vec2(1.,.317)));
       body*=1.-(.63*max(wing,hull))*exp(-.085*jet.y)*shadow;
       body*=1.-.386*exp(-length(vec3(local.x*.62,jet.y,local.y*.58)));
       float dust=exp(-1.19*abs(abs(local.x)-.54*local.y-.42))*smoothstep(.0,3.,local.y)*exp(-.164*max(0.,local.y));
       body+=vec3(.721,.291,.114)*exp(-jet.y*.303)*dust*(.74+force);
       body+=vec3(1.27,.61,.081)*exp(-abs(edge)*.6);
       float sunward=pow(max(0.,dot(L,-V)),3.2);
       vec3 fog=mix(vec3(1.019,.549,.256),vec3(1.73,1.07,.468),sunward);
       float haze=1.-exp(-max(0.,d-24.)*(.0018+.0027*exp(-max(0.,P.y)*.073)));
       body=mix(body,fog,haze);
       gl_FragColor=vec4(body,1.);
    }`
 }),'撒哈拉风痕')
 mesh.frustumCulled=false
 return (t,r)=>{
   mesh.position.z=-Math.floor(r.s)
   u.tick.value=t;u.jet.value.set(r.x,Math.max(.28,r.y-relief(r.x,r.s)),-r.s)
   u.raceFront.value=r.free?-100000:shadow(r);u.force.value=r.boost+r.max
   const a=-.153*r.vx/21
   u.right.value.set(Math.cos(a),-Math.sin(a))
 }
}

export function spindrift(root,map){
 const u={t:{value:0},tex:{value:map}}
 const dust=batch(root,new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:u,depthWrite:false,side:T.DoubleSide,transparent:true,forceSinglePass:true,
    vertexShader:`
      varying vec2 U; varying vec3 C; varying float seed;
      void main(){
       U=uv;C=instanceColor;seed=instanceMatrix[3].z*.677;
       gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 U;varying vec3 C;varying float seed;uniform sampler2D tex;uniform float t;
      void main(){
        vec2 uv=U*vec2(.59,.28)+vec2(t*.07,seed-t*.019);
        vec4 broad=texture2D(tex,uv);
        float spray=texture2D(tex,uv*vec2(2.,2.7)+broad.r*.281+vec2(t*.14,-t*.019)).a;
        float a=smoothstep(.22,.76,broad.r*.79+.56*spray-.21*U.y);
        float falloff=max(0.,1.-dot(U-.5,U-.5)*4.);
        gl_FragColor=vec4(mix(vec3(.76,.37,.138),vec3(1.62,.973,.48),C.g),a*falloff*falloff*C.r);
      }`
 }),140)
 dust.renderOrder=2
 const seed=rng(585453)
 const banks=Array.from({length:106},(_,i)=>[(i%2?1:-1)*(28+seed()*95),seed()*642,seed(),seed()])
 return (t,r)=>{
   begin(dust);u.t.value=t
   for(const [x,z,k,q] of banks){
     const s=z+642*Math.floor((r.s-z+593)/642),d=s-r.s
     const a=smooth(clamp((d+39)/93))*smooth(clamp((590-d)/162))
     if(a<.04)continue
     add(dust,[a*(.41+.29*k),q,0],x,relief(x,s)+1.82,-s,41+k*87,7+q*q*29,1,0,-.17,.19*Math.sin(k*12))
   }
   const clearance=r.y-relief(r.x,r.s)
   if(clearance<5.2){
     for(let k=0;k<22;k++){
        const p=(k/22+t*2.43)%1,side=k%2?1:-1
        const x=r.x+side*(2+p*6.1)-r.vx*p*.075
        const s=r.s-p*12.31-.16
        add(dust,[.83*(1-p)*clamp((5.2-clearance)*.36),k%3?.68:.37,0],x,relief(x,s)+.64+p*1.24,-s,1.56+p*7.88,1.31+p*4.27,1,0,side*-.43,.38*side)
     }
   }
   end(dust)
 }
}
