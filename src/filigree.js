// Y-09 • Equinox. The outer wing traces a moon, the flight feathers end in
// knife edges and three station rings carry a rotating astronomical dial.
import {gold,black,brass} from './shipyard.js'
const {PI,cos,sin}=Math,TAU=2*PI
const jade=0x087069,celadon=0x0c4748,pearl=0xf4f6ed,ice=0xc1efea,leaf=0x24ffac,mint=0x9bffdf,ink=0x153338
const quad=(a,b,c,d)=>[a,b,c,a,c,d]
const blend=(A,B,q)=>A.map((x,i)=>x*(1-q)+B[i]*q)
const arc=(a,b,c,t)=>blend(blend(a,b,t),blend(b,c,t),t)
const up=(P,d)=>[P[0],P[1]+d,P[2]]

// A vitreous cabochon with a pavilion, a cut girdle and a luminous table.
export function jewel(b,x,y,z,w,h,d,axis=0,n=10){
 const P=(a,r,l)=>axis===2?[x+cos(a)*w*r,y+sin(a)*d*r,z+h*l]:[x+cos(a)*w*r,y+h*l,z+sin(a)*d*r]
 const at=(i,r,l)=>P(i*TAU/n,r,l)
 const bottom=[],belt=[],upper=[],rim=[],facets=[],cap=[]
 for(let i=0;i<n;i++){
    const a=at(i-.5,.644,-.71),B=at(i+.5,.644,-.71),A=at(i,1,.067),C=at(i+1,1,.067),D=at(i+.5,.812,.571)
    const U=at(i,.49,.881),V=at(i+1,.49,.881)
    bottom.push(a,B,at(i,0,-1.22))
    rim.push(...quad(at(i,1.021,-.11),at(i+1,1.021,-.11),C,A))
    belt.push(A,C,B,A,B,a)
    upper.push(A,C,D)
    facets.push(A,D,U,U,D,V,D,C,V)
    cap.push(U,V,at(i,0,1.0))
 }
 b.poly(bottom,0x0e625d,16);b.poly(rim,gold);b.poly(belt,0x117e73,16)
 b.poly(upper,0x51d7ae,16);b.poly(facets,0x169884,16);b.poly(cap,0x65f8c5,16)
}
function leafCurve(b,a,m,c,W,H,color,type=12,steps=10){
 const edge=[],fold=[],blade=[],shadow=[],spine=[]
 function row(t){
    const pos=arc(a,m,c,t)
    const f=blend(a,m,t),g=blend(m,c,t),dx=g[0]-f[0],dz=g[2]-f[2]
    const unit=1/Math.max(.0001,Math.hypot(dx,dz))
    const w=W*powLeaf(t),y=H*powLeaf(t)
    const p=(s,v)=>[pos[0]+w*s*unit*dz,pos[1]+v*y,pos[2]-w*s*unit*dx]
    return [p(-1,-.51),p(-.961,-.03),p(-.812,.086),p(-.081,.927),p(.099,1),p(.897,.094),p(1,-.039),p(1,-.51)]
 }
 function powLeaf(t){return .012+Math.pow(Math.max(0,sin(PI*t)),.59)*(1.29-t*.62)}
 let prev=row(0)
 for(let i=1;i<=steps;i++){
    const r=row(i/steps)
    for(let j=0;j<8;j++){
       const next=(j+1)%8
       const target=j===7?shadow:j===3?spine:j===4?fold:j===2?blade:edge
       target.push(...quad(prev[j],prev[next],r[next],r[j]))
    }
    prev=r
 }
 b.poly(edge,gold);b.poly(shadow,celadon)
 b.poly(fold,type===12?0xc3e4db:celadon,type);b.poly(blade,color,type)
 b.poly(spine,type===12?gold:leaf,type===12?11:6)
}
function ribbon(b,P,width,color=gold,type=0,steps=18){
 const tris=[]
 const next=(t)=>{
    const a=P(t),q=P(t+.0001),dx=q[0]-a[0],dz=q[2]-a[2]
    const s=width*(.09+.91*Math.max(0.,sin(PI*t))**.53)/Math.max(.00000001,Math.hypot(dx,dz))
    return [[a[0]+dz*s,a[1],a[2]-dx*s],[a[0]-dz*s,a[1],a[2]+dx*s]]
 }
 let prev=next(0)
 for(let k=1;k<=steps;k++){
    const row=next(k/steps)
    tris.push(...quad(...prev,row[1],row[0]))
    prev=row
 }
 b.poly(tris,color,type)
}
export function inlaidWing(b,at,upper){
 // Segmented outer fan. The metal edging and pearly wings follow the local
 // camber. Each quill changes width along the arc; the inner row sits lower.
 const n=upper?7:5
 for(let i=0;i<n;i++){
    const u=.115+i*(upper?.107:.143),span=upper?.224:.236
    const top=[],bright=[],edge=[],rib=[],neck=[],under=[]
    const row=t=>{
      const a=u+t*span
      const f=Math.sin(t*PI)**.79
      const h=.063+.026*t+.071*f
      const v=.343+.628*t*t
      const inner=v-.241*f,outer=v+.299*f+.018*t
      return [at(a,inner,h-.058),at(a,inner,h),at(a,inner+.031*f,h+.012),at(a,v,h+.062*f),at(a,outer-.077*f,h+.019),at(a,outer,h),at(a,outer,h-.065)]
    }
    let p=row(0)
    for(let j=1;j<=8;j++){
       const r=row(j/8)
       for(let k=0;k<7;k++){
         const l=(k+1)%7,list=[edge,bright,top,rib,neck,edge,under][k]
         list.push(...quad(p[k],p[l],r[l],r[k]))
       }
       p=r
    }
    b.poly(top,i%3===1?0xb8dfd6:pearl,12);b.poly(rib,i%3===1?jade:0xe1efe9,i%3===1?10:12)
    b.poly(bright,gold);b.poly(neck,gold);b.poly(edge,celadon);b.poly(under,ink)
    const q=u+.114
    b.bar(gold,at(q,-.793,.063),at(q+.018,-.537,.121),.009,0,.015,5)
    b.bar(gold,at(q+.018,-.537,.121),at(q+.036,-.205,.084),.015,0,.004,5)
    if(i%2===0)jewel(b,...at(q+.018,-.537,.118),.042,.031,.042,0,7)
    // A fine gilt lozenge set into the ivory inner border.
    for(const s of [-1,1])ribbon(b,t=>at(u-.01+.091*t,-.389+.056*s*sin(PI*t),.077),.0071,gold,11,7)
 }
 const socket=at(.31,-.142,.097)
 b.ring(gold,socket[0],socket[1]+.062,socket[2],.17,.012,0,0,TAU,PI/2,0,23)
 jewel(b,socket[0],socket[1]+.078,socket[2],.151,.117,.151)
 for(let i=0;i<8;i++){
    const a=TAU*i/8
    const p=(r,h)=>[socket[0]+r*cos(a),socket[1]+h,socket[2]+r*sin(a)]
    b.bar(i%2?gold:mint,p(.144,.11),p(.223,.029),.013,i%2?0:3,.018)
 }
 const y=upper?.422:-.006
 // Primary and secondary coverts. Their trailing tips stay clear of the
 // central gyroscope when the wings sweep back under acceleration.
 leafCurve(b,[1.19,y-.049,-.932],[1.841,y+.156,-.37],[2.847,y+.148,.595],.201,.109,pearl)
 leafCurve(b,[1.242,y-.031,-.694],[1.891,y+.149,.163],[2.889,y+.11,.876],.121,.091,jade,10)
 leafCurve(b,[1.046,y-.061,-.598],[1.497,y+.099,.285],[2.43,y+.077,.839],.134,.076,pearl)
 leafCurve(b,[1.813,y-.049,-.481],[2.262,y+.052,-.13],[2.997,y+.031,.339],.083,.073,jade,10)
 if(upper){
    jewel(b,1.805,y+.154,-.219,.097,.066,.161)
    for(let k=0;k<3;k++){
       const v=.206+k*.074
       const a=at(v,-.411,.042),m=at(v-.092,-.978,.217),c=at(v-.157,-1.22,.011)
       leafCurve(b,a,m,c,.061+k*.011,.043,k%2?jade:pearl,k%2?10:12,7)
    }
 }
}

