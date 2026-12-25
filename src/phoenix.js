import * as T from 'three'
import {createWake} from './phoenix-wake.js'
import {createTrain} from './phoenix-train.js'
import {art,skinData} from './material-bank.js'
import {sculpture,surfaceFrame} from './bestiary.js'
import {bindRaptor,raptorRig,flightJoints} from './phoenix-rig.js'
import firebird from '../assets/firebird.bin'
import wings from '../assets/firebird.jpg'
import plumes from '../assets/firebird-relief.jpg'
import down from '../assets/firebird-orm.jpg'
import rigFile from '../assets/solar-wings.bin'

const vertex=`
 attribute vec4 hinge,load;
 attribute float occlusion;
 uniform mat4 joints[${flightJoints}];
 varying vec3 N,P,rest,body;
 varying vec2 st;
 varying float ao;
 void main(){
   ivec4 link=ivec4(hinge+.5);
   mat4 pose=load.x*joints[link.x]+load.y*joints[link.y]+load.z*joints[link.z]+load.w*joints[link.w];
   vec3 p=(pose*vec4(position,1.)).xyz;
   body=p;rest=position;st=uv;ao=occlusion;
   vec4 world=modelMatrix*vec4(p,1.);
   P=world.xyz;
   N=normalize(mat3(modelMatrix)*mat3(pose)*normal);
   gl_Position=projectionMatrix*viewMatrix*world;
 }`
