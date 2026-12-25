import * as T from 'three'
import {node,bright,batch,begin,add,end,ray,solid} from './stagekit.js'
import {clamp,smooth} from './noise.js'
const {cos,sin,abs,exp,PI}=Math
const axis=.51,C=cos(axis),S=sin(axis),step=(a,b,x)=>smooth(clamp((x-a)/(b-a)))
export const brow=new T.Vector3(.438,4.508,2.93)
const frame=new T.Matrix4().makeRotationY(-axis).multiply(new T.Matrix4().makeTranslation(-brow.x,-brow.y,-brow.z))
const inverse=frame.clone().invert()

// Smooth envelopes in bind space. Every welded seam receives the same
// value on both UV islands. The underlying 65 longitudinal bones stay put.
export function bindFace(geom){
 const p=geom.attributes.position,mask=new T.BufferAttribute(new Uint8Array(4*p.count),4,true)
 for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const side=C*(x-brow.x)-S*(z-brow.z)
    const depth=S*(x-brow.x)+C*(z-brow.z)
    const jaw=step(-.405,-.041,depth)*step(3.928,3.769,y)*step(.386,.233,abs(side))*step(2.967,3.188,y)
    const whisker=step(.375,1.716,abs(side))*step(3.08,3.34,y)*step(5.337,4.719,y)*step(1.19,1.86,z)
    const wrist=step(.541,1.064,y)
    const claw=step(1.53,.688,y)*step(-.423+.596*wrist,.126+.417*wrist,x)*step(.99,1.32,z)
    const hind=step(1.403,.707,y)*step(-.6,-1.22,z)*step(-2.862,-2.184,z)*step(.262,.649,abs(x))
    const grip=step(2.627,3.084,z)*step(3.162,2.818,y)
    mask.setXYZW(i,jaw,whisker,claw+hind,grip)
 }
 geom.setAttribute('muscle',mask)
}
const matrix=()=>new T.Matrix4()
export function articulations(){
 const u={
   jaws:{value:matrix()},front:{value:matrix()},backL:{value:matrix()},backR:{value:matrix()},
   grasp:{value:matrix()},anger:{value:new T.Vector4()},blink:{value:0},look:{value:new T.Vector2()},
   fractured:{value:new T.Vector2()},ragePulse:{value:new T.Vector2()}
 }
 const pivot=new T.Vector3(),euler=new T.Euler()
 function around(dest,x,y,z,rx,ry,rz){
    dest.makeRotationFromEuler(euler.set(rx,ry,rz,'YXZ'))
    pivot.set(x,y,z).applyMatrix4(dest).negate()
    dest.setPosition(x+pivot.x,y+pivot.y,z+pivot.z)
 }
 function update(t,b,d){
    const k=d?.flow??t*.86
    const attack=d?.breath||0,dead=d?.dead||0
    const p=d?.lastHit
    const angry=b.change*.76+.4*attack+.39*b.cast
    const blink=exp(-197*((k+.9)%5.31-2.82)**2)+exp(-154*(dead-.54)**2)
    u.blink.value=clamp(blink+.69*step(.52,1.052,dead)+.84*(d?.hit||0))
    u.look.value.set(.074*sin(3.03*k)-.259*b.yaw,-.102-.144*b.pitch+.063*cos(k*2.34))
    u.fractured.value.set(0,0)
    if(d)for(const q of d.shattered)u.fractured.value[q.key===5?'x':'y']=step(.012,.496,q.age)
    u.anger.value.set(b.jaw,angry,b.swing,b.cast)
    u.ragePulse.value.set(p?p.age:8,p?.amount||0)
    const drift=.097*sin(k*2.11)
    around(u.jaws.value,0,-.598,-.315,b.jaw*.528,0,0)
    u.jaws.value.premultiply(inverse).multiply(frame)
    around(u.front.value,.681,1.381,1.49,-.294+drift-.719*b.slash+.334*attack-.368*b.change,.27+.314*b.slash+.093*b.roll,.092*cos(k*1.79))
    for(const side of [-1,1]){
       const angle=side*.222*cos(k*1.727-1.431)
       around(side<0?u.backL.value:u.backR.value,side*.529,1.316,-1.778,
          .196+angle+.14*attack-.384*b.change,side*(.36+.138*sin(k*1.836)),side*.084*cos(k*2.164))
    }
    around(u.grasp.value,-.451,1.661,2.388,-.037-.516*b.grip+.172*b.cast+.113*sin(k*1.87),-.096-.597*b.grip+.171*b.yaw,.129*sin(k*.961)-.124*b.roll)
 }
 return {u,update}
}
// The tongue, fangs and throat sit inside the moving jaws. Their dimensions
// are in the same coordinate system as the original mesh.
export function oralCavity(parent){
 const root=node(parent),burn=new T.MeshBasicMaterial({color:0x420d12})
 const throat=node(root,new T.SphereGeometry(1,20,12),burn)
 const tongue=node(root,new T.SphereGeometry(1,16,10),solid(0xa32824,.28,.44))
 const enamel=batch(root,new T.ConeGeometry(1,1,9),solid(0xffebc1,.176,.31),16)
 const sparks=batch(root,new T.OctahedronGeometry(),bright(),36)
 const ember=[3.181,.387,.066],jade=[.236,2.861,2.185],sun=[3.272,1.586,.187]
 const color=new T.Color()
 root.name='日龙 · 吐息'
 return (t,b,d,k)=>{
    root.visible=!!d&&b.jaw>.09&&d.dead<1.82
    if(!root.visible)return
    const a=b.jaw,red=b.red,night=b.night
    root.position.set(b.x,b.y,-b.depth);root.scale.setScalar(k)
    root.rotation.set(b.pitch,b.yaw,b.roll,'YXZ')
    const light=night>.47?sun:red>.5?ember:jade
    const heat=clamp(.668*d.breath+.515*b.cast+.372*b.change)*(1-step(.06,.72,d.dead))
    burn.color.setRGB(.052,.003,.006).lerp(color.setRGB(...light),.035+.442*heat)
    throat.position.set(0,-.703-.161*a,.183)
    throat.scale.set(.194,.043+.178*a,.217)
    tongue.position.set(-.013,-.754-.291*a,.287)
    tongue.scale.set(.177,.036,.15)
    begin(enamel,sparks)
    const size=step(.071,.392,a)
    for(let s of [-1,1])for(let j=0;j<4;j++){
       const x=s*(.194-.031*j),z=.434+.047*j-.006*j*j
       const w=(j?.016:.026)*size
       add(enamel,0xffeed7,x,-.657-.052*a+.015*j,z,w,(j?.097:.168)*size,w,.114,0,PI-s*.15)
       add(enamel,0xffe9c8,x*.847,-.667-.319*a+.006*j,z-.039,w*.72,.097*size,w*.74,-.096,0,s*.19)
    }
    if(heat>.018)for(let j=0;j<29;j++){
       const f=(.1781*j+t*(1.426+.453*sin(12.44*j)))%1
       const x=(.125+.341*f)*cos(j*27.31),y=.65*a+f*.89
       const w=(.011+.012*sin(j*.547))*heat*sin(f*PI)
       add(sparks,light,x*heat,-.622-.239*a+.154*sin(14.37*j)*y,.523+f*.659,w,w,4.86*w)
    }
    end(sparks,enamel)
 }
}
