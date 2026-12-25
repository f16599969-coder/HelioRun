// Ω–01 太一. All coordinates in metres, +Z is aft. The same rig flies in
// the game, the hangar inspection and the exported animation.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {atelier,pivot,plasma,black,graphite,silver,gun} from './shipyard.js'
import {trim} from './livery.js'
import {taiyiAO} from './taiyi-ao.js'
const {sin,cos,PI}=Math,TAU=2*PI
const white=0xf3f5f7,ivory=0xc4d5e7,edge=0xffce72,gold=0xf9ba4c,bronze=0x855423,ink=0x0f1b36
const blue=0x1553ca,cobalt=0x0a357f,ion=0x1380ff,sky=0x43caff,ice=0xcdf8ff
const at=(a,r,z=0)=>[r*cos(a),r*sin(a),z]
const quad=(a,b,c,d)=>[a,b,c,a,c,d]
function streak(b,c,p,r=.01,type=11,n=5){
 for(let i=1;i<p.length;i++)b.bar(c,p[i-1],p[i],r,type,r,n)
}
function coat(maps,clock){
 const m=trim(maps,false),original=m.onBeforeCompile
 m.name='Imperial enamel, fire gilt, blue spinel'
 m.customProgramCacheKey=()=>'taiyi-champleve-2'
 if(maps)m.onBeforeCompile=function(s,r){
    original.call(this,s,r);s.uniforms.taiTime=clock
    s.fragmentShader='uniform float taiTime;\n'+s.fragmentShader
    .replace('float stone=(JADE>.5)?','float stone=true?')
    .replace('vec3(.98,.33,.083)','vec3(.35,.83,1.)')
    .replace('vec3(.023,.072,.151)','vec3(.009,.054,.145)')
    .replace('diffuseColor.rgb=mix(albedo',`
      float angle=pow(clamp(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),2.);
      vec3 foil=mix(vec3(.081,.18,.34),vec3(.34,.18,.063),.5+.5*sin(11.*angle+2.1*grain));
      albedo=mix(albedo,vColor.rgb*(.928+.044*grain-.09*vein)+.45*foil*angle,pearl);
      albedo=mix(albedo,vColor.rgb*(.867+.186*mark)+vec3(.019,.053,.131)*angle,gem);
      albedo=mix(albedo,vColor.rgb*(.837+.133*mark+.11*hair)+.154*foil*angle,gilt);
      diffuseColor.rgb=mix(albedo`)
    .replace('outgoingLight+=gem*','outgoingLight+=gem*.11*')
    .replace(/if\(tag\(16\.\)>\.5\)\{[^}]+\}/,`
       if(tag(16.)>.5){
         vec3 ray=refract(-eyeDir,normal,.62);
         float band=pow(.5+.5*sin(dot(ray,vec3(29.,-21.,9.))+taiTime*3.41),3.);
         float face=pow(1.-abs(dot(reflected,normalize(vec3(.4,-.31,.85)))),4.);
         outgoingLight=outgoingLight*.72+vec3(.028,.38,1.43)*(.38+band*.792+1.36*face+.57*uPower)+softbox*.76;
       }`)
    .replace('outgoingLight+=tube*watt*(1.+1.45*uPower);',`
       float wave=pow(.5+.5*cos(vHull.z*5.52+abs(vHull.x)*3.2-taiTime*6.2),6.);
       outgoingLight+=tube*watt*(.92+.49*wave+1.09*uPower);
       outgoingLight+=pearl*vec3(.081,.148,.191)*(.17+angle);
       outgoingLight+=gem*vec3(.012,.087,.28)*(.32+angle);`)
 }
 return m
}
function shadows(root){
 const table=taiyiAO[0],parts=[]
 root.traverse(o=>{if(o.isMesh&&!o.userData.fx)parts.push(o)})
 const ok=!!table&&table.names.length===parts.length&&parts.every((p,i)=>p.name===table.names[i][0]&&table.names[i][1]===p.geometry.attributes.position.count)
 const bytes=ok?unzlibSync(Uint8Array.from(atob(table.data),c=>c.charCodeAt(0))):null
 let a=0
 for(const p of parts){
    const k=2*p.geometry.attributes.position.count
    p.geometry.setAttribute('access',new T.BufferAttribute(ok?bytes.subarray(a,a+k):new Uint8Array(k).fill(255),2,true))
    a+=k
 }
 root.userData.ambientBake=ok
}
// Long curved armour pieces are built across a parametric foil. A separate
// underside and narrow rolled rim catch both the sun and the water below.
function band(b,at,lo,hi,lead,trail,y,h,color,type,n=11,border=gun){
 const upper=[],lower=[],sides=[],lip=[]
 const row=t=>{
    const q=lo+(hi-lo)*t,A=typeof lead==='function'?lead(t):lead,B=typeof trail==='function'?trail(t):trail
    const d=(B-A)*.062
    return [at(q,A+d,y+h),at(q,B-d,y+h),at(q,A,y+.61*h),at(q,B,y+.61*h),at(q,A+d,y),at(q,B-d,y)]
 }
 let prev=row(0)
 for(let i=1;i<=n;i++){
    const v=row(i/n),[a,c,e,g,j,l]=prev,[A,C,E,G,J,L]=v
    upper.push(...quad(a,c,C,A));lower.push(...quad(j,J,L,l))
    lip.push(...quad(a,A,E,e),...quad(c,g,G,C))
    sides.push(...quad(e,E,J,j),...quad(g,l,L,G))
    if(i===1)sides.push(...quad(a,e,g,c),...quad(e,j,l,g))
    if(i===n)sides.push(...quad(A,C,G,E),...quad(E,G,L,J))
    prev=v
 }
 b.poly(upper,color,type);b.poly(lower,type===12?ivory:graphite,type===12?12:8)
 b.poly(lip,border,border===gold||border===edge?11:15);b.poly(sides,ink,8)
}
function lineOn(b,at,a,z,f,h,r,c,type,count=12){
 const points=Array.from({length:count+1},(_,i)=>at(a+(z-a)*i/count,typeof f==='function'?f(i/count):f,h))
 streak(b,c,points,r,type)
}
function fuselage(b){
 b.loft(ink,[[-3.94,.009,.02,.01],[-3.16,.19,.04,.122],[-2.06,.42,.045,.206],[-1.34,.576,.05,.314],[-.31,.736,.066,.379],[.66,.651,.079,.398],[1.29,.422,.033,.298],[1.72,.294,.048,.203]],14,8)
 b.loft(white,[[-3.91,.011,.047,.01],[-3.16,.213,.091,.109],[-2.387,.322,.129,.155],[-1.876,.357,.165,.143]],10,12)
 b.loft(ink,[[-3.87,.012,.053,.018],[-2.994,.068,.185,.046],[-2.34,.179,.217,.101],[-1.72,.29,.208,.163]],8,8)
 b.loft(blue,[[-3.76,.009,.087,.01],[-2.96,.046,.21,.037],[-2.14,.097,.308,.047]],8,10)
 streak(b,ice,[[0,.084,-3.78],[0,.249,-2.96],[0,.35,-2.16]],.009,3)
 b.loft(gun,[[-3.11,.091,-.051,.03],[-1.366,.348,-.149,.118],[.125,.417,-.174,.125],[1.374,.27,-.155,.091]],8,9)
 // Single panoramic smoked canopy with a graduated crown and grille.
 b.loft(ink,[[-2.381,.112,.233,.077],[-1.99,.306,.264,.163],[-1.269,.414,.278,.259],[-.59,.409,.245,.231],[-.11,.233,.27,.19]],14,8)
 const pane=(t,a,d=0)=>{
    const r=Math.pow(Math.max(.0001,sin(PI*t)),.72),f=.68+.59*t
    return [(.369+d)*r*cos(a)*f,.312+.053*t+(.335+d)*r*sin(a)*(.703+.673*t),-2.279+t*2.07]
 }
 for(let i=0;i<20;i++){
    const a=i*PI/20,u=a+PI/20
    const glass=[]
    for(let j=0;j<24;j++){
      const k=j/24,l=k+1/24
      glass.push(...quad(pane(k,a),pane(k,u),pane(l,u),pane(l,a)))
    }
    b.poly(glass,0x133365,2)
    for(const j of [.247,.772,.811]){
       const q=j===.772?.022:.006
       b.poly(quad(pane(j,a,.006),pane(j,u,.006),pane(j+q,u,.006),pane(j+q,a,.006)),j===.772?ink:edge,j===.772?8:11)
    }
 }
 b.loft(white,[[-.753,.077,.433,.104],[-.42,.301,.417,.172],[.142,.329,.35,.141],[.431,.122,.338,.073]],10,12)
 b.sheet(ink,[[0,-.78],[.104,-.43],[.147,.041],[0,.189],[-.147,.041],[-.104,-.43]],.563,.035,.08,gold,8,0,-.157)
 for(let k=0;k<6;k++)b.block(k===0?sky:gold,0,.608-.012*k,-.447+.078*k,.105+.025*k,.015,.029,.154,0,0,k===0?4:11)
 for(const s of [-1,1]){
    for(const h of [0,.033]){
       const stripe=Array.from({length:23},(_,i)=>pane(.051+.89*i/22,s>0?h:PI-h,.016))
       streak(b,h?ion:edge,stripe,h?.006:.018,h?3:11)
    }
    const v=(x,y,z)=>[s*x,y,z]
    streak(b,gold,[v(.021,.063,-3.81),v(.217,.126,-3.16),v(.339,.219,-2.37),v(.471,.249,-1.64),v(.494,.391,-.642),v(.391,.41,-.216)],.019,11)
    streak(b,ion,[v(.206,.023,-3.114),v(.345,.092,-2.36),v(.501,.157,-1.63),v(.542,.3,-.681)],.015,4)
    streak(b,edge,[v(.16,-.149,-2.05),v(.316,-.251,-1.3),v(.352,-.281,.112),v(.306,-.211,1.08)],.015,11)
 }
}
function flank(b){
 // Separate inlet, intake ramp and cheek leading to a fork in the wing.
 b.loft(graphite,[[-2.723,.019,.051,.061,.413],[-1.622,.149,.056,.188,.618],[-.65,.244,.041,.276,.768],[.38,.398,.061,.327,.877],[1.172,.359,.057,.312,1.018],[1.74,.231,.039,.198,1.053]],10,8)
 b.sheet(white,[[.326,-2.546],[.461,-2.616],[.718,-1.599],[.979,-.626],[.86,-.108],[.607,-.334],[.499,-1.344]],.269,.09,.049,edge,12,-.077,.087)
 b.sheet(ink,[[.471,-2.255],[.597,-1.653],[.867,-.67],[.713,-.544],[.596,-1.14]],.321,.037,.059,gold,8,-.077,.087)
 b.bar(ice,[.514,.224,-2.076],[.737,.349,-.73],.009,3,.021)
 b.bar(blue,[.451,.079,-2.72],[.674,.111,-1.18],.032,10,.069)
 b.bar(edge,[.448,.072,-2.843],[.432,.103,-2.21],.005,11,.026)
 b.sheet(ink,[[.694,-1.403],[1.212,-.57],[1.637,.243],[1.435,1.214],[.948,1.567],[.614,.56]],.097,.26,.078,gun,8,-.11,.024)
 b.sheet(cobalt,[[.785,-1.205],[1.046,-.881],[1.457,.071],[1.283,.582],[.857,-.091]],.227,.074,.067,gold,10,-.119,.03)
 for(let i=0;i<7;i++){
    const x=.906+i*.042,z=-.788+i*.109
    b.bar(i===0?ice:edge,[x,.257,z],[x+.122+i*.012,.242,z+.171],.014,i===0?3:11,.008)
 }
 b.sheet(white,[[.851,-.218],[1.104,-.198],[1.417,.353],[1.347,1.032],[1.299,1.467],[.935,1.196],[.776,.411]],.34,.107,.052,edge,12,-.067,-.057)
 b.sheet(blue,[[1.104,-.092],[1.34,.387],[1.255,1.239],[1.161,1.086],[1.226,.378]],.394,.023,.093,silver,10,-.067,-.057)
 // forward guns, light guides and a bank of dark heat sinks
 b.bar(ink,[.576,-.061,-2.39],[.851,-.152,-.637],.045,8,.096,10)
 b.bar(edge,[.564,-.06,-2.454],[.609,-.073,-2.157],.057,11,.064,10)
 b.bar(ice,[.55,-.061,-2.539],[.565,-.061,-2.422],.03,4,.04)
 b.sheet(white,[[.645,-1.839],[.856,-1.329],[1.399,.283],[1.174,.805],[.764,.286]],-.174,.072,.039,gun,12,.037,-.055)
 for(let i=0;i<9;i++){
    b.block(i===0?sky:gun,.656+.012*i,.353+.011*sin(i*.318),-.571+.095*i,.132,.057,.047,0,-.251,.18,i===0?4:9)
    b.block(gold,.613+i*.019,-.218,-.618+i*.148,.099,.017,.041,0,.4,0,11)
 }
}
// Each sword sail pivots at its brass root. Leading edges form one arc at
// cruise, then separate into three illuminated steps during the last spool.
function blade(b,j){
 const main=j===0,mid=j===1
 const reach=main?2.57:mid?1.875:1.17
 const curve=(t,f,y)=>{
    const chord=(.083+(main?1.19:mid?.881:.722)*Math.pow(1-t,.711))*(1+.21*sin(t*PI))
    const rise=main?.111*t+.186*t*t:mid?.033-.088*t+.243*t*t:.413*t+.274*t*t
    const rake=main?-1.2+3.331*t-.217*sin(t*PI):mid?-.531+2.576*t-.287*sin(t*PI):-.288+2.19*t-.206*sin(t*PI)
    return [t*reach+.094*f*(1-t),rise+y*(1-.762*t)+sin(f*PI)*.052*(1-t),rake+f*chord]
 }
 const bandOf=(l,r,p,q,y,h,c,type,border=gun,n=10)=>band(b,curve,l,r,p,q,y,h,c,type,n,border)
 bandOf(0,1,0,1,-.097,.132,ink,8,gold,17)
 bandOf(.022,.984,.052,.131,.042,.046,gold,11,edge)
 bandOf(.031,.997,.138,.185,.049,.048,ice,3,silver)
 bandOf(.026,.987,.202,t=>.597+.169*t,.049,.077,j===1?cobalt:white,j===1?10:12,edge,17)
 bandOf(.132,.94,t=>.423-.109*t,t=>.437-.104*t,.132,.008,gold,11,gold)
 bandOf(.034,.568,.657,t=>.972-.118*t,.052,.043,j===1?ivory:cobalt,j===1?12:10,silver)
 bandOf(.599,.91,t=>.724+.055*t,.926,.05,.059,ivory,12,edge)
 bandOf(.018,.945,.881,.961,-.11,.071,blue,10,edge)
 lineOn(b,curve,.121,.872,.804,-.101,.012,ion,3)
 lineOn(b,curve,.131,.96,.983,0,.015,sky,main?4:3)
 // Pierced windows, machined gold rims and graduated survey marks.
 for(let i=0;i<(main?7:4);i++){
    const x=.069+i*(main?.041:.063),s=.024
    b.bar(ink,curve(x,.246,.131),curve(x+s,.442,.131),.017,8,.012,5)
    b.bar(i%3?gold:sky,curve(x+.004,.259,.151),curve(x+s+.004,.408,.149),.006,i%3?11:4,.003)
 }
 for(let i=0;i<3;i++){
    const x=.349+i*.038
    b.bar(gold,curve(x,.708,.111),curve(x+.023,.84,.111),.01,11)
 }
 if(main){
    // Leaf-shaped winglet attached to the tip of the primary blade.
    const a=curve(.957,.51,.066)
    b.bar(gold,curve(.836,.355,.155),a,.024,11,.039,8)
    b.bar(silver,a,curve(1,.38,.355),.036,7,.011)
    b.bar(ice,curve(.955,.126,.119),curve(1,.673,.19),.021,4,.007)
    b.sheet(gold,[[.32,-.19],[.883,.309],[1.225,.899],[.878,.671],[.555,.248]],.121,.046,.077,gun,11,.092,.023)
    // Cooling staples on the trailing edge.
    for(let i=0;i<10;i++)b.bar(i===9?sky:gun,curve(.066+.018*i,.861,.099),curve(.061+.018*i,1.018,.041),.011,i===9?3:7,.012)
 }
 return curve(.985,.71,.146)
}
function turbine(b,r,central){
 const P=(a,f,z)=>at(a,f*r,z*r),n=central?12:10
 b.loft(ink,[[-2.91*r,r*.67,0,r*.67],[-1.523*r,1.17*r,0,1.17*r],[-.62*r,1.16*r,0,1.16*r],[-.109*r,.967*r,0,.967*r]],16,8)
 for(const [z,rad,h,c,k] of [[-1.954,1.014,.09,gold,11],[-1.715,1.123,.064,sky,3],[-1.181,1.132,.091,gun,9],[-.39,1.033,.058,edge,11],[-.11,.981,.045,gold,11],[0,.836,.042,ion,4],[.016,.574,.05,ice,4],[.038,.364,.026,sky,4]]){
    b.ring(c,0,0,r*z,r*rad,r*h,k,0,TAU,0,0,24)
 }
 b.orb(ice,0,0,-.058*r,r*.417,r*.417,r*.209,4,12)
 for(let i=0;i<n;i++){
    const t=i*TAU/n,w=PI/n*.883
    const x=P(t-w,1.194,-1.51),y=P(t+w,1.194,-1.51),z=P(t+w,1.019,-.252),q=P(t-w,1.019,-.252),p=P(t,.967,.17)
    b.poly([...quad(x,y,z,q),z,p,q],i%2?ivory:gun,i%2?12:9)
    b.bar(gold,x,q,r*.042,11,r*.027)
    b.bar(i%2?blue:sky,P(t,1.214,-1.354),P(t,1.023,-.224),.036*r,i%2?10:3,.019*r)
    b.bar(ink,P(t,.867,-.114),P(t+.191,.498,.041),r*.133,8,.061*r)
 }
}
function orrery(frame,m,moves){
 const cell=pivot(frame,'Imperial astrolabe',0,.572,.697)
 cell.rotation.x=-.694
 const cage=atelier(cell,m,'Gilded magnetic cradle')
 const ring=(b,r,q,z,c,type,n=54)=>b.ring(c,0,0,z,r,q,type,0,TAU,0,0,n)
 ring(cage,.605,.049,-.121,ink,8)
 ring(cage,.586,.016,-.072,gold,11)
 ring(cage,.62,.017,-.083,ion,4)
 for(let i=0;i<9;i++){
    const a=i*TAU/9,R=i%3?.689:.766
    cage.bar(gold,at(a,.579,-.157),at(a,R,-.184),.044,11,.019)
    cage.bar(ice,at(a,.652,-.157),at(a,R+.037,-.18),.014,3,.003)
    cage.ring(white,0,0,-.111,.61,.041,12,a+.038,.426,0,0,48)
    cage.ring(edge,0,0,-.066,.601,.013,11,a+.038,.426,0,0,48)
 }
 cage.done()
 for(let j=0;j<2;j++){
    const q=pivot(cell,j?'Inner balance':'Ninefold escapement',0,0,j?.054:0)
    const b=atelier(q,m,'Segmented axial rotor '+j)
    const r=j?.321:.491
    ring(b,r,.026,.001,gold,11)
    ring(b,r-.033,.012,.014,j?sky:ion,4)
    for(let i=0;i<9;i++){
       const a=i*TAU/9
       b.ring(j?blue:ink,0,0,.02,r,.041,10,a+.061,.379,0,0,64)
       b.ring(j?ion:sky,0,0,.055,r,.009,3,a+.068,.363,0,0,64)
       b.bar(gold,at(a,r-.048,.01),at(a,r+.042,.047),.031,11,.014)
       b.bar(ice,at(a,r+.016,.026),at(a,r+.041,.096),.014,4,.008)
    }
    b.done()
    moves.push((t,p,side,pitch,cast)=>{
       q.rotation.set((j?.338:-.139)*sin(.844*t)+.254*cast,(j?-.213:.146)*cos(t*.914)+.128*side,(j?1:-1)*(t*(.53+j*.52)+p*1.566+cast*2.87))
    })
 }
 const q=pivot(cell,'Singularity gem',0,0,.05),b=atelier(q,m,'Electroluminescent spinel')
 const g=new T.IcosahedronGeometry(.228,1),pos=g.attributes.position
 for(let i=0;i<pos.count;i+=3){
    const v=[0,1,2].map(k=>[pos.getX(i+k),pos.getY(i+k),pos.getZ(i+k)])
    b.poly(v,i%13?ion:ice,i%13?16:4)
 }
 b.ring(ice,0,0,0,.239,.013,4,0,TAU,PI*.46,.29,36)
 b.ring(edge,0,0,0,.242,.012,11,0,TAU,PI*.25,-.52,36)
 b.done()
 moves.push((t,p,side,pitch,cast)=>{
    cell.position.y=.572+.108*p+.129*cast
    cell.rotation.x=-.694+.283*p+.211*cast
    q.rotation.set(t*.671,.81*t,2.88*cast+1.374*p)
 })
}
export function createTaiyi(maps){
 const root=new T.Group(),clock={value:0},m=coat(maps,clock),tips=[],moves=[]
 root.name='Omega 01 / TAIYI'
 root.scale.setScalar(.896);root.position.set(0,.103,.146)
 const body=atelier(root,m,'Dragonbone pressure hull')
 fuselage(body);body.done()
 orrery(root,m,moves)
 function engine(parent,x,y,z,r,side){
    const q=pivot(parent,side?'Vectoring pod':'Main drive',x,y,z)
    const hub=atelier(q,m,'Convergent nozzle')
    turbine(hub,r,!side);hub.done()
    const rotor=pivot(q,'Fan disc',0,0,.056*r)
    const b=atelier(rotor,m,'Sapphire turbine')
    for(let i=0;i<13;i++){
       const a=i*TAU/13
       b.bar(i%2?edge:ice,at(a,.447*r),at(a+.329,.783*r),r*.038,i%2?11:4,r*.016)
    }
    b.done()
    const jet=plasma(q,0,0,.157*r,r*.863,ion,true)
    moves.push((t,p,turn,pitch,cast)=>{
       const k=p+.381*cast
       rotor.rotation.z=(side||1)*(t*3.172+3.356*k)
       jet(t,k)
       q.rotation.x=pitch*.119+(side?-.078*turn*side:.01)
       q.rotation.y=.092*turn+(side?.048*(1-p):0)
       q.position.z=z+(side?.145:0)*p
    })
 }
 engine(root,0,.045,1.701,.294,0)
 for(const s of [-1,1]){
    const pod=pivot(root,s<0?'West':'East');pod.scale.x=s
    const b=atelier(pod,m,'Intakes and lance breeches')
    flank(b);b.done()
    engine(pod,1.048,.067,1.934,.273,s)
    for(let j=0;j<3;j++){
       const H=[[.891,.069,.178],[.957,-.058,.566],[.721,.222,.314]][j]
       const q=pivot(pod,'Sword sail '+j,...H)
       const f=atelier(q,m,'Rolled enamel and iridium '+j)
       const end=blade(f,j);f.done()
       if(!j)tips.push(pivot(q,'Navigation light',...end))
       moves.push((t,p,turn,pitch,cast)=>{
          const lift=sin(1.86*t+j*.653)*.013
          q.rotation.order='YXZ'
          q.rotation.x=[-.011,-.029,-.054][j]+.03*turn*s-.05*pitch
          q.rotation.y=[.006,.063,-.107][j]-p*[.117,.177,.184][j]+[.138,.109,.04][j]*cast
          q.rotation.z=[-.032,-.061,.147][j]+lift+p*[.024,-.02,.202][j]+cast*[.136,.018,.29][j]-.124*turn*s
       })
    }
 }
 function update(t,dt,boost=0,turn=0,pitch=0,damage=0,max=0,cast=0){
    clock.value=t
    const power=.283*boost+.717*max
    m.userData.poke.value=damage;m.userData.power.value=power+.843*cast
    for(const f of moves)f(t,power,turn,pitch,cast)
 }
 update(0,0);shadows(root)
 return {root,tips,update}
}
