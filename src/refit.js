import {atelier,pivot,plasma,graphite,black,gun,silver,gold,brass} from './shipyard.js'
const {sin,cos,PI}=Math,TAU=PI*2
const red=0xb50e14,signal=0xf43a12,fire=0xff6522,cream=0xffbd64,oxide=0x515361
const jade=0x087069,celadon=0x0c4748,white=0xf4f6ed,leaf=0x24ffac,ice=0x9bffdf,champagne=0xffdb95,ink=0x143037
const steel=0x8e98a8,carbon=0x131825,brilliant=0xe1e4eb
const radial=(a,r,z)=>[r*cos(a),r*sin(a),z]
const quad=(a,b,c,d)=>[a,b,c,a,c,d]
const polar=(w,r)=>[r*cos(w),r*sin(w)]
function line(b,color,points,r,type=0,last=r,n=6){
 for(let i=1;i<points.length;i++)b.bar(color,points[i-1],points[i],r+(last-r)*(i-1)/(points.length-1),type,r+(last-r)*i/(points.length-1),n)
}
// The liner, diverging nozzle, rotating compressor, fuel manifolds and centre
// plug are separate. All the turbine blades remain visible past the open lips.
export function furnace(parent,m,x,y,z,r,green,jets,rotors){
 const housing=pivot(parent,'Vector chamber '+x,x,y,z);housing.scale.setScalar(r)
 const b=atelier(housing,m,'Exhaust manifold')
 const fuel=green?leaf:fire,light=green?ice:cream,lip=green?gold:steel
 const count=green?10:14
 b.bar(carbon,[0,0,-1.86],[0,0,-.21],1.041,8,1.012,32)
 b.ring(black,0,0,-.164,.932,.129,0,0,TAU,0,0,36)
 b.ring(lip,0,0,-.668,1.049,.044)
 b.ring(lip,0,0,-.171,1.071,.033)
 b.ring(graphite,0,0,-.053,.948,.122,9)
 b.ring(fuel,0,0,.076,.803,.036,3)
 b.ring(lip,0,0,.098,.853,.029,0)
 b.ring(graphite,0,0,.051,.576,.098)
 b.ring(fuel,0,0,.188,.521,.028,3)
 b.ring(light,0,0,.195,.472,.026,4)
 b.bar(black,[0,0,-.167],[0,0,.142],.54,8,.421,32)
 b.ring(fuel,0,0,.157,.366,.052,3)
 b.bar(steel,[0,0,.132],[0,0,.244],.353,9,.264,20)
 b.ring(lip,0,0,.229,.269,.016)
 b.bar(black,[0,0,.218],[0,0,.27],.258,8,.207,18)
 b.orb(light,0,0,.26,.188,.188,.076,4,16)
 // Tapered overlapping temperature shields and their bright cut edges.
 for(let i=0;i<count;i++){
    const a=i*TAU/count,g=PI/count
    const p=(dr,z,h)=>radial(a+g*dr,h,z)
    const len=green?(i%2?.609:.393):(.387+(i%2)*.034)
    const A=p(-1.02,-.6,1.067),B=p(.986,-.6,1.067),C=p(.999,-.163,1.105),D=p(-.993,-.163,1.105)
    const E=p(-.819,len,.99),F=p(.821,len,.99),G=p(.72,len+.034,.933),H=p(-.73,len+.034,.933)
    const V=p(-.812,-.106,.871),U=p(.812,-.106,.871)
    const coat=green?(i%2?white:celadon):(i%2?oxide:gun)
    b.poly(quad(A,B,C,D),green?white:graphite,green?12:17)
    b.poly(quad(D,C,F,E),coat,green?(i%2?12:10):9)
    b.poly(quad(E,F,G,H),lip,green?11:7)
    b.poly([...quad(H,G,U,V),...quad(E,H,V,D),...quad(F,C,U,G)],carbon,8)
    // A heated inner wall and an inset edge line remain visible in rear view.
    const Q=(d,q)=>p(d*(.812-.09*q),-.106+(len+.14)*q,.865+.061*q)
    b.poly(quad(Q(-.68,.33),Q(.68,.33),Q(.54,.9),Q(-.54,.9)),green?celadon:gun,green?10:9)
    b.poly(quad(Q(-.54,.913),Q(.54,.913),Q(.568,.964),Q(-.568,.964)),green?gold:steel)
    const t=green?gold:steel
    b.poly(quad(p(-.601,-.088,1.099),p(.621,-.088,1.099),p(.34,len-.123,1.016),p(-.353,len-.123,1.016)),green?gold:carbon,green?11:8)
    b.bar(t,p(0,-.54,1.08),p(0,-.26,1.11),.032,0,.026,5)
    b.bar(i%2?t:fuel,p(0,-.042,1.105),p(0,len-.116,1.025),.019,i%2?0:3,.012,5)
    if(i%2===0){
       b.bar(t,p(0,-1.23,1.041),p(0,-.713,1.067),.082,0,.061)
       b.bar(fuel,p(.79,-1.17,1.044),p(.79,-.743,1.057),.022,3,.019)
    }
 }
 const fan=atelier(housing,m,'Swirled rotor')
 for(let i=0;i<23;i++){
   const a=i*TAU/23
   const A=radial(a,.543,.138),B=radial(a+.108,.551,.031)
   const C=radial(a+.341,.796,.029),D=radial(a+.19,.786,.171)
   fan.poly([...quad(A,B,C,D),...quad(A,D,radial(a+.118,.785,.131),radial(a-.05,.571,.133))],green?(i%2?jade:gun):oxide,green?0:9)
   fan.bar(i%4?lip:light,A,D,.012,i%4?0:6,.021,4)
   fan.poly(quad(radial(a,.277,.214),radial(a+.14,.277,.214),radial(a+.161,.412,.215),radial(a+.012,.412,.215)),carbon)
 }
 const rotor=fan.done();rotors.push(rotor)
 b.done()
 jets.push(plasma(housing,0,0,.34,.543,fuel,green))
}

