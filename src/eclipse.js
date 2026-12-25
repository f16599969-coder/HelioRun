import * as T from 'three'
import {trim,mountShadows} from './livery.js'
import {tub,glazing} from './refit.js'
import {atelier,pivot,plasma,graphite,black,gun,silver,gold,brass} from './shipyard.js'
const {sin,cos,PI}=Math,TWO=PI*2
const ice=0x63ebff,blue=0x1760e4,pearl=0xf3f8ff,carbon=0x101b31,navy=0x112856,
  amber=0xff710a,yolk=0xffb722,coating=0x343c49,ivory=0xfff2cb,solar=0xffcc63,
  flame=0xff6925,obsidian=0x1f1523,ruby=0xb7291d,steel=0xa7b8ca
const cfg=[
 {name:'B-31 / Fulmen',shell:pearl,accent:blue,trim:steel,lamp:ice,hot:0xe2ffff},
 {name:'V-46 / Bastion',shell:coating,accent:yolk,trim:gun,lamp:amber,hot:0xffdd75},
 {name:'S-99 / Sol Invictus',shell:ivory,accent:ruby,trim:gold,lamp:solar,hot:0xfffae1}
]
function trace(b,c,line,w=.014,kind=0){
 for(let i=1;i<line.length;i++)b.bar(c,line[i-1],line[i],w,kind)
}
function skin(maps,i){
 const m=trim(maps,false)
 const paint=m.onBeforeCompile
 m.name=['Sapphire interference enamel','Graphite ceramic & hazard yellow','Gilt feathers & lacquered garnet'][i]
 m.customProgramCacheKey=()=>'eclipse-pbr-v1'
 if(maps)m.onBeforeCompile=function(shader,renderer){
   paint.call(this,shader,renderer)
   shader.uniforms.emblem={value:i}
   shader.fragmentShader='uniform float emblem;\n'+shader.fragmentShader
    .replace('float stone=(JADE>.5)?','float stone=(emblem>.1)?')
    .replace('diffuseColor.rgb=mix(albedo',`
      // Interference coating in the folds of the enamel and hairline wear.
      float band=pow(1.-max(0.,dot(normalize(vNormal),normalize(vViewPosition))),2.);
      float fine=texture2D(uScratches,tc*vec2(3.,.63)).r;
      float lacquer=tag(1.);
      vec3 spectral=emblem<.5?vec3(.064,.43,1.):emblem<1.5?vec3(.25,.17,.092):vec3(.62,.25,.071);
      albedo=albedo*(1.+(hair-.38)*.26*lacquer)+band*spectral*(.24*lacquer+.068*pearl);
      if(emblem>.5&&emblem<1.5){
         albedo+=max(0.,fine-.28)*.08*bare;
         roughnessFactor=clamp(roughnessFactor+.061*bare,.09,.76);
      }
      diffuseColor.rgb=mix(albedo`)
    .replace('vec3(.98,.33,.083)', '(emblem<.5?vec3(.16,.72,1.):vec3(1.,.58,.124))')
    .replace('vec3(.023,.072,.151)','(emblem<.5?vec3(.027,.116,.31):vec3(.205,.057,.011))')

 }
 return m
}
function frame(maps,i){
 const root=new T.Group(),m=skin(maps,i),f=cfg[i],tips=[],move=[],jets=[]
 root.name=f.name
 root.scale.setScalar([.871,.913,.875][i])
 const main=atelier(root,m,'Keel & armature')
 function pair(fn){
   for(const d of [-1,1]){
     const side=pivot(root,d<0?'Port':'Starboard')
     side.scale.x=d
     fn(side,d)
   }
 }
 function hinge(parent,name,x,y,z,paint){
    const p=pivot(parent,name,x,y,z)
    const b=atelier(p,m,name+' panel')
    paint(b);b.done().position.set(-x,-y,-z)
    return p
 }
 function cockpit(h){
   tub(root,main,m,false,h);glazing(main,false,h)
   const b=main
   for(const s of [-1,1]){
     const A=(x,y,z)=>[s*x,y+h,z]
     trace(b,f.trim,[A(.095,-.027,-1.931),A(.37,.061,-1.11),A(.335,.054,-.344),A(.154,.13,.034)],.041,7)
     trace(b,f.lamp,[A(.338,.066,-1.277),A(.393,.073,-1.087),A(.369,.068,-.48)],.013,3)
     for(let j=0;j<6;j++)b.bar(j===0?f.lamp:f.trim,A(.399,.043,-.46+j*.062),A(.494,.019,-.38+j*.062),.017,j===0?3:0)
   }
 }
 // Radiator packs use individual dark recesses, beveled louvers and inset telltales.
 function grille(b,x,y,z,n=6,spacing=.065,w=.31){
    b.block(black,x,y,z,w+.034,.042,n*spacing+.018,0,0,0,8)
    for(let k=0;k<n;k++){
      const depth=z+spacing*(k-(n-1)*.5)
      b.block(k===0?f.accent:steel,x,y+.027,depth,w,.019,spacing*.58,.34,0,0,k%3?0:7)
      if(k%2===0)b.block(f.lamp,x+.31*w,y+.033,depth+.02,.064,.008,.019,0,0,0,3)
    }
 }
 // Socket, shroud, turbine, ceramic petal tips and a cone of ionised gas.
 function motor(parent,x,y,z,r,side=1,quiet=false){
   const p=pivot(parent,'Vector nozzle',x,y,z)
   const b=atelier(p,m,'Expansion chamber'),ring=(c,h,R,t,k)=>b.ring(c,0,0,r*h,r*R,r*t,k,0,TWO,0,0,36)
   const pz=(a,k,d)=>[cos(a)*k*r,sin(a)*k*r,d*r]
   b.bar(black,[0,0,-2*r],[0,0,-.12*r],r*1.17,8,r*.953,28)
   for(const [c,h,R,t,k] of [[gun,-1.26,1.08,.13,9],[steel,-.88,1.08,.061,7],[f.lamp,-.74,1.02,.071,3],[f.trim,-.53,1.005,.064,0],[gun,-.134,.92,.109,9],[f.trim,.024,.85,.084,7],[f.lamp,.032,.67,.046,3],[f.hot,.046,.407,.066,4]])ring(c,h,R,t,k)
   b.orb(f.lamp,0,0,0,.454*r,.454*r,.122*r,4,14)
   b.orb(f.hot,0,0,.061*r,.217*r,.217*r,.121*r,4,12)
   const n=quiet?9:16
   for(let j=0;j<n;j++){
     const a=j*TWO/n
     b.bar(j%2===0?f.trim:gun,pz(a,1.12,-1.14),pz(a+.07,.997,.09),.091*r,9,.07*r)
     b.bar(f.lamp,pz(a-.02,1.05,-.39),pz(a+.01,.983,.116),.022*r,3)
     b.block(j%4===0?f.accent:f.trim,...pz(a,.86,.126),r*.144,r*.213,r*.119,0,0,a,7)
   }
   b.done()
   const impeller=pivot(p,'Turbine'),a=atelier(impeller,m,'Swept stators')
   for(let j=0;j<12;j++){
     const w=j*TWO/12
     a.bar(j%3?steel:f.hot,pz(w,.519,.079),pz(w+.31,.737,.043),.038*r,j%3?15:4,.052*r)
   }
   a.done()
   move.push((t,k)=>{impeller.rotation.z=(t*2.33+k*1.72)*side})
   jets.push(plasma(p,0,0,.081*r,r,f.lamp,i===0))
   return p
 }
 function done(){
   main.done()
   function update(t,dt,boost=0,turn=0,pitch=0,hit=0,max=0,cast=0){
     const k=.36*boost+.64*max
     m.userData.poke.value=hit;m.userData.power.value=.92*k+.67*cast
     for(const fn of move)fn(t,k,turn,pitch,cast,max,dt)
     for(const jet of jets)jet(t,k+.47*cast)
   }
   const output={root,tips,update}
   update(0,0);mountShadows(root,i+2)
   return output
 }
 return {root,m,f,tips,move,jets,main,pair,hinge,cockpit,grille,motor,done}
}