function bezel(b,x,y,z,w,d,h=.051,tilt=0){
 const p=(i,r,l)=>{
    const a=i*TAU/24
    return [x+w*r*cos(a),y+l+d*r*sin(a)*tilt,z+d*r*sin(a)]
 }
 const rim=[],band=[],bed=[]
 for(let i=0;i<24;i++){
    rim.push(...quad(p(i,1.231,-h),p(i,1.27,-.008),p(i+1,1.27,-.008),p(i+1,1.231,-h)))
    band.push(...quad(p(i,1.27,-.008),p(i,1.056,.013),p(i+1,1.056,.013),p(i+1,1.27,-.008)))
    bed.push(p(i,1.056,.013),p(i+1,1.056,.013),[x,y,z])
 }
 b.poly(rim,celadon);b.poly(band,gold);b.poly(bed,ink)
 for(let i=0;i<4;i++)b.bar(gold,p(3+6*i,1.26,-.004),p(3+6*i,.89,.046),.01,0,.016)
}

export function nacelle(b){
 // Folded jeweller's spines on the generators.
 for(let i=0;i<6;i++){
    const a=i*TAU/6
    const pt=(z,r,turn=0)=>[cos(a+turn)*r,.043+sin(a+turn)*r,z]
    const A=pt(-1.721,.224,-.13),D=pt(-.38,.231,.134)
    const side1=[],side2=[],notch=[]
    let last=[]
    for(let k=0;k<=9;k++){
       const t=k/9,z=-1.721+1.341*t,r=.212+sin(t*PI)*.042,w=sin(t*PI)**.63*.408
       const row=[pt(z,r,-w),pt(z,r+.015,-w*.846),pt(z,r+.048,0),pt(z,r+.015,w*.846),pt(z,r,w)]
       if(k)for(let j=0;j<4;j++){
          const a=j===1?side1:j===2?side2:notch
          a.push(...quad(last[j],last[j+1],row[j+1],row[j]))
       }
       last=row
    }
    b.poly(side1,i%2?jade:pearl);b.poly(side2,i%2?celadon:ice, i%2?10:12);b.poly(notch,gold)
    b.bar(gold,A,pt(-1.491,.262,.091),.012,0,.026,6)
    b.bar(leaf,pt(-.82,.287),D,.018,6,.011,5)
 }
 b.ring(gold,0,.039,-.423,.247,.024,0,0,TAU,0,0,23)
 b.ring(jade,0,.039,-.517,.25,.038,0,0,TAU,0,0,23)
 b.ring(leaf,0,.039,-.528,.281,.011,3,0,TAU,0,0,23)
}

