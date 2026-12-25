import {eclipseField,coronaChart} from './chrysalis-field.js'
import * as T from 'three'
import {art} from './material-bank.js'
import {mothMaker} from './moth-idol.js'
import {mothPose,eyespot,socketAt} from './moth-flight.js'
import {node,solid,bright,begin,end,add,batch,ray,pulsePlane,tau} from './stagekit.js'
import {riftField} from './rift.js'
import {strikeView} from './strike-view.js'
import {clamp,smooth,rng} from './noise.js'
import imageURL from '../assets/starlace.jpg'
const {PI,cos,sin,min,max,pow,exp}=Math
export function nightRealm(scene,map,sky){
 const root=node(scene,null,null,'SP01 · 永夜蝶渊')
 const lace=art(15,imageURL,{color:true,aniso:6})
 const attack=strikeView(root,15),field=eclipseField(root,scene.userData.panels.patina),corona=coronaChart(root)
 const lantern=new T.PointLight(0xffb661,0,40,1.92);root.add(lantern)
 let queen,images,forge
 return (t,r,m,cam)=>{
   root.visible=r.world===15
   if(!root.visible)return
   if(!queen){
     forge=mothMaker(lace,scene.userData.panels.patina)
     queen=forge(root)
   }
   const d=r.mini,p=r.phase,pose=d?.t??t,dead=d?.dead||0
   const b=d?.body||mothPose(r,true,pose)
   if(cam&&!d){
      const a=cam.aspect,wide=a>1,depth=92,h=depth*Math.tan(cam.fov*PI/360)
      const centre=new T.Vector3(h*a*(wide?.363:0),h*((wide?.358:.684)+.007*cos(t*1.03)),-depth)
      centre.applyQuaternion(cam.quaternion).add(cam.position)
      b.x=centre.x;b.y=centre.y;b.s=-centre.z
      // Reserve headroom for the highest leading tip throughout a cycle.
      // The catalogue uses one fixed scale per pose, independent of combat.
      b.scale=h*(wide?min(.01376,.0111*a):min(.00618,.0151*a))*(wide?[.971,1.009,.981,1.019][p]:[1,1.023,.98,1.037][p])
      b.pitch=.114+.039*sin(.71*t);b.yaw=-.17+.104*cos(.687*t)
      if(p===2){
         // A central crown and two receding echoes, all in camera space.
         for(const side of [-1,1]){
            const echo=mothPose(r,true,pose+side*.46)
            const depth2=depth*1.133
            const G=new T.Vector3(h*a*(wide?.363+Math.min(.35,.719/a)*side:.657*side),h*((wide?.358:.684)-.084+.052*side*sin(t*.689)),-depth).multiplyScalar(depth2/depth)
            G.applyQuaternion(cam.quaternion).add(cam.position)
            Object.assign(echo,{x:G.x,y:G.y,s:-G.z,scale:.461*b.scale,opacity:.551,
               pitch:.082,yaw:-side*.34,roll:side*.16})
            b.copies.push(echo)
         }
      }
   }
   if(!d&&!cam){b.s=r.s+104;b.x=0;b.y=18}
   field(t,r,m);queen(pose,b,d,p)
   corona(pose,r,d,b,m)
   if(b.copies.length&&!images)images=[forge(root,true),forge(root,true)]
   images?.forEach((fn,i)=>fn(pose,b.copies[i],d,p))
   const heart=socketAt(b,0,0,3.2)
   lantern.position.set(heart.x,heart.y+2,-heart.s+8)
   lantern.intensity=(91+206*b.wind+223*(d?.flash||0))*b.scale**1.76
   const cast=d?.attack||d?.ghost
   const sources=[]
   if(cast){
      const add=q=>sources.push({x:q.x,y:q.y,z:r.s-q.s})
      if(p===2){
         for(const q of [b,...b.copies])add(socketAt(q,0,0,3.04))
      }else{
         for(const side of [-1,1]){
            if(p===1&&!(side===1?d.wingR:d.wingL))continue
            add(eyespot(b,side))
            if(p===3||p===1&&cast.spin)add(eyespot(b,side,1))
            if(p===3)add(eyespot(b,side,2))
         }
      }
      if(!sources.length||cast.enraged)add(heart)
   }
   attack(pose,r,cast,sources)
 }
}
