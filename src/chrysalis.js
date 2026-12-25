// L-57 Luciole and N-00 Nadir share a materials library with the previous
// airframes. Their hinges and optics all run directly from the flight clock.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {twinAO} from './chrysalis-ao.js'
import {trim} from './livery.js'
import {atelier,pivot,plasma,black,graphite,silver,gun,brass} from './shipyard.js'
import {glazing,tub} from './refit.js'
const {sin,cos,PI,sqrt,max,abs}=Math,TAU=PI*2
const violet=0x7235cf,satin=0xcbc8ff,ink=0x201337,night=0x19132c,petal=0xd484ff,rose=0xfc3cbe,pollen=0xffdfef
const basalt=0x13232c,cobalt=0x223349,copper=0xcc6f40,bronze=0x804731,teal=0x046368,mint=0x42ffed,frost=0xbbfffb,china=0xfbeed7
const SKIN=[
 {name:'L-57 / Luciole',lamp:petal,dim:violet,hot:pollen,edge:satin,back:ink},
 {name:'N-00 / Nadir',lamp:mint,dim:teal,hot:frost,edge:copper,back:basalt}
]
function bake(root,id){
 const record=twinAO[id],parts=[]
 root.traverse(o=>{if(o.isMesh&&!o.userData.fx)parts.push(o)})
 const valid=!!record&&record.names.length===parts.length&&parts.every((p,i)=>record.names[i][0]===p.name&&record.names[i][1]===p.geometry.attributes.position.count)
 const bytes=valid?unzlibSync(Uint8Array.from(atob(record.data),c=>c.charCodeAt(0))):null
 let n=0
 for(const p of parts){
   const len=2*p.geometry.attributes.position.count
   p.geometry.setAttribute('access',new T.BufferAttribute(valid?bytes.subarray(n,n+len):new Uint8Array(len).fill(255),2,true))
   n+=len
 }
 root.userData.ambientBake=valid
}
function optics(maps,id,clock){
 const m=trim(maps,false)
 m.name=id?'Hammered copper / vitrified ceramic':'Interference enamel / satin platinum'
 const original=m.onBeforeCompile
 m.customProgramCacheKey=()=>'chrysalis-shell-1'
 if(maps)m.onBeforeCompile=function(s,r){
   original.call(this,s,r)
   s.uniforms.frameClass={value:id};s.uniforms.flyTime=clock
   s.fragmentShader='uniform float frameClass,flyTime;\n'+s.fragmentShader
     .replace('float stone=(JADE>.5)?','float stone=(frameClass>.5)?')
     .replace('diffuseColor.rgb=mix(albedo',`
        // Thin film on carbon and heat-treated relief on the copper bosses.
        float angular=1.-clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.);
        float plate=tag(1.);
        vec3 oxide=frameClass>.5?vec3(.128,.56,.512):vec3(.433,.113,.944);
        vec3 shift=frameClass>.5?vec3(.652,.244,.061):vec3(.784,.142,.491);
        float grainBand=.5+.5*cos(7.33*angular+grain*.87+vHull.z*.8);
        albedo+=mix(oxide,shift,grainBand)*angular*(.036*bare+plate*.38+stealth*.057);
        albedo=mix(albedo,vColor.rgb*(.79+.373*mark)+oxide*.079*angular,gem);
        albedo=mix(albedo,vColor.rgb*(.713+.246*mark+.09*hair)+shift*.079*angular,gilt);
        diffuseColor.rgb=mix(albedo`)
     .replace('vec3(.98,.33,.083)','(frameClass>.5?vec3(.19,1.,.91):vec3(.923,.393,1.))')
     .replace('vec3(.023,.072,.151)','(frameClass>.5?vec3(.012,.145,.164):vec3(.096,.043,.176))')
     .replace('outgoingLight+=gem*','outgoingLight+=gem*.19*')
     .replace(/if\(tag\(16\.\)>\.5\)\{[^}]+\}/,`
        if(tag(16.)>.5){
           // A luminous, faceted eye under a smoky quartz cover.
           vec3 t=refract(-eyeDir,normal,.58);
           float ember=pow(max(0.,.5+.5*sin(t.x*31.+t.z*19.+t.y*25.)),3.);
           float cells=pow(.5+.5*cos(dot(normal,normalize(vec3(.66,.18,.67)))*69.),3.);
           outgoingLight=outgoingLight*.41+vColor.rgb*(.31+1.24*ember+.64*cells+.59*angular+.88*uPower)+softbox*.42;
        }`)
     .replace('outgoingLight+=vec3(.105,.067,.013)*gilt','outgoingLight+=mix(vec3(.072,.089,.13),vec3(.13,.045,.017),frameClass)*gilt')
     .replace('outgoingLight+=tube*watt*(1.+1.45*uPower);',`
        float run=pow(.5+.5*cos(vHull.z*7.+abs(vHull.x)*4.3-5.9*flyTime),6.);
        outgoingLight+=tube*watt*(.88+.387*run+1.28*uPower);
        outgoingLight+=oxide*plate*pow(angular,2.4)*(.106+.17*grainBand);
     `)
 }
 return m
}
function line(b,c,points,r=.012,id=0){
 for(let n=1;n<points.length;n++)b.bar(c,points[n-1],points[n],r,id)
}
function hoop(b,c,x,y,z,R,r,id=0,n=32,flat=false){
 b.ring(c,x,y,z,R,r,id,0,TAU,flat?PI*.5:0,0,n)
}
function chassis(maps,id){
 const clock={value:0},m=optics(maps,id,clock)
 const root=new T.Group(),p=SKIN[id],moves=[],tips=[]
 root.name=p.name
 root.scale.setScalar(id?.882:.894)
 root.position.y=id?.135:.085
 function cockpit(h,z){
   const cockpit=pivot(root,'Pressure cell',0,0,z+.849)
   const b=atelier(cockpit,m,'Instruments')
   tub(cockpit,b,m,!!id,h)
   glazing(b,!!id,h)
   for(const d of [-1,1]){
      const at=(x,y,z)=>[d*x,h+y,z]
      const sill=[at(.083,.039,-1.874),at(.254,.098,-1.488),at(.38,.109,-.969),at(.369,.117,-.48),at(.19,.088,-.067)]
      line(b,p.edge,sill,.026,11)
      line(b,p.lamp,sill.map(([x,y,z])=>[x+d*.024,y+.008,z]),.009,3)
      for(let j=0;j<6;j++)b.bar(silver,at(.379,.105,-.744+.074*j),at(.431-.009*j,.06,-.69+.074*j),.013,15)
   }
   b.done()
 }
 function half(fn){
    for(const d of [-1,1]){
       const q=pivot(root,d<0?'Port':'Starboard');q.scale.x=d
       fn(q,d)
    }
 }
 function axis(parent,name,x,y,z,fn,mat=m){
    const q=pivot(parent,name,x,y,z)
    const b=atelier(q,mat,name+' assembly')
    fn(b,q)
    b.done().position.set(-x,-y,-z)
    return q
 }
 function motor(parent,x,y,z,r,hand=1){
    const q=pivot(parent,'Magnetic thrust chamber',x,y,z)
    const b=atelier(q,m,'Exhaust tile and sleeve')
    const at=(k,a,h)=>[r*k*cos(a),r*k*sin(a),r*h]
    const N=id?12:9
    b.bar(black,[0,0,-2*r],[0,0,.046*r],r*1.105,8,r*.84,N*2)
    for(const [c,h,R,w,t] of [[gun,-1.11,1.11,.116,9],[p.edge,-.756,1.098,.069,11],[p.lamp,-.605,1.082,.038,3],[gun,-.107,.988,.1,8],[p.edge,.039,.869,.067,11],[p.lamp,.026,.701,.041,3],[p.hot,.067,.32,.034,4]])hoop(b,c,0,0,r*h,r*R,r*w,t,N*3)
    for(let j=0;j<N;j++){
       const a=j*TAU/N
       b.bar(j%3?p.edge:silver,at(1.15,a,-.997),at(1.021,a+.042,.083),.083*r,7,.047*r)
       b.block(j%3?p.back:p.dim,...at(.929,a,.106),r*.21,.32*r,.371*r,0,0,a,1)
       b.bar(p.lamp,at(.855,a,.217),at(.966,a,.298),.051*r,3,r*.034)
    }
    b.orb(p.lamp,0,0,.02*r,.387*r,.387*r,.121*r,4,12)
    b.orb(p.hot,0,0,.084*r,.252*r,.252*r,.131*r,4,10)
    // Slotted collars and offset ceramic wedges. The face of each collar
    // remains visible behind the spin vanes at shallow camera angles.
    for(let k=0;k<N;k++){
       const a=k*TAU/N
       b.bar(p.dim,at(1.022,a+.254,-.697),at(.944,a+.276,-.177),.081*r,1,.137*r,6)
       b.bar(p.lamp,at(1.131,a+.266,-.628),at(.999,a+.304,-.249),.026*r,3,.047*r,6)
       b.bar(p.edge,at(1.187,a+.199,-1.227),at(1.136,a+.174,-.859),.117*r,11,.087*r,6)
    }
    b.done()
    const fan=axis(q,'Ceramic rotor',0,0,0,a=>{
      for(let n=0;n<N;n++){
         const k=n*TAU/N,inner=at(.408,k+.31,.082),outer=at(.772,k,.129)
         a.bar(n%3?silver:p.hot,inner,outer,r*.084,n%3?15:4,r*.027)
         a.bar(p.lamp,at(.442,k+.37,.14),at(.684,k+.146,.108),.023*r,3)
      }
    })
    const jet=plasma(q,0,0,.124*r,r*.91,p.lamp,id===1)
    moves.push((t,k,turn,pitch,cast)=>{
       fan.rotation.z=hand*(2.83*t+k*1.54+3.77*cast)
       jet(t,k+.41*cast)
    })
    return q
 }
 function finish(){
    function update(t,dt,boost=0,turn=0,pitch=0,damage=0,max=0,cast=0){
       const k=.431*boost+.569*max
       m.userData.power.value=.813*k+.845*cast;m.userData.poke.value=damage
       clock.value=t
       for(const f of moves)f(t,k,turn,pitch,cast)
    }
    update(0,0);bake(root,id)
    return {root,tips,update}
 }
 return {root,p,m,moves,tips,axis,cockpit,half,motor,finish,clock}
}

