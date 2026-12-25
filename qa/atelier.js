// Fixed camera / model showcase. No run, simulation, input or game loop.
import * as T from 'three'
import {nightRealm} from '../src/night.js'
import {mothPose} from '../src/moth-flight.js'
import {makeCast} from '../src/night-attacks.js'
import {captive} from '../src/rift.js'
import {createView} from '../src/view.js'
import {archon} from '../src/archon.js'
import {rahuPose,rahuCaps} from '../src/rahu.js'
import {armory} from '../src/armory.js'
import {afterglow} from '../src/afterglow.js'
import {guardianPose} from '../src/guardians.js'
import {primeMaterials} from '../src/material-bank.js'
import {castStrike} from '../src/strikes.js'
import {strikeView} from '../src/strike-view.js'
import {getaway} from '../src/pursuit.js'
import {phoenixPath} from '../src/phoenix-flight.js'
import {novaTime} from '../src/weapons.js'
async function studio(){
 const view=await createView(document.querySelector('canvas'),'hd',9)
 const {cam,craft,scene,draw,map,skies}=view
 const weapons=armory(scene),emperor=archon(scene,map,skies[14]),animals=afterglow(scene,map,skies)
 const midnight=nightRealm(scene,map,skies[15])
 const bolts=strikeView(scene,8)
 await primeMaterials()
 window.plate=({world=14,ship=9,name,phase=0,pose=11.4,cast,cage,attack,progress=.74,rotation=0,close=0,mode=0,tilt=0,fx=false,turn=0,run=0,crack=0,hero=false,far=10,beta=.346,drive=0,heroY=2.81})=>{
    const point={x:0,y:19,s:85,key:1,locked:true}
    const r={world,ship,x:0,y:13,s:0,phase,vx:0,vy:0,velocity:0,boost:0,max:0,gun:0,flash:0,warp:0,impact:0,
      pulse:0,hitCore:0,mission:{},core:1,nova:cast!=null?novaTime-cast:0,barrier:false,
      frostTarget:point,mini:null,free:false,seconds:pose,rift:cage!=null?{world,age:cage}:null}
    const d={t:pose,phaseTime:6,attack:null,grace:0,ghost:null,dead:0,nozzle:0,seal:null,flash:0,wind:.13,
      cracks:crack?[{side:crack,age:1.83}]:[],left:crack===-1?0:61,right:crack===1?0:61,
      target:null,spots:[],stagger:0,recoil:0,flex:[0,0],egg:0,trace:null,solved:0}
    if(attack){
       const a=d.attack=world===15?makeCast(r,attack,2):castStrike(attack,r,2,{x:9,y:20})
       a.age=a.span*progress;a.duration=a.span;a.ttl=a.duration-a.age
       d.motion={kind:a.kind,span:a.span,started:pose-a.age,side:a.side}
       if(world===8)a.age=0
    }
    if(world>=9)r.mini=d
    if(world===15){
       Object.assign(d,{cap:6000,trueSlot:0,oldSlot:-1,trickAt:-1,reveal:0,wingL:680,wingR:680})
       d.body=mothPose(r);if(mode)d.body.x=0
       point.x=d.body.x;point.y=d.body.y;point.s=d.body.s-4
       d.target=point
    }
    if(world===14){
       d.left=d.right=phase?0:rahuCaps[0]
       d.body=captive(r,rahuPose(pose,0,0,13,phase,d))
       if(mode)d.body.x=0
       point.x=d.body.x;point.y=d.body.y+d.body.heart.y;point.s=d.body.s-d.body.heart.z
    }
    if(world===9||world===10){
       const b=d.body=guardianPose(world,pose,0,0,phase,0,0,d.wind)
       if(turn||run){
          d.chase={turn,run,gap:0,t:pose,side:1}
          getaway(b,d,world);d.chase=null
       }
       b.yaw+=rotation
    }
    if(world===11)d.body=phoenixPath(pose,0,0,13,phase,0,0,0,d)
    const b=d.body
    if(attack&&world===8)bolts(pose,r,d.attack,[{x:-6,y:24,z:-88}])
    else bolts(0,r,null)
    midnight(pose,r,false);emperor(pose,r,false);animals(pose,r,false)
    craft.select(ship)
    craft.root.position.set(0,13,0);craft.root.rotation.set(.027,0,0)
    craft.update(pose,0,0,0,0,0,0,cast!=null?1:0)
    craft.root.visible=!close&&!mode
    cam.position.set(0,16.4,11.4);cam.fov=63
    cam.rotation.set(-.047,0,0,'YXZ')
    if(close){
      cam.position.set(b.x+Math.sin(tilt)*close,b.y+(world===14?4:13),-b.s+close*Math.cos(tilt))
      cam.lookAt(b.x,b.y+(world===14?4:7),-b.s)
      cam.fov=53
    }
    if(mode){
       cam.position.set(0,11,15);cam.lookAt(0,20,-87)
       cam.fov=47
    }
    if(hero){
       craft.root.visible=true;craft.root.position.set(0,heroY,0);craft.root.rotation.set(0,0,0)
       cam.position.set(far*Math.cos(beta)*Math.sin(tilt),heroY+far*Math.sin(beta),far*Math.cos(beta)*Math.cos(tilt))
       cam.lookAt(0,heroY,-.076);cam.fov=36
       craft.update(pose,0,drive,0,0,0,drive,0,!drive)
    }
    weapons.reset()
    if(cast!=null||cage!=null)weapons.update(pose,0,r)
    draw(pose,0,0,0,0,0,r)
    return {name,draws:view.renderer.info.render.calls}
 }
 window.ready=true
}
studio().catch(e=>window.problem=e.stack)