// The tinted lens has a gasket for its full circumference. The outer rail
// follows the actual ellipsoid instead of intersecting the top of the dome.
export function glazing(b,green,h){
 const trim=green?gold:steel,back=green?ink:carbon,glow=green?leaf:fire
 const base=h+.08
 const dome=(q,a,w=.326,H=.269)=>{
   const f=Math.sqrt(Math.max(0,1-q*q))
   return [w*f*cos(a),base+H*f*sin(a),-.849+q*.922]
 }
 // Pressure ring and its narrow polished lip
 for(const q of [green?.56:.424,-.666]){
   const wide=q>0?.035:.014
   for(let k=0;k<16;k++){
      const a=PI*k/16,c=PI*(k+1)/16
      b.poly(quad(dome(q-wide,a),dome(q+wide,a),dome(q+wide,c),dome(q-wide,c)),back)
      b.poly(quad(dome(q-.4*wide,a,.328,.271),dome(q+.315*wide,a,.328,.271),dome(q+.315*wide,c,.328,.271),dome(q-.4*wide,c,.328,.271)),trim)
   }
 }
 for(const s of [-1,1]){
   const path=(t,y)=>[s*.328*cos(t),base+y+.021*sin(2*t),-.849+.938*sin(t)]
   for(let k=0;k<21;k++){
      const a=-PI*.5+k*PI/21,c=a+PI/21
      b.poly(quad(path(a,-.079),path(a,.031),path(c,.031),path(c,-.079)),back)
      b.bar(trim,path(a,.042),path(c,.042),.015,0,.015,5)
      if(k%3===1&&k>1&&k<20)b.bar(brilliant,path(a,.012),path(a,.052),.018,7,.014,6)
      if(k>4&&k<12)b.bar(glow,path(a,.027),path(c,.027),.006,6,.006,5)
   }
   const rail=[]
   for(let k=0;k<=9;k++){
      const t=k/9
      rail.push(dome(.481+t*.497,(s>0?0:PI)+s*(.77+t*.681),.335,.279))
   }
   line(b,trim,rail,.013,0,.022)
   line(b,back,[[s*.178,h+.308,-.444],[s*.185,h+.246,-.164],[s*.105,h+.163,.06]],.043,0,.052)
 }
 line(b,back,[[0,h+.331,-.434],[0,h+.257,-.146],[0,h+.156,.05],[0,h+.075,.285]],.049,0,.075)
 line(b,trim,[[0,h+.355,-.453],[0,h+.288,-.142],[0,h+.197,.072],[0,h+.149,.225]],.016,0,.026)
 b.bar(glow,[0,h+.355,-.368],[0,h+.246,-.009],.012,3,.017)
}