// B-31. A narrow lifting body suspended between two open superconducting ducts.
export function createBolt(maps){
 const o=frame(maps,0),{main:b,pair,move,hinge,m,grille}=o
 b.loft(carbon,[[-3.92,.012,.067,.025],[-3.19,.185,.08,.114],[-1.98,.442,.052,.237],[-.61,.733,.072,.376],[.37,.81,.045,.366],[1.55,.43,-.006,.27],[2.17,.191,-.063,.15]],14,8)
 b.loft(pearl,[[-3.87,.016,.09,.021],[-2.915,.233,.156,.117],[-1.709,.414,.24,.168],[-.511,.561,.211,.165],[.738,.431,.22,.175],[1.51,.182,.16,.113]],12,12)
 b.loft(blue,[[.011,.323,.313,.112],[.461,.392,.323,.154],[1.76,.201,.179,.156],[2.472,.023,.181,.015]],12,1)
 b.bar(ice,[0,.143,-3.661],[0,.361,-1.903],.017,3,.031)
 b.sheet(blue,[[-.091,-3.228],[0,-3.662],[.091,-3.228],[.201,-2.142],[0,-1.87],[-.201,-2.142]],.285,.039,.083,steel,1,0,.115)
 o.cockpit(.365)
 o.motor(o.root,0,-.041,2.158,.313)
 const fin=hinge(o.root,'Dorsal rudder',0,.429,.554,a=>{
   a.sheet(pearl,[[.308,-.06],[.481,.203],[1.071,1.427],[1.02,1.763],[.306,1.14]],0,.124,.031,steel,12,0,0,1)
   a.sheet(blue,[[.593,.731],[.943,1.438],[.941,1.598],[.593,1.228]],0,.133,.051,steel,1,0,0,1)
   a.bar(ice,[0,1.04,1.401],[0,.45,.164],.014,3,.023)
 })
 move.push((t,k,turn)=>{fin.rotation.y=turn*.201;fin.rotation.x=.31*k})
 pair((side,d)=>{
   const s=atelier(side,m,'Canard and lateral spar')
   s.sheet(pearl,[[.159,-2.997],[.421,-2.256],[.698,-.642],[.543,.614],[.384,.22],[.394,-1.438]],.143,.23,.08,steel,12,.075,.077)
   s.sheet(blue,[[.563,-1.376],[1.714,-.595],[1.548,-.315],[.356,-.673]],.043,.091,.055,navy,1,.078,0)
   s.bar(ice,[.571,.058,-1.348],[1.654,.146,-.608],.018,3,.01)
   s.sheet(carbon,[[.552,-.826],[1.412,-.247],[2.38,.214],[2.277,.838],[1.359,1.398],[.426,1.269]],.026,.267,.066,steel,8,.097)
   s.sheet(pearl,[[.706,-.554],[1.528,-.075],[2.437,.231],[2.371,.491],[1.343,.41],[.741,.037]],.238,.115,.11,navy,12,.103)
   s.sheet(blue,[[.697,.212],[2.217,.594],[1.66,1.058],[.541,1.144]],.204,.122,.078,steel,1,.084)
   trace(s,ice,[[.457,.24,-1.693],[.637,.262,-.457],[1.995,.319,.334]],.023,3)
   grille(s,.923,.291,.669,6,.061,.417)
   for(let k=0;k<4;k++)s.bar(k===0?ice:steel,[1.409+k*.12,.17,1.172-k*.08],[1.623+k*.106,.194,1.412-k*.076],.032,k===0?3:7,.021)
   s.done()
   const pod=hinge(side,'Arc joint',1.481,.133,.596,a=>{
     a.loft(navy,[[-1.314,.016,.17,.03,2.077],[-.514,.188,.254,.19,2.015],[.372,.259,.279,.317,1.96],[1.265,.216,.329,.202,1.977],[2.316,.035,.291,.052,2.196]],10,1)
     a.loft(pearl,[[-1.682,.016,.179,.03,2.16],[-.448,.17,.361,.109,2.003],[.454,.204,.501,.109,1.982],[1.389,.134,.478,.121,2.053],[2.48,.012,.307,.012,2.198]],10,12)
     a.bar(ice,[2.154,.186,-1.69],[1.989,.491,-.28],.012,3,.039)
   })
   const x=2.627,y=.307,z=.825,R=.746
   const duct=pivot(pod,'Duct assembly',-1.481,-.133,-.596)
   const arc=atelier(duct,m,'Open field coil')
   const P=(a,r=R,h=0)=>[x+r*cos(a),y+r*sin(a),z+h]
   for(const [color,r,w,h,k] of [[navy,R,.111,0,1],[steel,R-.108,.03,.061,7],[ice,R-.148,.021,.067,4],[blue,R+.05,.073,-.17,1],[ice,R+.066,.021,-.235,3],[pearl,R+.027,.043,.105,12]]){
     arc.ring(color,x,y,z+h,r,w,k,0,TWO,0,0,68)
   }
   for(let k=0;k<12;k++){
     const w=TWO*k/12
     arc.ring(k%3===0?blue:pearl,x,y,z,R+.046,.094,k%3===0?1:12,w,.435,0,0,84)
     arc.bar(steel,P(w,R+.053,-.226),P(w+.057,R+.071,.218),.055,15,.033)
     arc.bar(ice,P(w,R+.062,.163),P(w+.301,R+.062,.163),.016,3)
     arc.bar(silver,P(w,R-.11,-.171),P(w+.152,R-.121,-.016),.04,9,.018)
   }
   // The outer blade is attached at the 3 o'clock position of the duct.
   arc.sheet(blue,[[3.177,.202],[3.473,.735],[3.899,2.222],[3.818,2.856],[3.342,1.779],[3.196,.859]],.414,.141,.071,steel,1,.294,.053)
   arc.sheet(pearl,[[3.237,-.517],[3.478,.345],[3.834,2.256],[3.436,1.572],[3.224,.834]],.515,.137,.068,steel,12,.33,.069)
   trace(arc,ice,[[3.302,.477,.505],[3.531,.568,1.663],[3.852,.633,2.72]],.018,3)
   for(let k=0;k<5;k++)arc.bar(k===0?ice:gun,[3.443+k*.038,.599+k*.021,.74+k*.175],[3.536+k*.038,.65+k*.023,.817+k*.156],.017,k===0?3:7)
   arc.done()
   const rotor=pivot(duct,'Arc turbine',x,y,z),blades=atelier(rotor,m,'Superconductor vanes')
   for(let i=0;i<9;i++){
     const a=i*TWO/9
     blades.ring(i%3?steel:ice,0,0,.011,.503,.026,i%3?7:4,a,.546,0,0,84)
     blades.bar(i%3?blue:ice,[.515*cos(a),.515*sin(a),.023],[.63*cos(a+.344),.63*sin(a+.344),-.223],.028,i%3?1:3,.051)
   }
   blades.done()
   o.tips.push(pivot(duct,'Blade tip',3.842,.63,2.731))
   move.push((t,k,turn,pitch,cast)=>{
      rotor.rotation.z=t*1.465+k*1.9+cast*4.036
      pod.rotation.set(.074*pitch,.048*sin(t*1.1)-.21*k,.053+.181*cast-.109*turn*d-.126*k)
   })
   o.jets.push(plasma(duct,x,y,z+.03,.56,0x169eff,true))
 })
 return o.done()
}

