import * as T from 'three'
import {node,solid,bright,add,batch,ray,begin,end,tau,pulsePlane} from './stagekit.js'
import {clamp,smooth,rng} from './noise.js'
import {riftField} from './rift.js'
import {eyespot,socketAt} from './moth-flight.js'
import {palettes} from './moth-wings.js'
const {sin,cos,PI,exp,pow,min,max,abs}=Math,fract=x=>x-Math.floor(x)
const hot=[2.89,1.39,.292],ice=[.572,1.631,2.416]
// Shards of the eclipsed orrery. Facets meet along thin bevels. The gold
// landings and broken seams reflect the same light as the concentric rails.
function splinter(){
 const vertices=[],uv=[],tints=[],shade=new T.Color()
 const corner=(a,y,R)=>{
    const angle=PI/3*a+.253
    return [R*cos(angle)+.144*y,y,.672*R*sin(angle)-.086*y]
 }
 function tri(a,b,c,col,j,i){
    vertices.push(...a,...b,...c)
    for(const p of [a,b,c])uv.push(p[0]+p[2],.53*p[1]+.3)
    shade.setHex(col).multiplyScalar(.62+.21*cos(4.6*j)+.13*sin(3.19*i))
    for(let k=0;k<3;k++)tints.push(shade.r,shade.g,shade.b)
 }
 const levels=[[-1.34,.002],[-.71,.341],[-.57,.381],[-.56,.414],[-.48,.433],[-.436,.413],
    [-.32,.408],[-.285,.409],[.29,.418],[.32,.415],[.376,.444],[.462,.435],[.51,.396],[.959,.163],[1.271,.001]]
 for(let i=0;i<levels.length-1;i++)for(let j=0;j<6;j++){
    const [y,r]=levels[i],[Y,R]=levels[i+1]
    const gold=[2,3,4,6,8,9,10,11].includes(i)
    const e=gold?0xfcc87f:[0x443067,0x171831,0x49388b,0x1d1836,0x57436d,0x272458][j]
    const a=corner(j,y,r),b=corner(j+1,y,r),c=corner(j,Y,R),d=corner(j+1,Y,R)
    tri(a,c,d,e,j,i)
    tri(a,d,b,e,j,i)
    if(!gold&&i!==1&&i!==5){
       const e0=corner(j+.047,y,r*1.016),e1=corner(j+.047,Y,R*1.016)
       tri(a,c,e1,0xe59d41,j,i)
       tri(a,e1,e0,0xffe4a7,j,i)
    }
 }
 const g=new T.BufferGeometry()
 for(const [n,b,s] of [['position',vertices,3],['uv',uv,2],['color',tints,3]])g.setAttribute(n,new T.Float32BufferAttribute(b,s))
 g.computeVertexNormals()
 return g
}
// A fractured astronomical clock: nested graduations orbit a single inclined
// plane, far outside the reachable battle volume. No collision walls.
export function eclipseField(root,patina){
 const g=node(root,null,null,'Broken equator')
 const bronze=solid(0xffffff,.692,.372),stone=solid(0xffffff,.714,.261)
 bronze.roughnessMap=patina;stone.vertexColors=true;stone.bumpMap=patina;stone.bumpScale=.164;stone.envMapIntensity=1.64
 const cubes=new T.BoxGeometry(),light=bright(),shards=batch(g,splinter(),stone,82)
 const teeth=batch(g,cubes,bronze,453),ticks=batch(g,cubes,light,509),embers=batch(g,new T.OctahedronGeometry(),light,886)
 const rings=node(g),axis=new T.Group();rings.add(axis)
 // Identical repeated arcs share buffers and materials (six draws).
 const rail=solid(0x826451,.76,.34),arc=new T.MeshBasicMaterial({fog:false})
 for(const k of [0,1,2]){
    const k0=326+14*k
    const hoops=batch(axis,new T.TorusGeometry(k0,k===0?2.41:.91,6,51,.799),rail,7)
    const edge=batch(axis,new T.TorusGeometry(k0-2.14,.326,4,51,.68),arc,7)
    for(let j=0;j<7;j++){
       const q=j*tau/7,z=(j%3-1)*11
       add(hoops,0xffffff,0,0,z,1,1,1,0,0,q)
       add(edge,k===1?0xffbd6b:0x646fc7,0,0,z+.74,1,1,1,0,0,q+.11)
    }
    end(hoops,edge)
 }
 const random=rng(23671),seeds=Array.from({length:805},()=>[random(),random(),random(),random(),random(),random()])
 return (t,r,menu)=>{
    g.visible=riftField(r)<.64
    if(!g.visible)return
    const scroll=(r.s-82080)*.146
    g.position.z=-r.s
    const x=.418*r.x
    rings.position.set(x+49,-31,-522);rings.rotation.set(-.81,.086,.15,'YXZ')
    axis.rotation.z=.077*t
    begin(teeth,ticks,shards,embers)
    for(let i=0;i<112;i++){
       const a=t*.027+i*tau/112,p=sin(a),q=cos(a),l=i%4?13:38
       const rad=437-.5*l,dx=x+rad*q,dy=-129+.468*rad*p,z=-457-.485*rad*p
       const da=PI*.5+a
       if(i%17===0||i%29===0)continue
       const L=i%4?4.5:9.17
       add(teeth,i%4?0x4b3d59:0x96805b,dx,dy,z,L,l,6,-.647,.194,da)
       add(ticks,i%4?[.437,.341,.478]:hot,dx,dy,z+4.59,.61,l*.935,.711,-.647,.194,da)
       if(i%4===0)add(ticks,ice,dx,dy,z+5,L*.9,1,1,-.647,.194,da)
    }
    for(let i=0;i<64;i++){
       const [u,w,p,q,c,l]=seeds[i],h=fract(u+scroll/961)
       const z=71-961*(1-h),s=i%2?1:-1,dist=(171+232*w)*s
       const Y=-97+117*p+78*sin(w*9.31+z*.003+.127*t)
       const a=sin(t*.152+i)
       const size=(i<21?24.81:10)*(.304+.89*l)*smooth(clamp((1-h)*9))*smooth(clamp(h*9))
       const rx=.31*(q-.5)+a*.26,ry=c*4.7+t*.083,rz=.49*(q-.5)+.17*a-.42*s
       add(shards,i%5?0xe5d7ff:0xffddac,dist+x,Y,z,size,size*(.67+.751*p),size*(.52+c),rx,ry,rz)
       if(i<21){
          const w=size*(.16+.26*c)
          add(shards,0x876fcd,dist+x+size*.86*s,Y+.91*size*sin(t*.102+i),z+size*.64,w,w*(.78+.814*q),w,rx,ry+.27,rz)
          const len=size*(1.63+p)
          add(embers,[1.618,.571,.164],dist+x-.11*size*s,Y,z,size*.032,len,size*.042,rx,ry,rz)
       }
    }
    for(let i=0;i<seeds.length;i++){
       const [a,b,c,k,u,v]=seeds[i]
       const z=11-fract(a-scroll/477)*477
       const side=i%2?1:-1
       const X=side*(28+c*259)+.53*r.x+12*cos(a*41+t*.142)+4.8*sin(z*.028+i)
       const Y=b*248-112+19*sin(v*7.27+t*.116)
       const scale=(.037+pow(u,6)*.312)*clamp(-z/28)
       if(!scale||abs(X-r.x)<23&&z>-31)continue
       add(embers,i%3===0?hot:ice,X,Y,z,scale,scale*(1.1+3.2*k),scale*(1+r.max),v*6,t*.44+i,k*4+t*.41)
    }
    end(teeth,ticks,shards,embers)
 }
}
// The broken double nimbus belongs to the final form. Each surviving
// guard is one arc of the eclipse. Lose both and the dark eye opens.
function diadem(root){
 const {mesh,u}=pulsePlane(root,86,86,`uniform float shell,heat;
    float stroke(float w,float r){return exp(-abs(r)*w);}
    void main(){
       float a=atan(p.y,p.x+.00001),d=length(p);
       float r=d-24.85,sec=step(.5,shell)*step(.0,p.x)+step(1.5,shell)*step(p.x,.0);
       float f=abs(cos(a*8.+.193*time));
       float k=abs(sin(a*12.+.28*time));
       float teeth=stroke(11.,abs(cos(a*56.-time)))*step(.0,r)*step(r,2.38+f);
       float shaft=exp(-.45*max(.0,r-1.47))*pow(k,56.)*step(1.47,r);
       float ring=stroke(4.1,r-.19)+.34*stroke(4.53,r+1.96)+.291*stroke(6.,r-1.73);
       float gold=stroke(.786,r)*(.57+.22*k)+.152*stroke(.283,r)+1.09*ring;
       float sky=stroke(.273,r+1.42);
       float glint=pow(f,26.)*(stroke(.4,r-2.)+.53*stroke(.24,r-5.));
       float inc=pow(abs(sin(a*2.+.632*time)),59.);
       float halo=(.135+.865*sec)*(.613+.286*heat);
       vec3 hue=vec3(2.821,1.234,.229);
       vec3 col=mix(vec3(.012,.004,.036),vec3(.13,.019,.083),sky)+
          hue*(.9*gold+teeth*.592+shaft*.56+glint*.561+1.71*inc*sky)*halo;
       col+=vec3(.64,.323,.081)*inc*stroke(.235,r);
       float alpha=clamp((1.-smoothstep(-.2,2.1,r))*(.54+.42*sec)+
                         sec*(2.*shaft+glint+.35*sky+teeth+gold),0.,1.);
       gl_FragColor=vec4(col,alpha*power);
    }`,{shell:{value:2},heat:{value:0}},false)
 mesh.name='永夜 · 双重星幕';mesh.renderOrder=0
 const spires=batch(root,new T.OctahedronGeometry(),solid(0xffffff,.572,.278),64)
 return (t,b,d,w)=>{
    const active=w===3&&b.scale>.003
    mesh.visible=spires.visible=active
    if(!active)return
    const guard=d?.guard??2
    const power=b.apotheosis*(1-smooth(clamp(((d?.dead||0)-.13)/1.73)))
    const flare=d?.shieldDown?1-smooth(clamp(d.shieldDown/.73)):1
    const s=b.scale*(.82+.214*smooth(clamp(power)))*(.889+.111*flare+.032*b.wind)
    const Z=-b.s-6.741*b.scale,Y=b.y+1.03*b.scale
    mesh.position.set(b.x,Y,Z);mesh.scale.setScalar(s)
    u.time.value=t;u.power.value=power
    u.heat.value=b.wind;u.shell.value=guard
    begin(spires)
    if(power>.001)for(let i=0;i<32;i++){
       const a=(i+.5)*tau/32,dx=cos(a),dy=sin(a)
       const shield=guard>=(dx>0?1:2)?1:flare*.15
       const length=(i%4===0?5.712:i%2===0?3.314:2.68)*s*shield*power
       if(length<.008)continue
       const R=s*26+.52*length
       const x=b.x+dx*R,y=Y+dy*R
       add(spires,0xefab49,x,y,Z+.72*s,.262*length,length,.21*length,0,0,a-PI*.5)
       add(spires,0xfff2bf,x,y,Z+.93*s,.118*length,.89*length,.221*length,0,0,a-PI*.5)
    }
    end(spires)
 }
}