// Small planar cuts and inked markings follow the same plane as the panel.
// These are triangles, so the serials also survive the standalone GLB export.
function inkwork(b,F){
 function edge(c,p,q,w,type=14,r=w){
   const x=q[0]-p[0],y=q[1]-p[1],t=.5/Math.max(.00001,Math.hypot(x,y))
   const A=(v,z)=>F(v[0]-y*z*t,v[1]+x*z*t)
   b.poly(quad(A(p,-w),A(q,-r),A(q,r),A(p,w)),c,type)
 }
 function path(c,P,w,type=14){
    for(let i=1;i<P.length;i++)edge(c,P[i-1],P[i],w,type)
 }
 function bolt(x,z,k=.014){
   const unit=i=>[cos(i*TAU/6)*k,sin(i*TAU/6)*k]
   const vertex=(i,l)=>{const [dx,dz]=unit(i);return F(x+dx*l,z+dz*l)}
   const rim=[],head=[]
   for(let i=0;i<6;i++){
      rim.push(...quad(vertex(i,1.34),vertex(i+1,1.34),vertex(i+1,.92),vertex(i,.92)))
      head.push(vertex(i,.9),vertex(i+1,.9),F(x,z))
   }
   b.poly(rim,black,8);b.poly(head,steel,7)
 }
 const atlas={
   '2':[[0,0],[.62,0],[.62,.34],[0,.68],[0,1],[.62,1]],
   '7':[[0,0],[.62,0],[.2,1]]
 }
 function digits(x,y,size,t=1){
   for(let [i,char] of ['2','7'].entries()){
      const points=atlas[char].map(([a,d])=>[x+t*size*(a+i*.838-.744-.136*d),y+size*(d-.5)])
      path(brilliant,points,size*.147)
   }
 }
 return {edge,path,bolt,digits}
}