// Double curvature on the foil and a second, much thinner optical layer.
// Interference and cellular tracery move with each individual wing panel.
function lamina(m){
 const lens=m.clone(),coat=m.onBeforeCompile
 lens.userData=m.userData;lens.name='Smoked amethyst / optical membrane'
 lens.transparent=true;lens.opacity=.735;lens.depthWrite=false
 lens.forceSinglePass=true
 lens.customProgramCacheKey=()=>'luciole-lamina-2'
 if(m.normalMap)lens.onBeforeCompile=function(s,r){
   coat.call(this,s,r)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 pt=(vHull.xz+vHull.yy*vec2(.054,.274))*vec2(3.04,5.96);
     vec2 cell=vec2(1.,1.73205);
     vec2 a=mod(pt,cell)-cell*.5,bp=mod(pt+cell*.5,cell)-cell*.5;
     vec2 tile=dot(a,a)<dot(bp,bp)?a:bp;
     vec2 edge=abs(tile);
     float d=max(edge.x,dot(edge,vec2(.5,.8660254)));
     float seam=smoothstep(.459,.5,d);
     float travel=abs(vHull.x)*6.-vHull.z*1.42;
     float f=.51+.49*cos(travel+angular*3.+.77*sin(vHull.y*4.));
     float hot=pow(.5+.5*cos(travel*.72-4.7*flyTime),7.);
     vec3 ruby=mix(vec3(.16,.027,.44),vec3(.442,.034,.367),f);
     vec3 spectral=mix(vec3(.202,.373,1.),vec3(.728,.158,.668),pow(angular,.718));
     float luxe=.5+.5*sin(dot(pt-tile,vec2(7.313,9.31)));
     outgoingLight=ruby*(.74+.4*luxe)+spectral*(.078+.173*f+.31*hot+.29*uPower)
          +seam*vec3(.574,.21,.83)*(.23+.34*luxe+.31*hot)+softbox*(.036+.21*angular);
     diffuseColor.a=clamp(.584+.184*angular+.083*hot+.146*seam,.53,.96);
     #include <opaque_fragment>`)
 }
 return lens
}
function vein(b,col,curve,q0,q1,width,type=0,n=12){
 let p=curve(q0)
 for(let i=1;i<=n;i++){
    const u=q0+(q1-q0)*i/n,a=curve(u)
    b.bar(col,p,a,width,type,width,5)
    p=a
 }
}
function skinBand(b,at,from,to,left,right,rise,thick,c,edge=satin,type=1,n=18){
 const top=[],side=[],base=[]
 for(let k=0;k<n;k++){
   const t=from+(to-from)*k/n,u=from+(to-from)*(k+1)/n
   const A=at(t,left,rise),B=at(t,right,rise),C=at(u,right,rise),D=at(u,left,rise)
   const a=at(t,left,rise-thick),bb=at(t,right,rise-thick),cc=at(u,right,rise-thick),d=at(u,left,rise-thick)
   top.push(A,B,C,A,C,D)
   if(thick>0){
     side.push(A,D,d,A,d,a,bb,cc,C,bb,C,B)
     base.push(a,cc,bb,a,d,cc)
     if(k===0)side.push(A,a,bb,A,bb,B)
     if(k===n-1)side.push(D,C,cc,D,cc,d)
   }
 }
 b.poly(top,c,type)
 if(thick>0){b.poly(side,edge,7);b.poly(base,ink,8)}
}
function dragonfly(o,side,d,upper,glass){
 const p=upper?[.722,.407,-.794]:[.743,.189,.288]
 const wing=pivot(side,upper?'Forefoil':'Aft foil',...p)
 const root=pivot(wing,'Foil ribs',-p[0],-p[1],-p[2])
 const b=atelier(root,o.m,'Reinforced vein')
 const screen=atelier(root,glass,'Amethyst lamina')
 function at(u,v,h=0){
    const s=Math.pow(max(0,sin(PI*u)),.741)
    const span=(upper?3.564:2.732)*u
    const swept=upper?-.748*sin(PI*u*.84)+.284*u:2.442*u+.165*sin(PI*u)
    const chord=v-.5,w=(upper?1.487:1.451)*(.038+.962*s)*chord*(.81+.47*u)
    const cup=upper?1.126*u+.156*sin(u*PI*1.211):.103*u+.142*sin(PI*u)
    return [p[0]+span+(upper?.126:-.596)*w,p[1]+cup+.121*s*(1.-4.*chord*chord)-w*(upper?.368:.191)+h,p[2]+swept+w]
 }
 // Taper the machined rim past the membrane. Spider ribs grow from the
 // leading spar and fork into the edge rails at staggered stations.
 const faces=[]
 for(let i=0;i<22;i++)for(let j=0;j<8;j++){
    const a=(i+.146)/22.31,c=(i+1.146)/22.31,v=j/8,w=(j+1)/8
    faces.push(at(a,v),at(a,w),at(c,w),at(a,v),at(c,w),at(c,v))
 }
 screen.poly(faces,0x8b4ee6,2)
 const foil=screen.done();foil.renderOrder=1
 skinBand(b,at,0,1,-.042,.141,.042,.117,ink,satin,8)
 skinBand(b,at,.093,.982,.002,.103,.084,.054,satin,silver,12)
 skinBand(b,at,.116,.946,.884,1.032,.033,.064,violet,silver)
 skinBand(b,at,.025,.503,.141,.277,.071,.117,violet,silver)
 skinBand(b,at,.49,.957,.139,.236,.054,.096,night,silver,8)
 skinBand(b,at,.144,.793,.633,.701,.029,.052,night,satin,8)
 for(let j=0;j<4;j++){
    const u=.133+j*.175
    skinBand(b,at,u,u+.157,.008,.061,.108,.037,j===1?violet:night,silver,1,6)
    b.bar(j&1?rose:petal,at(u,.078,.098),at(u+.079,.078,.098),.018,3,.011)
 }
 vein(b,petal,u=>at(u,.145,.086),.204,.961,.021,3,16)
 vein(b,ink,u=>at(u,-.044,-.018),.103,.935,.024,8,19)
 for(let j=0;j<9;j++){
    const t=.127+j*.092
    b.bar(j%3?rose:petal,at(t,-.063,-.017),at(t+.062,-.062,-.018),.012,3)
 }
 vein(b,rose,u=>at(u,.994,.041),.228,.943,.015,3,15)
 vein(b,satin,u=>at(u,.708,.039),.043,.873,.023,7,18)
 vein(b,petal,u=>at(u,.688,.047),.304,.853,.011,3,14)
 for(let j=0;j<6;j++){
    const u=.082+j*.125,a=.234+.115*j,z=.323+.101*j
    const curve=t=>at(u+(a-u)*(1.-(1.-t)**2),.184+.518*t,.027)
    vein(b,j%2?night:silver,curve,0,1,.019,j%2?8:7,5)
    vein(b,j%2?satin:ink,t=>at(a+(z-a)*t,.697+.221*t,.015),0,1,.012,j%2?7:8,3)
    if(j%2===0)b.bar(petal,curve(.44),curve(.71),.024,3,.018)
    b.orb(silver,...at(a,.697,.032),.055,.029,.053,7,7)
    b.orb(j%2?rose:petal,...at(a,.697,.052),.028,.02,.026,4,6)
 }
 const pt=at(.744,.405,.039)
 b.orb(ink,...pt,.242,.094,.193,8,12)
 b.orb(violet,pt[0],pt[1]+.048,pt[2],.199,.064,.162,1,12)
 b.ring(satin,pt[0],pt[1]+.074,pt[2],.137,.022,15,0,TAU,1.321,0,26)
 b.orb(petal,pt[0],pt[1]+.079,pt[2],.101,.056,.122,16,12)
 b.orb(pollen,pt[0],pt[1]+.127,pt[2],.043,.017,.042,4,7)
 // Inboard actuator, vented nacelle and outward facing navigation lamp.
 b.bar(graphite,at(-.006,.5),at(.32,.28),.143,0,.083,12)
 for(let i=0;i<2;i++){
    const u=.062+.146*i
    skinBand(b,at,u,u+.121,.072,.537,.129,.192,i?satin:night,silver,i?12:8,5)
    for(let j=0;j<4;j++){
       const a=u+.032+.018*j
       b.bar(j?ink:petal,at(a,.128,.164),at(a+.016,.428,.14),.017,j?8:3,.011)
    }
 }
 const q=at(.97,.426,.035),r=at(.783,.12,.07)
 b.bar(ink,r,q,.103,8,.049,9)
 b.bar(satin,at(.81,.07,.126),at(.999,.5,.022),.047,15,.028)
 b.orb(petal,...at(.994,.5,.022),.043,.038,.043,4,8)
 b.bar(pollen,at(.927,.786,.025),at(.988,.568,.027),.019,4,.028)
 b.done()
 if(!upper)o.tips.push(pivot(root,'Wingtip',...at(.954,.923,.041)))
 o.moves.push((t,k,turn,pitch,cast)=>{
    // Separate drive and recovery phases. The aft pair leads the fore
    // pair on the return, with less travel while the foil is swept back.
    const a=t*3.26+(upper?1.445:0)
    const beat=(.79*sin(a)+.21*sin(a*2-.63))*(1.-k*.769)
    const dihedral=upper?.071+.112*beat-.051*k+.193*cast:.014+.051*beat+.056*k+.048*cast
    const sweep=upper?-.852*k+.071*cast:-.434*k+.196*cast
    wing.rotation.set(.052*pitch+(upper?-.057:.043)*cos(a),sweep+.037*sin(a-.962),dihedral+.059*turn*d,'YZX')
 })
}

