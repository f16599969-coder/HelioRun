import * as T from 'three'
import {jewel,inlaidWing,nacelle,crest,sundial} from './filigree.js'
import {trim,mountShadows} from './livery.js'
import {glazing,furnace,vents,draconis,stabilizer,rails,tub} from './refit.js'
import {atelier,pivot,graphite,black,gun,silver,gold,brass} from './shipyard.js'
const {sin,cos,PI}=Math,TAU=PI*2
const hot=0xff4712,core=0xffbc67,shell=0xa91118,vermilion=0xf32816,navy=0x282938
const porcelain=0xf4f6ed,opal=0xb8dfd6,cypress=0x0c4748,lacquer=0x087069,leaf=0x24ffac,mint=0x9bffdf,ink=0x0e262d
function cabin(parent,b,m,jade){
 const h=jade?.39:.43
 tub(parent,b,m,jade,h)
 glazing(b,jade,h)
}
function dragonHull(root,m){
 const b=atelier(root,m,'Reinforced keel')
 b.loft(graphite,[[-3.69,.044,.022,.04],[-3.07,.32,.032,.158],[-2.12,.572,.035,.268],[-.85,.864,.096,.39],[.54,.978,.023,.49],[1.47,.71,.04,.382],[2.01,.293,.02,.231]],12)
 b.sheet(navy,[[-.044,-3.71],[-.407,-2.41],[-.29,-1.57],[0,-1.21],[.29,-1.57],[.407,-2.41],[.044,-3.71]],.224,.169,.063,silver,0,0,.139)
 for(const s of [-1,1]){
   b.bar(gun,[.106*s,.233,-3.272],[.349*s,.383,-2.22],.013)
   for(let i=0;i<6;i++){
     b.bar(i===3?core:gun,[s*(.406+.064*i),.372+.033*i,-2.26+.19*i],[s*(.554+.065*i),.374+.033*i,-1.89+.184*i],.014,i===3?3:0,.009)
   }
 }
 b.bar(hot,[0,.182,-3.17],[0,.34,-2.05],.011,3,.022)
 b.sheet(shell,[[-.23,-.03],[0,-.43],[.23,-.03],[.49,.889],[.17,1.54],[-.17,1.54],[-.49,.889]],.424,.146,.11,gun,1,0,-.101)
 b.block(black,0,.5,.503,.28,.097,.944,.1)
 for(let i=0;i<7;i++)b.block(i%2?hot:gun,0,.585-i*.014,.148+i*.133,.147+i*.021,.043,.047,.1,0,0,i%2?3:0)
 for(const s of [-1,1]){
    const mirror=list=>list.map(([x,z])=>[s*x,z])
    b.sheet(shell,mirror([[.17,-2.883],[.667,-2.052],[1.26,-.84],[.83,.21],[.427,-.53],[.41,-1.47]]),.273,.169,.067,silver,1,-.087*s,.137)
    b.sheet(graphite,mirror([[.46,-1.424],[1.19,-1.18],[1.53,.19],[1.13,1.51],[.492,1.033]]),.239,.484,.093,gun,0,.049*s)
    b.sheet(black,mirror([[.395,-1.12],[.76,-.51],[1.056,.874],[.705,1.473],[.44,.781]]),.49,.092,.086,silver,0,.046*s)
    b.bar(vermilion,[.51*s,.552,-.761],[.89*s,.599,.936],.023,3,.036)
    b.bar(gold,[.54*s,.561,-.761],[.874*s,.606,.481],.009)
    for(let i=0;i<6;i++){
       b.block(gun,s*(.524+.032*i),.571,.006+i*.16,.162,.045,.065,0,-.42*s)
    }
    // Recessed intakes, leading edge splitters and segmented heat shield.
    b.sheet(navy,mirror([[.84,-1.64],[1.16,-1.86],[1.65,-1.31],[1.99,.192],[1.311,.813],[.94,.47]]),.168,.491,.099,gun,0,-.026*s,.133)
    vents(b,s)
    for(let k=0;k<4;k++){
      b.sheet(k?graphite:vermilion,mirror([[1.005+.075*k,-1.344+.31*k],[1.452+.117*k,-1.095+.31*k],[1.526+.106*k,-.793+.31*k],[1.091+.066*k,-.956+.31*k]]),.493+.034*k,.31,.136,k===3?silver:gun,k?0:1,-.33*s,.204)
      // A recessed heat slit along the front edge of each shoulder.
    }
    b.sheet(gun,mirror([[.342,.638],[.696,.053],[.722,1.67],[.221,2.437],[.167,1.433]]),.165,.412,.124,silver,0,.14*s,-.13)
    b.bar(hot,[s*.387,.424,1.014],[s*.196,.262,2.205],.027,3,.013)
 }
 draconis(b);cabin(root,b,m,false);b.done()
}
function dragonWing(side,m){
 const b=atelier(side,m,'Vented delta')
 const shape=[[.71,-1.21],[1.14,-1.47],[3.921,1.5],[3.896,1.871],[2.585,1.693],[2.311,1.971],[.818,1.017]]
 b.sheet(graphite,shape,.032,.237,.037,silver,0,.089,-.014)
 b.sheet(shell,[[1.32,-1.167],[2.196,-.383],[3.982,1.511],[3.123,1.159],[2.316,.523]],.238,.113,.05,vermilion,1,.079)
 b.sheet(gun,[[1.491,-.649],[2.21,.39],[3.636,1.549],[2.418,1.19],[1.748,1.238]],.218,.121,.084,silver,0,.094)
 b.sheet(black,[[1.839,-.031],[2.248,.587],[3.228,1.34],[2.031,1.069]],.284,.096,.104,gun,0,.093)
 for(let j=0;j<7;j++){
    const x=2.17+j*.11,z=.469+j*.121
    b.bar(j===6?core:hot,[x,.32+j*.013,z],[x-.107,.357+j*.013,z+.278-.014*j],.018,3)
 }
 for(let k=0;k<4;k++){
    b.block(k%2?silver:gun,2.848+k*.178,.325+k*.014,1.589+.022*k,.142,.078,.216,0,-.27)
    b.block(hot,2.858+k*.178,.345+k*.014,1.711+.022*k,.099,.035,.037,0,-.27,0,3)
 }
 b.bar(silver,[1.891,.251,-.65],[3.81,.357,1.45],.025,0,.012)
 b.bar(hot,[2.145,.285,-.303],[3.901,.379,1.568],.023,3,.014)
 b.bar(hot,[2.038,.099,1.867],[3.821,.237,1.83],.031,3,.017)
 b.sheet(graphite,[[3.13,1.18],[4.013,1.192],[4.055,1.54],[3.743,2.17],[3.532,1.754]],.294,.137,.061,silver,0,.12,.193)
 // Rail gun with two forward floating forks.
 b.bar(gun,[2.36,.182,-1.611],[2.36,.184,1.713],.086,0,.113,10)
 b.bar(hot,[2.36,.18,-1.665],[2.36,.18,-1.611],.078,4,.08)
 for(const s of [-1,1]){
    b.sheet(s<0?gun:shell,[[2.36+s*.096,-1.901],[2.36+s*.244,-.39],[2.36+s*.28,.6],[2.36+s*.088,1.19]],.24,.205,.118,silver,0,0,.032)
    b.bar(core,[2.36+s*.105,.338,-1.502],[2.36+s*.156,.39,.431],.009,3,.021)
 }
 b.sheet(navy,[[2.13,.452],[2.376,-.141],[2.599,.611],[2.592,1.667],[2.381,2.028],[2.163,1.606]],.289,.289,.12,gun,0,0,.065)
 b.bar(hot,[2.36,.469,.21],[2.36,.56,1.841],.031,3,.016)
 rails(b)
 return b.done()
}
function horns(parent,m,dir){
 const b=atelier(parent,m,'Dorsal stabilizer')
 b.sheet(graphite,[[.17,-.662],[.34,-.791],[1.54,1.07],[1.527,1.537],[.693,1.324],[.281,1.713]],1.37,.154,.065,gun,0,.36,.034,1)
 b.sheet(shell,[[.368,-.413],[1.541,1.088],[1.55,1.547],[1.141,1.362],[.85,.681]],1.539,.104,.06,silver,1,.36,.034,1)
 b.bar(hot,[1.315,.458,-.404],[1.853,1.518,1.247],.024,3,.013)
 b.bar(core,[1.894,1.48,1.47],[1.685,1.244,1.368],.016,4)
 for(const s of [-1,1]){
    for(let k=0;k<4;k++){
       const y=.701+k*.126,x=1.347+(y-.9)*.36+s*.11
       b.bar(k===0?core:silver,[x,y,.301+k*.206],[x+.04,y+.061,.848+k*.127],.015,k===0?3:0,.011)
    }
 }
 b.bar(gun,[1.2,.21,.32],[1.66,1.31,1.34],.071,0,.038)
 stabilizer(b,dir)
 return b.done()
}
export function createDragon(maps){
 const root=new T.Group(),m=trim(maps,false),jets=[],rotors=[],tips=[],wings=[],fins=[]
 root.name='R-27 / Draconis';dragonHull(root,m)
 furnace(root,m,0,.023,2.374,.291,false,jets,rotors)
 for(const d of [-1,1]){
   const side=pivot(root,d<0?'Port':'Starboard')
   side.scale.x=d
   const hinge=pivot(side,'Delta hinge',1.072,.035,-.3),wing=dragonWing(hinge,m)
   wing.position.copy(hinge.position).negate();wings.push(hinge)
   tips.push(pivot(wing,'Wingtip',3.83,.36,1.794))
   const fin=pivot(side,'Canard pivot',1.14,.37,.38)
   horns(fin,m,d).position.copy(fin.position).negate();fins.push(fin)
   furnace(side,m,1.321,.09,1.683,.548,false,jets,rotors)
 }
 function update(t,dt,boost=0,turn=0,pitch=0,damage=0,max=0,cast=0){
    const fold=.44*boost+.56*max
    m.userData.power.value=fold+.67*cast;m.userData.poke.value=damage
    for(const f of jets)f(t,fold+.384*cast)
    for(const [i,r] of rotors.entries())r.rotation.z=(i===1?-1:1)*(t*2.28+fold*1.16)
    for(let i=0;i<2;i++){
      const s=i?1:-1
      wings[i].rotation.set(-.04*pitch+.083*s*turn,-.354*fold+.104*cast,.016*sin(t*1.54)-.058*fold+.105*cast,'YZX')
      fins[i].rotation.z=-.4*fold-.104*turn*s+.18*cast
    }
 }
 update(0,0);mountShadows(root,false);return {root,tips,update}
}