export function vents(b,s){
 const center=s*1.242
 const y=.245,front=-1.654
 const at=(a,r,t)=>[center+s*r*cos(a),y+r*sin(a),front+t]
 b.bar(carbon,[center,y,front-.023],[s*1.363,.339,-.193],.279,8,.346,16)
 b.ring(oxide,center,y,front+.029,.282,.034,9,0,TAU,0,0,26)
 b.ring(steel,center,y,front-.036,.272,.017,7,0,TAU,0,0,28)
 b.ring(signal,center,y,front-.039,.231,.011,3,0,TAU,0,0,28)
 b.bar(black,[center,y,front-.05],[center,y,front-.025],.227,8,.259,22)
 b.bar(steel,[center,y,front-.085],[center,y,front-.064],.073,9,.086,14)
 b.bar(fire,[center,y,front-.094],[center,y,front-.079],.025,3,.037)
 for(let i=0;i<13;i++){
    const a=i*TAU/13
    const A=at(a,.073,-.084),B=at(a+.32,.076,-.058),C=at(a+.493,.221,-.051),D=at(a+.226,.221,-.078)
    b.poly(quad(A,B,C,D),i%2?gun:steel,9)
    b.poly(quad(A,D,at(a+.169,.221,-.078),at(a-.1,.073,-.084)),silver,7)
 }
 // Swept lip: a two-piece jaw rather than a cylindrical pipe.
 for(let i=0;i<10;i++){
    const a=i*TAU/10,e=(i+1)*TAU/10
    const rim=(j,d,v)=>at(j,d,-.099-.119*sin(j)+v)
    const A=at(a,.348,.502),B=at(e,.348,.502),C=rim(e,.328,0),D=rim(a,.328,0)
    const P=rim(a,.282,.032),Q=rim(e,.282,.032)
    b.poly(quad(A,B,C,D),i%3?graphite:red,i%3?0:13)
    b.poly(quad(P,Q,C,D),steel,7)
    b.poly(quad(P,Q,at(e,.28,.29),at(a,.28,.29)),black,8)
    if(i<4)b.poly(quad(rim(e,.33,.096),rim(a,.33,.096),rim(a,.332,.123),rim(e,.332,.123)),red,13)
 }
 // Pressure vessels, exposed hot lines and the scalloped exhaust spine.
 const top=(x,z,h)=>[s*x,h,z]
 for(let i=0;i<2;i++){
   const x=1.247+.169*i,h=.613-i*.025
   line(b,i?brass:gun,[top(x-.061,-.262,h-.119),top(x,.195,h+.084),top(x,.597,h+.106),top(x,.883,h+.073),top(x,1.197,h+.08)],.053,0,.045,8)
   for(let j=0;j<5;j++)b.bar(steel,top(x,.379+j*.142,h+.1),top(x,.419+j*.142,h+.1),.065,7,.066,8)
 }
 for(let i=0;i<4;i++){
    const z=.388+i*.22,x=1.352+i*.022
    b.sheet(i===3?red:graphite,[[s*(x-.348),z-.114],[s*x,z-.014],[s*(x+.355),z+.235],[s*(x+.316),z+.427],[s*x,z+.206],[s*(x-.326),z+.123]],.65-.022*i,.133,.137,steel,i===3?13:17,-s*.142,-.114)
    b.bar(i===3?cream:fire,top(x+.011,z+.084,.723-.021*i),top(x+.239,z+.233,.676-.021*i),.012,3,.007)
 }
 const socket=top(1.765,.936,.501)
 b.bar(carbon,top(1.741,.169,.467),top(1.801,1.282,.413),.085,8,.097)
 line(b,brass,[top(1.641,-.503,.377),top(1.781,-.103,.466),top(1.788,.573,.497),socket,top(1.734,1.311,.447)],.022,0,.026)
 for(let k=0;k<4;k++){
    const shape=[[1.005+.075*k,-1.344+.31*k],[1.452+.117*k,-1.095+.31*k],[1.526+.106*k,-.793+.31*k],[1.091+.066*k,-.956+.31*k]]
    const mid=shape.reduce(([a,c],[x,z])=>[a+x/4,c+z/4],[0,0])
    const F=(x,z)=>[x*s,.651+.034*k-.33*(x-mid[0])+.204*(z-mid[1]),z]
    const tool=inkwork(b,F),X=mid[0],Z=mid[1]
    tool.edge(carbon,[X-.167,Z-.08],[X+.153,Z+.083],.029,8)
    tool.edge(k%2?brass:steel,[X-.108,Z-.046],[X+.145,Z+.085],.007,7)
    b.bar(fire,F(X-.138,Z-.13),F(X+.054,Z-.032),.009,6,.008)
    b.bar(steel,F(X-.137,Z-.142),F(X+.144,Z-.009),.007,7,.003)
    for(const d of [-1,1])tool.bolt(X+.142*d,Z+.065*d-.032,.011)
    for(let j=0;j<3;j++)tool.edge(k?steel:brilliant,[X+.061+j*.029,Z-.019+.013*j],[X+.084+j*.029,Z+.021+.013*j],.011)
 }
}

