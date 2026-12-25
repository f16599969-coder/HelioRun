import * as T from 'three'
import {flux} from './flux.js'
const {sin,cos,PI}=Math,tau=2*PI
const carbon=0x101022,steel=0x404365,chrome=0xbcbfe6,gold=0xffb85c,bronze=0x915127,
 pearl=0xe9f4ff,night=0x282270,iris=0x7352fc,cyan=0x14fcec,ocean=0x1099bb,pink=0xff318c,rose=0xe70f7b
// Material slots within a single draw for each articulated assembly.
const satin=0,metal=1,opal=2,lamp=3,glass=4
const V=v=>new T.Vector3(...v),mix=(p,q,f)=>p.map((v,i)=>v+(q[i]-v)*f),plus=(p,q)=>p.map((v,i)=>v+q[i])
const oval=Array.from({length:20},(_,i)=>[sin(tau*i/20),cos(tau*i/20)])
const shell=[[0,1],[.5,.97],[.8,.78],[1,.18],[.93,-.57],[.54,-.95],[0,-1],[-.54,-.95],[-.93,-.57],[-1,.18],[-.8,.78],[-.5,.97]]
const hex=[[.59,1],[1,.28],[.79,-.81],[.38,-1],[-.38,-1],[-.79,-.81],[-1,.28],[-.59,1]]
function metalwork(){
 const xyz=[],rgb=[],types=[],cache=new Map()
 function tri(p,q,r,c,k=satin){
   let col=cache.get(c)
   if(!col){col=new T.Color(c).toArray();cache.set(c,col)}
   xyz.push(...p,...q,...r);rgb.push(...col,...col,...col);types.push(k,k,k)
 }
 function face(p,c,k){for(let i=2;i<p.length;i++)tri(p[0],p[i-1],p[i],c,k)}
 function join(a,b,c,k){for(let i=0;i<a.length;i++){const j=(i+1)%a.length;tri(a[i],a[j],b[j],c,k);tri(a[i],b[j],b[i],c,k)}}
 function loft(rows,c,k=satin,prof=shell,cap=true){
   let last
   for(const [z,x,y,w,h] of rows){
     const ring=prof.map(([u,v])=>[x+u*w,y+v*h,z])
     if(last)join(last,ring,c,k);else if(cap)face(ring,c,k)
     last=ring
   }
   if(cap)face(last,c,k)
 }
 function plate(p,delta,c,k=satin,edge=steel,b=.065){
   const mid=p.reduce((a,v,i)=>mix(a,v,1/(i+1)))
   const lip=p.map(v=>mix(v,mid,b)),base=p.map(v=>plus(v,delta))
   const rail=p.map((v,i)=>mix(v,base[i],.29))
   face(lip,c,k);join(lip,rail,edge,metal);join(rail,base,carbon,metal);face(base,steel,metal)
 }
 function pin(a,b,r,s,c,k=metal,n=8){
   const d=V(b).sub(V(a)).normalize(),h=new T.Vector3()
   const u=h.crossVectors(d,Math.abs(d.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize()
   const v=new T.Vector3().crossVectors(u,d)
   const ring=(p,r)=>Array.from({length:n},(_,i)=>V(p).addScaledVector(u,r*cos(tau*i/n)).addScaledVector(v,r*sin(tau*i/n)).toArray())
   const A=ring(a,r),B=ring(b,s);join(A,B,c,k);face(A,c,k);face(B,c,k)
 }
 function cable(p,r,c,k=metal){
   const curve=new T.CatmullRomCurve3(p.map(V)),steps=p.length*3,pts=curve.getPoints(steps)
   for(let i=1;i<pts.length;i++)pin(pts[i-1].toArray(),pts[i].toArray(),r,r,c,k,6)
 }
 function build(mat,name){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.setAttribute('finishId',new T.Float32BufferAttribute(types,1))
   g.computeVertexNormals()
   // Weld the canopy normals but preserve cut metal edges and panel breaks.
   const normals=g.attributes.normal,shared=new Map()
   for(let i=0;i<types.length;i++)if(types[i]===glass){
     const id=xyz.slice(i*3,i*3+3).join(',')
     if(!shared.has(id))shared.set(id,[])
     shared.get(id).push(i)
   }
   for(const ids of shared.values()){
     const d=new T.Vector3()
     for(let i of ids)d.add(new T.Vector3().fromBufferAttribute(normals,i))
     d.normalize();for(let i of ids)normals.setXYZ(i,d.x,d.y,d.z)
   }
   const m=new T.Mesh(g,mat);m.name='X-12 / '+name;return m
 }
 return {face,loft,plate,pin,cable,build}
}
function coating(u){
 const m=new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1,side:T.DoubleSide,envMapIntensity:1.39})
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,u)
   s.vertexShader='attribute float finishId;varying float fId;varying vec3 seat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfId=finishId;seat=position;')
   s.fragmentShader='uniform float beat,push,surge,wound,frost;varying float fId;varying vec3 seat;\n'+s.fragmentShader
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec3 eyeV=normalize(vViewPosition);float nd=clamp(dot(eyeV,normal),.0,1.);
     float edgeV=pow(1.-nd,2.1);
     float scan=.5+.5*cos(beat*5.-seat.z*7.7-abs(seat.x)*3.);
     float cut=fract(sin(dot(floor(seat.xz*vec2(500.,925.)),vec2(17.3,47.39)))*312.7);
     metalnessFactor=.31;roughnessFactor=.246;
     if(fId>.5&&fId<1.5){
       metalnessFactor=.76;roughnessFactor=.235+cut*.09;
       diffuseColor.rgb*=.905+.14*cut;
     }
     if(fId>1.5&&fId<2.5){
       metalnessFactor=.48;roughnessFactor=.19;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.67,.82),.49*edgeV);
       diffuseColor.rgb+=vec3(.14,.035,.2)*(.5+.5*sin(seat.x*2.6+seat.z*2.))*(1.-nd);
     }
     if(fId>3.5){metalnessFactor=.48;roughnessFactor=.089;diffuseColor.rgb=mix(vec3(.008,.011,.055),vec3(.036,.75,.72),edgeV*.85);}
   `)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     if(fId>2.5&&fId<3.5){
       float flicker=pow(.5+.5*cos(12.7*abs(seat.x)-beat*(6.+surge*9.)),3.);
       outgoingLight=diffuseColor.rgb*(.96+push*.97+pow(scan,5.)*1.47+surge*.54+flicker*.47);
       outgoingLight=mix(outgoingLight,vec3(.13,1.26,1.83)*(.74+flicker+.66*push),frost);
       outgoingLight+=vec3(.27,.45,.62)*flicker*flicker*(.32+surge);
     }else{
       vec3 rv=reflect(-eyeV,normal);
       float sheen=exp(-abs(rv.y+.34*rv.x-.31)*20.);
       float stripe=exp(-abs(rv.x-.27*rv.y+.2)*62.);
       outgoingLight+=vec3(.23,.62,.95)*(.047*edgeV+.12*sheen+.08*stripe);
       if(fId>3.5)outgoingLight+=vec3(.08,.64,.92)*(.26*sheen+.44*stripe+edgeV*.35)+vec3(.15,.047,.32)*(1.-nd);
       if(fId>1.5&&fId<2.5)outgoingLight+=vec3(.11,.04,.31)*(.25+.43*edgeV)+vec3(.06,.35,.52)*edgeV;
       float vent=exp(-3.1*abs(seat.x))*smoothstep(.3,1.5,seat.z);
       outgoingLight+=vec3(.14,.33,.86)*vent*(.55+push);
     }
     outgoingLight+=wound*vec3(.43,.032,.005);
     #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=> 'astra-coating'
 return m
}
function fuselage(b){
 const {loft,plate,pin,cable}=b
 loft([[-3.51,0,-.054,.012,.017],[-2.55,0,-.058,.208,.127],[-1.49,0,-.04,.371,.21],[-.42,0,0,.65,.307],[.52,0,.018,.64,.385],[1.1,0,.038,.475,.455]],carbon,metal)
 loft([[-3.47,0,-.05,.019,.021],[-2.46,0,.016,.21,.099],[-1.46,0,.071,.402,.162],[-.65,0,.102,.547,.198],[.39,0,.12,.494,.248],[.96,0,.078,.453,.297]],iris,opal)
 loft([[-3.54,0,-.055,.015,.018],[-3.1,0,-.005,.097,.054],[-2.72,0,.04,.081,.039],[-2.24,0,.143,.038,.017]],gold,metal)
 loft([[-2.93,0,.071,.014,.016],[-2.42,0,.122,.03,.016],[-2.1,0,.163,.024,.02]],cyan,lamp)
 // Teardrop canopy with its inner pressure ring.
 const glassRows=[[-2.29,.172,.038,.013],[-1.65,.228,.276,.218],[-.99,.284,.382,.389],[-.56,.3,.36,.436],[-.18,.294,.278,.355],[.16,.245,.12,.222],[.31,.21,.029,.096]]
 const shape=new T.CatmullRomCurve3(glassRows.map(([z,y,w,h])=>new T.Vector3(z,w,h)))
 const points=new T.CatmullRomCurve3(glassRows.map(([z,y])=>new T.Vector3(z,0,y)))
 const dome=Array.from({length:35},(_,i)=>{
   const p=shape.getPoint(i/34);return [p.x,0,points.getPoint(i/34).z,p.y,p.z]
 })
 const profile=Array.from({length:24},(_,i)=>[sin((i/23-.5)*PI),cos((i/23-.5)*PI)])
 profile.push([.8,-.36],[-.8,-.36])
 loft(dome.map(([z,x,y,w,h])=>[z,x,y-.056,w+.048,h+.029]),night,opal,profile)
 for(const s of [-1,1])cable(dome.filter((_,i)=>i%4===0).map(([z,x,y,w,h])=>[s*(w+.036),y+.024,z]),.016,gold)
 loft(dome,carbon,glass,profile)
 for(let cut of [8,21,27]){
   loft(dome.slice(cut,cut+2).map(([z,x,y,w,h])=>[z,x,y,w+.009,h+.011]),cut===21?gold:steel,metal,profile,false)
 }
 loft([[-.33,0,.275,.15,.19],[.11,0,.361,.235,.202],[.55,0,.387,.306,.143],[1.11,0,.423,.19,.131],[1.41,0,.491,.075,.066]],night,opal)
 for(let i=0;i<7;i++){
   const z=.125+i*.122,y=.572-.026*sin(i*.505),w=.167-.009*i
   plate([[-w,y-.016,z],[0,y+.019,z+.047],[w,y-.016,z],[w*.91,y-.01,z+.08],[0,y+.025,z+.112],[-w*.91,y-.01,z+.08]],[0,-.078,0],i%3===0?chrome:steel,metal,carbon)
   pin([-w*.62,y+.006,z+.076],[w*.62,y+.006,z+.076],.01,.01,i<5?cyan:pink,lamp,5)
 }
}

// The white leading edges split away from the dark keel, exposing the service bay.
function shoulder({loft,plate,pin,cable}){
 const drop=[0,-.092,0]
 plate([[.084,.028,-3.06],[.382,.218,-1.72],[.711,.212,-.98],[.456,.347,-.497],[.306,.286,-1.24]],drop,pearl,satin,gold)
 pin([.201,.127,-2.53],[.586,.221,-1.231],.009,.024,cyan,lamp)
 plate([[.404,.297,-1.22],[.592,.275,-1.04],[.82,.223,-.32],[.606,.325,.45],[.37,.43,.094]],drop,iris,opal,chrome)
 plate([[.315,.341,-.076],[.586,.33,.136],[.651,.176,.986],[.427,.322,1.27],[.167,.527,.688]],drop,pearl,satin,gold)
 plate([[.369,.393,.347],[.513,.306,.574],[.509,.295,.976],[.356,.414,.78]],drop,night,opal,gold)
 loft([[-1.2,.44,-.058,.132,.209],[-.637,.699,.018,.321,.286],[.11,.709,.022,.333,.261],[.72,.718,.032,.314,.24],[1.1,.657,.04,.161,.21]],steel,metal)
 for(let i=0;i<4;i++){
   const y=.16+i*.046
   cable([[.48,y,-.73+i*.051],[.713,y+.03,-.33],[.671,y+.059,.36],[.612,y-.012,.95]],i%2?.024:.014,[gold,steel,pink,carbon][i],i===2?lamp:metal)
 }
 // Flight deck ribs.
 for(let i=0;i<8;i++){
   const z=-.36+i*.119
   pin([.474,.285,z],[.731,.319,z+.069],.022,.03,i%3?chrome:gold)
 }
 plate([[.38,-.183,-1.26],[.95,-.146,-1.508],[1.76,.051,-.198],[1.65,.008,.921],[.49,-.172,1.1]],[0,-.102,0],night,opal,gold)
 // Forward outriggers and gold-tipped plasma lances.
 plate([[.368,.048,-1.84],[.468,.064,-1.9],[1.8,.105,-.769],[1.979,.116,-.325],[1.14,.04,-.642]],drop,iris,opal,gold)
 plate([[.585,.066,-1.656],[1.32,.089,-1.191],[1.737,.115,-.754],[1.053,.097,-1.182]],[0,-.05,0],pearl,satin,chrome)
 pin([1.728,.109,-1.865],[1.646,.116,-.278],.016,.081,gold)
 pin([1.728,.118,-1.709],[1.678,.12,-.895],.045,.061,carbon)
 pin([1.718,.16,-1.699],[1.674,.189,-1.095],.012,.015,cyan,lamp)
 loft([[-1.345,1.691,.109,.036,.046],[-.79,1.67,.116,.096,.095],[-.406,1.63,.142,.123,.125],[.066,1.538,.12,.083,.074]],night,opal,hex)
 for(let i=0;i<5;i++){
    const z=-1.135+i*.071
    loft([[z,1.689,.121,.082,.096],[z+.029,1.686,.121,.085,.097]],i===2?cyan:gold,i===2?lamp:metal,hex)
 }
 // Secondary afterburner: bright split vents in a stepped, octagonal ceramic surround.
 const x=1.103
 loft([[-1.782,.91,.072,.031,.026],[-1.082,.893,.066,.206,.19],[-.404,.954,.047,.291,.275],[.512,1.046,.041,.327,.282],[1.13,x,.03,.294,.281],[1.48,x,.03,.238,.202]],carbon,metal,hex)
 loft([[-1.772,.924,.081,.04,.036],[-1.18,.939,.123,.196,.172],[-.617,.98,.144,.302,.21],[.132,1.052,.106,.312,.201],[.68,x,.129,.28,.123]],pearl,satin,hex)
 for(let i=0;i<5;i++){
    const z=-.76+i*.121,X=.931+.024*i
    plate([[X-.149,.366,z],[X+.179,.355,z+.056],[X+.163,.342,z+.117],[X-.128,.349,z+.098]],[0,-.089,0],i===0?gold:night,metal,chrome)
    pin([X-.105,.366,z+.046],[X+.113,.361,z+.083],.009,.011,cyan,lamp)
 }
 for(let i=0;i<7;i++){
   const z=.266+i*.154
   loft([[z,x,.044,.317,.27],[z+.075,x,.044,.314,.277]],i%3?steel:gold,metal,hex)
 }
 for(let [z,w,h,color,k] of [[1.246,.324,.276,night,opal],[1.337,.311,.252,chrome,metal],[1.394,.286,.229,bronze,metal],[1.416,.271,.216,gold,metal],[1.448,.245,.198,carbon,metal],[1.48,.197,.159,rose,lamp],[1.496,.177,.128,night,metal],[1.533,.141,.081,pink,lamp],[1.541,.104,.042,pearl,lamp]]){
   loft([[z,x,.038,w,h],[z+.039,x,.038,w*.98,h*.975]],color,k,hex)
 }
 for(let d of [-1,1]){
   plate([[x+d*.251,.157,-.351],[x+d*.386,.162,.41],[x+d*.317,.129,1.481],[x+d*.201,.197,1.029],[x+d*.13,.328,.471]],drop,iris,opal,gold)
   pin([x+d*.266,.227,.649],[x+d*.323,.136,1.399],.019,.009,pink,lamp)
 }
 // Crescent tail, with parallel inset trims and a perforated trailing edge.
 const winglet=(z,y,add=0)=>[1.087+(y-.31)*.486+add,y,z]
 const fin=(p,d,c,k,edge)=>plate(p.map(([z,y])=>winglet(z,y,d)),[-.061,.003,0],c,k,edge)
 fin([[-.348,.287],[.029,.462],[1.411,1.266],[1.711,1.298],[1.13,.498],[.8,.281]],0,night,opal,gold)
 fin([[-.186,.365],[.355,.694],[1.57,1.278],[.794,.709]],.04,pearl,satin,gold)
 fin([[.624,.664],[1.496,1.164],[1.079,.51],[.902,.476]],.042,iris,opal,chrome)
 pin(winglet(.659,.723,.053),winglet(1.502,1.191,.053),.022,.008,cyan,lamp)
 pin(winglet(.961,.541,-.066),winglet(1.675,1.29,-.066),.029,.012,pink,lamp)
 for(let j=0;j<4;j++){
   const y=.544+j*.108,z=1.099+j*.07
   pin(winglet(z,y,.05),winglet(z+.125,y+.022,.05),.017,.017,carbon)
   pin(winglet(z,y,-.062),winglet(z+.125,y+.022,-.062),.015,.015,gold)
 }
 // Inboard fin has a pearl chevron, gold keel and three pairs of relief slots.
 const enamel=(pts,c,k,d=-.071)=>plate(pts.map(([z,y])=>winglet(z,y,d)),[.022,0,0],c,k,gold)
 enamel([[-.22,.334],[.12,.506],[1.516,1.235],[.892,.752],[.475,.492]],pearl,satin)
 enamel([[.326,.483],[.849,.695],[1.255,.92],[.974,.491],[.682,.354]],iris,opal)
 for(let side of [-1,1]){
   const D=side>0?.065:-.09
   const stripe=(z,y,a,b,r,q,c,k=metal)=>pin(winglet(z,y,D),winglet(a,b,D),r,q,c,k)
   stripe(.029,.437,1.339,1.178,.015,.011,gold)
   stripe(.123,.406,.93,.824,.016,.011,cyan,lamp)
   stripe(.57,.378,.954,.45,.022,.018,gold)
   for(let j=0;j<5;j++){
     const z=.577+j*.073
     stripe(z,.444+.036*j,z+.12,.543+.047*j,.011,.009,j===2?rose:carbon,j===2?lamp:metal)
   }
   stripe(.983,.811,1.274,.973,.021,.014,chrome)
   stripe(1.093,.741,1.177,.99,.021,.009,chrome)
 }
 // Segmented nacelle cheek plates and a braced engine saddle.
 for(let k=0;k<3;k++){
    const z=.52+.258*k
    plate([[.756,.218,z],[.955,.353,z-.156],[1.16,.338,z+.019],[1.31,.269,z+.161],[.959,.293,z+.196],[.792,.189,z+.166]],[0,-.134,.012],k===1?night:pearl,k===1?opal:satin,gold)
    pin([.815,.264,z+.012],[.971,.356,z-.075],.014,.018,k===1?pink:steel,k===1?lamp:metal)
 }
 plate([[.193,.515,.764],[.474,.407,.578],[.748,.219,.831],[.582,.315,1.49],[.329,.491,1.58]],[0,-.126,0],night,opal,chrome)
 plate([[.241,.523,.741],[.432,.48,.746],[.528,.412,1.145],[.338,.5,1.48]],[0,-.061,0],pearl,satin,gold)
 pin([.433,.465,.874],[.364,.525,1.412],.021,.012,cyan,lamp)
 for(let j=0;j<5;j++){
   const X=.568-.009*j,z=.951+j*.079
   pin([X,.372,z],[X+.097,.27,z+.056],.018,.014,j===3?pink:gold,j===3?lamp:metal)
 }
 for(let a=0;a<8;a++){
   const k=a*PI/4
   const pos=(r,z)=>[x+cos(k)*r,.039+sin(k)*r*.859,z]
   pin(pos(.312,1.231),pos(.258,1.48),.038,.03,steel)
   pin(pos(.258,1.48),pos(.203,1.539),.03,.021,gold)
   pin(pos(.203,1.539),pos(.193,1.549),.014,.013,a%2?pink:cyan,lamp)
 }
 // Machinery below the decks, glimpsed at bank and in the reflected ship.
 for(let j=0;j<3;j++)pin([.41,-.221,-1+j*.11],[1.283,-.192,.46+j*.24],.036,.075,j===2?gold:steel)
 plate([[.355,-.28,-1.59],[.745,-.285,.23],[.366,-.35,.981],[.12,-.381,.642]],[0,.139,0],night,metal,gold)
}

// A blade is lofted from curved cross sections, with a gilded leading edge,
// recessed energy channel and two-tone trailing knife. Hinge is at the root.
function flightBlade(b,stations,top,accent,kind){
 const {face,pin,plate}=b
 const interpolate=(i,f)=>mix(stations[i],stations[i+1],f)
 const deck=(p,u,v=0)=>[p[0],p[1]+p[4]*(v+.66-1.3*Math.abs(u-.38)),p[2]+p[3]*u]
 function band(p,q,u,v,a,b,h,col,mat){
    face([deck(p,u,h),deck(q,a,h),deck(q,b,h),deck(p,v,h)],col,mat)
 }
 for(let j=0;j<stations.length-1;j++){
   const p=stations[j],q=stations[j+1]
   const stripes=[0,.055,.12,.36,.42,.65,.717,.775,.8,.963,1]
   for(let i=0;i<stripes.length-1;i++){
     const u=stripes[i],v=stripes[i+1]
     const c=[gold,steel,top,top,top,carbon,accent,chrome,night,gold][i]
     const m=[metal,metal,kind,kind,kind,metal,lamp,metal,opal,metal][i]
     band(p,q,u,v,u,v,0,c,m)
     band(p,q,u,v,u,v,-1.31,i===1?accent:i===7?gold:night,i===1?lamp:metal)
   }
   // Milled trailing edges. Each glowing cell sits behind two metal rims.
   face([deck(p,0),deck(q,0),deck(q,0,-1.31),deck(p,0,-1.31)],chrome,metal)
   const wall=(a,b,c,d,h1,h2,color,type)=>{
     const at=(v,h)=>mix(deck(p,1,h),deck(q,1,h),v)
     face([at(a,h1),at(b,h1),at(d,h2),at(c,h2)],color,type)
   }
   for(const [top,base,shade] of [[0,-.135,gold],[-.135,-.26,steel],[-.26,-.91,carbon],[-.91,-1.08,chrome],[-1.08,-1.31,night]]){
     if(shade===carbon){
       const count=j===0?4:5
       for(let i=0;i<count;i++){
         const f=i/count,d=1/count
         wall(f,f+d*.815,f+d*.155,f+d*.97,top,base,accent,lamp)
         wall(f+d*.815,f+d,f+d*.97,f+d,top,base,gold,metal)
         wall(f,f,f,f+d*.155,top,base,steel,metal)
       }
     }else wall(0,1,0,1,top,base,shade,metal)
   }
   if(j&&j<stations.length-2){
     const a=interpolate(j,.04),d=interpolate(j,.11)
     band(p,a,.0,.645,.0,.645,.055,carbon,metal)
     band(a,d,.117,.446,.117,.446,.062,gold,metal)
     for(let i=0;i<3;i++){
       const l=interpolate(j,.2+.105*i),r=interpolate(j,.275+.105*i)
       band(l,r,.46,.604,.46,.604,.071,i===0?accent:carbon,i===0?lamp:metal)
     }
   }
 }
 for(let p of [stations[0],stations.at(-1)])face([deck(p,0),deck(p,.38),deck(p,1),deck(p,1,-1.31),deck(p,.38,-1.31),deck(p,0,-1.31)],gold,metal)
}
// All lengths in metres. Outer vanes flex and sweep aft, opening slots
// between load-bearing surfaces and the shorter, illuminated flaps.
// The three spars share a shoulder plane. Keep the leading edge on a
// continuous sweep: a raked tip, then two offset feathers aft of it.
const primary=[[1.19,.157,-.48,.882,.138],[1.59,.217,-.376,1.101,.19],[2.125,.264,-.061,1.053,.155],[2.701,.319,.406,.786,.129],[3.245,.379,1.015,.446,.086],[3.578,.418,1.579,.03,.026]]
const secondary=[[1.184,.012,.113,.88,.151],[1.619,.01,.151,1.07,.141],[2.096,.022,.412,.984,.125],[2.555,.044,.863,.801,.103],[2.952,.063,1.487,.435,.084],[3.167,.075,2.165,.023,.021]]
const tertiary=[[1.216,-.137,.096,.83,.147],[1.562,-.162,.263,1.128,.132],[1.936,-.191,.684,.969,.108],[2.287,-.197,1.31,.689,.089],[2.624,-.185,2.397,.021,.023]]
function arm(b){
 const {loft,pin,plate}=b
 flightBlade(b,primary,iris,cyan,opal)
 // Broad white shoulder panel over the wing root.
 plate([[1.154,.284,-.558],[1.68,.337,-.359],[2.399,.39,.157],[2.648,.405,.682],[2.028,.364,.252],[1.322,.32,.121]],[0,-.096,0],pearl,satin,gold)
 pin([1.705,.351,-.261],[2.395,.406,.199],.018,.009,night)
 for(let i=0;i<4;i++){
   const k=i*.058
   pin([1.544+k,.338+k*.091,-.208+k],[1.719+k,.359+k*.082,.041+k],.013,.011,i===3?rose:steel,i===3?lamp:metal,5)
 }
 // A straight titanium cap and recessed nav light make the sweep readable.
 pin([2.666,.376,.448],[3.261,.402,1.058],.033,.017,chrome)
 pin([2.708,.382,.51],[3.217,.415,1.041],.016,.011,cyan,lamp)
 pin([3.275,.411,1.109],[3.576,.418,1.586],.022,.008,gold)
 // Rotating wing hinges, collar, actuator and two parallel push rods.
 for(let [y,r,c,k] of [[.199,.218,carbon,metal],[.26,.178,gold,metal],[.291,.15,night,opal],[.324,.131,cyan,lamp],[.333,.104,steel,metal],[.351,.072,gold,metal],[.373,.036,cyan,lamp]]){
   pin([1.454,y-.075,.484],[1.454,y,.484],r,r*.96,c,k,18)
 }
 for(let i=0;i<2;i++){
   const a=[1.35,.168,.518+i*.122],b=[2.313,.287,.918+i*.118]
   pin(a,b,.037,.031,chrome)
   pin(a,mix(a,b,.51),.066,.064,steel)
   pin(mix(a,b,.35),mix(a,b,.419),.071,.071,gold)
 }
}
function plumes(root,u){
 const geom=new T.CylinderGeometry(.123,.019,1,16,17,true)
 geom.rotateX(-PI/2);geom.translate(0,0,.5)
 const material=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`uniform float push,surge,beat;varying float progress;varying vec2 ring;
   void main(){vec3 p=position;progress=p.z;ring=uv;
     p.xy*=vec2(1.06,.59)*(1.+.16*sin(progress*31.-18.*beat)*(1.-progress));
     p.z*=1.45+1.32*push+1.94*surge;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float push,surge,beat,frost;varying float progress;varying vec2 ring;
   void main(){
    float t=progress,k=pow(1.-t,2.);
    vec3 blue=mix(vec3(.64,.014,1.35),vec3(.034,.4,1.65),smoothstep(.06,.6,t));
    vec3 c=mix(vec3(2.,.085,.515),blue,smoothstep(.04,.38,t));
    c+=vec3(.34,.6,.93)*max(0.,1.-t*4.);
    float q=.53+.21*sin(ring.x*75.398+progress*7.-beat*3.)+.13*sin(49.*t-beat*21.);
    gl_FragColor=vec4(mix(c,vec3(.22,1.,1.92),frost),q*k*(.59+.41*push+.37*surge));}`})
 material.forceSinglePass=true
 const jets=[-1,1].map(d=>{const f=new T.Mesh(geom,material);f.position.set(d*1.103,.038,1.574);f.frustumCulled=false;f.renderOrder=4;root.add(f);return f})
 return (turn,pitch)=>jets.forEach((f,i)=>f.rotation.set(.074*pitch,.048*(i?1:-1)-.08*turn,0))
}
export function createLuan(){
 const root=new T.Group();root.name='X-12 / Astra'
 const u={frost:{value:0},beat:{value:0},push:{value:0},surge:{value:0},wound:{value:0}}
 const paint=coating(u)
 const batch=(name,construct)=>{const b=metalwork();construct(b);return b.build(paint,name)}
 const body=batch('pressure hull',fuselage)
 root.add(body)
 const engine=flux(root),jets=plumes(root,u)
 const port=batch('vector pod',shoulder)
 const layers=[batch('crest',arm),batch('secondary',b=>flightBlade(b,secondary,pearl,pink,satin)),batch('flap',b=>flightBlade(b,tertiary,iris,cyan,opal))]
 const tips=[]
 const wings=[-1,1].map((s,i)=>{
   const side=new T.Group();side.scale.x=s;root.add(side);side.add(i?port:port.clone())
   return layers.map((l,k)=>{
     const hinge=new T.Group(),mesh=i?l:l.clone()
     hinge.position.set(1.454,.211,.484)
     mesh.position.copy(hinge.position).negate()
     hinge.add(mesh);side.add(hinge)
     if(!k){const tip=new T.Object3D();tip.position.set(...primary.at(-1).slice(0,3));mesh.add(tip);tips.push(tip)}
     return hinge
   })
 })
 function update(t,dt,boost=0,turn=0,pitch=0,damage=0,max=0,frost=0){
   u.frost.value=frost
   u.beat.value=t;u.push.value+=(boost-u.push.value)*(1-Math.exp(-dt*11));u.wound.value=damage
   u.surge.value+=(max-u.surge.value)*(1-Math.exp(-dt*5))
   const fold=.38*u.push.value+.62*u.surge.value
   for(let i=0;i<2;i++){
     const d=i?1:-1
     for(let k=0;k<3;k++){
       const flap=wings[i][k]
       const flex=k===2?.046: k===1?.009:0
       flap.rotation.set(-.018*fold+.019*pitch+flex*turn*d,
         -fold*[.188,.189,.154][k],
         fold*[-.042,-.013,.017][k]+.007*turn*d,'YZX')
     }
   }
   engine(t,dt,boost,turn,pitch,damage,max,frost)
   jets(turn,pitch)
 }
 update(0,1)
 return {root,update,tips}
}
