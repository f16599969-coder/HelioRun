import veilURL from '../assets/veilfield.jpg'
import {nocturne} from './night-sky.js'
import {riftField} from './rift.js'
import {projectionGLSL} from './orbital-sky.js'
import * as T from 'three'
import {art,available} from './material-bank.js'
import sylvan from '../assets/sylvan.png'
import meridian from '../assets/meridian.png'
import umbra from '../assets/umbra.png'
import {panoramas} from './panoramas.js'
import {stormFlash} from './storm.js'
import stormURL from '../assets/storm.png'
import calderaURL from '../assets/caldera.png'
import skyUrl from '../assets/eclipse.png'
import pearlURL from '../assets/pearl.png'
import titanURL from '../assets/titan.png'
import borealis from '../assets/borealis.png'
import mirage from '../assets/mirage.png'
import singularity from '../assets/singularity.png'
import vesper from '../assets/vesper.png'
import pelagos from '../assets/pelagos.png'
import empyrean from '../assets/empyrean.png'
import snowURL from '../assets/firn.jpg'
import zenithURL from '../assets/zenith.png'
export async function makeSky(scene,cloud){
 const skies=await panoramas([skyUrl,pearlURL,stormURL,calderaURL,titanURL,zenithURL,borealis,mirage,singularity,vesper,pelagos,empyrean,sylvan,meridian,umbra,veilURL])
 skies[15].wrapT=T.MirroredRepeatWrapping
 const sky=skies[0]
 const dome=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{eclipseStep:{value:0},bolt:{value:0},realm:{value:0},sky:{value:sky},time:{value:0},heat:{value:0},cloud:{value:cloud},end:{value:0}},
   vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    vec4 p=projectionMatrix*viewMatrix*vec4(cameraPosition+position*16.,1.);
    gl_Position=p.xyww;
   }`,
   fragmentShader:`
   varying vec3 ray;
   uniform sampler2D sky,cloud;
   uniform float time,heat,end,realm,bolt;
   // Reconstruct details at panorama resolution. Fade this extra contrast out
   // on minified samples (notably the reflected view) to avoid specular crawl.
   ${projectionGLSL}
   vec3 panorama(vec2 p){
     vec3 col=texture2D(sky,p).rgb;
     vec2 wh=vec2(textureSize(sky,0));
     vec2 footprint=fwidth(p)*wh;
     float gain=.54*(1.-smoothstep(.54,1.44,max(footprint.x,footprint.y)));
     if(gain>.001){
       vec2 d=1.18/wh;
       vec3 n=textureLod(sky,p+vec2(d.x,0.),0.).rgb+textureLod(sky,p-vec2(d.x,0.),0.).rgb
             +textureLod(sky,p+vec2(0.,d.y),0.).rgb+textureLod(sky,p-vec2(0.,d.y),0.).rgb;
       vec3 diff=col-n*.25;
       col+=gain*clamp(diff,-.31*col,.22*col+.018);
     }
     return col;
   }
   float starlight(vec2 p,float seed){
     vec2 k=floor(p);
     vec3 h=fract(vec3(k.xyx)*vec3(.1031,.1030,.0973)+seed);
     h+=dot(h,h.yzx+33.33);
     h=fract((h.xxy+h.yzz)*h.zyx);
     vec2 v=fract(p)-(.165+.67*h.xy);
     vec2 d=fwidth(p);
     float w=max(.0014,.28*dot(d,d));
     return smoothstep(.78,.999,h.z)*(.0014/w)*exp(-dot(v,v)/w)*(.8+.2*sin(time*1.38+7.*h.x));
   }
   ${nocturne}
   void main(){
    vec3 rd=normalize(ray);
    vec2 uv=vec2(atan(rd.x,-rd.z),asin(rd.y));
    if(realm>14.5){gl_FragColor=vec4(emberNight(rd,uv),1.);return;}
    if(realm>11.5){
        bool forest=realm<12.5,deep=realm>13.5;
        vec2 q=vec2(.5,forest?.423:deep?.49:.478)+uv*vec2(forest?.516:.566,forest?1.49:.98);
        if(forest||deep)q=projectedOrb(q,rd,forest);
        float n=texture2D(cloud,vec2(q.x*1.18+.012*time,q.y*.531-.006*time)).r;
        vec3 col=panorama(clamp(q,vec2(-1.,.003),vec2(2.,.997)));
        if(forest){
          col=mix(col,vec3(.007,.024,.064)*(.72+.52*n),smoothstep(.948,1.0,q.y));
          col+=vec3(.086,.216,.234)*exp(-22.*abs(uv.y-.014))*(.46+.48*n);
        }
        col*=forest?1.04:deep?.87:.965;
        col+=starlight(uv*95.,5.76)*(forest?vec3(.39,.95,.73):vec3(1.2,1.1,1.53));
        if(deep){
          vec2 e=(q-vec2(.589,.75))*vec2(1.7777,1.);
          float a=atan(e.y,e.x),r=length(e);
          col+=vec3(1.43,.74,.287)*exp(-44.*abs(r-.148))*(.35+.47*n+.18*sin(a*19.+time*1.8));
        }
        gl_FragColor=vec4(col,1.);
        return;
    }
    if(realm>8.5){
       bool moon=realm<9.5,sea=realm>9.5&&realm<10.5;
       vec2 q=moon?vec2(.517,.058)+uv*vec2(.581,1.72):
                sea?vec2(.498,.389)+uv*vec2(.483,1.051):
                    vec2(.636,.162)+uv*vec2(.492,1.386);
       float a=texture2D(cloud,q*.671+.009*time).r;
       if(sea){
         vec2 n=texture2D(cloud,q*vec2(3.5,2.71)-vec2(.024,.019)*time).gb;
         q+=.006*(n-.5)*(.3+.7*smoothstep(.02,.73,uv.y));
       }
       vec3 col=panorama(clamp(q,vec2(-1.,.005),vec2(2.,.998)));
       if(moon){
         vec2 gal=uv+vec2(-.00121*time,0.);
         col+=vec3(.973,.769,1.74)*(.712*starlight(gal*142.,2.1)+.41*starlight(gal*87.,9.))*
            smoothstep(.03,.39,uv.y)*smoothstep(.529,.63,length(vec2(3.,1.)*(q-vec2(.361,.5))));
         col+=vec3(.138,.031,.142)*a*exp(-12.*abs(uv.y));
         col=mix(col,vec3(.041,.009,.091),smoothstep(.935,1.26,q.y));
         col=mix(vec3(.284,.101,.297),col,smoothstep(-.044,.011,uv.y));
       }else if(sea){
         float angle=atan(uv.x,max(.024,.396-uv.y));
         float rays=texture2D(cloud,vec2(angle*.87+.021*time,time*.032)).a;
         col*=vec3(.71,.931,1.08)*(.83+.35*a);
         col+=vec3(.023,.226,.229)*smoothstep(.39,.85,rays)*smoothstep(-.36,.21,uv.y);
         col=mix(vec3(.002,.015,.061),col,smoothstep(-.55,-.149,uv.y));
         col=mix(col,vec3(.033,.271,.354),smoothstep(.94,1.17,q.y));
       }else{
         col*=vec3(.694,.713,.818);
         // Warm rim light from the western side, with a cooler pocket of
         // atmosphere behind the phoenix's silhouette.
         float edge=length(vec2(uv.x+.276,uv.y-.144));
         col+=vec3(1.,.584,.217)*.56*exp(-9.*edge);
         col*=.74+.26*exp(-6.*edge);
         col+=vec3(.041,.037,.092)*smoothstep(.08,.46,edge);
         col=mix(col,vec3(.15,.41,.957),smoothstep(.912,1.13,q.y));
         vec3 low=mix(vec3(.405,.29,.361),vec3(.891,.612,.357),a);
         col=mix(low,col,smoothstep(-.145,-.061,uv.y));
       }
       gl_FragColor=vec4(col,1.);return;
    }
    if(realm>5.5){
      bool polar=realm<6.5;
      bool dune=realm>6.5&&realm<7.5;
      vec2 st=vec2(.5,polar?.023:dune?.051:.059)+uv*(polar?vec2(.548,1.705):dune?vec2(.531,1.646):vec2(.51,1.554));
      float haze=texture2D(cloud,uv*vec2(.74,1.53)+vec2(.005,.008)*time).r;
      vec2 q=st;
      if(polar){
         q.x+=.014*sin(19.*q.y+.39*time+1.63*haze)*smoothstep(.21,.69,st.y)*smoothstep(.245,.36,q.x);
         q.y+=.012*cos(31.*q.x+.32*time)*smoothstep(.12,.48,st.y);
      }
      if(dune)q.x+=.016*sin(.22*time)*smoothstep(.163,.72,q.y)*smoothstep(.282,.44,q.x)*(1.-smoothstep(.61,.741,q.x));
      if(!polar&&!dune){
        // No horizon in the final realm. The accretion disc sits above a
        // second, darker field of dust filaments and distant stars.
        q=vec2(.442,.224)+uv*vec2(.502,1.51);
        st=q;
      }
      vec2 BH=(q-vec2(.5,.607))*vec2(3.,1.);
      if(!polar&&!dune){
        float a=atan(BH.y,BH.x),r=length(BH);
        float wave=sin(21.*r-3.*time+6.*a+3.*haze);
        q+=vec2(.0009,.0027)*wave*exp(-2.8*abs(r-.25));
      }
      vec3 col=panorama(clamp(q,vec2(-.5,.001),vec2(1.5,.999)));
      if(polar){
        float curtain=cos(99.*q.x+.59*time+13.*q.y)+cos(409.*q.x+time-19.*q.y);
        col*=1.+vec3(-.032,.18,.16)*(.73+.48*sin(time*.51+haze*4.)+.31*curtain)*smoothstep(.22,.68,st.y);
        col+=vec3(.16,.51,.84)*starlight(118.*uv,7.87)*smoothstep(.14,.35,uv.y);
        col=mix(col,vec3(.28,.51,.81),1.-smoothstep(-.024,.025,uv.y));
      }else if(dune){
        col*=vec3(.93,.94,.972);
        col+=vec3(.326,.17,.075)*haze*exp(-11.*abs(uv.y));
        col=mix(col,vec3(1.08,.62,.226),1.-smoothstep(-.022,.037,uv.y));
      }else{
        float r=length(BH),spin=atan(BH.y,BH.x);
        float spiral=.68+.32*sin(52.*spin+118.*r-5.2*time+13.*haze);
        col*=.59+.272*spiral*smoothstep(.172,.25,r);
        col+=vec3(.023,.068,.081)*haze*smoothstep(.21,.94,r);
        float stars=starlight(87.*uv,1.56)+.726*starlight(163.*uv,4.8);
        vec2 billow=uv*vec2(.84,1.42)+vec2(.003,-.005)*time;
        float a=texture2D(cloud,billow*.45).r;
        float b=texture2D(cloud,billow+vec2(.18*a,.07*haze)).a;
        float c=texture2D(cloud,billow*vec2(1.84,3.1)+.22*b).r;
        vec2 low=vec2(.139+uv.x*.167+.063*haze,.267-.849*uv.y+.112*(a-.5));
        vec3 nebula=texture2D(sky,vec2(.147+.134*sin(7.*low.x),.524+.346*sin(low.y*3.65-2.21))).rgb;
        float ribbon=pow(clamp(a*.97+.38*b+.31*c,0.,1.),5.);
        vec3 below=vec3(.0009,.003,.011)+nebula*vec3(.139,.273,.438);
        below+=vec3(.004,.105,.107)*ribbon*(.359+1.16*c);
        below+=vec3(.401,.119,.028)*pow(max(0.,c+.45*b),8.)*smoothstep(.328,.712,b)*ribbon;
        col=mix(below,col,smoothstep(-.096,.067,q.y-.168+.111*(a-.5)));
        col+=vec3(.85,1.226,1.28)*stars*smoothstep(.166,.271,r);
        col+=vec3(.418,.243,.103)*starlight(246.*uv,1.771)*ribbon;
      }
      col=mix(col,dune?vec3(.021,.316,.42):vec3(.001,.008,.022),smoothstep(.956,1.34,st.y));
      gl_FragColor=vec4(col,1.);return;
    }
    if(realm>4.5){
      vec2 st=vec2(.5,.046)+uv*vec2(.536,1.598);
      vec3 col=panorama(st)*vec3(.97,.94,1.01);
      float nebula=texture2D(cloud,st*vec2(2.1,1.5)+vec2(.003,-.007)*time).r;
      col=mix(col,vec3(.014,.005,.046),smoothstep(.955,1.185,st.y));
      vec2 p=uv*vec2(1.,1.01);
      float stars=starlight(73.*p,2.32)+.52*starlight(133.*p,5.41);
      col+=vec3(.85,.73,1.62)*stars*smoothstep(.024,.26,uv.y)*(1.-smoothstep(.085,.3,col.g));
      col+=vec3(.051,.008,.088)*nebula*smoothstep(.06,.29,abs(p.x));
      col=mix(col,vec3(.173,.069,.198),1.-smoothstep(-.019,.041,uv.y));
      gl_FragColor=vec4(col,1.);return;
    }
    if(realm>1.5&&realm<3.5){
      bool city=realm<2.5;
      vec2 st=city?vec2(.506,.022)+uv*vec2(.593,1.78):vec2(.5,.093)+uv*vec2(.531,1.594);
      float n=texture2D(cloud,st*vec2(1.8,.86)+vec2(time*.009,-time*.009)).r;
      vec3 skyTex=panorama(clamp(st,vec2(-.5,.001),vec2(1.5,.998)));
      vec3 zenith=city?vec3(.005,.014,.062):vec3(.071,.009,.016);
      vec3 fog=city?vec3(.042,.23,.64):vec3(.73,.137,.018);
      vec3 col=skyTex*(city?vec3(.82,.87,.96):vec3(.96,.89,.84));
      if(city){
        float light=exp(-11.*abs(st.x-.723))+.28;
        col+=vec3(.25,.46,1.2)*bolt*light*(n+col.b);
      }else{
        vec2 v=(st-vec2(.5,.215))*vec2(3.,1.);
        float pulse=.66+.34*sin(time*1.84);
        col+=vec3(1.,.48,.065)*exp(-6.7*length(v))*(.12+.31*n*pulse);
        col+=vec3(.55,.065,.004)*pow(max(.0,col.r),2.)*n*.53;
      }
      col=mix(col,zenith,smoothstep(.955,1.26,st.y));
      col=mix(col,fog,1.-smoothstep(-.041,.01,uv.y));
      gl_FragColor=vec4(col,1.);return;
    }
    if(realm>.5){
      bool east=realm<1.5;
      vec2 st=east?vec2(.5,.015)+uv*vec2(.57,1.68):vec2(.487,.006)+uv*vec2(.52,1.64);
      float n=texture2D(cloud,st*vec2(1.6,1.)+vec2(time*.009,.0)).r;
      st.y+=.003*(n-.5);
      vec3 col=panorama(st);
      if(east) {
        col*=vec3(.955,.876,1.04);
        col=mix(col,vec3(.089,.007,.104),smoothstep(.95,1.24,st.y));
        col+=vec3(.22,.078,.062)*exp(-3.5*abs(st.y-.19))*n;
        col=mix(col,vec3(1.1,.37,.315),1.-smoothstep(-.075,.085,st.y));
      }else{
        col*=vec3(.83,1.,1.06);
        col+=vec3(.013,.21,.25)*pow(max(0.,col.g),1.6)*n;
        col=mix(col,vec3(.003,.008,.043),smoothstep(.95,1.26,st.y));
        col=mix(col,vec3(.07,.31,.43),1.-smoothstep(-.006,.08,st.y));
        vec2 q=(st-vec2(.372,.505))*vec2(3.,1.);
        col+=vec3(1.,.83,.52)*exp(-49.*length(q))*1.8;
      }
      gl_FragColor=vec4(col,1.);return;
    }
    float ember=max(heat,0.);
    float night=smoothstep(.0,.39,-heat);
    vec2 st=vec2(.499,.0)+uv*vec2(.51,1.49)*(1.-.228*ember);
    vec3 col=panorama(clamp(st,vec2(-1.,.001),vec2(2.,.996)));
    col=mix(col,vec3(.002,.009,.022),smoothstep(.95,1.21,st.y));
    vec2 p=(st-vec2(.499,.362))*vec2(3.,1.);
    float r=length(p),a=atan(p.y,p.x);
    float pulse=sin(a*35.+time*1.7)+sin(a*63.-time*1.35)+sin(a*9.+time*1.7);
    col+=vec3(1.,.415,.09)*smoothstep(.238,.248,r)*exp(-30.*abs(r-.246))*(.53+.12*pulse+heat);
    if(night>.001){
      // Aurora curtains drift independently of the far star field.
      vec3 nightColor=vec3(.29*col.r+.065*col.g,.67*col.g+.1*col.r,.65*col.b+.72*col.r);
      float x=p.x+.24*uv.y;
      float u=x+.08*sin(x*8.+.29*time)+.042*sin(x*14.-time*.21);
      float h0=.14*sin(u*3.7+time*.17)+.077*cos(u*8.3-time*.22)+.01;
      float h=p.y-h0;
      float thread=texture2D(cloud,vec2(u*1.17-time*.023,h*.084)).r;
      float streak=texture2D(cloud,vec2(u*6.1+time*.022,h*.18)).r;
      float beam=pow(thread*.77+streak*.42,2.4);
      float spread=smoothstep(-.06,.016,h)*exp(-max(h,0.)*6.);
      vec3 aurora=mix(vec3(.01,1.,.61),vec3(.09,.19,.85),smoothstep(0.,.15,h));
      nightColor+=aurora*beam*spread*smoothstep(.24,.39,r)*1.72;
      col=mix(col,nightColor,night);
    }
    if(ember>0.){
      col+=vec3(1.,.42,.12)*ember*smoothstep(.231,.25,r)*exp(-9.*abs(r-.24))*(.38+.088*pulse);
      float wave=abs(r-.244+end*.26);
      col+=vec3(1.,.79,.37)*(exp(-34.*wave)*end*7.+end*end*1.15)*exp(-r*r*3.);
      col+=vec3(1.,.53,.216)*end*4.5*(1.-smoothstep(.22+.15*end,.43+.15*end,r))*end;
    }
    col+=vec3(1.,.63,.24)*pow(max(0.,col.g),5.)*.66;
    col=mix(col,vec3(1.23,.63,.29),1.-smoothstep(-.035,.01,st.y));
    gl_FragColor=vec4(col,1.);
   }`
 }))
 dome.renderOrder=-10000;dome.frustumCulled=false
 scene.add(dome)
 // Small prefiltered sky for metal, glass and ceramic reflections on the aircraft.
 const makeReflection=sky=>{
 const cnv=document.createElement('canvas');cnv.width=1024;cnv.height=512
 const ctx=cnv.getContext('2d')
 ctx.fillStyle='#244864';ctx.fillRect(0,0,1024,512)
 for(let i=-1;i<3;i++){
   ctx.save();ctx.translate(41+i*430,0)
   if(i%2){ctx.translate(430,0);ctx.scale(-1,1)}
   ctx.drawImage(sky.image,0,56,430,200)
   ctx.translate(0,510);ctx.scale(1,-1)
   ctx.globalAlpha=.52;ctx.drawImage(sky.image,0,56,430,200)
   ctx.restore()
 }
 const env=new T.CanvasTexture(cnv);env.colorSpace=T.SRGBColorSpace;env.mapping=T.EquirectangularReflectionMapping
 return env
 }
 const maps=[makeReflection(skies[0])],versions=[skies[0].version]
 function reflection(w){
   const sky=skies[w]
   if(!available(sky.userData))return maps[0]
   if(versions[w]!==sky.version){
     const prior=maps[w]
     maps[w]=makeReflection(sky)
     versions[w]=sky.version
     prior?.dispose()
   }
   return maps[w]
 }
 scene.environment=maps[0];scene.environmentIntensity=1.12
 const hemi=new T.HemisphereLight(0xdceeff,0x6ea2d3,1.51)
 scene.add(hemi)
 const lamps=[]
 for(let [c,x,y,z,intensity] of [[0xffc58a,-3,3,-7,3.42],[0xe0f9ff,6,6,2,1.34],[0xff8f52,-6,1,3,.6]]){
   const lamp=new T.DirectionalLight(c,intensity);lamp.position.set(x,y,z);scene.add(lamp);lamps.push(lamp)
 }
 const flare=new T.PointLight(0x54fff1,0,16,2)
 const glow=new T.PointLight(0x54fff1,0,18,2)
 scene.add(flare,glow)
 let old=-1
 const update=(t,h,outro,r,craft)=>{
   const world=r.world
   if(old!==world||available(skies[world].userData)&&versions[world]!==skies[world].version){
     scene.environment=reflection(world)
     scene.environmentIntensity=[1.04,.85,1.32,1.02,1.14,1.18,1.04,.87,1.37,1.47,1.02,.97,1.22,1.24,1.32,1.51][world]
     const colors=[[0xffc58a,0xe0f9ff,0xff8f52,0xdceeff,0x6ea2d3],[0xffb68d,0xffe0fc,0xff6798,0xe4c2f6,0x8a66ad],[0x48bcff,0xcbdfff,0xff4094,0xa7c8ff,0x5836ad],[0xff932b,0xffe6cf,0xff3507,0xffd5ac,0xbf2c14],[0x7fffff,0x94cbff,0xe874ff,0x9db7ee,0x206d83],[0xffc260,0xc6eaff,0xb389ff,0xbdb9fb,0x5f378f],[0xf2c799,0xbcf7ff,0x78ffd5,0xadf1ff,0x2885bf],[0xffce8e,0xfff2db,0x82e5ff,0xa9daff,0xe8a962],[0xffc452,0xffeee3,0x3effbd,0xbce6d9,0x196254],[0xff9f96,0xffdeff,0xbb6cff,0xc4c1ff,0x8b477f],[0x9cfff6,0xbcfbff,0x4a8fff,0x5cefff,0x164b8b],[0xffd094,0xe4f0ff,0xff9b6b,0xffeed8,0x927f9d],[0x89ffef,0xd7f6ff,0xffc57a,0x72e6ef,0x167779],[0xffb454,0xbfd5ff,0xff7233,0xb3c8ff,0xbb4230],[0xffb554,0xffefe1,0x45acff,0xc5e6ff,0x4a507d],[0xffcd99,0xcffbff,0xff6eb3,0x9db2ff,0x42278e]][world]
     lamps.forEach((l,i)=>l.color.setHex(colors[i]))
     hemi.color.setHex(colors[3]);hemi.groundColor.setHex(colors[4])
     scene.fog.color.setHex([0xe7b396,0xffb5bf,0x25489e,0xbc4522,0x175179,0x3d225e,0x6dadd9,0xffbd79,0x093d36,0xa261af,0x05658c,0xfabf94,0x389b94,0x6e4f60,0x172c59,0x261a56][world])
     scene.fog.density=world===12?.00394:world===13?.000898:world===14?.00172:world===15?.001581:world===10?.0057:world===11?.00266:world===8?.00156:world>=5?.00255:.0038
     // Separate key direction from the fill so curved hull edges catch a
     // narrow rim while the shadow side retains the colour of the water.
     const key=[[-3,3.2,-8],[2,4,-7],[-4,4,-6],[1,2.6,-7],[-4,5,-8],[-4.4,3.25,-8],[-6,4,-7],[6,5,-7],[1,3,-8],[5.3,2.9,-8],[-1,9,-4],[-3.21,3.92,-7],[4,6,-7],[-8,1,-6],[2,4,-7],[-4,3,-6]][world]
     lamps[0].position.set(...key)
     lamps[1].position.set(5,7,3)
     lamps[2].position.set(world===5?7:-7,1.1,2)
     old=world
     dome.material.uniforms.sky.value=skies[world]
     dome.material.uniforms.realm.value=world
   }
   const c=craft.position
   const shade=.66+.34*Math.sin(r.s*.024+Math.sin(r.s*.051)*1.9)
   lamps[0].intensity=2.72+shade*1.32+.42*h
   lamps[1].intensity=.76+shade*.51
   hemi.intensity=1.01+shade*.32
   const bolt=world===2?stormFlash(t):0
   dome.material.uniforms.bolt.value=bolt
   if(world===2){
     hemi.intensity=.98+bolt*2.24
     lamps[0].intensity=2.4+bolt*4.92
     lamps[1].intensity=.75+bolt*1.08
   }
   lamps[2].intensity=world===3?1.84+.76*Math.sin(r.s*.027):world===2?1.2+shade:.96
   dome.material.uniforms.eclipseStep.value=r.phase||0
   if(world===5||world===8||world===9||world===15){
     const pulse=.5+.5*Math.sin(t*1.54)
     hemi.intensity=1.17
     lamps[0].intensity=3.62+.45*pulse
     lamps[1].intensity=1.74+.32*shade
     lamps[2].intensity=2.1+.56*pulse
   }
   flare.position.set(c.x,c.y-1.48,c.z+1.8);flare.intensity=(1+r.boost*3.5+r.max*5)*Math.exp(-c.y*.27)
   glow.position.set(c.x+1,c.y+2.6,c.z-1.6)
   const ion=[0x18f7ff,0x43cfff,0xff5221,0x28fcb8,0x239fff,0xff8e17,0xffc346,0xd484ff,0x42ffed,0x57baff,0xffa735][r.ship||0]
   flare.color.setHex(ion)
   glow.color.setHex(r.impact>0?0xff3718:r.warp>0?0xbb8aff:world===1?0xffbb36:ion)
   glow.intensity=(r.impact*35+r.warp*41+r.flash*32+r.gun*37)+r.max*5+Math.min(1,r.nova||0)*6
   dome.material.uniforms.time.value=t
   dome.material.uniforms.heat.value=h
   dome.material.uniforms.end.value=outro
 }
 return {update,skies,reflection}
}

export function water(scene,noise,hdr){
 const target=new T.WebGLRenderTarget(896,512,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true})
 const other=new T.PerspectiveCamera(),focus=new T.Vector3(),up=new T.Vector3(),mat=new T.Matrix4()
 const snow=art(6,snowURL,{repeat:true})
 scene.userData.whaleWake=new T.Vector4(0,0,0,0)
 const uni={whaleWake:{value:scene.userData.whaleWake},firn:{value:snow},mirror:{value:target.texture},tex:{value:noise},tick:{value:0},refView:{value:mat},jet:{value:new T.Vector3()},force:{value:0},realm:{value:0},velocity:{value:new T.Vector2()},over:{value:0},axis:{value:new T.Vector2(1,0)}}
 const pane=new T.Mesh(new T.PlaneGeometry(3900,3900).rotateX(-Math.PI/2),new T.ShaderMaterial({
   uniforms:uni,side:T.FrontSide,
   vertexShader:`
   varying vec3 P;
   varying vec4 reflection;
   uniform mat4 refView;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    P=world.xyz;
    reflection=refView*world;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
   fragmentShader:`
   uniform sampler2D mirror,tex,firn;
   uniform vec4 whaleWake;
   uniform float tick,force,realm,over;uniform vec2 velocity,axis;
   uniform vec3 jet;
   varying vec3 P;
   varying vec4 reflection;
   void main(){
     vec3 view=cameraPosition-P;
     float dist=length(view);
     vec3 V=view/dist;
     vec2 pos=P.xz;
     vec2 t=vec2(tick*.0081,tick*.021);
     // Preserve the long ripples at oblique angles. Fine waves lose their
     // contrast first, instead of breaking a reflected silhouette into noise.
     float nearField=1.-smoothstep(10.,66.,dist);
     float horizon=1.-smoothstep(32.,172.,dist);
     float fine=nearField*(1.-smoothstep(.06,.42,length(fwidth(pos))));
     vec4 big=texture2D(tex,pos*vec2(.008,.025)+t*.42);
     vec4 swell=texture2D(tex,pos*vec2(.028,.068)-t*.54);
     vec4 waves=texture2D(tex,pos*vec2(.099,.157)+t.yx);
     vec4 tiny=texture2D(tex,pos*.44-t*1.2);
     vec2 W=(big.gb-.5)*.55+(swell.gb-.5)*(.22+.24*horizon)
           +(waves.gb-.5)*(.09+.21*nearField)+(tiny.gb-.5)*.15*fine;
     vec2 current=vec2(cos(dot(pos,vec2(.26,.76))-tick*2.23+.8*big.r),
                       cos(dot(pos,vec2(-.63,1.24))+tick*1.63+1.8*swell.r));
     W+=vec2(.018,.026)*(current.x*vec2(.38,1.)+current.y*vec2(-.44,.78))*horizon;
     vec2 delta=pos-jet.xz;
     float z=delta.y;
     float dx=delta.x+velocity.x*max(z,0.);
     float x=abs(dx);
     float ground=exp(-jet.y*.32);
     float wet=(1.-smoothstep(.64,4.1,jet.y-velocity.y*max(z,0.)))*smoothstep(-1.62,.72,z);
     float edge=1.15+.52*max(z+.8,0.)+.38*W.x;
     float offset=x-edge;
     float wake=wet*(1.-smoothstep(.0,1.26+z*.085,abs(offset)))*(.7+force*.3);
     float crest=sin(offset*8.+big.r*5.)*exp(-abs(offset)*1.44);
     W+=vec2(sign(dx)*.79,-.54)*wet*crest;
     W+=(tiny.gb-.5)*wake*1.14;
     W+=vec2(sign(delta.x),-.7)*wake*.68*big.r;
     if(realm>5.5)W*=.263;
     vec3 N=normalize(vec3(W.x*.14,1.,W.y*.21));
     vec2 uv=reflection.xy/reflection.w*.5+.5;
     float strength=clamp(.83-V.y*.35,.27,.8)*clamp(84./dist,.18,1.);
     uv+=W*vec2(.046,.103)*strength;
     // Slightly less distortion down the middle keeps highlighted weak points legible.
     uv.y-=W.y*.014*strength*(1.-nearField);
     vec3 ref=texture2D(mirror,clamp(uv,.002,.998)).rgb;
     float fres=pow(1.-clamp(dot(N,V),.001,1.),3.7);
     
     vec3 base=mix(vec3(.0018,.019,.036),vec3(.008,.137,.175),.5*big.a+.5*waves.r);
     if(realm>.5)base*=realm<1.5?vec3(15.,.46,1.13):vec3(.65,.37,.85);
     if(realm>1.5&&realm<2.5)base=vec3(.002,.006,.042)*(.58+.44*waves.r);
     if(realm>2.5&&realm<3.5)base=vec3(.047,.006,.006)*(.48+.72*big.a);
     vec3 col=base*(1.-fres*.61)+ref*mix(vec3(.27,.42,.51),vec3(.97,.95,.95),fres)*(.81+.26*swell.r);
     vec3 R=reflect(-V,N);
     vec3 lightdir=normalize(realm<.5?vec3(-.124,.133,-1.):realm<1.5?vec3(.0,.181,-1.):vec3(-.212,.254,-1.));
     bool urban=realm>1.5&&realm<2.5,fire=realm>2.5&&realm<3.5,crown=realm>4.5;
     if(crown){
       base=vec3(.018,.008,.062)*(.54+.57*big.a);
       col=base*(1.-fres*.6)+ref*mix(vec3(.41,.30,.53),vec3(.92,.91,.99),fres)*(.71+.31*swell.r);
       lightdir=normalize(vec3(-.541,.285,-1.));
     }
     if(fire||urban){
       lightdir=normalize(urban?vec3(.074,.239,-1.):vec3(.0,.086,-1.));
       col=base*(1.-fres*.64)+ref*mix(urban?vec3(.38,.45,.66):vec3(.61,.39,.32),vec3(.96),fres)*(.74+.39*swell.r);
       if(urban)col+=vec3(.001,.052,.19)*smoothstep(.45,.9,tiny.g)*exp(-dist*.054);
     }
     // Integrate subpixel glints by broadening the highlight and conserving
     // its energy as screen-space normal variation grows.
     vec3 footprint=fwidth(N);
     float spread=1.+min(9.,208.*dot(footprint,footprint));
     float align=clamp(dot(R,lightdir),0.,1.);
     float glow=pow(align,126.);
     float glitter=pow(align,1450./spread)/spread;
     vec3 sun=realm<.5?vec3(1.3,.62,.167):realm<1.5?vec3(1.23,.48,.64):fire?vec3(1.45,.501,.061):crown?vec3(1.56,.82,.34):vec3(.24,.67,1.2);
     col+=sun*(.27*glow+glitter*1.84)*(.44+waves.r);
     // Resolve the underside and both hot engine footprints even in the hangar.
     vec2 local=vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x)));
     float nozzle=abs(local.x)-.91+.044*W.x;
     float trail=local.y-2.78;
     float jetHeat=exp(-nozzle*nozzle*4.6-trail*trail*.46);
     vec3 ion=crown?vec3(.13,.45,.96):vec3(.012,.52,.88);
     col+=ion*(.69+force*.84+over*.63)*ground*jetHeat*(.65+.69*waves.r);
     col+=vec3(.006,.153,.274)*(exp(-.54*length(vec2(nozzle,local.y*.58)))*(.58+force)*ground)*(1.2+waves.a);
     float chaos=waves.a*.46+tiny.a*.32+swell.r*.22;
     float foam=smoothstep(.41,.69,chaos+.21*wake)*wake;
     float white=foam+wet*.56*smoothstep(.46,.76,chaos)*smoothstep(0.,1.6,-offset);
     vec3 whitecap=realm<.5?vec3(.87,1.18,1.45):realm<1.5?vec3(1.62,.94,1.28):fire?vec3(1.84,.93,.6):vec3(.42,1.14,1.43);
     col=mix(col,whitecap*(.64+.48*waves.r+.26*over),min(.94,white));
     col+=vec3(.008,.122,.19)*wet*smoothstep(0.,.7,-offset)*chaos*(.48+.6*force+.5*over);
     vec2 wing=vec2(abs(local.x),local.y-.36-.24*abs(local.x));
     float under=exp(-dot(wing*wing,vec2(.22,1.54)));
     float fuselage=exp(-dot(local*local,vec2(1.13,.36)));
     col*=1.-max(under,fuselage)*ground*.9;
     col=mix(col,realm<.5?vec3(.84,.49,.27):realm<1.5?vec3(.91,.37,.39):urban?vec3(.08,.24,.52):fire?vec3(.81,.186,.042):crown?vec3(.183,.065,.22):vec3(.09,.38,.5),.89*smoothstep(190.,900.,dist));
     if(realm>5.5){
       float frost=texture2D(firn,pos*.058).r;
       float n=texture2D(tex,pos*.018).r;
       vec2 rel=pos-whaleWake.xy;
       float heading=whaleWake.z;
       vec2 aq=mat2(cos(heading),sin(heading),-sin(heading),cos(heading))*rel;
       float D=length(aq*vec2(.2,.048));
       float swirl=cos(4.767*D-2.04*tick+big.r*3.);
       float pattern=D+.095*swirl+.36*(waves.g-.53);
       float plume=whaleWake.w*exp(-3.*abs(pattern-.96));
       float foam=smoothstep(.321,.763,.38*swell.a+.92*waves.r);
       float icefield=smoothstep(.597,.763,n+.24*abs(waves.g-.5)+.09*frost)*smoothstep(1.65,3.9,D);
       float line=exp(-228.*abs(n+.041*waves.a-.517))*horizon;
       vec3 m=vec3(.003,.063,.124)+ref*(.43+.47*fres)+vec3(.36,1.,.95)*line;
       col=mix(m,vec3(.23,.546,.708)*(.37+.49*frost+.31*waves.r)+.14*ref,icefield);
       col+=vec3(.42,.82,.91)*white;
       col*=1.-.488*exp(-.35*D*D)*whaleWake.w;
       col+=vec3(.51,1.36,1.572)*plume*foam;
       col+=vec3(.02,.46,.56)*exp(-.62*D)*(.41+.26*swirl)*whaleWake.w;
       col*=1.-max(under,fuselage)*ground*.85;
       col=mix(col,vec3(.31,.505,.71),.93*smoothstep(190.,810.,dist));
     }
     gl_FragColor=vec4(col,1.);
   }`
 }))
 scene.userData.lakeReflection={mirror:uni.mirror,refView:uni.refView}
 pane.renderOrder=1;scene.add(pane)
 return {
   size(w,h,ratio){target.setSize(Math.ceil(w*ratio),Math.ceil(h*ratio))},
   render(renderer,camera,t,craft,boost,r){
     uni.realm.value=r.world;uni.over.value=r.max;uni.velocity.value.set(r.vx/Math.max(20,r.velocity),r.vy/Math.max(20,r.velocity))
     uni.axis.value.set(Math.cos(craft.rotation.y),-Math.sin(craft.rotation.y))
     uni.jet.value.copy(craft.position);uni.force.value=boost;uni.tick.value=t
     pane.position.z=camera.position.z
     camera.updateMatrixWorld()
     const grove=r.world===12&&scene.userData.lake
     if(r.world>6&&!grove||riftField(r)>.63){pane.visible=false;return}
     if(grove)grove.visible=false
     pane.visible=false
     other.position.copy(camera.position);other.position.y*=-1
     if(grove)other.position.y+=2*grove.position.y
     camera.getWorldDirection(focus);focus.y*=-1
     other.up.set(0,1,0).applyQuaternion(camera.quaternion);other.up.y*=-1
     other.lookAt(focus.add(other.position))
     other.projectionMatrix.copy(camera.projectionMatrix)
     other.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
     other.updateMatrixWorld()
     mat.multiplyMatrices(other.projectionMatrix,other.matrixWorldInverse)
     renderer.setRenderTarget(target);renderer.render(scene,other)
     renderer.setRenderTarget(null)
     if(grove)grove.visible=true
     else pane.visible=true
   }
 }
}