export function draconis(b){
 const nose=(s,x,z,h=0)=>[x*s,.312+.139*(z+2.37)+h,z]
 for(const s of [-1,1]){
   const lines=inkwork(b,(x,z)=>nose(s,x,z))
   lines.path(black,[[.038,-3.409],[.128,-2.898],[.099,-2.817],[.211,-2.23],[.335,-2.12]],.013,8)
   lines.path(steel,[[.136,-2.761],[.226,-2.265],[.326,-2.165]],.005,7)
   lines.edge(red,[.031,-3.27],[.069,-2.516],.003,13,.056)
   lines.edge(red,[.069,-2.516],[.134,-2.269],.056,13,.004)
   for(let j=0;j<3;j++){
      const z=-2.424+j*.087
      lines.path(gun,[[.042,z-.065],[.11+.018*j,z+.017],[.143+.024*j,z+.017]],.016)
      lines.bolt(.234+j*.025,-2.357+j*.085,.011)
   }
   b.bar(oxide,nose(s,.057,-3.627,-.051),nose(s,.266,-2.685,-.034),.015,7,.036)
   b.bar(signal,nose(s,.042,-3.539,-.024),nose(s,.238,-2.627,-.006),.006,6,.012)
   // Swept fairings bridge the canopy and the twin intakes.
   const M=points=>points.map(([x,z])=>[s*x,z])
   b.sheet(carbon,M([[.342,-1.876],[.734,-1.7],[.911,-.615],[.631,-.401],[.399,-.646]]),.448,.158,.11,gun,0,-.073*s,.139)
   for(let j=0;j<5;j++){
      const x=.441+.032*j,z=-1.588+j*.162,y=.499+.022*j
      b.sheet(j===1?red:oxide,M([[x,z-.077],[x+.22,z-.024],[x+.256,z+.104],[x+.017,z+.024]]),y,.07,.152,j%2?steel:gun,j===1?13:9,-.021*s,.29)
      b.bar(j===0?fire:brass,[x*s,y+.023,z-.053],[(x+.172)*s,y+.035,z+.002],.009,j===0?3:0,.006)
   }
   const side=inkwork(b,(x,z)=>[s*x,.365-.087*(x-.627)+.137*(z+1.261),z])
   side.path(carbon,[[.403,-2.442],[.443,-2.153],[.644,-1.821],[.747,-1.535]],.017,8)
   side.edge(brilliant,[.482,-2.182],[.641,-1.952],.026)
   side.edge(brilliant,[.527,-2.136],[.686,-1.906],.008)
   for(let j=0;j<3;j++){
      const x=.467+j*.046,z=-2.128+j*.085
      side.bolt(x,z,.013)
   }
   // Ridge-mounted articulated service covers
   b.sheet(carbon,M([[.154,.044],[.281,.019],[.586,.858],[.33,1.397],[.146,1.547],[.261,.797]]),.46,.112,.128,steel,0,-s*.096,-.12)
   for(let j=0;j<4;j++){
      const x=.221+.042*j,z=.196+.141*j,h=.593-.023*j
      b.bar(j===1?fire:steel,[s*x,h,z],[s*(x+.062),h-.017,z+.028],.022,j===1?3:7,.019)
   }
   line(b,gun,[[.234*s,.476,1.03],[.159*s,.365,1.54],[.105*s,.333,1.932],[.079*s,.343,2.217]],.033,0,.018)
   line(b,brass,[[.294*s,.427,1.221],[.198*s,.369,1.651],[.167*s,.311,2.138]],.019,0,.014)
 }
 b.bar(steel,[0,.061,-3.649],[0,.006,-3.938],.029,7,.009)
 b.sheet(oxide,[[0,1.02],[.23,1.203],[.147,1.631],[0,2.094],[-.147,1.631],[-.23,1.203]],.366,.121,.116,steel,9,0,-.165)
 for(let j=0;j<4;j++){
   const z=1.247+j*.12
   b.block(j===1?fire:carbon,0,.478-.019*j,z,.242-.036*j,.019,.052,.162,0,0,j===1?3:8)
 }
}


export function stabilizer(b,dir){
 // Stencil on either face of the fin. Compensate the starboard mirror.
 for(const k of [-1,1]){
    const inner=k<0,X=inner?1.289:1.595
    const F=(u,h)=>[X+.36*(h-(inner?.7585:1.09))+.034*(u-(inner?.6985:.872)),h,u]
    const set=inkwork(b,F)
    const stripe=inner?signal:carbon
    set.path(stripe,[[.54,1.02],[1.033,1.415],[1.45,1.459]],.066,inner?13:8)
    set.path(inner?steel:brilliant,[[.596,1.031],[1.053,1.359],[1.405,1.386]],.012)
    set.edge(stripe,[1.173,1.365],[1.422,.845],.028,13,.086)
    set.path(inner?gun:carbon,[[.169,.835],[.263,.859],[.577,1.076],[.765,1.078]],.02)
    const insignia=inkwork(b,(u,d)=>F(u,2.26-d))
    insignia.digits(1.063,1.136,.288,-dir*k)
    set.edge(silver,[.829,.926],[1.219,.951],.014)
    for(let i=0;i<7;i++){
       const u=.95+i*.054
       set.edge(i===5?signal:steel,[u,.892],[u-.018,.922],.029)
    }
    for(const [u,d] of [[1.37,1.348],[1.305,1.277],[.674,1.031],[1.302,1.015]])set.bolt(u,d,.015)
 }
 b.bar(carbon,[1.317,.433,.076],[1.567,1.017,.844],.057,8,.043,8)
 b.bar(steel,[1.313,.424,.08],[1.458,.793,.551],.046,7,.041)
}