// Armoured abdomen. Each segment shares the trailing socket of the previous
// section so the tail can steer without opening gaps between the plates.
function sting(o){
 let parent=o.root
 for(let i=0;i<6;i++){
    const r=[.37,.321,.273,.226,.194,.156][i],z=.386
    const spring=pivot(parent,'Abdominal link '+(i+1),0,i===0?.329:0,i===0?.797:z)
    const b=atelier(spring,o.m,'Telescopic carapace')
    b.loft(black,[[-.168,r*.912,0,r*.85],[.066,r,0,r],[.222,r*.917,0,r*.887],[.487,r*.736,0,r*.712]],10,8)
    hoop(b,i%2?petal:rose,0,0,.242,r*.901,r*.073,3,16)
    hoop(b,satin,0,0,.318,r*.834,.018,7,16)
    b.loft(i%2?ink:violet,[[-.042,.92*r,.267*r,.65*r],[.072,1.122*r,.294*r,.769*r],[.222,.987*r,.344*r,.624*r],[.392,.513*r,.478*r,.332*r]],10,1)
    b.bar(satin,[0,r*1.083,.044],[0,r*.787,.403],.038,15,.011)
    for(const d of [-1,1]){
       b.bar(silver,[d*.89*r,.741*r,.023],[d*.627*r,.662*r,.329],.041,7,.024)
       b.bar(petal,[d*.966*r,.623*r,.066],[d*.782*r,.658*r,.202],.017,3)
    }
    if(i===5){
      b.loft(ink,[[.09,.151,0,.141],[.41,.216,0,.223],[.587,.203,0,.198],[.786,.012,0,.011]],10,1)
      b.orb(rose,0,0,.547,.194,.187,.266,16,15)
      hoop(b,satin,0,0,.414,.224,.028,15,20)
      for(const d of [-1,1]){
        b.sheet(violet,[[d*.132,.218],[d*.395,.177],[d*.681,.789],[d*.225,.524]],.091,.089,.133,silver,1,d*.345,.153)
        b.bar(petal,[d*.13,.07,.273],[d*.681,.212,.807],.028,4,.007)
      }
      b.orb(pollen,0,0,.741,.138,.139,.119,4,12)
      const pulse=plasma(spring,0,0,.76,.212,petal,false)
      o.moves.push((t,k,turn,pitch,cast)=>pulse(t,.43*k+.617*cast))
    }
    b.done()
    o.moves.push((t,k,turn,pitch,cast)=>{
       spring.rotation.set(-.017+.014*sin(t*2.71-i*.641)-pitch*.012-.021*cast,
         (.018*sin(t*2.148-i*.69)-turn*.051)*(1.-.62*k),0)
    })
    parent=spring
 }
}
export function createLuciole(maps){
 const o=chassis(maps,0),b=atelier(o.root,o.m,'L-57 thorax')
 const glass=lamina(o.m)
 b.loft(ink,[[-3.112,.042,.151,.05],[-2.651,.351,.215,.238],[-2.15,.592,.223,.343],[-1.307,.711,.167,.389],[-.492,.818,.147,.46],[.367,.763,.177,.482],[.883,.419,.232,.399],[1.22,.251,.26,.241]],14,8)
 b.loft(violet,[[-3.16,.041,.193,.037],[-2.591,.297,.41,.218],[-1.92,.401,.395,.136],[-1.271,.518,.355,.151],[-.076,.414,.384,.216],[.404,.561,.372,.272],[.978,.298,.473,.175]],14,1)
 b.sheet(satin,[[0,-3.211],[.219,-2.619],[.18,-2.19],[0,-2.025],[-.18,-2.19],[-.219,-2.619]],.507,.103,.125,silver,12,0,.329)
 b.bar(petal,[0,.351,-3.113],[0,.703,-2.32],.017,3,.039)
 b.bar(ink,[0,.167,-3.077],[0,.127,-3.842],.093,8,.022,9)
 b.orb(rose,0,.127,-3.804,.041,.041,.091,4,8)
 b.loft(ink,[[-.516,.347,.49,.129],[-.077,.489,.596,.178],[.471,.526,.627,.18],[.981,.237,.58,.112]],12,1)
 b.orb(black,0,.782,.101,.264,.091,.461,8,14)
 b.orb(petal,0,.811,.096,.176,.109,.338,16,18)
 hoop(b,silver,0,.838,.071,.239,.023,7,22,true)
 b.bar(pollen,[0,.917,-.141],[0,.882,.473],.012,4,.023)
 for(let j=0;j<3;j++)b.block(j===1?petal:satin,0,.79-.032*j,.546+.117*j,.344-.073*j,.051,.071,.263,0,0,j===1?3:7)
 b.done();o.cockpit(.478,-1.219)
 o.half((side,d)=>{
   const a=atelier(side,o.m,'Compound optics and nacelle')
   // Compound irises nest inside pressure shields with a swept forward spine.
   a.loft(ink,[[-2.79,.031,.221,.034,.411],[-2.327,.295,.296,.244,.522],[-1.94,.319,.259,.287,.536],[-1.55,.222,.21,.201,.497]],10,8)
   a.orb(violet,.555,.354,-2.284,.279,.246,.438,1,14)
   a.orb(petal,.617,.407,-2.358,.233,.191,.333,16,12)
   for(let j=0;j<3;j++)line(a,j===1?rose:silver,[[.361,.384+j*.056,-2.717],[.548,.409+j*.081,-2.686],[.757,.431+j*.047,-2.574],[.874,.353+j*.073,-2.214],[.771,.303+j*.078,-1.906]],.013,j===1?3:7)
   a.sheet(satin,[[.211,-2.92],[.507,-2.417],[.727,-1.632],[.614,-.807],[.369,-1.404]],.472,.107,.101,silver,12,.192,.141)
   line(a,satin,[[.254,.426,-2.89],[.611,.614,-2.399],[.817,.459,-1.826],[.749,.426,-1.44]],.044,15)
   a.loft(black,[[-3.641,.014,.25,.033,.995],[-2.412,.118,.27,.111,.936],[-1.44,.251,.215,.188,.796],[-.71,.209,.184,.173,.735]],9,8)
   a.sheet(violet,[[.983,-3.674],[1.201,-2.151],[1.068,-1.328],[.612,-.863],[.837,-2.27]],.306,.129,.093,silver,1,.097,.051)
   line(a,petal,[[.991,.276,-3.599],[1.104,.378,-2.197],[1.008,.44,-1.471],[.889,.484,-1.138]],.018,3)
   a.bar(pollen,[.997,.256,-3.567],[1.017,.214,-3.761],.037,4,.021)
   a.loft(graphite,[[-1.574,.054,.075,.044,.867],[-.831,.347,.117,.278,.817],[.027,.459,.146,.425,.839],[.838,.398,.178,.352,.829],[1.344,.313,.139,.296,.817]],12,8)
   a.loft(violet,[[-1.18,.083,.246,.091,.836],[-.557,.333,.391,.227,.832],[.341,.314,.384,.23,.833],[.991,.247,.34,.183,.834],[1.305,.204,.296,.078,.832]],10,1)
   a.sheet(satin,[[.719,-1.744],[.927,-.984],[.866,.311],[.641,.766],[.517,-.006],[.521,-.837]],.541,.109,.113,silver,12,.158,.074)
   for(let j=0;j<5;j++)a.bar(j===1?petal:silver,[.705,.667-j*.027,.283+j*.166],[1.005,.571-j*.029,.401+j*.142],.035,j===1?3:7,.021)
   line(a,rose,[[.642,.584,-1.419],[.571,.649,-.514],[.613,.682,.265],[.809,.518,1.076]],.017,3)
   for(let j=0;j<2;j++){
      const x=1.051,y=j?.259:.514,z=j?.431:-.473
      a.orb(ink,x,y,z,.316,.18,.351,8,13)
      hoop(a,silver,x,y+.116,z,.226,.035,7,22,true)
      hoop(a,petal,x,y+.15,z,.175,.021,3,18,true)
      a.orb(violet,x,y+.126,z,.149,.095,.149,1,12)
      a.orb(pollen,x,y+.202,z,.074,.027,.074,4,8)
      for(let i=0;i<7;i++){
        const t=i*TAU/7
        a.orb(silver,x+.23*cos(t),y+.15,z+.23*sin(t),.022,.013,.022,7,5)
      }
   }
   a.done()
   dragonfly(o,side,d,true,glass);dragonfly(o,side,d,false,glass)
   const pod=o.motor(side,.817,.139,1.672,.337,d)
   o.moves.push((t,k,turn,pitch,cast)=>{
      pod.rotation.y=.077*turn-.076*cast
      pod.rotation.x=.13*pitch-.047*k
   })
 })
 sting(o)
 return o.finish()
}

