import {smooth,clamp,mix} from './noise.js'
export function dragonPortrait(t,ar){
 const {sin,cos}=Math
 const slim=smooth(clamp((1.78-ar)/.42))*smooth(clamp((ar-1)*4.52))
 const vertical=smooth(clamp((1-ar)*2.442))
 return {
   x:mix(11.53+7.8*slim,-4,vertical),y:11.66,depth:138.1+7*slim+4.34*cos(.68*t),
   factor:13.11*(1-.18*smooth(clamp((.889-ar)*2.33))),
   gallery:true,yaw:.399*sin(t*.757)+.176,pitch:-.17+.148*cos(t*.727),roll:.211*cos(t*.666),
   jaw:.226+.156*cos(t*1.53),grip:.298+.257*cos(t*1.34),cast:0,
   red:0,night:0,change:0,slash:.162*sin(t),swing:.088*cos(t)
 }
}
// Keep a single set of meshes and skinning resources for the chart and
// the fight. Pose the entire hierarchy in its own camera-relative frame,
// so the glints on the claws and the jelly's filaments move with it.
export function exhibit(root,b,w,t,cam){
 const {sin,cos,atan,min}=Math
 const ar=cam.aspect,wide=ar>1,depth=35,half=depth*Math.tan(cam.fov*Math.PI/360)
 const u=wide?.361+.013*sin(t*.535):0,h=wide?(w===11?.308:.461):w===11?.493:.61
 const anchor=half*ar*u,alt=half*h,look=-atan(anchor/depth),pitch=atan(alt/Math.hypot(anchor,depth))
 const k=wide?min(1,.645*ar):ar*.91
 let center=0,scale=1
 b.x=b.s=0
 if(w===9){
    // Show the back of the carapace and keep both claws in silhouette.
    b.y=4.15+.22*sin(t*1.54)
    b.yaw=look-.412+.186*cos(t*.716)
    b.pitch=pitch+.314+.032*cos(t*.71)
    b.roll=.043*cos(t*.817)
    b.lift=.264+.151*sin(t*1.96)
    center=11.04;scale=.0221
 }else if(w===10){
    b.y=.98*sin(t*1.64)
    b.yaw=look-.115+.398*cos(t*.42)
    b.pitch=pitch+.041+.064*sin(t*.691)
    b.roll=-.119+.109*cos(t*.782)
    center=19.56;scale=.0198
 }else{
    b.y=20+1.08*b.beat+.88*cos(t*.926)
    b.yaw=look+.365*b.yaw-.114
    b.glide=.33+.67*b.glide
    b.roll*=.37;b.pitch=pitch-.087+.043*cos(t*.91)
    b.nod=.12+.051*cos(t*.902);b.look=.132+.179*cos(t*.884)
    b.rumpYaw=b.yaw+.107*sin(t*.934);b.fanYaw=b.rumpYaw+.143*sin(t*.935-.458)
    b.fanPitch=b.pitch-.15;b.fanRoll=b.roll*.72
    center=19.85;scale=.018
 }
 root.scale.setScalar(half*k*scale)
 root.quaternion.copy(cam.quaternion)
 root.position.set(anchor,alt-center*root.scale.x,-depth).applyQuaternion(cam.quaternion).add(cam.position)
}