export function rails(b){
 const axis=(z,y=.182)=>[2.36,y,z]
 for(let i=0;i<6;i++){
    const z=-1.58+.174*i
    b.bar(i%2?gun:steel,axis(z),axis(z+.078),.103,i%2?9:7,.103,10)
    b.bar(i%3?signal:cream,axis(z+.087),axis(z+.108),.093,3,.093,10)
 }
 b.ring(steel,2.36,.182,-1.676,.089,.016,7,0,TAU,0,0,16)
 b.bar(carbon,axis(-1.723),axis(-1.688),.071,8,.083,10)
 b.bar(cream,axis(-1.735),axis(-1.719),.031,4,.046,8)
 for(const d of [-1,1]){
    const x=2.36+d*.172
    const hinge=(z,h)=>[2.36+d*(.163+.062*z),h,z]
    line(b,gun,[hinge(-1.499,.305),hinge(-1.027,.361),hinge(-.391,.376),hinge(.143,.402)],.023,0,.019)
    b.bar(steel,hinge(-1.176,.323),hinge(-.76,.36),.033,7,.027)
    for(let j=0;j<3;j++){
       const z=-.934+j*.345
       b.block(carbon,x+d*(z+.422)*.06,.336+z*.023,z,.137,.078,.093,0,-.147*d,0,8)
       b.block(j===1?signal:steel,x+d*(z+.422)*.06,.378+z*.023,z,.098,.019,.028,0,-.147*d,0,j===1?6:7)
    }
    const rail=inkwork(b,(x,z)=>[x,.437+.065*(z-1.039),z])
    rail.path(silver,[[2.371+d*.051,.467],[2.371+d*.161,.768],[2.371+d*.161,1.46],[2.371+d*.054,1.692]],.012,7)
    rail.path(black,[[2.371+d*.066,.542],[2.371+d*.118,.747],[2.371+d*.118,1.402]],.023,8)
    for(let i=0;i<4;i++){
       const z=.823+.093*i
       rail.edge(i%3?gun:signal,[2.37+.054*d,z],[2.37+.113*d,z+.027],.037)
    }
 }
 // Slotted spoilers and a high-contrast delta.
 const mask=inkwork(b,(x,z)=>[x,.299+.079*(x-2.5874),z])
 mask.path(carbon,[[2.344,-.169],[2.657,.166],[2.711,.325],[3.322,.949],[3.57,1.192]],.022,8)
 for(let i=0;i<3;i++){
   const u=2.804+.077*i
   mask.edge(i===0?brilliant:carbon,[u,.327+i*.081],[u-.063,.476+i*.081],.038)
 }
 mask.edge(steel,[3.121,.819],[3.616,1.302],.031,7,.008)
 for(let i=0;i<4;i++)mask.bolt(3.125+i*.099,.723+i*.106,.012)
 const X=3.69
 const wing=inkwork(b,(x,z)=>[x,.366+.12*(x-3.6946)+.193*(z-1.5672),z])
 wing.path(steel,[[3.413,1.293],[3.909,1.334],[3.928,1.482],[3.761,1.874]],.015,7)
 wing.edge(signal,[3.573,1.369],[3.776,1.738],.096,13,.006)
 wing.edge(brilliant,[3.752,1.374],[3.797,1.594],.062,14,.006)
 for(let k=0;k<4;k++)wing.edge(k===0?signal:gun,[3.921-k*.036,1.52+k*.076],[3.975-k*.04,1.529+k*.076],.018)
 b.bar(steel,[3.018,.292,1.755],[3.806,.371,1.898],.03,9,.018)
 for(let i=0;i<4;i++){
    const x=2.889+.178*i,z=1.633+.022*i,h=.371+.014*i
    b.block(carbon,x-.046,h,z-.048,.091,.017,.131,0,-.27,0,8)
    for(let j=0;j<3;j++)b.block(j===2?signal:steel,x-.052+j*.005,h+.011,z-.092+.041*j,.072,.009,.021,0,-.27,0,j===2?6:7)
 }
}


