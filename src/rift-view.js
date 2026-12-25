import * as T from 'three'
import {clamp,smooth,rng} from './noise.js'
import {accretionGLSL} from './horizon.js'
import {riftField,collapseTime} from './rift.js'
import {corePos} from './course.js'

// The plane is rendered at a real depth behind the whole encounter. It is
// oriented in camera space so that the optical shadow never stretches across
// a wide screen. Pilots, joints and warning volumes remain in front of it.
export function riftView(scene,map){
 const root=new T.Group();root.name='奇点囚笼 / Pocket horizon';root.visible=false;scene.add(root)
 const u={t:{value:0},force:{value:0},noiseTex:{value:map},anchor:{value:new T.Vector3()},collapse:{value:0},release:{value:0}}
 const tunnel=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:u,transparent:true,depthWrite:false,
   vertexShader:`uniform vec3 anchor; varying vec2 ray;
    void main(){
       vec4 target=viewMatrix*vec4(anchor,1.);
       ray=vec2(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1])-target.xy/max(1.,-target.z);
       vec4 p=projectionMatrix*vec4(0.,0.,-472.,1.);
       gl_Position=vec4(position.xy*p.w,p.zw);
    }`,
   fragmentShader:`uniform float t,force,collapse,release;
   uniform sampler2D noiseTex; varying vec2 ray;
   `+accretionGLSL+`
   vec2 spin(vec2 p,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*p;}
   vec3 seed(vec2 cell){
     vec3 z=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
     z+=dot(z,z.yzx+33.33);return fract((z.xxy+z.yzz)*z.zyx);
   }
   float sparkle(vec2 p){
     vec3 h=seed(floor(p));vec2 d=fract(p)-(.16+.68*h.xy);
     float f=max(.0011,.24*dot(fwidth(p),fwidth(p)));
     return smoothstep(.61,1.,h.z)*.0011/f*exp(-dot(d,d)/f);
   }
   void main(){
     float d=length(ray)+.00012;
     float a=atan(ray.y,ray.x+.00001);
     float edge=force*2.59-d+.12*sin(2.*a+3.*t+.53*sin(5.*a))+.023*sin(a*7.-5.31*t)+.096*(texture2D(noiseTex,ray*.73).r-.5);
     float aperture=smoothstep(-.041,.06,edge)*smoothstep(.0,.122,force);
     if(aperture<.0001)discard;
     vec2 p=spin(ray,.273+.11*sin(t*2.)+.53*collapse);
     float r=length(p),k=.132*(1.+2.6*collapse);
     float b=t*.441+1.2*collapse;
     float wrap=.53+.33*sin(4.1*d+t)+.8*collapse;
     vec2 q=spin(p,b+k*2.67/(.068+d)-.49*d);
     vec3 dust=texture2D(noiseTex,q*.63+vec2(t*.015,0.)).rgb;
     vec2 q2=spin(q,2.29*d+.93*dust.r+.11*t);
     float neb=texture2D(noiseTex,q2*.93).b;
     float fil=texture2D(noiseTex,spin(q2,-.084*t-.64*neb)*3.4).g;
     float f=pow(max(.03,dust.r*.62+neb*.31+fil*.24),3.);
     vec3 col=mix(vec3(.006,.0025,.024),vec3(.014,.019,.057),f*.82);
     col+=mix(vec3(.162,.162,.261),vec3(.251,.137,.066),smoothstep(-.62,.53,q.y))*
          f*(.231+.29*fil)*smoothstep(.19,.88,r);
     float st=.61*sparkle(q*66.)+sparkle(q2*94.)*.86+2.*sparkle(q*23.);
     col+=st*vec3(.66,.87,1.)*1.88;
     for(int i=0;i<3;i++){
       float I=float(i),turn=8.*(a+b)+15.*log(d+.09)-t*2.-2.094*I;
       float line=abs(sin(turn*.5)+.16*sin(.21*turn+I*3.));
       col+=vec3(1.34,.643,.128)*(.12+.38*collapse)*exp(-line*29.)*pow(neb+.049,2.1)*smoothstep(.13,.56,r);
     }
     float lens=1.014+.198*force+.072*sin(t*2.6)-.53*collapse+1.36*release;
     vec4 hole=blackSun(p/max(.12,lens),t*1.42,.76,vec3(1.13,.385,.034),vec3(1.21,.799,.223));
     col=col*(1.-hole.a*.988)+hole.rgb*(.85+.61*collapse);
     float front=exp(-abs(edge-.03)*37.);
     col+=vec3(1.7,.88,.134)*front*(.56+dust.g*.52);
     col+=vec3(1.53,.49,.076)*exp(-abs(d-1.58*release)*28.)*smoothstep(.0,.11,release);
     gl_FragColor=vec4(col,aperture);
   }`
 }))
 tunnel.frustumCulled=false;tunnel.renderOrder=-222;root.add(tunnel)
 const rand=rng(3421),g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,0,1,0,1,-1,0,1,1,0],3))
 g.setIndex([0,1,2,2,1,3]);g.instanceCount=1280
 g.setAttribute('data',new T.InstancedBufferAttribute(Float32Array.from({length:5120},()=>rand()),4))
 const particles=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`attribute vec4 data;
    varying float bright; varying vec2 P;
    uniform float t,force,collapse,release;
    uniform vec3 anchor;
    void main(){
       vec3 c=(viewMatrix*vec4(anchor,1.)).xyz;
       float progress=fract(data.x+t*(.294+.175*data.y)+collapse*.47);
       float a=37.699*data.z+progress*progress*2.47+data.w+collapse*.95;
       float r=(1.614-1.432*progress)*(.74+.38*data.w)+release*1.46;
       vec2 dir=vec2(sin(a),cos(a)),tangent=vec2(dir.y,-dir.x);
       float z=mix(3.,-c.z+59.,progress)*(.72+.5*data.z);
       vec2 path=(c.xy/max(1.,-c.z)+r*dir)*z;
       float width=z*(.00046+.00093*pow(data.y,7.));
       float tail=(1.-position.x)*(.008+.058*data.w+.07*collapse);
       path+=(dir*1.2-tangent*(2.11*progress))*tail*z+position.y*width*(tangent+.71*dir);
       P=position.xy;
       bright=force*(.39+.99*data.y)*smoothstep(0.,.33,progress)*(1.-smoothstep(.66,.995,progress));
       gl_Position=projectionMatrix*vec4(path,-z,1.);
    }`,
    fragmentShader:`varying vec2 P; varying float bright;
      void main(){
        float w=bright*P.x*P.x*(1.-abs(P.y));
        gl_FragColor=vec4(mix(vec3(.82,.231,.049),vec3(1.92,1.12,.427),P.x),w);
      }`
 }))
 particles.renderOrder=2;particles.frustumCulled=false;root.add(particles)
 const key=new T.PointLight(0xffdf98,0,112,1.74),rim=new T.PointLight(0xff831a,0,141,1.86)
 root.add(key,rim)
 return r=>{
   root.visible=!!r.rift&&r.rift.world===r.world
   if(!root.visible)return
   const d=r.mini||r.duel||r.dragon,b=d?.body||d?.target||corePos(r.s,r)
   const a=u.t.value=r.rift.age
   const e=u.force.value=riftField(r)
   u.anchor.value.set(b.x,b.y,-b.s)
   u.collapse.value=smooth(clamp((a-collapseTime+.68)/.68))
   u.release.value=clamp((a-collapseTime)/.51)
   key.position.set(b.x+16*Math.cos(a*2.13),b.y+18,-b.s+23)
   rim.position.set(b.x-24,b.y+5,-b.s-16)
   key.intensity=e*(643+334*Math.cos(a*11.43)+620*u.collapse.value)
   rim.intensity=1822*e
 }
}
