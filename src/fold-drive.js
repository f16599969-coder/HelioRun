// MAX folds sheets of light from *ahead* of the two wells. The fall line
// follows the direction of travel, irrespective of the tilt of the knot.
// No position history, exhaust or geometry extending back to the camera.
import * as T from 'three'

export function foldDrive(coil,moves){
  const pos=[],idx=[]
  for(let j=0;j<166;j++){
    const n=j<22?76:j<54?32:12
    for(let i=0;i<=n;i++){
      const k=pos.length/3
      pos.push(i/n,j,-1,i/n,j,1)
      if(i<n)idx.push(k,k+1,k+2,k+2,k+1,k+3)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(idx)
  const u={t:{value:0},fold:{value:0},orient:{value:new T.Matrix3()},charged:{value:0}}
  const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,forceSinglePass:true,
    vertexShader:`
      uniform float t,fold,charged;
      uniform mat3 orient;
      varying vec3 shine;
      varying vec2 shape;
      const float TAU=6.28318530718;
      vec3 lineOfFall(float h,float i,float s,out float width,out float power){
         vec3 heart=vec3(2.069*s,.039+.081*cos(t*1.713+s),.121);
         float j=floor(i*.5),seed=fract(j*.618034);
         // The primary two caustics follow the leading surface of a
         // contracting, skewed ellipsoid. Broken twins share one wavefront.
         vec3 front=vec3(0.);
         width=0.;power=0.;
         if(i<22.){
            float layer=floor(j*.5);
            float f=fract(t*.727+layer*.187-.093*s);
            float w=1.-f,m=mod(j,2.);
            float a=s*(TAU*(layer*.369+.088*t+.493*m)+3.763*h+f*1.86);
            float radius=.52+(2.76+1.26*fold)*w*(.83+.17*w)+.067*m;
            float x=cos(a),y=sin(a);
            float q=sin(3.14159265*clamp(h,0.,1.));
            front=vec3(radius*x,radius*y*(.76+.132*f),
                -w*w*(3.146+fold*1.6)+radius*(.35*x-.29*s*y)-.082);
            power=pow(max(.0,q),1.4)*smoothstep(0.,.24,w)*smoothstep(0.,.34,f)*(.91-.64*m);
            power*=.39+.81*pow(.5+.5*sin(5.*a+s*t*2.68+layer),3.);
            width=(.079-.041*m)*(.54+.88*w)*(.36+.64*q);
         }else{
         // A sheared family of null paths, seen both as grazing ribbons and
         // as captured grains. Tail samples have more distance left to fall.
         float grain=step(54.,i);
         float age=fract((.781+.372*seed)*t+.217*j+.078*s);
         float w=clamp(1.-age+h*mix(.327,.068,grain),0.,1.);
         float a=s*(2.39996*j+t*.74+(1.-w)*(3.14+2.1*seed));
         float r=.371+(2.46+3.26*seed)*pow(w,1.18);
         front=vec3(cos(a)*r,.83*r*sin(a),-w*w*(4.88+4.76*seed)-.061);
         float q=1.-h;
         width=(.022+.059*seed*seed)*(.31+.78*q);
         power=q*sqrt(q)*smoothstep(0.,.17,w)*(1.-smoothstep(.53,1.,w));
         power*=mix(.93,1.36,grain)*(.28+.82*seed);
         }
         return heart+orient*front;
      }
      void main(){
         float i=position.y,h=position.x,s=mod(i,2.)*2.-1.;
         float w,f,tmp,unusedP;
         vec3 p=lineOfFall(h,i,s,w,f);
         vec3 next=lineOfFall(h+.004,i,s,tmp,unusedP);
         vec4 eye=modelViewMatrix*vec4(p,1.);
         vec4 endP=modelViewMatrix*vec4(next,1.);
         vec2 tangent=endP.xy*eye.z-eye.xy*endP.z;
         vec2 axis=length(tangent)>.000001?normalize(tangent):vec2(.707);
         eye.xy+=position.z*w*length(modelMatrix[0].xyz)*vec2(-axis.y,axis.x);
         gl_Position=projectionMatrix*eye;
         float intensity=f*fold*(.78+.39*fold+.24*charged);
         shine=mix(vec3(2.76,.71,.068),vec3(3.27,2.06,.651),.5+.5*sin(i*1.371+t*2.))*intensity;
         shape=vec2(position.z,step(54.,i));
      }`,
    fragmentShader:`
      varying vec3 shine;
      varying vec2 shape;
      void main(){
         float d=abs(shape.x);
         float hard=exp(-mix(22.,6.,shape.y)*d*d);
         gl_FragColor=vec4(shine*(hard+.27*(1.-d)*(1.-d)),1.);
      }`})
  mat.userData.movingRibbon=true
  const m=new T.Mesh(g,mat)
  m.userData.fx=true;m.name='前向折叠 · Infall';m.frustumCulled=false;m.renderOrder=5
  coil.add(m)
  const rot=new T.Matrix4()
  moves.push((t,p,a)=>{
    m.visible=p>.004
    u.t.value=t;u.fold.value=p;u.charged.value=a
    u.orient.value.setFromMatrix4(rot.makeRotationFromQuaternion(coil.quaternion)).transpose()
  })
}
