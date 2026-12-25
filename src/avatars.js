import * as T from 'three'
import {footContact} from './moon-profile.js'
import {bindScorpion,gaitShader} from './sting-rig.js'
import {art,skinData} from './material-bank.js'
import {sculpture,surfaceFrame} from './bestiary.js'
import sting from '../assets/sting.bin'
import blue from '../assets/sting.jpg'
import ridges from '../assets/sting-relief.jpg'
import shell from '../assets/sting-orm.jpg'
import medusa from '../assets/medusa.bin'
import bell from '../assets/medusa.jpg'
import frills from '../assets/medusa-relief.jpg'
import gel from '../assets/medusa-orm.jpg'
import {createPhoenix} from './phoenix.js'
const library=[[sting,blue,ridges,shell],[medusa,bell,frills,gel]]
const vertex=`
uniform float clock,wind,stroke,death,molt;
uniform vec2 claws;
#if FAMILY == 0
 attribute vec3 hinges;
 uniform float steps,contact;
 ${footContact}
#endif
varying vec2 texcoord;
varying vec3 normalW,P,local;
varying float removed;
mat2 rot(float x){return mat2(cos(x),sin(x),-sin(x),cos(x));}
void main(){
   texcoord=uv;local=position;
   vec3 p=position,n=normal;
   float d=sign(p.x),x=abs(p.x);
   float t=clock;
   removed=0.;
   #if FAMILY == 0
      ${gaitShader}
   #elif FAMILY == 1
      // A pressure pulse travels down the skirt before reaching each frill.
      float u=clamp((4.88-p.y)*.226,0.,1.);
      float h=1.-smoothstep(4.,5.38,p.y);
      float pulse=(1.+stroke*(1.-u*.761));
      p.xz*=pulse;
      p.y-=stroke*(1.8+u);
      float beat=sin(t*2.95-u*4.57+x*.48);
      float k=h*h*(.47+u);
      p.x+=k*(.286*sin(2.71*u+t*1.84+p.z*.82)+.139*beat);
      p.z+=k*(.219*cos(4.25*u+t*1.226+p.x*.94)-.192*beat);
      p.y+=k*.143*cos(u*7.+t*3.4+p.x*1.264);
      p.xz*=1.+min(.26,death*.233);
   #endif
   vec4 world=modelMatrix*vec4(p,1.);
   #if FAMILY == 0
     // Soft contact on the inner basin (the terrain below is capped at -1.08).
     // Even a rolling wreck keeps its volume above the scan.
     float clear=world.y+.53;
     world.y=-.53+.5*(clear+sqrt(clear*clear+.05));
     float foot=leg*smoothstep(1.14,1.73,x)*(1.-smoothstep(.017,.568,position.y))*contact;
     if(foot>.001){
       float ground=footprint(world.xz);
       float y0=ground+.29+9.41*(position.y+.239*rise*rise);
       world.y=max(ground+.26,mix(world.y,y0,foot));
     }
   #endif
   P=world.xyz;normalW=normalize(mat3(modelMatrix)*n);
   gl_Position=projectionMatrix*viewMatrix*world;
}`
const fragment=`uniform sampler2D surfaceTex,normalTex,orm;
uniform float clock,death,phase,flash,wind,molt,exposure;
varying vec3 normalW,P,local;
varying vec2 texcoord;
varying float removed;
${surfaceFrame}
float hash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.zyx+34.33);
  return fract((p.x+p.y)*p.z);
}
void main(){
  vec3 V=normalize(cameraPosition-P);
  float t=clock;
  vec3 src=texture2D(surfaceTex,texcoord).rgb;
  vec3 packTex=texture2D(orm,texcoord).rgb;
  vec3 raw=texture2D(normalTex,texcoord).rgb;
  vec3 N=relief(normalize(normalW),P,texcoord,raw,.93);
  if(dot(V,N)<0.)N=-N;
  vec3 L=normalize(vec3(.522,.881,-.495)),H=normalize(L+V);
  float light=clamp(.28+.72*dot(N,L),0.,1.),facing=max(0.,dot(V,N));
  float edge=pow(clamp(1.-facing,0.,1.),2.43);
  float gloss=clamp(1.-packTex.g,.05,1.);
  float AO=.343+.657*packTex.r;
  float luma=dot(src,vec3(.27,.61,.12));
  float spec=pow(max(0.,dot(N,H)),17.+gloss*92.);
  float mottled=sin(41.*local.x+13.*local.z+local.y*4.)*.051;
  float dust=hash(floor(local*34.))*.186+.106*sin(local.y*6.-local.z*.74)+mottled;
  vec3 col,crystal;
  #if FAMILY == 0
    float cut=max(removed*1.21-.1,death*.92-.13+dust);
    if(cut>.8)discard;
    vec3 plate=pow(src,vec3(.79))*vec3(.75,1.063,1.14);
    float speck=pow(max(.0,raw.g*.46+raw.b*.531),11.);
    float bands=sin(local.z*10.52+abs(local.x)*.84+2.4*raw.g);
    float fire=smoothstep(.28,.81,cut)+.77*wind;
    vec3 hue=mix(vec3(.036,.172,.657),vec3(.923,.043,.061),.28*phase+.47*wind);
    col=plate*(1.37+1.71*light)*vec3(1.34,.87,1.87)*AO;
    col+=hue*(.071+.266*light)*(.183+gloss)*AO;
    col+=vec3(1.38,.764,.498)*(spec*1.41+speck*.226)*AO;
    col+=vec3(.572,.246,1.32)*edge*(1.09+gloss);
    col+=vec3(1.9,.052,.38)*max(0.,sin(local.y*9.+local.z*4.-t*2.8))*.264*pow(1.-light,3.)*AO;
    col+=vec3(.924,.386,.083)*pow(max(0.,bands),9.)*.188*AO;
    col*=vec3(.389,.41,.674);
    col+=vec3(.421,.872,1.744)*pow(edge,2.93);
    float metal=pow(max(0.,dot(reflect(-V,N),normalize(vec3(-.28,.82,.5)))),42.);
    col+=vec3(1.51,.81,.287)*metal;
    float joint=pow(max(0.,sin(8.7*local.z-.11*abs(local.x)+.86*raw.g)),26.);
    col+=vec3(.108,.727,1.437)*joint*max(.0,.64-abs(local.x))*(.351+wind);
    col+=vec3(1.21,.054,.235)*fire;
    crystal=vec3(.986,.491,1.52);
  #elif FAMILY == 1
    float wave=sin(6.71*local.y-5.75*t+local.x*.39+local.z*.55);
    float gate=death*.79-.12+dust+.057*wave;
    if(gate>.971)discard;
    float rim=smoothstep(3.86,4.95,local.y);
    float fringe=pow(max(0.,cos(28.*atan(local.x,local.z)+.57*sin(t*3.+local.y*3.))),8.)*rim;
    float tissue=pow(max(.011,src.r),.624);
    vec3 top=vec3(.74,.103,.568)*(.37+1.94*tissue);
    top+=vec3(.051,.654,1.24)*(.17+.46*(1.-rim)+.26*luma+.32*fringe);
    vec3 under=mix(vec3(.415,.171,1.11),vec3(.23,1.33,1.64),sqrt(luma));
    col=mix(under,top,rim)*(.48+.476*light)*AO;
    col+=vec3(.124,.764,1.262)*(edge*1.4+spec*.77+.141*gloss);
    col+=vec3(.87,1.49,1.33)*(.386+wind)*pow(max(.0,wave),6.)*AO;
    col*=vec3(.87,.635,.685);
    col+=vec3(.065,.84,.745)*smoothstep(.497,.96,gate);
    col+=vec3(1.3,.521,.074)*exposure*rim*pow(max(0.,cos(3.47*local.y+4.*t)),3.);
    crystal=vec3(.779,1.341,1.42);
  #endif
  col+=crystal*flash*.463;
  float fog=smoothstep(78.,240.,distance(cameraPosition,P));
  gl_FragColor=vec4(mix(col,crystal*.22,fog),1.);
}`