// N-00. The light of an accretion disc crossing the projected event horizon.
// Lines of sight are evaluated in object space, including in water reflections.
// The volume carries no depth writes. The ceramic core and gimbals do.
function gravityWell(o){
 const well=pivot(o.root,'Gravity chamber',0,.917,.641)
 const b=atelier(well,o.m,'Collapsed core')
 b.orb(black,0,0,0,.407,.407,.407,8,30)
 b.done()
 const u={time:o.clock,flux:{value:0},spin:{value:0}}
 const fx=new T.Mesh(new T.SphereGeometry(1.095,40,26),new T.ShaderMaterial({
   uniforms:u,depthWrite:false,transparent:true,side:T.FrontSide,
   vertexShader:`varying vec3 fromEye,v;
    void main(){
       v=position;
       fromEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
    }`,
   fragmentShader:`varying vec3 fromEye,v;
    uniform float time,flux,spin;
    void main(){
       vec3 ray=normalize(v-fromEye);
       vec3 projected=v-ray*dot(v,ray);
       float rho=length(projected);
       float size=.423+.077*flux+.009*sin(2.76*time);
       float horizon=rho-size;
       vec3 axis=normalize(vec3(.34*sin(.79*time)+.37*spin,1.,.21+.35*cos(.61*time)));
       // Foreground and warped background images occupy distinct sides of
       // the silhouette. Gradual attenuation preserves a dark physical core.
       vec3 arm=normalize(projected+vec3(.00001));
       float nz=dot(axis,ray),hu=dot(projected,axis),mask=1.-smoothstep(1.,1.089,rho);
       float actual=-hu/(sign(nz+.00001)*max(.057,abs(nz))+.001);
       float h=clamp(actual,-1.16,1.16);
       vec3 P=projected+ray*h;
       float a=atan(P.x,P.z),r=length(P);
       float lens=pow(max(0.,1.-abs(horizon-.067)*3.64),1.42);
       float bright=clamp(.53+.53*dot(cross(axis,arm),ray),.0,1.);
       float corona=exp(-12.*abs(horizon));
       float ring=exp(-83.*abs(horizon-.011))+.24*exp(-73.*abs(horizon-.071));
       float arc=atan(arm.x,arm.z)+.19*sin(2.6*time+arm.y*4.);
       float curl=.42+.25*cos(arc*4.-time*1.42)+.24*cos(arc*7.+horizon*39.+time*1.19);
       float body=smoothstep(-.012,.011,horizon);
       vec3 color=vec3(.002,.004,.009);
       color+=vec3(.036,1.49,.98)*corona*(.46+.39*bright+.38*curl)*(.16+.84*body);
       color+=vec3(.373,3.42,2.68)*ring*(.46+.68*bright+.671*flux);
       color+=vec3(.013,.62,.81)*lens*curl*.53;
       float angle=9.*a+32.*r-time*3.37;
       float waves=.49+.23*sin(147.*r+sin(angle)*1.56)+.31*sin(angle);
       float mainBand=exp(-23.14*abs(r-.682));
       float fineBand=exp(-64.*abs(r-.845))+.71*exp(-31.*abs(r-.791));
       float strand=exp(-84.*abs(r-.636-.019*cos(angle)));
       float disc=(mainBand*(.42+.947*waves)+fineBand*.371+.466*strand)*exp(-9.*abs(hu+nz*h));
       disc*=1.-smoothstep(.986,1.078,r);
       disc*=mix(body,1.,smoothstep(-.061,.316,-h));
       vec3 stream=mix(vec3(.037,.933,1.17),vec3(.412,2.4,1.45),bright);
       color+=stream*disc*(1.03+.293*flux);
       float opacity=clamp((1.-body)+2.37*ring+1.61*corona+.37*lens+2.41*disc,0.,1.);
       gl_FragColor=vec4(color,opacity*mask);
    }`
 }))
 fx.userData.fx=true;fx.name='Photon sphere';fx.renderOrder=2;well.add(fx)
 const P=(x,a,h=0)=>[x*cos(a),x*sin(a),h]
 // Moving arc plates and Vernier tick marks. Each gimbal carries its own
 // insulated bus, impulse windows and pairs of registration marks.
 for(let j=0;j<3;j++){
   const q=pivot(well,'Gimbal '+j)
   const g=atelier(q,o.m,'Radial plates '+j)
   const R=[.863,1.019,1.191][j],N=[6,12,8][j]
   g.ring(j===1?copper:basalt,0,0,0,R,j===1?.028:.046,j===1?11:8,0,TAU,0,0,68)
   g.ring(j===1?frost:mint,0,0,.036,R-.029,j===1?.008:.014,3,0,TAU,0,0,65)
   for(let i=0;i<N;i++){
      const step=TAU/N,a=i*step
      if(j===1){
         g.ring(i%4?silver:copper,0,0,0,R+.027,.022,7,a+.058,step*.679,0,0,84)
         g.bar(i%2?teal:mint,P(R-.054,a),P(R+.072,a),.023,i%2?1:3,.016)
         continue
      }
      const pts=[[R-.036,a+.026],[R+.034,a-.024],[R+.137,a+.031],[R+.154,a+.417*step],[R+.089,a+.713*step],[R+.037,a+.859*step],[R-.017,a+.678*step]]
      const slice=(h,broad,c,id)=>{
         g.sheet(c,pts.map(([x,t])=>P(x,t).slice(0,2)),h,broad,.11,copper,id,0,0,2)
      }
      slice(0,.14,i%2?basalt:cobalt,8)
      slice(.064,.073,i%4===0&&j?china:i%2?teal:copper,i%4===0&&j?12:i%2?1:11)
      g.ring(mint,0,0,.108,R+.042,.013,3,a+.103,step*.45,0,0,86)
      g.ring(i%2?copper:silver,0,0,-.069,R+.061,.032,11,a+.071,step*.59,0,0,71)
      for(let k=0;k<3;k++){
         const t=a+step*(.067+.093*k)
         g.bar(k?bronze:frost,P(R+.078,t,.107),P(R+.121,t+.015,.106),.011,k?11:3)
      }
      if(j===2){
         g.orb(copper,...P(R+.046,a+.814*step,.013),.092,.094,.102,11,8)
         g.orb(mint,...P(R+.046,a+.814*step,.089),.059,.054,.039,3,7)
      }
   }
   g.done()
   o.moves.push((t,k,turn,pitch,cast)=>{
      const spin=(j%2?-1:1)*((j===2?.242:.453+j*.16)*t+1.337*k+cast*(j===0?2.78:.87))
      q.rotation.set([1.221,.437,.186][j]+.105*sin(t*.821+j)+(j-1)*(.42*cast-.183*k),
         j===1?.777*cos(t*.713)+.387*cast:.073*sin(t*1.12+j)+turn*.09,spin,'YXZ')
   })
 }
 o.moves.push((t,k,turn,pitch,cast)=>{
    const f=.52*k+cast
    u.flux.value=f;u.spin.value=turn
    well.position.y=.917+.055*sin(2.11*t)+.119*k+.181*cast
    well.rotation.z=.06*sin(t*.91)+turn*.194
 })
}