// A real recessed cockpit under a second, transparent draw. The visor reflects
// the panorama; see-through gaps between the rear braces reveal the console.
export function tub(parent,b,m,green,h){
 const bronze=green?gold:steel,bezel=green?ink:graphite,light=green?leaf:fire,mark=green?ice:cream
 b.loft(bezel,[[-2,.04,h-.08,.03],[-1.735,.105,h-.041,.112],[-1.43,.247,h-.054,.093],[-.847,.363,h-.049,.141],[-.315,.311,h-.022,.111],[.153,.153,h-.057,.094]],16)
 b.loft(black,[[-1.817,.039,h+.033,.037],[-1.436,.256,h+.046,.051],[-.809,.346,h+.042,.055],[-.286,.265,h+.049,.061],[.069,.079,h+.056,.069]],18)
 // Front multi-function panel and a luminous instrument coaming.
 b.sheet(bezel,[[-.171,-1.376],[0,-1.568],[.171,-1.376],[.217,-1.144],[-.217,-1.144]],h+.124,.091,.098,bronze,0,0,.158)
 b.block(black,0,h+.198,-1.181,.359,.096,.086,-.47,0,0,8)
 for(let i=-2;i<=2;i++){
    const x=.064*i
    b.block(i===0?mark:light,x,h+.216,-1.145,.049,.05,.017,-.47,0,0,i===0?3:6)
    b.block(i%2?bronze:light,x,h+.239,-1.196,.041,.011,.033,-.38,0,0,i%2?0:6)
 }
 // The seat and headrest are deliberately empty.
 b.block(black,0,h+.173,-.593,.279,.239,.089,.289,0,0,8)
 b.block(bezel,0,h+.242,-.605,.262,.124,.123,.164)
 b.block(black,0,h+.259,-.665,.209,.079,.063,.233,0,0,8)
 b.block(light,0,h+.267,-.696,.115,.011,.017,.151,0,0,6)
 b.block(graphite,0,h+.128,-.831,.293,.071,.433,.11)
 for(let j=0;j<5;j++)b.block(gun,0,h+.155+.003*j,-.721-j*.059,.197,.019,.022,0,0,0,17)
 for(const s of [-1,1]){
    const P=(x,y,z)=>[s*x,h+y,z]
    line(b,bronze,[P(.081,.286,-.563),P(.155,.186,-.699),P(.155,.168,-.964)],.013,0,.024)
    line(b,bezel,[P(.21,.144,-1.185),P(.246,.156,-.889),P(.208,.18,-.523)],.047,0,.043)
    for(let i=0;i<5;i++){
       const z=-1.096+i*.067
       b.block(i%3?light:bronze,(.218+.005*i)*s,h+.19+.006*i,z,.046,.025,.019,0,0,-.227*s,i%3?6:0)
    }
    b.bar(steel,P(.197,.111,-1.367),P(.193,.219,-1.192),.013,7,.01)
    b.bar(light,P(.136,.266,-1.166),P(.127,.275,-1.15),.01,3,.009)
 }
 const glass=m.clone()
 glass.userData=m.userData;glass.transparent=true;glass.opacity=.46;glass.depthWrite=false;glass.side=0
 glass.onBeforeCompile=m.onBeforeCompile;glass.customProgramCacheKey=m.customProgramCacheKey
 glass.name=green?'Celadon pilot glass':'Polarised amber pilot glass'
 const lens=atelier(parent,glass,'Optical canopy')
 lens.orb(green?0x0e4156:0x102239,0,h+.08,-.849,.321,.264,.922,2,56)
 const cap=lens.done();cap.renderOrder=1
}