// V-46. Twin rotary railguns are carried on armoured outriggers with split
// speed brakes. Only the exposed breeches, canted stabilisers and locks move.
export function createBastion(maps){
 const o=frame(maps,1),{main:b,pair,move,hinge,m,grille}=o
 b.loft(coating,[[-2.866,.21,.001,.135],[-2.535,.496,.019,.268],[-1.447,.795,.048,.393],[-.278,1.026,.062,.511],[.934,.971,.142,.532],[1.917,.805,.027,.412],[2.169,.54,.004,.248]],8,0)
 b.loft(black,[[-2.962,.21,.061,.115],[-2.63,.317,.096,.169],[-2.173,.367,.124,.116]],8,8)
 b.sheet(yolk,[[-.2,-2.842],[.2,-2.842],[.323,-2.079],[0,-1.65],[-.323,-2.079]],.293,.128,.155,gun,1,0,.192)
 b.block(black,0,.11,-2.991,.296,.109,.066,0,0,0,8)
 b.block(amber,0,.127,-3.031,.216,.041,.012,0,0,0,4)
 o.cockpit(.476)
 b.loft(graphite,[[-.13,.263,.478,.144],[.325,.52,.47,.249],[1.218,.558,.473,.297],[2.08,.363,.38,.101]],8,8)
 grille(b,0,.784,.879,9,.072,.579)
 for(let i=0;i<3;i++)b.block(i===0?yolk:gun,0,.682-.065*i,1.494+i*.152,.78,.067,.09,.389)
 o.motor(o.root,0,.013,2.412,.493)
 pair((side,d)=>{
    const a=atelier(side,m,'Reinforced boarding and thermal channel')
    a.sheet(coating,[[.411,-2.568],[1.014,-1.873],[1.383,-.562],[2.953,-.254],[3.457,.465],[3.446,1.624],[2.65,1.756],[.986,1.554],[.383,.103]],-.021,.368,.059,steel,0)
    a.sheet(gun,[[.278,-2.507],[.61,-2.267],[1.024,-1.229],[.952,.072],[.6,.282],[.433,-.944]],.278,.146,.09,steel,17,.049,.116)
    a.sheet(yolk,[[.437,-2.21],[.691,-1.935],[.845,-1.281],[.645,-1.35]],.308,.107,.13,black,1,0,.146)
    a.sheet(steel,[[.634,-.855],[1.015,-.482],[1.404,.227],[1.138,1.503],[.807,1.721],[.472,.639]],.466,.179,.085,gun,7)
    a.sheet(graphite,[[.738,-.538],[1.115,-.18],[1.329,.22],[1.094,1.384],[.756,1.498],[.587,.626]],.566,.12,.09,steel,8)
    grille(a,.887,.637,.536,7,.095,.432)
    a.block(yolk,.845,.645,1.15,.405,.073,.17,0,-.12,0,1)
    for(let j=0;j<3;j++)a.block(black,.69+.103*j,.683,1.149-j*.01,.048,.012,.181,0,.384)
    for(let i=0;i<4;i++){
      a.bar(i%2?amber:steel,[.601+i*.074,.419,-1.253+i*.191],[.731+i*.071,.461,-1.184+i*.191],.02,i%2?3:0)
      a.block(i?gun:yolk,.745,.3-i*.152,1.94,.163,.081,.164,.18,0,0,i?7:1)
    }
    a.block(black,1.181,.119,-1.178,.378,.466,.789,0,0,0,8)
    a.bar(gun,[1.211,.212,-1.41],[1.623,.148,-2.044],.112,7,.084)
    a.bar(steel,[1.267,.226,-1.508],[1.448,.19,-1.726],.137,15,.137)
    a.done()
    // Annular breach and the six bores. Staggered weapon ends remain visible head-on.
    const pod=hinge(side,'Outrigger',1.12,0,.762,s=>{
      const x=1.773
      s.loft(graphite,[[-2.44,.306,.135,.321,x],[-1.841,.504,.142,.51,x],[-.973,.556,.113,.592,x],[.314,.637,.132,.639,x],[1.344,.582,.117,.579,x],[1.927,.487,.113,.496,x]],10,8)
      s.loft(coating,[[-1.849,.355,.284,.337,x],[-1.472,.509,.328,.416,x],[.035,.571,.283,.536,x],[.358,.542,.268,.488,x]],8,0)
      s.loft(yolk,[[-1.832,.183,.45,.215,x],[-1.315,.368,.57,.243,x],[-.429,.461,.505,.314,x],[-.177,.371,.476,.305,x]],8,1)
      s.loft(gun,[[.701,.49,.294,.43,x],[1.319,.529,.273,.448,x],[1.689,.49,.244,.388,x]],8,7)
      for(const [z,R,c] of [[-2.04,.426,gun],[-1.918,.493,amber],[-1.844,.503,steel],[.345,.647,steel],[.44,.639,amber],[.571,.631,gun],[1.667,.576,black]]){
        s.ring(c,x,.129,z,R,.058,c===amber?3:9,0,TWO,0,0,28)
      }
      grille(s,x,.828,-.8,7,.082,.391)
      for(let j=0;j<4;j++){
        s.block(black,x+.536,.191,-1.202+j*.205,.109,.45,.12,.253,0,-.11,8)
        s.block(j===0?amber:steel,x+.6,.215,-1.217+j*.205,.049,.364,.052,.253,0,-.11,j===0?3:0)
      }
      s.bar(steel,[1.236,.672,-.393],[1.273,.561,1.615],.058,7)
      s.bar(amber,[1.304,.683,-.415],[1.383,.611,1.39],.022,3)
      s.block(black,x,.722,1.027,.489,.082,.56,0,0,0,8)
      for(let j=0;j<6;j++)s.block(j%2?yolk:gun,x,.781,.8+j*.092,.511,.035,.061,.167,0,0,j%2?1:7)
    })
    const cradle=pivot(pod,'Recoil cradle',-1.12,0,-.762)
    o.motor(cradle,1.773,.12,2.408,.521,d)
    const barrel=pivot(cradle,'Rotary cannon',1.773,.132,-2.025),c=atelier(barrel,m,'Bores & induction sleeves')
    c.bar(black,[0,0,.21],[0,0,-1.057],.177,8,.114,12)
    for(let j=0;j<6;j++){
      const angle=j*PI/3,x=cos(angle)*.229,y=sin(angle)*.229
      c.bar(gun,[x,y,0],[x,y,-1.331],.098,9,.087,9)
      c.bar(black,[x,y,-1.338],[x,y,-1.368],.082,8,.082,10)
      c.bar(amber,[x,y,-1.371],[x,y,-1.381],.048,4,.033,9)
      c.bar(steel,[x*1.39,y*1.39,-.224],[x*1.36,y*1.36,-1.156],.019,15)
    }
    for(const [z,col,w] of [[-.162,steel,.047],[-.295,amber,.029],[-.681,gun,.06],[-1.102,yolk,.068],[-1.207,black,.044]]){
      c.ring(col,0,0,z,.293,w,col===amber?3:0,0,TWO,0,0,18)
    }
    c.done()
    const brake=hinge(cradle,'Armour brake',2.182,.12,.317,s=>{
      s.sheet(graphite,[[2.011,-.903],[2.541,-.49],[3.541,.514],[3.64,1.126],[3.407,1.77],[2.124,1.355]],.213,.25,.048,steel,8,.113)
      s.sheet(yolk,[[2.267,-.612],[2.531,-.442],[3.489,.571],[3.524,.847],[2.594,.191]],.413,.157,.076,gun,1,.143)
      s.sheet(coating,[[2.452,.304],[3.532,1.014],[3.345,1.665],[2.621,1.368]],.442,.161,.104,gun,0,.107)
      s.bar(amber,[2.337,.389,-.223],[3.432,.517,.811],.021,4)
      for(let j=0;j<4;j++)s.block(j<2?gun:amber,2.88+j*.113,.512+j*.011,1.081+j*.074,.054,.017,.299,.113,-.26,.066,j<2?0:3)
      s.sheet(coating,[[.336,-.057],[.757,.298],[1.394,1.371],[1.397,1.741],[.316,1.414]],2.592,.15,.061,gun,0,.42,0,1)
      s.sheet(yolk,[[.9,.766],[1.315,1.452],[1.308,1.605],[.909,1.113]],2.733,.184,.041,black,1,.422,0,1)
      s.bar(amber,[2.452,.359,-.133],[2.967,1.451,1.342],.023,3,.019)
      s.bar(steel,[3.417,.251,1.612],[3.327,.592,1.931],.067,0,.052)
    })
    o.tips.push(pivot(brake,'Wingtip',3.354-2.182,.523-.12,1.768-.317))
    move.push((t,k,turn,pitch,cast)=>{
       barrel.rotation.z=t*.513+cast*9.7+k*1.1
       pod.rotation.x=pitch*.082-.158*cast
       brake.rotation.set(-.083*pitch,-.229*k,.047+.082*sin(t*1.882)+.276*cast-.184*k-turn*d*.088,'YZX')
    })
 })
 return o.done()
}