const fragment=`
 varying vec3 N,P,rest,body;
 varying vec2 st;
 varying float ao;
 uniform sampler2D scales,reliefMap,materialMap;
 uniform float clock,flash,heat,strike,shell,fade,blink,unveil,shock,impact;
 ${surfaceFrame}
 float hash(vec3 p){
   p=fract(.1031*p);p+=dot(p,p.zxy+31.73);
   return fract((p.x+p.y)*p.z);
 }
 void main(){
    float span=abs(rest.x),time=clock;
    vec3 V=normalize(cameraPosition-P);
    vec3 diff=texture2D(scales,st).rgb;
    vec3 packTex=texture2D(materialMap,st).rgb;
    vec3 raw=texture2D(reliefMap,st).rgb;
    vec3 geo=normalize(cross(dFdx(P),dFdy(P)));
    vec3 scaled=normalize(N);
    if(dot(geo,scaled)<0.)scaled=-scaled;
    vec3 n=relief(normalize(mix(scaled,geo,.234)),P,st,raw,.84);
    float dust=hash(floor(rest*34.));
    float rip=.52+.26*cos(10.*rest.y-12.*rest.z+time*1.9)+.19*sin(19.*rest.x+rest.y*8.-time*3.3);
    float ash=fade*1.114+.157*(1.-smoothstep(.44,2.1,abs(body.x)))+.043*abs(body.z)+.117*dust+.086*rip;
    // Carbonise the primaries first as the wings fold. A wave of light
    // passes from the heart to the fingers as the bird opens out again.
    float bodyAsh=smoothstep(.387,.923,shell)*(.976+.119*abs(body.x)+.216*dust+.128*rip)+.161*smoothstep(.831,.937,shell);
    float burn=max(bodyAsh,fade>0.?ash:0.);
    if(burn>1.07)discard;
    vec3 L=normalize(vec3(-.583,.755,.323));
    vec3 S=normalize(vec3(.426,.521,-.823));
    float nl=clamp(dot(n,L),-1.,1.);
    float sun=clamp(dot(n,S),0.,1.);
    float fres=pow(1.-clamp(dot(n,V),0.,1.),2.39);
    float oc=mix(.156,1.,pow(clamp(ao,0.,1.),1.18))*(.464+.536*packTex.r);
    float rough=clamp(packTex.g,.11,.97);
    float outer=smoothstep(.65,2.84,span+.378*max(rest.y,0.));
    float tip=smoothstep(.107,.583,diff.g+.17*diff.b)*(.25+.75*outer);
    float head=smoothstep(.81,1.37,rest.y)*(1.-smoothstep(.4,.64,span));
    float filaments=sin(31.*rest.y+17.*span+13.*rest.z+raw.y*2.43);
    float primary=smoothstep(.54,2.04,span)*smoothstep(-.63,.37,rest.y);
    float shafts=pow(max(.0,.5+.5*filaments),9.)*primary;
    // A warm, grazing key against cool plum shadow. Keep the gold tips
    // translucent to the back light without washing out the flight muscles.
    vec3 base=pow(diff,vec3(1.13,1.12,.94))*vec3(.81,.73,.75);
    vec3 lacquer=mix(vec3(.17,.009,.01),vec3(.696,.043,.013),pow(diff.r,1.45));
    base=mix(base,lacquer,(1.-smoothstep(.053,.25,diff.g))*.48);
    base=mix(base,base*vec3(.66,.365,.557),heat*(1.-tip)*.68);
    vec3 key=vec3(1.391,1.003,.793)*max(0.,.16+.85*nl);
    vec3 skylight=mix(vec3(.12,.126,.237),vec3(.381,.317,.447),.5+.5*n.y);
    vec3 bounce=vec3(.717,.149,.036)*max(0.,-n.y)*(.4+.27*strike);
    vec3 col=base*(skylight+key+bounce)*oc;
    col+=vec3(.021,.009,.041)*(1.-smoothstep(.02,.43,diff.g))*(.24+.68*oc);
    col+=vec3(.186,.059,.096)*max(0.,-nl)*fres*oc;
    col+=vec3(1.76,.596,.098)*sun*(.187+1.132*fres)*oc;
    col+=vec3(2.11,.758,.083)*tip*(.18+.251*rip+.281*heat+.236*strike)*oc;
    float spec=pow(max(0.,dot(n,normalize(L+V))),mix(83.,11.,rough));
    float side=pow(max(0.,dot(n,normalize(vec3(.691,.28,.476)))),33.);
    col+=vec3(1.,.74,.491)*(spec*.374+side*.212)*(.28+.72*oc);
    col+=vec3(.77,.235,.045)*primary*fres*(.11+.14*shafts+.217*heat);
    float edge=smoothstep(.218,.51,diff.g)*smoothstep(.64,.96,diff.r)*smoothstep(.28,.86,outer+head*.33);
    col+=vec3(1.4,.417,.054)*edge*(.273+.41*heat+.29*strike)*(.37+.63*rip);
    float waveStrand=pow(.5+.5*cos(12.5*rest.y+6.*span-7.41*time),3.);
    float hotEdge=heat*(.322+.338*waveStrand+.171*strike);
    float barb=(.32+.66*tip+.093*shafts)*outer;
    float arc=length((rest-vec3(.101,.321,.45))*vec3(.839,1.,.86));
    float radiant=exp(-5.7*abs(arc-shock*3.8));
    float ignition=exp(-3.18*abs(arc-heat*4.37))*(.68+.32*filaments);
    col+=vec3(1.71,.674,.138)*barb*hotEdge*oc;
    col+=vec3(2.37,.868,.175)*unveil*ignition*(.16+.68*tip+.26*edge);
    col+=vec3(2.3,.493,.079)*radiant*impact*(.094+.314*edge+.336*fres+.219*tip);
    col+=base*(.632+.29*nl)*head*oc;
    col+=vec3(.486,.188,.057)*head*max(0.,-nl)*(.23+.47*tip);
    col+=vec3(.199,.058,.007)*head*edge*(.83+.27*heat);
    // Lid, socket and iris stay attached to their actual UV landmarks as
    // the head counters the bank, tracks the aircraft and opens its bill.
    vec3 e0=rest-vec3(.098,1.369,.229),e1=rest-vec3(.308,1.348,.115);
    vec3 e=dot(e0,e0)<dot(e1,e1)?e0:e1;
    float ring=length(e*vec3(1.,1.186,1.));
    float socket=1.-smoothstep(.039,.085,ring);
    col=mix(col,vec3(.033,.005,.011),socket*.93);
    float pupil=length(e*vec3(1.,1.293+13.*blink,1.));
    col+=vec3(3.8,1.64,.18)*(1.-smoothstep(.028,.055,pupil))*(1.-blink);
    col+=vec3(3.64,2.4,1.464)*(1.-smoothstep(.009,.026,pupil))*(1.-blink);
    // The breast jewel follows the texture and feather ridges. Place the
    // weak point just under this relief for reliable side-on hits.
    vec3 pin=rest-vec3(.101,.321,.45);
    float medallion=length(pin*vec3(.94,.834,.69));
    float jewel=1.-smoothstep(.178,.264,medallion);
    float frame=exp(-74.*abs(medallion-.29));
    float pulse=.744+.197*cos(time*6.29)+.38*heat;
    col+=vec3(2.03,.724,.128)*(jewel*pulse+.593*frame);
    float hurt=exp(-4.1*medallion);
    col+=vec3(1.84,.641,.162)*flash*(.084+hurt*1.81+.21*fres);
    col+=vec3(.517,.117,.011)*smoothstep(.587,1.,burn);
    col+=vec3(2.627,.986,.19)*smoothstep(.874,1.06,burn);
    col=mix(col,vec3(.617,.207,.129),smoothstep(93.,292.,distance(cameraPosition,P))*.64);
    gl_FragColor=vec4(col,1.);
 }`

