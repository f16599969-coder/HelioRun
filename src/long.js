import * as T from 'three'
import body from '../assets/long.bin'
import rig from '../assets/long-flex.bin'
import skin from '../assets/long.jpg'
import bump from '../assets/long-relief.jpg'
import orm from '../assets/long-orm.jpg'
import {sculpture,unpack,surfaceFrame} from './bestiary.js'
import {links} from './vertebra.js'
import {dragonSpan} from './dragon-flight.js'
import {serpentSpine} from './dragon-spine.js'
import {articulations,bindFace,brow,oralCavity} from './dragon-articulation.js'
import {art,skinData} from './material-bank.js'
import {node} from './stagekit.js'
import {clamp,smooth} from './noise.js'
const {sin,cos}=Math
const V=(...p)=>new T.Vector3(...p)
const gripAt=V(-.064,2.445,3.601),crownAt=brow
const clawAt=V(1.0188,.0224,2.5395)
const eyeAt=V(.421,4.312,2.892),socket=V(.082,4.034,1.573)
const vertices=`
  uniform vec4 turns[${links}];
  uniform vec3 offset[${links}];
  uniform float tick,hold,recoil;
  attribute float bindAt,visibility;
  uniform mat4 grasp,jaws,front,backL,backR;
  uniform vec4 anger;
  attribute vec4 muscle;
  varying float ao,path;
  varying vec3 P,N,R;
  varying vec2 U;
  vec3 rotateBy(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+p*q.w);}
  void main(){
     ao=visibility;U=uv;path=bindAt;R=position;
     vec3 p=position;
     vec3 ns=normal;
     if(muscle.x>.0){
       p=mix(p,(jaws*vec4(p,1.)).xyz,muscle.x);
       ns=mix(ns,mat3(jaws)*ns,muscle.x);
     }
     if(muscle.y>.0){
       float tip=muscle.y,side=sign(dot(p.xz-vec2(.438,2.93),vec2(.872744,-.488177)));
       float phase=2.511*tick-4.436*tip+.581*side;
       float flick=anger.y*sin(5.171*tick+side-7.731*tip);
       p.y+=tip*(.167*sin(phase)+.139*anger.y+.076*flick+.186*anger.z*side);
       p.x+=tip*side*(.091*cos(phase*.814)-.117*anger.w);
       p.z+=tip*(.223*cos(phase-.726)-.314*anger.w+.076*flick);
     }
     if(muscle.z>.0){
       mat4 leg=p.z>.0?front:(p.x<.0?backL:backR);
       p=mix(p,(leg*vec4(p,1.)).xyz,muscle.z);
       ns=mix(ns,mat3(leg)*ns,muscle.z);
     }
     if(muscle.w>.0){
       p=mix(p,(grasp*vec4(p,1.)).xyz,muscle.w);
       ns=mix(ns,mat3(grasp)*ns,muscle.w);
     }
     // The longer hairs of the mane and tail bend against the slipstream.
     float plume=smoothstep(.889,.99,path)*smoothstep(3.59,4.82,p.y);
     p.x+=plume*(.208*sin(4.324*tick+p.y*6.13)+.374*anger.z);
     p.z+=plume*.158*cos(3.44*tick+p.y*4.91);
     float joint=bindAt*${links-1}.;
     int l=min(${links-2},int(joint)),r=l+1;
     float f=joint-float(l);
     vec3 A=rotateBy(turns[l],p)+offset[l];
     vec3 B=rotateBy(turns[r],p)+offset[r];
     p=mix(A,B,f);
     vec3 n=mix(rotateBy(turns[l],ns),rotateBy(turns[r],ns),f);
     vec4 w=modelMatrix*vec4(p,1.);
     P=w.xyz;
     N=normalize(mat3(modelMatrix)*n);
     gl_Position=projectionMatrix*viewMatrix*w;
  }`
