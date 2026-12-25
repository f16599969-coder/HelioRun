import {riftField} from './rift.js'
import * as T from 'three'
import {sealEffects} from './seals.js'
import {tidalLife} from './tidal.js'
import {cirrus} from './cirrus.js'
import {portico} from './colonnade.js'
import {ground,moonField} from './hollows.js'
import {avatar} from './avatars.js'
import {fallOfPhoenix} from './phoenix-flight.js'
import {guardianPose} from './guardians.js'
import {clamp,smooth} from './noise.js'
import {borders} from './missions.js'
import {node} from './stagekit.js'
import {exhibit} from './exhibit.js'
export function afterglow(scene,map,skies){
 const regions=[9,10,11].map(w=>{
   const group=node(scene,null,null,'Beyond '+(w+1)),enemy=node(group)
   group.userData.arrival=w
   const model=avatar(enemy,w,map),effects=sealEffects(enemy,w)
   const scenery=node(group)
   const surface=w<11?ground(scenery,map,w):null
   const backdrop=w===9?moonField(scenery,map,skies[w]):portico(scenery,map,w)
   const details=w===10?tidalLife(scenery):w===11?cirrus(scenery,map):null
   return {group,update(t,r,menu,cam){
     const d=r.mini,tick=d?.t??(cam?t*(w===11?.787:.82)+3.65:t)
     const travel=r.s-borders[w],free=(travel+429)%2086
     scenery.visible=riftField(r)<.63
     enemy.visible=!!cam||!!d||!menu&&free<1485
     if(!cam||w!==9)surface?.(t,r,d?.body)
     backdrop?.(t,r)
     if(w!==11||!enemy.visible||cam)details?.(t,r)
     if(!enemy.visible)return
     const death=d?.dead||0
     const fade=Math.max(0,(death-.28)*.71)
     let pose=d?{...d.body}:guardianPose(w,tick,r.s,r.x,0,cam?0:.0039*Math.max(0,795-free))
     if(cam){
       exhibit(enemy,pose,w,tick,cam)
       if(w===9)surface(t,r,{x:enemy.position.x,s:-enemy.position.z,penumbra:enemy.scale.x})
     }
     else if(enemy.userData.inChart){
       enemy.position.set(0,0,0);enemy.quaternion.identity();enemy.scale.setScalar(1)
     }
     enemy.userData.inChart=!!cam
     if(!d&&!cam){
       // The guardians patrol during free flight. They break formation to
       // pass over the player's shoulder before going behind the camera.
       const pass=smooth(clamp((free-905)/439))
       pose.x+=27*Math.cos(.0032*free)-43*pass
       if(w===9)pose.x=64*Math.tanh(pose.x/64)
       else if(w===11)pose.x=54*Math.tanh(pose.x/54)
       pose.y+=6+27*pass
       pose.yaw-=pass*1.04;pose.roll+=pass*.38
       pose.s+=224*smooth(clamp((401-free)/401))-224*pass
     }
     if(w===11&&death)pose=fallOfPhoenix(d,r)
     else if(death){
       const origin=d.deathPose
       pose.s=r.s+Math.max(27,origin.s-d.deathAt)+7*death
       pose.y=origin.y+(w===9?1.69*Math.sin(2.13*death)-1.1*smooth(clamp(death/1.2)):w===10?2.3*death:7.21*death*death)
       pose.roll+=death*(w===9?.081:.119)
       pose.pitch+=death*(w===9?.046:w===10?-.044:.216)
     }
     model(tick,pose,d,r.phase,fade)
     if(w===11&&!cam)details(t,r,pose)
     effects(tick,r,d,pose)
   }}
 })
 return (t,r,m,cam)=>regions.forEach(({group,update},i)=>{
    group.visible=r.world===9+i
    if(group.visible)update(t,r,m,cam)
 })
}