export function createPhoenix(parent){
 const rig=raptorRig(),group=new T.Group()
 group.name='烬羽凰 · 飞行骨架';parent.add(group)
 const u={
   scales:{value:art(11,wings,{flip:false,color:true})},reliefMap:{value:art(11,plumes,{flip:false})},
   materialMap:{value:art(11,down,{flip:false})},joints:{value:rig.palette},
   clock:{value:0},flash:{value:0},heat:{value:0},strike:{value:0},shell:{value:0},fade:{value:0},blink:{value:0},
   unveil:{value:0},shock:{value:0},impact:{value:0}
 }
 const m=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:u,side:T.DoubleSide}))
 m.name='烬羽凰';m.frustumCulled=false;group.add(m);group.visible=false
 const train=createTrain(group,u),wake=createWake(parent)
 let ready=false,body=null,weights=null
 function combine(){
   if(!body||!weights)return
   m.geometry.dispose()
   m.geometry=bindRaptor(sculpture(body),weights)
   ready=true;body=null;weights=null
 }
 skinData(11,firebird,null,a=>{body=a;combine()})
 skinData(11,rigFile,null,a=>{weights=a;combine()})
 return (t,b,d,phase,fade)=>{
   // Let the wings burn through exactly as the breast meets the cloud.
   if(b.dead)fade=Math.max(0,(b.descent-.377)*1.197)
   group.visible=ready&&b.shell<.972&&fade<1.53
   if(!group.visible){if(ready)wake(t,b,d,m.geometry,null,false);return}
   group.position.set(b.x,b.y,-b.s);group.rotation.set(b.pitch,b.yaw,b.roll,'YXZ');group.scale.setScalar(b.scale)
   rig.set(b,t)
   u.clock.value=t;u.heat.value=b.heat;u.strike.value=b.thrust
   const age=d?.lastHit?.age??2
   u.unveil.value=b.unveil
   u.shock.value=Math.min(1,age/.397)
   u.impact.value=Math.min(1,(1-u.shock.value)*(d?.lastHit?.critical?1.14:.608))
   u.fade.value=fade;u.flash.value=d?.flash||0;u.shell.value=b.shell
   train(b,t,rig.palette)
   wake(t,b,d,m.geometry,rig.palette,b.shell<.69&&fade<1.01)
   u.blink.value=Math.exp(-172*(t%4.83-3.29)**2)
 }
}