// Asset storage is shared by offline and streaming builds. Orbiting previews
// and actual encounters use the same geometry, shader and joint parameters.
export function avatar(parent,w,map){
 if(w===11)return createPhoenix(parent)
 const [geometry,skin,bump,surface]=library[w-9]
 const u={
    surfaceTex:{value:art(w,skin,{flip:false,color:true})},normalTex:{value:art(w,bump,{flip:false})},orm:{value:art(w,surface,{flip:false})},
    clock:{value:0},steps:{value:0},noiseMap:{value:map},contact:{value:0},wind:{value:0},stroke:{value:0},death:{value:0},claws:{value:new T.Vector2()},
    flash:{value:0},phase:{value:0},molt:{value:0},exposure:{value:0}
 }
 const model=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({uniforms:u,defines:{FAMILY:w-9},vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide}))
 model.name=['裂星蝎','潮汐水母','烬羽凰'][w-9]
 parent.add(model);model.frustumCulled=false;model.visible=false
 let ready=false
 skinData(w,geometry,null,packed=>{model.geometry.dispose();const g=sculpture(packed);model.geometry=w===9?bindScorpion(g):g;ready=true})
 return (t,b,d,phase,fade=0)=>{
    model.visible=ready&&fade<1.54&&(!d||d.egg<.919)
    if(!model.visible)return
    model.position.set(b.x,b.y,-b.s);model.rotation.set(b.pitch,b.yaw,b.roll,'YXZ');model.scale.setScalar(b.scale)
    u.contact.value=w===9&&d?Math.max(0,1-fade*2):0
    u.clock.value=t;u.steps.value=t+(d?.stride||0);u.wind.value=d?.wind||0;u.stroke.value=b.lift;u.flash.value=d?.flash||0
    u.phase.value=phase;u.molt.value=d?.egg||0;u.death.value=fade;u.exposure.value=d?.shieldDown>0?1:0
    u.claws.value.set(0,0)
    for(const q of d?.cracks||[])u.claws.value[q.side<0?'x':'y']=q.age
 }
}