function ivoryHull(root,m){
 const b=atelier(root,m,'Jade keel')
 b.loft(cypress,[[-3.254,.017,.097,.017],[-2.61,.235,.071,.137],[-1.34,.559,.058,.29],[-.342,.723,.09,.397],[.23,.655,.036,.426],[1.285,.339,.087,.305],[1.552,.579,.133,.5]],14)
 b.sheet(porcelain,[[0,-3.791],[.304,-2.883],[.365,-2.11],[0,-1.17],[-.365,-2.11],[-.304,-2.883]],.263,.18,.1,gold,1,0,.128)
 b.bar(gold,[0,.196,-3.747],[0,.413,-1.97],.022,0,.032)
 jewel(b,0,.431,-2.201,.081,.095,.221)
 for(const s of [-1,1]){
    const mirror=list=>list.map(([x,z])=>[x*s,z])
    b.sheet(porcelain,mirror([[.105,-3.414],[.241,-2.745],[.837,-1.343],[1.188,-.567],[.747,.363],[.382,-.17],[.38,-1.43]]),.252,.228,.111,gold,1,-.14*s,.093)
    b.sheet(lacquer,mirror([[.125,-3.193],[.627,-1.689],[.981,-.759],[.837,-.331],[.43,-1.875]]),.358,.082,.098,gold,1,-.168*s,.094)
    b.bar(leaf,[s*.277,.364,-2.579],[s*.839,.453,-.91],.009,3,.023)
    b.sheet(cypress,mirror([[.465,-.83],[1.381,-.625],[1.757,.121],[.816,.884],[.316,.507]]),.079,.422,.15,gold,0,.039*s)
    b.sheet(porcelain,mirror([[.473,-.783],[1.545,-.412],[1.482,.263],[1.109,.797],[.644,1.833],[.464,1.222],[.304,.523]]),.311,.233,.107,gold,1,-.087*s,-.063)
    b.sheet(lacquer,mirror([[.512,-.324],[1.276,-.161],[1.012,.396],[.655,1.372],[.686,.513]]),.462,.064,.113,gold,0,-.054*s,-.065)
    b.bar(gold,[s*.531,.537,-.329],[s*.768,.456,.791],.023,0,.015)
    jewel(b,s*.911,.548,.065,.109,.111,.172)
    for(let k=0;k<4;k++){
      b.bar(gold,[s*(.849+k*.041),.393-.014*k,.835-.076*k],[s*(1.134+.09*k),.415-.021*k,.217-.091*k],.016,0,.028)
    }
    b.bar(gold,[s*.575,.141,1.073],[s*1.377,.178,1.396],.085,0,.048)
    b.bar(cypress,[s*.588,.147,1.106],[s*1.267,.185,1.337],.062,0,.043)
    b.bar(mint,[s*.651,.207,1.131],[s*1.309,.217,1.384],.012,6,.006)
    b.bar(mint,[s*.249,.453,.127],[s*.438,.334,1.453],.019,3,.013)
 }
 b.loft(lacquer,[[-.023,.29,.43,.12],[.578,.473,.36,.188],[1.116,.203,.387,.166],[1.711,.112,.228,.081]],12)
 jewel(b,0,.596,.605,.132,.114,.281)
 b.ring(gold,0,.55,.542,.25,.021,0,0,TAU,PI/2)
 crest(b);cabin(root,b,m,true);b.done()
}
// Continuous crescent wings. Loft each radial feather between cambered spars.
// Shell, filigree, luminous spine and trailing tip share the exact same curve.
function crescent(parent,m,upper){
 const b=atelier(parent,m,upper?'Moon sail':'Lower foil')
 function at(u,v=0,h=0){
    const a=(upper?.47:.28)+u*(upper?2.16:2.31)
    const R=(upper?2.29:1.672)+(upper?.67:.421)*v*(.057+.94*sin(PI*u)**.74)
    return [(upper?1.401:1.157)+R*sin(a), (upper?.243:-.206)+.147*sin(PI*u)+(upper?.286:-.104)*cos(1.98*PI*u)+h, (upper?-.382:.038)+R*cos(a)-.301*sin(PI*u)]
 }
 function strip(a,d,x,y,height,thick,color,type=1,steps=31){
   const top=[],rim=[],underside=[]
   const band=(q,v,z=0)=>at(a+(d-a)*q,v,height+z)
   for(let k=0;k<steps;k++){
     const p=k/steps,q=(k+1)/steps
     const u=band(p,x),v=band(p,y),w=band(q,y),e=band(q,x)
     const f=band(p,x,-thick),g=band(p,y,-thick),i=band(q,y,-thick),j=band(q,x,-thick)
     top.push(u,v,w,u,w,e)
     rim.push(u,e,j,u,j,f,g,i,w,g,w,v)
     underside.push(f,i,g,f,j,i)
     if(!k)rim.push(u,f,g,u,g,v)
     if(k===steps-1)rim.push(e,w,i,e,i,j)
   }
   b.poly(top,color,type);b.poly(rim,gold);b.poly(underside,ink)
 }
 strip(0,1,-.85,.48,0,.14,cypress,0)
 strip(.021,.986,-.81,.442,.049,.058,porcelain)
 strip(.09,.966,-.193,.288,.078,.038,lacquer,0)
 strip(.013,.968,-.59,-.49,.071,.019,gold,0)
 strip(.126,.945,-.066,.036,.102,.034,leaf,3)
 strip(.035,.857,.468,.543,-.036,.056,mint,3)
 for(let i=0;i<6;i++){
    const u=.151+.106*i
    b.bar(gold,at(u,-.73,.077),at(u+.034,-.287,.083),.013,0,.011)
    b.bar(gold,at(u+.034,-.287,.083),at(u+.093,.35,.093),.011,0,.006)
    b.orb(mint,...at(u+.033,-.281,.096),.028,.021,.033,3,8)
 }
 const socket=at(.31,-.142,.097)
 b.orb(cypress,...socket,.216,.057,.216,0)
 b.ring(gold,socket[0],socket[1]+.051,socket[2],.191,.022,0,0,TAU,PI/2)
 inlaidWing(b,at,upper)
 b.sheet(porcelain,[[1.008,-.89],[1.418,-1.095],[2.37,-.04],[2.9,.362],[2.644,.96],[1.402,.46]],upper?.285:-.148,.18,.121,gold,1,-.045,.083)
 b.sheet(lacquer,[[1.305,-.758],[2.364,-.026],[2.713,.479],[1.648,.125]],upper?.397:-.032,.063,.091,gold,0,-.03,.071)
 for(let j=0;j<8;j++){
    const u=.26+j*.067
    b.bar(j%3?gold:mint,[1.343,.237,.19],at(u,-.82,-.05),.016,j%3?0:3,.005)
 }
 for(let j=0;j<3;j++){
    const z=-.655+j*.171,h=upper?.433:-.022
    b.bar(gold,[1.47,h,z],[1.94-.067*j,h+.007,z+.384],.027,0,.008)
 }
 b.bar(gold,[1.38,.181,-.435],at(.65,-.5,.027),.076,0,.014)
 b.bar(leaf,[1.33,.197,.137],at(.407,-.513,-.04),.04,3,.019)
 return {mesh:b.done(),tip:at(.135,.301)}
}
function astrolabe(root,m){
 const b=atelier(root,m,'Inner orbit')
 const outer=atelier(root,m,'Solar gimbal')
 for(let i=0;i<3;i++){
   const a=i*TAU/3
   b.ring(gold,0,0,0,1.087,.053,0,a+.07,1.86)
   b.ring(leaf,0,0,.037,1.03,.019,3,a+.16,1.736)
   b.ring(porcelain,0,0,-.043,1.175,.092,1,a+.09,1.21)
   b.ring(lacquer,0,0,-.023,1.151,.071,0,a+1.35,.441)
   b.orb(mint,1.084*cos(a),1.084*sin(a),.04,.079,.079,.073,4,14)
 }
 for(let i=0;i<48;i++){
   const a=i*TAU/48,r=1.387
   outer.block(i%4?gold:mint,r*cos(a),r*sin(a),.027,i%4?.081:.184,i%4?.018:.032,.053,0,0,a,i%4?0:3)
   if(i%8)continue
   const at=(v,j)=>[v*cos(a+j),v*sin(a+j)]
   outer.sheet(porcelain,[at(1.342,-.126),at(1.59,0),at(1.508,.289),at(1.42,.465),at(1.37,.128)],.04,.125,.07,gold,1,0,0,2)
   outer.ring(leaf,0,0,0,1.327,.012,3,a+.057,.761)
 }
 outer.ring(gold,0,0,0,1.295,.019)
 sundial(b,outer);return [b.done(),outer.done()]
}
export function createJade(maps){
 const root=new T.Group(),m=trim(maps,true),jets=[],rotors=[],tips=[],wings=[],stars=[]
 root.name='Y-09 / Equinox'
 ivoryHull(root,m);furnace(root,m,0,.15,1.813,.567,true,jets,rotors)
 const rings=astrolabe(pivot(root,'Armillary',0,1.139,.323),m)
 for(const d of [-1,1]){
   const side=pivot(root,d<0?'Port':'Starboard');side.scale.x=d
   const layer=[true,false].map((upper,i)=>{
      const hinge=pivot(side,upper?'Jade upper':'Jade lower',1.3,.066,-.35)
      const {mesh,tip}=crescent(hinge,m,upper)
      mesh.position.copy(hinge.position).negate()
      if(upper)tips.push(pivot(mesh,'Jet origin',...tip))
      return hinge
   })
   wings.push(layer)
   const pod=pivot(side,'Votive rocket',1.486,.145,1.686)
   const b=atelier(pod,m,'Sculptured pod')
   b.loft(porcelain,[[-2.813,.005,-.035,.015],[-1.535,.241,.052,.239],[-.52,.179,.026,.16],[0,.269,.039,.287]],10)
   b.bar(gold,[0,.071,-2.55],[0,.281,-1.5],.013,0,.037)
   jewel(b,0,.271,-1.446,.096,.092,.187)
   nacelle(b);b.done();furnace(pod,m,0,.042,.025,.232,true,jets,rotors)
   const medallion=pivot(side,'Levitation core',2.46,.582,-.63)
   const star=atelier(medallion,m,'Emerald')
   star.ring(gold,0,0,0,.256,.024,0,0,TAU,1.32,.27,27)
   star.ring(leaf,0,0,0,.294,.012,3,0,TAU,.93,.07,32)
   jewel(star,0,0,0,.157,.195,.163)
   star.done();stars.push(medallion)
 }
 function update(t,dt,boost=0,turn=0,pitch=0,damage=0,max=0,cast=0){
    const fold=.44*boost+.56*max
    m.userData.power.value=fold+.64*cast;m.userData.poke.value=damage
    for(const f of jets)f(t,fold+.46*cast)
    for(const [i,r] of rotors.entries())r.rotation.z=(i===1?-1:1)*(t*3.4+fold*1.35)
    for(let i=0;i<2;i++){
       const s=i?1:-1
       const a=.27+.34*fold+.23*cast
       stars[i].position.y=.44+.149*sin(t*2.2)+.486*cast
       stars[i].rotation.set(t*1.77,t,.51)
       for(const [k,q] of wings[i].entries()){
         q.rotation.set(-pitch*.047,-fold*(k?.58:.489)+.044*sin(t*1.2),k?-.036-.031*fold:.138+.062*sin(1.88*t)+turn*.063*s+.18*cast-.075*fold,'YZX')
         q.position.x=1.27+cast*.212
       }
       rings[i].rotation.set(-1.245+.481*cast+.095*fold+a*.14*sin(t+i),s*.139*cos(t*.81+i),s*(.38*t+.96*fold+.87*cast),'YXZ')
    }
 }
 update(0,0);mountShadows(root,true);return {root,tips,update}
}