const surface=`
  uniform sampler2D skin,normalTex,orm,sky,noiseMap;
  uniform float tick,hold,recoil,shock,fading,rage,form,dying,blink;
  uniform vec4 anger;
  uniform vec2 look,fractured,ragePulse;
  varying float ao,path;
  varying vec3 P,N,R;
  varying vec2 U;
  ${surfaceFrame}
  float power(float f,float e){return pow(clamp(f,0.,1.),e);}
  void main(){
    vec3 base=texture2D(skin,U).rgb;
    vec3 detail=texture2D(normalTex,U).rgb;
    vec3 params=texture2D(orm,U).rgb;
    vec3 n=relief(normalize(N),P,U,detail,1.17);
    vec3 V=normalize(cameraPosition-P);
    
    float scale=smoothstep(-.028,.096,base.g-1.093*base.r);
    float metal=(1.-scale)*smoothstep(.006,.418,base.r)*(params.b*.56+.44);
    float pearl=(1.-smoothstep(.327,.353,distance(R,vec3(-.064,2.445,3.601))))*smoothstep(.282,.69,base.b);
    vec2 local=vec2(R.x+R.y*.65,R.z+R.y*.47);
    vec4 striation=texture2D(noiseMap,local*vec2(1.79,.31));
    float rough=clamp(.16+.55*params.g+.14*(striation.a-.52),.153,.678);
    vec3 L=normalize(vec3(.57,.762,.34));
    vec3 graze=normalize(vec3(-.65,.43,-.716));
    vec3 fill=normalize(vec3(-.52,-.27,.589));
    vec3 kicker=normalize(vec3(.23,.246,-1.));
    float key=clamp(.15+.87*dot(n,L),.0,1.);
    float ndv=clamp(dot(n,V),0.,1.);
    float rim=power(1.-ndv,2.77);
    float art=clamp(ao*params.r,.0,1.);
    float occlusion=.033+.967*power(art,1.82);
    // Deep malachite scales, tarnished gold in the grooves, pale polished
    // horn tips. The original albedo drives both the pigment and metal mask.
    vec3 bronze=vec3(.746,.325,.069)*(.076+.832*base.r)*(.58+.42*striation.a);
    bronze*=vec3(1.,.73+base.g*.39,.673+base.b*1.36);
    vec3 jade=vec3(.002,.021,.026)+base*vec3(.17,.76,.615);
    jade+=vec3(.009,.028,.034)*scale;
    vec3 pigment=mix(base,bronze,metal);
    pigment=mix(pigment,jade,scale);
    float tip=smoothstep(4.72,5.99,R.y)*smoothstep(.7,1.51,R.z);
    pigment=mix(pigment,vec3(.94,.643,.311),tip*.65);
    vec3 skyTint=mix(vec3(.095,.169,.27),vec3(.12,.264,.267),n.y*.5+.5);
    vec3 light=skyTint+vec3(1.31,1.104,.743)*key;
    light+=vec3(.096,.631,.616)*max(0.,dot(n,fill));
    light+=vec3(.27,1.351,.982)*power(dot(n,graze),2.);
    vec3 color=pigment*light*(1.-metal*.55)*occlusion;
    vec3 reflection=reflect(-V,n);
    float az=atan(reflection.x,-reflection.z);
    vec2 st=vec2(.5+.222*az,.51+.41*asin(clamp(reflection.y,-1.,1.)));
    vec3 env=textureLod(sky,st,2.69+rough*4.71).rgb;
    vec3 glint=mix(vec3(.157,.446,.314),vec3(.86,.439,.117),metal);
    color+=env*glint*(.037+.354*metal+.387*rim)*art;
    float white=power(dot(normalize(V+L),n),81./(rough+.12));
    float soft=power(dot(normalize(V+L),n),17.);
    float green=power(dot(normalize(V+graze),n),54.);
    float solar=power(dot(normalize(V+kicker),n),43.);
    color+=mix(vec3(.41,.721,.723),vec3(2.64,1.612,.639),metal)*art*(white+.177*soft);
    color+=art*(vec3(.174,1.16,.941)*green+vec3(2.73,1.465,.281)*solar);
    color+=rim*(.083+.557*art)*mix(vec3(.071,.89,.739),vec3(1.19,.568,.111),metal);
    color+=vec3(.789,.285,.059)*power(dot(n,kicker),1.946)*art;
    float vein=.5+.5*cos(28.*path-3.24*tick);
    color+=vec3(.032,.476,.271)*scale*vein*vein*art*(.24+hold)*(.2+rim);
    float wave=exp(-102.*abs(path-(.6-.67*cos(1.28*tick))));
    color+=vec3(1.13,.485,.104)*wave*metal*(.13+.77*rim);
    // Preserve the gilded ridges, cavities and scale micro-normals as the
    // dorsal colour changes. Fire runs along the boundary between scales.
    float heat=smoothstep(.08,.94,form);
    float night=smoothstep(1.04,1.96,form);
    float value=dot(color,vec3(.3,.58,.12));
    float bare=(1.-.8*metal)*(1.-tip*.89);
    float fireline=power(1.-abs(2.*striation.a-1.),8.)*power(1.-params.g,.74);
    vec3 oxblood=vec3(1.27,.084,.029)*value+vec3(.037,.002,.006)*occlusion;
    oxblood+=vec3(2.21,.184,.019)*bare*(rim*.331+fireline)*(.2+.81*vein*vein+.52*hold);
    vec3 midnight=vec3(.086,.141,.418)*value+vec3(.022,.009,.053)*art;
    midnight+=vec3(.157,.303,1.31)*rim*art*(.76+.36*vein)+vec3(.278,.412,.878)*white;
    float ember=power(.5+.5*sin(43.*path+striation.r*2.-3.6*tick),5.);
    midnight+=vec3(2.46,1.171,.258)*fireline*(.24+ember)*(.31+art);
    color=mix(color,mix(oxblood,midnight,night),heat*clamp(bare*.87+scale*.47,.0,1.));
    color+=metal*heat*vec3(1.44,.433,.038)*(.041+fireline*.477+rim*.29+hold*.115)*art;
    // Broken tines disintegrate from their ends down to their roots.
    if(path<.145&&R.y>4.99&&R.z>.757){
       float axis=dot(R.xz-vec2(.438,2.93),vec2(.872744,-.488177));
       float collapse=axis<0.?fractured.x:fractured.y;
       if(collapse>.0&&abs(axis)>.236){
         float cut=6.18-1.151*collapse-R.y+.122*(striation.a-.472);
         if(cut<0.)discard;
         color+=vec3(3.576,.692,.035)*exp(-41.*cut)*(1.-collapse);
       }
    }
    // Place an iris in each original eye socket, with a contracting pupil,
    // limbal ring and two pin highlights. Lids retain their original surface.
    if(path<.13&&R.y>4.06&&R.y<4.54&&R.z>2.555){
       float side=sign(R.x-.421);
       vec3 axis=side<0.?vec3(.206,4.304,2.991):vec3(.598,4.313,2.764);
       vec3 delta=R-axis;
       vec2 eye=vec2(dot(delta,side<0.?normalize(vec3(.967,0.,.172)):normalize(vec3(.376,0.,-.926))),delta.y-side*delta.x*.228);
       eye*=vec2(9.47,13.62);
       float e=length(eye);
       float iris=(1.-smoothstep(.807,1.,e))*(1.-smoothstep(.077,.137,length(delta)));
       float open=1.-smoothstep(.731,.997,abs(eye.y)+blink*.932);
       vec2 gaze=eye-look-vec2(.065*sin(tick*2.23),.019*cos(tick*3.54));
       float wheel=atan(gaze.y,gaze.x);
       float filaments=.47+.33*cos(26.*wheel+8.5*e)+.19*cos(39.*wheel-7.*e);
       float slit=length(gaze*vec2(3.119+hold*1.78,1.418));
       float flash=1.-smoothstep(.047,.211,length(eye-vec2(-.211,.26)));
       vec3 amber=vec3(3.406,.541,.027)*(.858+.37*filaments)+vec3(1.74,.7,.112)*exp(-10.*abs(e-.514));
       amber=mix(amber,amber*vec3(.586,3.39,10.71),night)*(.827+.86*hold)*(1.-smoothstep(.3,1.3,dying));
       amber=mix(vec3(.008,.002,.002),amber,smoothstep(.738,1.126,slit));
       vec3 lid=color*.479+vec3(.014,.004,.002);
       color=mix(color,mix(lid,amber+vec3(4.51,3.716,1.681)*flash,open),iris);
       color+=vec3(1.17,.269,.011)*exp(-11.12*length(delta))*(.622+hold)*(1.-iris)*(1.-blink);
    }
    color=mix(color,mix(vec3(.16,.762,1.03),vec3(1.28,.078,3.19),hold)*(.46+rim*1.93+key*.37)+vec3(2.4,1.52,1.06)*soft,pearl);
    color+=mix(vec3(1.33,.427,2.27),vec3(1.862,.286,.044),heat)*hold*exp(-4.83*distance(R,vec3(-.064,2.445,3.601)));
    color=mix(color,mix(vec3(3.88,.56,.04),vec3(3.661,1.592,.246),night)*(.38+rim*1.3+soft*.6),pearl*heat);
    float band=exp(-11.*abs(path-shock));
    float border=exp(-72.*abs(path-shock+.03));
    color+=vec3(.041,.238,.211)*recoil*exp(-8.17*path);
    color+=vec3(.083,.753,.564)*band*(.32+.74*rim)*(.22+.82*art);
    color+=vec3(1.12,.708,.274)*border*(.23+.63*rim);
    color+=vec3(.373,.098,.012)*rage*metal*pow(rim,.69);
    float wound=exp(-31.*abs(path-1.136*ragePulse.x))*smoothstep(8.,49.,ragePulse.y);
    vec3 pulseColor=mix(vec3(.154,1.918,1.334),mix(vec3(2.943,.315,.069),vec3(2.398,1.612,.476),night),heat);
    color+=pulseColor*wound*(.11+.673*rim+fireline*.341)*art;
    if(fading>.0){
       float grain=texture2D(noiseMap,local*.43).a;
       float front=path*.762+.232*grain-1.009*fading;
       if(front<0.)discard;
       color+=vec3(2.49,1.08,.13)*exp(-22.*front);
    }
    color=mix(color,mix(vec3(.043,.136,.114),vec3(.091,.042,.085),heat),smoothstep(139.,393.,length(cameraPosition-P))*.76);
    gl_FragColor=vec4(color,1.);
  }`