// S-99. Each of the six wing roots carries a fan of separately machined
// feathers. Their recessed spine stays parallel to the local cambered plate.
function pinion(b,from,to,width,id,top){
 const [x,y,z]=from,dx=to[0]-x,dz=to[2]-z,dy=to[1]-y
 const L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,wt=width*.5
 const X=(s,h)=>x+dx*s-uz*h*wt,Z=(s,h)=>z+dz*s+ux*h*wt
 const P=(s,h,H=0)=>[X(s,h),y+dy*s+H,Z(s,h)]
 function plate(c,pts,height,thickness,kind,bevel=.054,edge=gold){
   const center=pts.reduce((q,[u])=>q+u,0)/pts.length
   b.sheet(c,pts.map(([u,w])=>[X(u,w),Z(u,w)]),y+dy*center+height,thickness,bevel,edge,kind,ux*dy/L,uz*dy/L)
 }
 const hue=id===0?ivory:id===1?0xdc853b:obsidian
 plate(obsidian,[[0,-.463],[.23,-1],[.62,-.84],[1,0],[.49,.97],[.11,.81]],0,.118,8,.05,brass)
 plate(hue,[[.059,-.38],[.223,-.934],[.63,-.769],[1,0],[.528,.793],[.163,.724]],.078,.067,id===0?12:id===1?11:1)
 plate(id===1?ruby:obsidian,[[.097,-.163],[.274,-.463],[.786,-.269],[.911,0],[.52,.264],[.246,.217]],.111,.016,1,.129,brass)
 trace(b,solar,[P(.083,.007,.127),P(.313,-.146,.127),P(.87,-.019,.122)],top?.019:.011,3)
 trace(b,gold,[P(.066,-.498,.067),P(.236,-.928,.067),P(.616,-.803,.066),P(.988,-.001,.046)],.019,11)
 b.bar(top?0xffffcb:flame,P(.503,.84,.029),P(.997,.007,.012),.022,top?4:3,.006)
 if(top){
   for(let j=0;j<4;j++){
     const s=.21+j*.081
     b.bar(j===0?solar:gold,P(s,.218,.126),P(s+.055,.711,.121),.013,j===0?3:11,.008)
   }
   b.orb(gold,...P(.312,-.103,.137),.079,.044,.073,11,10)
   b.orb(flame,...P(.312,-.103,.172),.041,.022,.042,4,8)
 }
}
function armillary(o){
 const {root,move,m}=o
 const arm=pivot(root,'Orrery axis',0,.279,1.786)
 for(let j=0;j<3;j++){
   const h=pivot(arm,'Ecliptic '+j,0,0,j*.079)
   const g=atelier(h,m,'Annulus and graduations')
   const R=.689+j*.194,N=8+j*2
   const p=(a,r,h=0)=>[cos(a)*r,sin(a)*r,h]
   g.ring(j===2?solar:gold,0,0,0,R,.013,j===2?3:11,0,TWO,0,0,92)
   for(let k=0;k<N;k++){
      const a=k*TWO/N,t=TWO/N
      g.ring(k%3?gold:ivory,0,0,0,R+.021,.027,11,a+.046,t*.66,0,0,128)
      g.ring(j===0?flame:solar,0,0,.012,R-.03,.012,3,a+.079,t*.56,0,0,112)
      g.bar(gold,p(a,R-.063),p(a,R+.076),.021,11,.009)
      if(j===2&&k%2===0){
         const ray=R+.196
         g.poly([p(a-.054,R+.016),p(a,R+.093,.052),p(a,ray),p(a+.054,R+.016),p(a,R+.093,.052),p(a,ray)],gold,11)
         g.orb(solar,...p(a,R+.051,.052),.039,.039,.027,4,8)
      }
   }
   g.done()
   move.push((t,k,turn,pitch,cast)=>{
     const size=1+.25*cast+.11*k
     h.scale.setScalar(size)
     h.rotation.set(.06+.151*j+.107*sin(t*.89+j)+cast*(j-1)*.57,.132*sin(t+j)+.054*turn,(j%2?-1:1)*(t*(.35+j*.126)+k*1.85+cast*2.39),'YXZ')
   })
 }
}