// Compact double-hull interceptor. The pressure cell hangs off the forward
// bridge, leaving an open path for the horizon between two rail engines.
function vaneBox(b,x,y,z,w,n,step,hue){
 b.block(black,x,y,z,w+.041,.061,n*step+.04,0,0,0,8)
 for(let i=0;i<n;i++){
    const a=z+(i-.5*(n-1))*step
    b.block(i===0?hue:i%2?gun:silver,x,y+.039,a,w,.032,step*.62,.257,0,0,7)
    b.block(i%3?brass:mint,x+.31*w,y+.057,a+.013,w*.241,.014,.014,0,0,0,i%3?11:3)
 }
}
function bulkhead(o){
 const b=atelier(o.root,o.m,'Suspended bridge')
 b.loft(basalt,[[-3.286,.108,.134,.071],[-2.87,.396,.148,.161],[-2.296,.693,.141,.284],[-1.497,.939,.172,.372],[-.727,.962,.174,.401],[-.331,.671,.193,.328],[-.124,.295,.227,.272]],10,8)
 b.loft(teal,[[-3.288,.12,.199,.087],[-2.739,.425,.268,.154],[-2.279,.518,.281,.192],[-.821,.597,.326,.228],[-.363,.491,.37,.241]],10,1)
 b.sheet(china,[[0,-3.306],[.261,-2.97],[.278,-2.504],[0,-1.874],[-.278,-2.504],[-.261,-2.97]],.392,.129,.128,copper,12,0,.123)
 b.sheet(basalt,[[-.169,-3.224],[.169,-3.224],[.091,-2.78],[-.091,-2.78]],.434,.041,.121,copper,8,0,.144)
 b.bar(mint,[0,.376,-3.329],[0,.548,-2.598],.016,3,.027)
 b.block(black,0,.17,-3.317,.256,.128,.123,0,0,0,8)
 b.block(frost,0,.18,-3.384,.174,.043,.013,0,0,0,4)
 b.loft(copper,[[-1.066,.203,.288,.148],[-.73,.373,.488,.222],[-.311,.477,.396,.254],[-.214,.318,.308,.19]],10,11)
 vaneBox(b,0,.647,-.529,.418,5,.073,teal)
 for(const d of [-1,1]){
    const mirror=pts=>pts.map(([x,z])=>[d*x,z])
    b.sheet(basalt,mirror([[.249,-2.641],[.712,-2.416],[1.582,-1.431],[2.11,-1.389],[2.284,-.019],[1.973,.291],[.693,-.318],[.226,-.943]]),.081,.49,.119,copper,8,.008*d,.031)
    b.sheet(china,mirror([[.108,-3.101],[.618,-2.537],[1.183,-1.243],[.972,-.639],[.379,-1.24],[.312,-2.167]]),.424,.221,.124,copper,12,-.143*d,.091)
    b.sheet(copper,mirror([[.431,-2.472],[.609,-2.439],[1.021,-1.557],[.738,-1.659]]),.478,.082,.087,bronze,11,-.109*d,.126)
    b.sheet(teal,mirror([[.76,-2.172],[1.609,-1.472],[1.892,-.409],[1.719,-.219],[1.122,-.831]]),.359,.168,.081,silver,1,-.063*d,.084)
    b.sheet(basalt,mirror([[.561,-1.747],[.894,-1.18],[1.674,-.757],[1.901,-.252],[1.672,.044],[.61,-.413],[.421,-.961]]),.492,.202,.147,copper,8,.151*d,.057)
    b.sheet(copper,mirror([[.639,-1.228],[.97,-.813],[1.448,-.536],[1.72,-.038],[1.24,-.18],[.549,-.654]]),.626,.11,.102,brass,11,.14*d,.083)
    line(b,mint,[[.191*d,.442,-2.911],[.617*d,.562,-2.299],[.764*d,.608,-1.309],[1.699*d,.86,-.218]],.017,3)
    line(b,copper,[[.411*d,.366,-2.766],[.918*d,.512,-1.868],[1.277*d,.56,-1.041]],.044,11)
    for(let k=0;k<5;k++){
      b.bar(k?gun:mint,[d*(.569+.077*k),.694+.011*k,-.831+.079*k],[d*(.819+.073*k),.676+.017*k,-.716+.077*k],.023,k?8:3,.031)
    }
    b.bar(gun,[.792*d,.178,-1.92],[1.593*d,.155,-2.791],.084,7,.123,10)
    b.bar(copper,[.909*d,.199,-2.066],[1.27*d,.181,-2.444],.113,11,.136,10)
    b.bar(mint,[.941*d,.302,-2.126],[1.441*d,.229,-2.74],.017,3,.032)
    b.bar(silver,[.772*d,.067,-.413],[1.446*d,.206,.641],.13,7,.074,10)
    b.bar(copper,[.968*d,.133,-.096],[1.295*d,.163,.479],.163,11,.128,10)
 }
 b.done()
 o.cockpit(.462,-1.594)
}
function pontoon(o,side,d){
 const b=atelier(side,o.m,'Porcelain armour and copper spine')
 const x=2.048,y=.29
 b.loft(basalt,[[-2.756,.178,.176,.199,1.937],[-1.988,.477,.19,.352,1.964],[-1.092,.723,.201,.524,x],[-.177,.78,.237,.59,x],[.833,.778,.211,.576,x],[1.667,.647,.236,.497,x],[2.288,.505,.238,.471,x]],10,8)
 b.loft(copper,[[-2.606,.217,.268,.14,1.931],[-1.751,.501,.311,.29,1.981],[-.881,.684,.352,.486,x],[.55,.641,.344,.536,x],[1.081,.538,.313,.458,x],[1.927,.441,.246,.423,x]],10,11)
 b.loft(teal,[[-2.278,.223,.482,.142,1.937],[-1.589,.394,.566,.196,1.916],[-.674,.5,.673,.261,1.996],[.122,.451,.651,.244,x],[.497,.338,.627,.236,x]],10,1)
 b.sheet(china,[[1.477,-2.016],[2.089,-2.42],[2.41,-1.639],[2.497,-1.068],[2.214,-.389],[1.824,-.373],[1.51,-.971]],.803,.173,.117,copper,12,.023,.217)
 b.sheet(basalt,[[1.693,-2.138],[1.953,-2.357],[2.211,-1.844],[2.223,-1.123],[2.073,-.666],[1.848,-.737],[1.731,-1.379]],.923,.096,.093,copper,8,.083,.22)
 b.sheet(copper,[[1.842,-2.199],[2.034,-2.216],[2.146,-1.796],[2.097,-1.047],[1.916,-1.219]],.974,.083,.109,bronze,11,0,.209)
 line(b,mint,[[1.944,.854,-2.103],[2.044,1.026,-1.49],[1.99,1.129,-.834]],.022,3)
 for(let j=0;j<4;j++){
    b.bar(j===0?mint:silver,[1.53,.794+j*.052,-1.82+j*.224],[1.749,.783+j*.053,-1.649+j*.204],.029,j===0?3:7,.017)
    b.bar(copper,[2.448,.791+j*.049,-1.679+j*.22],[2.215,.871+j*.047,-1.459+j*.204],.028,11,.018)
 }
 b.sheet(basalt,[[1.462,-.719],[2.384,-.714],[2.81,-.199],[2.674,.641],[2.363,1.087],[1.667,1.148],[1.421,.617]],.757,.316,.111,copper,8,-.022,-.072)
 b.sheet(teal,[[1.623,-.321],[2.231,-.237],[2.468,.283],[2.327,1.212],[1.8,1.341],[1.529,.92]],.926,.139,.157,silver,1,-.058,-.099)
 vaneBox(b,1.938,1.048,.119,.512,7,.109,copper)
 for(let k=0;k<5;k++){
    const x0=1.487+k*.06,z=.613+k*.225
    b.sheet(k%2?copper:china,[[x0,z-.37],[2.543-.054*k,z-.369],[2.608-.068*k,z-.178],[2.378-.033*k,z+.101],[1.789,z+.056],[x0-.01,z-.123]],.936-.054*k,.137,.098,copper,k%2?11:12,-.052,-.116)
    b.bar(mint,[x0,.976-.057*k,z-.103],[1.75,1.033-.047*k,z-.138],.019,3)
 }
 for(let i=0;i<3;i++){
    const r=1.448-.046*i,h=.311+.099*i
    line(b,i===1?mint:copper,[[r,h,-.737],[r-.044,h+.217,-.16],[r-.061,h+.111,.658],[r+.16,h,1.317],[r+.43,h,1.964]],i===1?.027:.046,i===1?3:11)
 }
 // Inner recoil cylinders, insulator ends and fuel level windows.
 for(let i=0;i<6;i++){
    const z=.37+i*.191
    b.bar(i%3?copper:silver,[1.319+.019*i,.063,z],[1.422+.025*i,.477,z+.107],.048,11,.052)
    b.block(i%2?mint:teal,1.379+.011*i,.358,z+.019,.051,.149,.069,.163,.105,.018,i%2?3:1)
 }
 for(let i=0;i<3;i++){
    const x=1.827+i*.151
    b.block(graphite,x,.777,1.727,.119,.081,.284,.191,.058,0,8)
    b.block(i===1?mint:copper,x,.821,1.731,.065,.023,.156,.191,.058,0,i===1?3:11)
 }
 b.bar(basalt,[2.57,.22,.153],[2.8,.242,1.871],.317,8,.247,10)
 for(let i=0;i<3;i++)hoop(b,i===1?mint:copper,2.768,.254,1.469+.11*i,.292,.032,i===1?3:11,19)
 b.done()
 o.motor(side,x,y,2.671,.514,d)
 o.motor(side,2.818,.248,2.054,.242,d)
 const fork=o.axis(side,'Lorentz fork',x,.229,-1.472,g=>{
    for(let s of [-1,1]){
       const a=x+.339*s
       g.loft(black,[[-3.881,.048,.249,.067,a-.139],[-3.133,.148,.256,.156,a-.081],[-2.348,.206,.271,.273,a],[-1.73,.191,.28,.253,a]],8,8)
       g.loft(s===1?copper:teal,[[-3.889,.01,.288,.013,a-.113],[-3.256,.144,.331,.128,a-.062],[-2.418,.153,.375,.232,a],[-1.88,.111,.339,.147,a]],8,s===1?11:1)
       g.bar(silver,[a-.105,.312,-3.743],[a,.552,-2.33],.027,15,.048)
       g.bar(mint,[a-.13,.31,-3.819],[a-s*.123,.319,-2.453],.025,3,.044)
       g.orb(frost,a-.114,.253,-3.814,.059,.049,.083,4,7)
       for(let j=0;j<4;j++){
          const z=-3.271+.147*j
          g.block(s>0?basalt:copper,a-.064+j*.012,.44+j*.021,z,.246,.043,.063,-.134,0,0,s>0?8:11)
       }
    }
    const P=[1.938,.254]
    g.bar(copper,[...P,-2.344],[...P,-2.97],.167,11,.143,10)
    g.bar(black,[...P,-2.962],[...P,-3.102],.142,8,.145,10)
    g.bar(mint,[...P,-3.102],[...P,-3.136],.098,4,.109,10)
    hoop(g,mint,...P,-3.037,.144,.021,3,20)
 })
 o.moves.push((t,k,turn,pitch,cast)=>{
    fork.position.z=-1.472+.203*k-.339*cast
    fork.rotation.set(-.025*pitch,-.063*cast,.034*turn*d)
 })
}