const radiant=`uniform vec3 aura;uniform float size,rupture;
 void main(){
   float r=length(p)+.0001,a=atan(p.y,p.x+.0001);
   float d=r/max(.001,size);
   float k=exp(-d*4.);
   float v=exp(-abs(d-.736)*66.)*(.47+.38*sin(13.*a+time));
   float h=exp(-abs(p.y)*5.1)*exp(-abs(p.x)/size*1.7);
   float flare=exp(-3.16*d)*(1.19+.6*cos(a*11.+d*2.-time));
   float edge=exp(-abs(r-rupture*68.)*1.19)*rupture;
   gl_FragColor=vec4(aura,power*(k+flare+.514*h+.617*v+edge)*.94);
 }`
export function coronaChart(root){
 const eclipse=diadem(root)
 const light=bright(),rays=batch(root,new T.CylinderGeometry(.11,1,1,6),light,792)
 const stars=batch(root,new T.OctahedronGeometry(),light,1296)
 const motion=batch(root,new T.TorusGeometry(1,.019,5,32),light,12)
 const after=batch(root,new T.OctahedronGeometry(),solid(0xffffff,.572,.338),511)
 const hues=palettes.map(a=>new T.Color(a[2])),edge=new T.Color(0xffc369)
 const flare=Array.from({length:6},(_,j)=>pulsePlane(root,j===0?174:64,j===0?174:64,radiant,
    {aura:{value:edge},size:{value:4},rupture:{value:0}}))
 const rand=rng(29861),cloud=Array.from({length:605},()=>[rand(),rand(),rand(),rand(),rand(),rand()])
 return (t,r,d,b,menu)=>{
    const w=r.phase,k=b.scale,dead=d?.dead||0,rev=d?.reveal||0,burst=smooth(clamp((dead-1.53)/2.081))
    eclipse(t,b,d,w)
    const heart=socketAt(b,0,0,3.16),aura=hues[w],tint=aura.toArray()
    const places=[heart,...[-1,1].map(s=>eyespot(b,s)),socketAt(b,0,w===2?18.69:10.68,2.81),...[-1,1].map(s=>eyespot(b,s,1))]
    const strike=d?.attack||null,hit=d?.flash||0,charge=b.wind
    const shift=d?.grace&&w?sin(d.phaseTime*PI/2.43):0
    begin(rays,stars,motion,after)
    for(let j=0;j<places.length;j++){
       const C=places[j],lit=flare[j],power=dead?j===0?.64+2*sin(PI*burst):0:j===0?.23+hit*.63+charge*.34:
           j===3?w===2?1.11:.312:j>=4?.181:.221+charge*.28
       const lost=j===1&&d?.wingL===0||j===2&&d?.wingR===0
       lit.mesh.visible=!!(power>.007&&!(w===1&&lost)&&dead<3.85)
       if(!lit.mesh.visible)continue
       lit.mesh.position.set(C.x,C.y,-C.s+2.37*k)
       lit.u.size.value=dead?2.41+15.2*sin(PI*burst):k*(j===0?8.41:j===3&&w===2?9.34:6.27)
       lit.u.rupture.value=burst
       lit.u.time.value=t;lit.u.power.value=power*(dead>2.83?clamp((3.85-dead)*1.16):1)
       lit.u.aura.value=j===3||w===1?edge:aura
    }
    if(w===2&&!dead){
       const crown=places[3]
       const Y=crown.y+3.41*k,Z=-crown.s+3.1*k
       for(let j=-2;j<=2;j++){
          const X=crown.x+j*1.293*k
          const length=(j===0?5.11:abs(j)===2?3.41:2.91)*k
          ray(rays,hot,X,Y,Z,X+j*k,Y+length,Z,.47*k)
          add(stars,[3.71,2.34,.638],X+j*k,Y+length,Z,.49*k,.763*k,.4*k)
       }
       add(motion,hot,crown.x,Y-.411*k,Z,5.1*k,1.29*k,3.55*k,.13,.18,0)
       if(rev)add(motion,hot,b.x,b.y,-b.s+3,23.7*k,18.92*k,19*k,0,0,.16*sin(t))
    }
    if(w===3&&d?.guard&&!dead){
       for(let j=0;j<d.guard;j++){
          const f=6.3+1.19*j+.369*sin(t*4.)
          add(motion,hot,heart.x,heart.y,-heart.s+2,f,f*.921,f,.114*cos(t),.157*sin(t),t)
          for(let i=0;i<16;i++){
             const ang=i*tau/16+t*(j===0?.61:-.61)
             add(stars,hot,heart.x+cos(ang)*f,heart.y+sin(ang)*f*.921,-heart.s+2,.14,.43,.218,0,0,ang)
          }
       }
    }
    const trail=d?.trace
    if(trail&&trail.age<.467){
      const q=clamp(trail.age/.467),P=trail.to,W=(1-q)**1.63
      ray(rays,hot,trail.x,trail.y,-r.s-2,P.x,P.y,-P.s-(r.s-(trail.at??r.s)),W*1.16)
      add(motion,tint,heart.x,heart.y,-heart.s+4,16*q,16*q,16*q,0,0,t)
    }
    // The first few pollen motes stay attached to the wing tips. Distant
    // glitter lags behind the body and unwinds during the defeat.
    const N=dead?605:menu?205:138
    for(let i=0;i<N;i++){
       const [u,v,c,m,k0,j]=cloud[i],sig=i%2?1:-1
       const phi=tau*u+t*.113
       const range=dead?(12+81*v)*burst:(17.21+31.73*v+7*sin(3*phi-t*.47))*k
       const q=dead?1:fract(m+t*(.213+j*.312))
       const X=b.x+range*cos(phi),Y=b.y+range*.741*sin(phi)-(dead?burst*burst*21:5*q)
       const Z=-b.s+(k0-.5)*(dead?118*burst:38*k)-q*8
       const size=dead?(.173+1.06*c)*(1-smooth(clamp((dead-3.04)/1.61)))*sin(burst*2.41):
          (.031+.185*pow(c,2))*k*sin(q*PI)
       if(size<.008)continue
       add(stars,i%3?tint:hot,X,Y,Z,size,size*(1+1.9*j),size,phi,t+j,phi+q*6.)
       if(dead&&i%2)add(after,i%3?0x2c3359:0xffc167,X,Y,Z-1,size*1.6,size*(2.5+1.87*j),size*.62,t+u*12,t*v,u*11)
    }
    if(dead||shift>.037){
       const f=dead?burst:smooth(clamp(d.phaseTime/2))
       const length=dead?64:41,fade=dead?1-f:shift
       const R=length*f+.001
       if(fade>.019)add(motion,tint,b.x,b.y,-b.s+3,R,R,R,0,0,t*.31)
       for(let j=0;j<92;j++){
          const a=tau*j/92,q=R*(.65+.36*sin(j*73.2))
          ray(rays,j%3?tint:hot,b.x+.3*q*cos(a),b.y+.3*q*sin(a),-b.s+4,b.x+q*cos(a),b.y+q*sin(a),-b.s+6,.113*fade)
       }
    }
    end(rays,stars,motion,after)
 }
}
