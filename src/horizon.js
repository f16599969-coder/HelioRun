import * as T from 'three'
import {frontPlane,eventGLSL} from './well-optics.js'
// A black occulting core, two lensed images of the disc and a near-side
// streamer that passes in front of the shadow. Alpha covers the shadow
// only. The gas adds radiance, even against a bright horizon.
export const accretionGLSL=`
float whirlNoise(vec2 p){
  return .46*sin(p.x*2.+.67*sin(p.y*3.)+.379*sin(7.*p.y))+
         .287*sin(3.17*p.x+1.706*cos(p.y*2.))+
         .158*sin(7.17*p.x+.056*p.y+1.46*sin(p.x-p.y*4.))+
         .095*cos(16.88*p.x-2.13*sin(p.y*5.));
}
vec4 blackSun(vec2 p,float t,float aperture,vec3 base,vec3 rim){
   float r=max(.0001,length(p)),a=atan(p.y,p.x+.0001),R=.285;
   float f=clamp(fwidth(r),.0015,.052);
   float shadow=1.-smoothstep(R-f,R+f,r);
   float limb=exp(-max(0.,r-R)*6.35);
   float tang=p.x/r,arc=p.y/r;
   float mu=clamp(tang*.5+.5,0.,1.);
   float h=.075+.072*aperture;
   float noise=whirlNoise(vec2(167.*r+1.352*sin(2.*a-t),a-1.14*t+4.*r));
   float wrap=R+.038+.031*smoothstep(-.54,.89,arc)+.0042*sin(6.*a+2.*t);
   float bright=exp(-abs(r-wrap)/(.046+.4*f))*(.591+.402*noise+.25*mu);
   float ray=exp(-abs(r-R-.009)/(.0034+.65*f));
   vec3 gas=base*(bright+(.145+.09*noise)*limb)*(.814+.76*mu);
   gas+=rim*(ray*(2.4+2.*mu)+.337*bright+.44*pow(limb,13.));
   gas*=1.-shadow;
   // Differential shear moves the hotter inner filaments faster.
   vec2 disk=vec2(p.x,(p.y-.013-.033*sin(p.x*4.)+.073*exp(-8.*r))/h);
   float d=length(disk),az=atan(disk.y,disk.x+.0001);
   float v=whirlNoise(vec2(36.*d-1.1*t+sin(az*2.+t),az-t*1.31/(.21+d)));
   float fade=(1.-smoothstep(.41,.998,d))*smoothstep(.12,.32,d);
   float nearArc=fade*(.654+.414*v+.14*sin(303.*d+t+v));
   float relativistic=.51+.91*mu;
   vec3 fore=base*nearArc*(1.7-.96*d)+rim*nearArc*nearArc*(2.2-1.84*d);
   gas+=fore*relativistic+rim*.36*exp(-abs(disk.y)*6.)*(1.-smoothstep(.12,.979,abs(p.x)));
   gas+=base*.103*exp(-abs(disk.y)*1.611)*exp(-d*1.44);
   return vec4(gas*(1.-smoothstep(.885,1.02,r)),shadow);
}`
export function horizon(parent,radius,base,hot,tilt=.2){
 const u={clock:{value:0},tint:{value:new T.Color(base)},hot:{value:new T.Color(hot)},roll:{value:tilt},
          power:{value:0},aperture:{value:0},gain:{value:1}}
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:u,vertexShader:`
       varying vec2 panel;
       void main(){
         vec3 p=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz;
         panel=position.xy;
         p.xy+=panel*length(modelMatrix[0].xyz);
         p.z+=${frontPlane}*length(modelMatrix[0].xyz);
         gl_Position=projectionMatrix*vec4(p,1.);
       }`,
    fragmentShader:`varying vec2 panel;uniform vec3 tint,hot;
      uniform float clock,roll,power,aperture,gain;
      `+accretionGLSL+eventGLSL+`
      void main(){
        vec2 q=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*panel;
        vec4 z=eventHorizon(q,clock,aperture,tint,hot);
        z.rgb*=gain*(1.+power*.6);
        gl_FragColor=z;
      }`})
 const disk=new T.Mesh(new T.PlaneGeometry(2,2),m)
 disk.name='Einstein arc';disk.userData.fx=true;disk.userData.horizon=true;disk.renderOrder=7;m.forceSinglePass=true
 disk.scale.setScalar(radius);parent.add(disk)
 return {mesh:disk,u,update(t,thrust=0,roll=tilt,open=.55){
    u.clock.value=t;u.roll.value=roll;u.power.value=thrust;u.aperture.value=open
 }}
}