function coronaFX(o,lobe,side,loc,index){
 // Light travelling along the ends of the feathers. Streamers follow the
 // shutter angle, leaving the central aiming corridor completely clear.
 const geometry=new T.PlaneGeometry(1,1,40,3)
 const uniforms={clock:{value:0},power:{value:0},rune:{value:index}}
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,uniforms,
   vertexShader:`uniform float clock,power,rune;
    varying vec2 coord;
    void main(){
     coord=uv;
     float h=uv.x,wind=3.7*clock+rune*1.9;
     vec3 p=vec3(0.,uv.y-.5,0.);
     p.x=(.69+.19*rune)*sin(h*2.1)*h+.115*h*sin(4.4*h-wind);
     p.y=p.y*(.32+.32*power)*(1.-h)+h*(.16*sin(h*6.-wind)+.44-.36*rune);
     p.z=(1.64+5.4*power+.21*rune)*h;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`varying vec2 coord;
    uniform float clock,power,rune;
    void main(){
      float h=coord.x,t=2.*abs(coord.y-.5),n=.5+.5*cos(h*46.-clock*15.+rune*3.1);
      float q=(exp(-6.5*t)+.32*exp(-11.*abs(t-.72))+.08*(1.-t))*pow(1.-h,1.7);
      vec3 c=mix(vec3(1.,.44,.05),vec3(1.,.074,.015),h*1.4);
      gl_FragColor=vec4(c*q*(1.89+3.4*power)*(.83+.34*n),1.);
    }`})
 const strand=new T.Mesh(geometry,mat)
 strand.userData.fx=true;strand.frustumCulled=false;strand.position.set(...loc);lobe.add(strand)
 o.move.push((t,k,turn,pitch,cast)=>{uniforms.clock.value=t;uniforms.power.value=k+.56*cast})
}
export function createSunbird(maps){
 const o=frame(maps,2),{main:b,pair,move,hinge,m}=o
 b.loft(obsidian,[[-3.876,.025,.085,.036],[-2.84,.271,.077,.154],[-1.252,.613,.06,.336],[-.34,.799,.047,.42],[.791,.86,.113,.542],[1.467,.697,.087,.502],[1.98,.382,.121,.32]],12,1)
 b.loft(ivory,[[-3.79,.047,.13,.052],[-2.479,.333,.206,.122],[-1.7,.498,.268,.165],[-.491,.521,.194,.156],[.243,.434,.36,.195],[1.119,.298,.443,.194]],12,12)
 b.sheet(gold,[[-.041,-3.919],[.041,-3.919],[.205,-2.301],[0,-1.807],[-.205,-2.301]],.299,.076,.111,brass,11,0,.132)
 b.bar(solar,[0,.202,-3.769],[0,.474,-1.936],.012,3,.045)
 o.cockpit(.409)
 b.loft(gold,[[-.219,.216,.396,.125],[.307,.437,.47,.231],[1.127,.419,.457,.243],[1.778,.16,.56,.142]],12,11)
 b.loft(ruby,[[-.01,.141,.562,.119],[.578,.263,.638,.157],[1.232,.169,.613,.097],[1.84,.039,.646,.048]],10,1)
 b.bar(flame,[0,.701,.052],[0,.815,.733],.019,3,.038)
 b.orb(gold,0,.77,.518,.192,.096,.237,11,24)
 b.orb(0xff9c33,0,.831,.521,.111,.079,.17,4,17)
 b.ring(gold,0,.827,.527,.135,.017,11,0,TWO,PI*.5)
 o.motor(o.root,0,.128,2.537,.547)
 armillary(o)
 pair((side,d)=>{
    const b=atelier(side,m,'Lacquered cheek and gold vanes')
    b.sheet(ivory,[[.079,-3.334],[.54,-2.391],[.825,-1.206],[.635,-.536],[.411,-1.314]],.131,.171,.075,gold,12,.144,.064)
    b.sheet(ruby,[[.27,-2.733],[.561,-2.283],[.594,-1.781],[.455,-1.967]],.21,.055,.071,gold,1,.155,.112)
    trace(b,gold,[[.087,.135,-3.162],[.527,.297,-2.341],[.886,.412,-1.037],[.752,.4,-.291]],.038,11)
    b.sheet(obsidian,[[.569,-1.221],[1.529,-.564],[1.932,.057],[1.298,1.434],[.655,1.054]],.07,.271,.11,gold,1,.026)
    for(let j=0;j<3;j++)pinion(b,[.521,.104+.08*j,-.566+.097*j],[1.471+.273*j,.511+.142*j,-1.663+.468*j],.572,j,j===0)
    b.loft(gold,[[-1.149,.041,.062,.051,.951],[-.515,.237,.142,.214,1.106],[.125,.453,.194,.425,1.117],[.73,.449,.189,.463,1.12],[1.47,.269,.198,.231,1.142]],10,11)
    b.loft(ruby,[[-.847,.058,.106,.065,1.014],[-.126,.186,.428,.138,1.09],[.618,.26,.554,.19,1.148],[1.326,.12,.344,.161,1.134]],10,1)
    for(let i=0;i<6;i++){
       const z=.573+.141*i,y=.736-.058*i
       b.bar(i===0?solar:gold,[.991,y-.045,z],[1.239,y,z-.05],i===0?.034:.027,i===0?3:11,.024)
       b.bar(flame,[.829,.169+.031*i,1.625],[1.041,.298+.017*i,1.46],.015,3)
    }
    b.done()
    o.motor(side,1.153,.137,1.866,.328,d,true)
    const yaws=[-.7,-.28,-.41]
    for(let j=0;j<3;j++){
      const start=[1.046,[.501,.118,-.144][j],[-.247,-.031,.425][j]]
      const tips=[[[3.418,1.722,.812],[3.227,1.48,1.244],[2.959,1.25,1.584]],
        [[4.247,.445,1.544],[4.09,.342,2.103],[3.737,.273,2.596],[3.129,.212,2.853]],
        [[3.163,-.112,2.96],[2.761,-.168,3.316],[2.246,-.198,3.412]]][j]
      const wing=hinge(side,'Solar pinion '+j,...start,s=>{
         const [x,y,z]=start
         s.bar(graphite,[x-.11,y,z],[x+.655,y+(j===0?.247:0),z+.386],.166,8,.19,12)
         s.bar(gold,[x+.179,y+.118,z],[x+.593,y+(j===0?.369:.129),z+.14],.071,11,.041)
         tips.forEach((tip,k)=>{
           const root=[x+.245-.044*k,y-.028*k,z+.148*k]
           pinion(s,root,tip,j===1?.849:.591,k%3,k<2)
         })
         const center=[x+.55,y+(j===0?.328:.158),z+.39]
         s.orb(obsidian,...center,.245,.081,.242,8,16)
         s.ring(gold,center[0],center[1]+.043,center[2],.187,.033,11,0,TWO,PI*.5,0,28)
         s.orb(solar,center[0],center[1]+.077,center[2],.124,.065,.124,4,14)
      })
      const point=tips[0].map((v,k)=>v-start[k])
      if(j===1)o.tips.push(pivot(wing,'Wingtip',...point))
      coronaFX(o,wing,d,point,j)
      move.push((t,k,turn,pitch,cast)=>{
        const wave=sin(t*1.46-j*.61)
        wing.rotation.set(.043*pitch-.018*wave,
           yaws[j]*k+(.306-j*.169)*cast+.013*wave,
           .037*wave-.064*turn*d+[.124,.039,.108][j]*k+[.217,.058,-.12][j]*cast,'YZX')
      })
    }
 })
 return o.done()
}
