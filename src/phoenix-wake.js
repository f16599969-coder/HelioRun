import * as T from 'three'
import {clamp,rng,smooth} from './noise.js'
import {batch,begin,end,add,ray,bright,solid} from './stagekit.js'
import {fallOfPhoenix} from './phoenix-flight.js'
import {raptorRig} from './phoenix-rig.js'
import {createStream} from './phoenix-stream.js'
const {sin,cos,exp,PI,max,min}=Math
// Actual outer-edge vertices in the compact firebird mesh. Evaluate the same
// four influences as the vertex shader; the fire never uses a screen-space
// wing outline or a guessed wing angle.
export const edgeIds=[80109,84671,85572,87161,86455,81544,6193,4983,1361,1,3703,4239]
const scratch=new T.Vector3()
export function vertexOnWing(g,pose,i,out){
 const {position:p,hinge,load}=g.attributes
 out.setScalar(0)
 for(let k=0;k<4;k++){
    const amount=load.getComponent(i,k)
    if(amount)out.addScaledVector(scratch.fromBufferAttribute(p,i).applyMatrix4(pose[hinge.getComponent(i,k)]),amount)
 }
 return out
}
function flake(){
 const g=new T.BufferGeometry(),p=[],idx=[]
 for(let i=0;i<=7;i++)for(let j=0;j<6;j++){
    const t=i/7,a=j*PI/3,angle=(t-.5)*1.34
    const r=.013+Math.pow(sin(PI*t),.823)*(1.15-.62*t)
    p.push(.21*cos(a)*r+.61*(t-.5)*(t-.5),2*t-1,.055*r*sin(a)+.174*cos(angle))
    const k=i*6+j,l=i*6+(j+1)%6
    if(i<7)idx.push(k,k+6,l,l,k+6,l+6)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
const hot=[4.017,1.575,.216],gold=[3.477,.603,.067],red=[2.41,.107,.019]
const vertices=()=>edgeIds.map(()=>new T.Vector3())
const tmp=new T.Vector3()
const raise=new T.Vector3(),spin=new T.Euler(),rot=new T.Matrix4()
function wings(g,palette,b,out){
 rot.makeRotationFromEuler(spin.set(b.pitch,b.yaw,b.roll,'YXZ')).scale(raise.setScalar(b.scale))
 rot.setPosition(b.x,b.y,0)
 for(let k=0;k<edgeIds.length;k++)vertexOnWing(g,palette,edgeIds[k],out[k]).applyMatrix4(rot)
}
export function createWake(root){
 const brightMat=bright(),cinders=batch(root,new T.CylinderGeometry(.063,1,1,5),brightMat,360)
 const feathers=batch(root,flake(),solid(0xffffff,.306,.43),164)
 cinders.name='流火';feathers.name='余烬'
 const rnd=rng(1973)
 const seeds=Array.from({length:272},()=>[rnd(),rnd(),rnd(),rnd(),rnd()])
 const stream=createStream(root)
 const queue=Array.from({length:58},()=>({t:-Infinity,tip:vertices()}))
 const crown=Array.from({length:13},vertices)
 const broken=raptorRig()
 const tail=new T.Vector3(),spine=new T.Vector3(),lead=new T.Vector3()
 const contact={tail,spine,lead,left:new T.Vector3(),right:new T.Vector3()}
 let owner=null,k=0
 function sample(out,index,now,lag){
    let a=queue[k]
    for(let n=1;n<queue.length;n++){
       const b=queue[(k+queue.length-n)%queue.length]
       if(b.t>=a.t||a.t-b.t>.105)break
       if(b.t<=now-lag)return out.copy(a.tip[index]).lerp(b.tip[index],(a.t-now+lag)/(a.t-b.t))
       a=b
    }
    return out.copy(a.tip[index])
 }
 function ashes(d,b,g,t){
    const u=d.dead
    if(owner!==d.deathPose){
       // Each tuft separates at its own instant, inheriting the rotation
       // of the dying bird rather than moving down with the body afterwards.
       owner=d.deathPose
       for(let i=0;i<crown.length;i++){
          const delay=.047+.064*i
          const old=fallOfPhoenix({...d,dead:delay},{s:0})
          wings(g,broken.set(old,t-u+delay),old,crown[i])
          for(let v of crown[i])v.z-=old.s
       }
    }
    const deathS=d.deathPose.s-d.deathAt+3.13*sin(2.81*u)-8.19*smooth(clamp((u-.051)/1.519))
    const route=b.s-deathS
    for(let i=0;i<seeds.length;i++){
       const [a,p,l,m,j]=seeds[i],lane=i%12,q=~~(a*crown.length)
       const age=u-.047-q*.064,f=age/(1.64+1.59*m)
       if(f<=0||f>=1)continue
       const seed=crown[q][lane]
       const size=(i<102?.626+.548*m:.068+.21*l)*sin(PI*f)**.456
       const phi=2*PI*p,g=1-exp(-1.457*age),power=.43+.57*l
       const x=seed.x+g*(power*17*cos(phi)+(lane<6?-1:1)*5.1)+age*1.42*sin(3.81*age+3*phi)
       const y=seed.y+g*(17.3*power+5.81*sin(2*phi))-age*age*(i<102?6.5:3.71)
       const z=seed.z-route+g*(18*j-8)+age*1.81
       if(i<102){
          add(feathers,i%5===2?0x760d17:i%5?0xf95316:0xffb949,x,y,z,size,size,size,
              sin(4.*age+phi)*1.03,phi+5.16*age,phi+1.26*age+.741*sin(4.73*age+4*phi))
          if(i%2===0)ray(cinders,hot,x,y,z,x+.331*cos(phi),y+size*.77,z+.119,size*.132)
       }else ray(cinders,i%2?gold:hot,x,y,z,x-.77*cos(phi),y-.491+age*.34,z-.37,size)
    }
 }
 return (t,b,d,g,palette,show)=>{
   begin(cinders,feathers)
   if(show){
      if(t<queue[k].t||t-queue[k].t>.106)for(const row of queue)row.t=-Infinity
      if(t>queue[k].t)k=(k+1)%queue.length
      const edge=queue[k].tip
      queue[k].t=t
      wings(g,palette,b,edge)
      contact.left.copy(edge[1]);contact.right.copy(edge[7])
      tail.set(-.56,-1.66,-1.944).applyMatrix4(palette[21]).applyMatrix4(rot)
      lead.set(.118,1.257,.126).applyMatrix4(palette[3]).applyMatrix4(rot)
      spine.set(b.x,b.y,0)
      b.outline=contact
      const glow=.19+.42*b.heat+.19*b.gather+.43*b.thrust+.673*b.rush
      const density=(1-b.shell)*(1-clamp(b.dead))
      for(let i=0;i<128;i++){
         const [a,p,l,m,j]=seeds[i]
         const edgeId=i%12
         const f=(t*(1.92+1.13*l)+a)%1
         const delay=f*(.224+.125*j)
         const s=edgeId<6?-1:1
         const rad=(.453+.909*glow)*(.059+.132*j)*sin(PI*f)*density
         sample(tmp,edgeId,t,delay)
         const drift=(4.84+5.241*l)*f
         const x=tmp.x+f*(s*p*2.57+1.45*sin(8*p+t*4.61))-drift*.548*sin(b.yaw)
         const y=tmp.y+f*(2.08+.96*cos(t*3.83+m*8)+1.6*f)
         const z=tmp.z-b.s-drift
         ray(cinders,i%4?i%3?hot:gold:red,x,y,z,x-s*(.12+.17*j),y-.193-.37*j,z+.36+.821*m,rad)
      }
   }
   stream(t,b,sample,show)
   if(d?.dead&&d.dead<4.05)ashes(d,b,g,t)
   end(cinders,feathers)
 }
}