function ballast(o,side,d){
 const beam=o.axis(side,'Leaf truss',2.432,.12,.443,b=>{
    b.sheet(basalt,[[2.213,-1.473],[2.954,-.91],[3.772,-.185],[3.528,1.745],[3.079,2.261],[2.238,1.109]],.116,.332,.069,copper,8,.192,.015)
    b.sheet(teal,[[2.355,-1.457],[2.876,-.981],[3.545,-.113],[3.383,.783],[2.64,.216]],.374,.184,.093,bronze,1,.157,-.107)
    for(let j=0;j<6;j++){
       const h=.508-.044*j,z=-.334+.137*j
       b.bar(j%2?mint:copper,[2.593,h,z],[3.296,h+.126,z+.413],j%2?.019:.047,j%2?3:11)
    }
    b.bar(gun,[2.514,.527,-.897],[3.391,.592,-.256],.09,7,.101,9)
    b.bar(copper,[2.787,.55,-.7],[3.224,.579,-.364],.123,11,.122,9)
    b.sheet(china,[[2.532,.642],[3.494,.419],[3.431,1.223],[3.11,2.216],[2.829,2.274],[2.617,1.206]],.514,.223,.142,copper,12,.213,-.056)
    b.sheet(basalt,[[2.674,.746],[3.224,.708],[3.148,1.519],[2.98,1.989],[2.851,1.614]],.646,.168,.161,teal,8,.164,-.072)
    for(let i=0;i<5;i++){
       const x=2.78+i*.023,z=.883+.136*i
       b.bar(i===3?mint:copper,[x,.728-.016*i,z],[3.143-.021*i,.784-.012*i,z-.064],.026,i===3?3:11)
    }
 })
 const cradle=pivot(beam,'Air brakes',-2.432,-.12,-.443)
 const arm=o.axis(cradle,'Sickle stabilizer',3.174,.39,.159,b=>{
    // Swept outer blades are defined by the same section spine. Their
    // upper plating, nav strips and side facets meet at the actual bevels.
    function at(u,v,h=0){
       const s=Math.pow(max(0,sin(PI*u)),.719)
       const x=3.457+.182*u-.381*cos(TAU*u)+.269*sin(5.434*u)+(.096+.664*s)*(v-.5)
       const y=.371+.277*u+.282*sin(1.781*PI*u)+.131*s*v+.087*cos(8.761*u)
       return [x,y+h,-2.266+4.789*u+.111*s*(v-.5)]
    }
    skinBand(b,at,0,1,-.151,1.021,.132,.336,basalt,copper,8,26)
    skinBand(b,at,.016,.98,-.132,.143,.206,.097,copper,silver,11,25)
    skinBand(b,at,.067,.959,.226,.856,.273,.157,china,copper,12,25)
    skinBand(b,at,.107,.86,.441,.792,.327,.084,teal,silver,1,21)
    skinBand(b,at,.035,.719,.842,1.052,.193,.156,bronze,copper,11,18)
    vein(b,mint,u=>at(u,.628,.338),.172,.852,.023,3,22)
    vein(b,mint,u=>at(u,1.043,.049),.021,.93,.021,3,20)
    vein(b,silver,u=>at(u,1.031,-.131),.027,.966,.021,7,21)
    for(let i=0;i<15;i++){
       const u=.087+i*.058
       b.bar(i%4?bronze:mint,at(u,1.044,-.137),at(u+.014,1.044,.019),.016,i%4?11:3,.022)
    }
    vein(b,copper,u=>at(u,.091,-.182),.017,.848,.041,11,21)
    for(let i=0;i<6;i++){
       const u=.241+i*.097
       skinBand(b,at,u,u+.032,.186,.891,.357,.104,i%3===2?copper:graphite,silver,i%3===2?11:8,2)
       b.bar(i===1?frost:mint,at(u+.014,.32,.364),at(u+.014,.57,.364),.015,3)
    }
    b.bar(black,at(.945,.5,.069),at(1,.64,.036),.127,8,.078,8)
    b.orb(frost,...at(1,.64,.036),.049,.04,.061,4,8)
    b.orb(mint,...at(.012,.553,.045),.059,.084,.086,3,8)
    b.bar(copper,[3.069,.323,-.111],at(.466,.216,-.161),.104,11,.147,10)
    b.bar(basalt,[3.14,.467,.738],at(.572,.241,-.12),.14,8,.084,9)
    b.orb(teal,3.228,.389,.164,.325,.196,.361,1,14)
    hoop(b,copper,3.215,.516,.166,.259,.038,11,22,true)
    hoop(b,mint,3.215,.542,.166,.178,.022,3,18,true)
 })
 o.tips.push(pivot(arm,'Burner socket',.094,.267,2.368))
 const rudder=o.axis(cradle,'Folding vane',2.93,.554,1.289,b=>{
    // Splay the full-depth air brake away from its hydraulic bellows.
    // Each face is clad separately around the same inclined middle plane.
    const P=(h,z,v=0)=>[2.944-.238*(h-1.119)+.078*(z-1.941)+v,h,z]
    const inset=(color,shape,v,thick,kind)=>{
       const a=shape.reduce((s,[h,z])=>s+P(h,z)[0]/shape.length,0)
       b.sheet(color,shape,a+v,thick,.057,copper,kind,-.238,.078,1)
    }
    inset(basalt,[[.443,.75],[.924,.926],[1.871,2.369],[1.707,3.072],[1.149,2.527],[.417,1.937]],0,.171,8)
    for(const j of [-1,1]){
       inset(copper,[[.642,.924],[.91,1.034],[1.838,2.395],[1.716,2.873],[1.586,2.501],[.92,1.524]],j*.089,.035,11)
       inset(china,[[.781,1.087],[.969,1.275],[1.726,2.343],[1.609,2.448],[1.474,2.29]],j*.116,.033,12)
       inset(teal,[[.674,1.297],[1.453,2.348],[1.632,2.87],[1.224,2.414],[.567,1.892]],j*.091,.062,1)
       inset(basalt,[[.771,1.631],[1.286,2.244],[1.391,2.557],[.711,1.924]],j*.138,.034,8)
       line(b,mint,[P(.839,1.303,.142*j),P(1.529,2.36,.143*j),P(1.65,2.86,.129*j)],.016,3)
       for(let n=0;n<4;n++){
          const h=.821+n*.107,z=1.947+n*.114
          b.bar(n%2?copper:mint,P(h,z,j*.163),P(h+.042,z-.115,j*.164),.018,n%2?11:3,.012)
       }
       b.bar(copper,P(1.176,2.522,j*.11),P(1.667,2.998,j*.104),.041,11,.017)
       b.bar(frost,P(1.712,2.991,j*.103),P(1.816,2.482,j*.103),.024,3,.014)
       b.orb(silver,...P(.671,1.452,j*.153),.021,.074,.074,7,9)
       b.orb(mint,...P(.671,1.452,j*.168),.021,.043,.043,3,7)
    }
 })
 o.moves.push((t,k,turn,pitch,cast)=>{
    beam.rotation.set(.041*pitch,.055*k,.047*turn*d+.041*k+.082*cast,'YXZ')
    arm.rotation.set(-.043*pitch+.049*cast,.059*k+.037*cast,.078*sin(1.384*t)-.121*k+.372*cast,'YXZ')
    rudder.rotation.z=-.204-.637*k+.233*cast+.046*d*turn
 })
}
export function createNadir(maps){
 const o=chassis(maps,1)
 bulkhead(o);gravityWell(o)
 o.half((side,d)=>{pontoon(o,side,d);ballast(o,side,d)})
 return o.finish()
}