export function long(parent,noise,sky){
 const g=new T.BufferGeometry()
 skinData(8,body,rig,(packed,bindings)=>{
   const temp=sculpture(packed),weights=unpack(bindings),count=temp.attributes.position.count
   const bind=new Uint16Array(count)
   for(let j=0;j<count;j++)bind[j]=(weights[j]<<8)|weights[j+count]
   g.setIndex(temp.index)
   for(const [name,attr] of Object.entries(temp.attributes))g.setAttribute(name,attr)
   g.setAttribute('bindAt',new T.BufferAttribute(bind,1,true))
   bindFace(g)
   g.setAttribute('visibility',new T.BufferAttribute(weights.slice(2*count),1,true))
 })
 const spine=serpentSpine(),{turns,offset,pos}=spine
 const face=articulations(),jaw=oralCavity(parent)
 const u={...face.u,turns:{value:turns},offset:{value:offset},tick:{value:0},hold:{value:0},recoil:{value:0},shock:{value:-2},fading:{value:0},rage:{value:0},form:{value:0},dying:{value:0},
   skin:{value:art(8,skin,{flip:false,color:true})},normalTex:{value:art(8,bump,{flip:false})},orm:{value:art(8,orm,{flip:false})},
   sky:{value:sky},noiseMap:{value:noise}}
 const mesh=node(parent,g,new T.ShaderMaterial({uniforms:u,vertexShader:vertices,fragmentShader:surface}),'衔日龙 · 玉鳞金鬃')
 mesh.frustumCulled=false
 const glow=V(),eye=V(),head=V(),mark=V(),dir=V(),grip=V(),talon=V(),claw=V()
 function transformed(out,vec,s){
    const i=Math.floor(s),f=s-i
    out.copy(vec).applyQuaternion(turns[i]).add(offset[i])
    if(f>0)out.lerp(dir.copy(vec).applyQuaternion(turns[i+1]).add(offset[i+1]),f)
    return out.multiplyScalar(mesh.scale.x).add(mesh.position)
 }
 function pose(t,r,x,y,d,hold,hit,menu,run,card){
   mesh.visible=!!g.index
   const event=r.mission.echo
   u.shock.value=event?.kind===8?(event.age-.497)*1.957:-2
   u.fading.value=run
   const duel=menu?null:r.dragon
   const death=duel?.dead||0,form=duel?.form||0
   u.rage.value=clamp(.56*form+hold*.4)
   u.form.value=form;u.dying.value=death
   const clock=duel?.t??t
   u.tick.value=clock;u.hold.value=hold;u.recoil.value=hit
   const b=duel?.body||card||{yaw:.399*sin(t*.757)+.176,pitch:-.17+.148*cos(t*.727),
      roll:.327*cos(t*.666),jaw:.226+.156*cos(t*1.53),grip:.298+.257*cos(t*1.34),cast:0,
      red:0,night:0,change:0,slash:.162*sin(t),swing:.088*cos(t)}
   const factor=duel?dragonSpan:card?card.factor:15.18*(1-.18*smooth(clamp((.889-innerWidth/innerHeight)*2.33)))
   face.update(clock,b,duel)
   jaw(clock,b,duel,factor)
   spine.pose(clock,duel,b,hit,factor)
   mesh.position.set(x,y,-d);mesh.scale.setScalar(factor)
   if(duel){
      transformed(mark,crownAt,0)
      mesh.position.x+=x-mark.x;mesh.position.y+=y-mark.y;mesh.position.z+=-d-mark.z
   }
   grip.copy(gripAt).applyMatrix4(face.u.grasp.value)
   transformed(glow,grip,12.37714)
   talon.copy(clawAt).applyMatrix4(face.u.front.value)
   transformed(claw,talon,15.46899)
   transformed(eye,eyeAt,0)
   transformed(head,socket,0)
   return glow
 }
 return {pose,eye,head,turns,offset,mesh,transformed,pos,claw}
}