// Curvilinear dragon-brow inlays; a dark green keel separates the ivory plate
// and the different levels of the wing. Gold bezels give the stones contact.
export function crest(b){
 bezel(b,0,.431,-2.201,.084,.22,.072,.13)
 bezel(b,0,.59,.605,.144,.279,.059,-.048)
 for(const s of [-1,1]){
    const A=(x,y,z)=>[x*s,y,z]
    bezel(b,s*.911,.54,.065,.113,.18,.092,-.07)
    const bump=-2.4128
    // Tapered stems framing the long centre stone.
    for(let j=0;j<2;j++){
       const a=A(j?.261:.161,.433,-1.87-j*.133)
       const m=A(j?.265:.21,.356,-2.554)
       const c=A(j?.079:.046,.259,-3.196-j*.117)
       ribbon(b,t=>{const P=arc(a,m,c,t);P[1]=.361+.128*(P[2]-bump);return P},j?.011:.019,j?gold:celadon,j?11:10)
    }
    leafCurve(b,A(.305,.316,-2.654),A(.297,.513,-1.651),A(.715,.594,-.671),.102,.078,pearl)
    leafCurve(b,A(.321,.32,-2.417),A(.417,.526,-1.44),A(.921,.571,-.462),.073,.056,jade,10)
    const tile=[[.074,-3.548],[.174,-3.222],[.221,-2.946],[.272,-2.728],[.394,-2.316],[.411,-2.073],[.635,-1.404],[.898,-.763]]
    for(let j=0;j<tile.length-1;j++){
       const pt=i=>{const [x,z]=tile[i];return A(x,.259+.099*(z+2.653),z)}
       b.bar(gold,pt(j),pt(j+1),.01,0,.015,5)
    }
    for(let j=0;j<3;j++){
       const h=.364+.021*j
       leafCurve(b,A(.342+j*.04,h,-2.06+.094*j),A(.62+j*.085,h+.149,-1.428+.063*j),A(.768+j*.104,h+.146,-.893+.121*j),.038,.041,j===1?jade:pearl,j===1?10:12,7)
    }
    // Rear cooling shutters, like twin calligraphic strokes.
    leafCurve(b,A(.607,.42,.136),A(.726,.572,.852),A(.425,.486,1.694),.188,.131,pearl)
    leafCurve(b,A(.775,.373,.366),A(.721,.511,1.161),A(.506,.397,1.816),.108,.114,jade,10)
    leafCurve(b,A(.398,.53,.651),A(.414,.759,1.272),A(.139,.694,1.832),.125,.072,pearl)
    for(let j=0;j<4;j++){
       const a=A(.401,.498,1.041+j*.117),m=A(.601,.585,1.206+j*.119),c=A(.658,.331,1.51+j*.072)
       ribbon(b,t=>arc(a,m,c,t),.016,gold,11,10)
    }
    // Curved, load-bearing arches at each side of the orbital dial.
    const arch=t=>arc(A(.27,.407,.815),A(.725,.529,.637),A(.634,.749,.214),t)
    for(let j=0;j<8;j++){
       b.bar(j===6?leaf:gold,arch(j/8),arch((j+1)/8),.049,j===6?3:0,.04,7)
    }
 }
 b.ring(gold,0,.729,1.322,.195,.026,0,0,TAU,PI/2,0,24)
 b.ring(leaf,0,.735,1.322,.161,.01,6,0,TAU,PI/2,0,21)
 jewel(b,0,.747,1.322,.133,.098,.131)
 bezel(b,0,.743,1.322,.136,.134,.071)
}
export function sundial(inner,outer){
 // Twelve tapered gold index marks and six set stones travel at a different
 // angular velocity from the inner ring, forming a moving vernier scale.
 for(let j=0;j<12;j++){
    const a=TAU*j/12,r=j%2===0?1.17:1.14
    const p=(q,h=0,d=0)=>[q*cos(a+d),q*sin(a+d),h]
    const A=p(.957,.108),B=p(1.12,.117,.033),C=p(1.217,.1),D=p(1.12,.117,-.033)
    const f=p(r,.169)
    inner.poly([A,B,f,f,B,C],gold)
    inner.poly([D,A,f,C,D,f],j%3?celadon:mint,j%3?10:6)
    inner.bar(gold,p(1.012,.062,.04),p(1.175,.112,.054),.007,0,.014,5)
    if(j%2===1)continue
    const v=(q,d,h=.102)=>[q*cos(a+d),q*sin(a+d),h]
    outer.poly([...quad(v(1.396,-.052),v(1.507,.012),v(1.467,.214),v(1.405,.253)),v(1.405,.253),v(1.467,.214),v(1.439,.333)],celadon)
    outer.bar(gold,v(1.391,-.048,.113),v(1.434,.351,.124),.011,0,.006,5)
    jewel(outer,...v(1.459,.047,.127),.057,.061,.057,2,7)
 }
}
