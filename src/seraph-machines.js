import * as T from 'three'
import {clamp,smooth} from './noise.js'
const {sin,cos,PI}=Math,TAU=2*PI

// Individual plates are machined in the same coordinate frame as the main
// reliquary. The two repeating parts each cost one submission, including all
// bevels, ceramic insulation and exposed pistons.
function arrayOf(root,b,n){
 const shape=b.done()
 root.remove(shape)
 const mesh=new T.InstancedMesh(shape.geometry,shape.material,n)
 mesh.name=shape.name;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false;root.add(mesh)
 return mesh
}

export function mechanisms(root,m,batch,{coal,iron,steel,copper,gold,pearl,plasma,sun}){
 const amber=[2.2,.51,.043]
 const blade=batch(root,m,'Seraph / sluice')
 // All twelve blades are balanced on canted pivots. As the iris opens
 // they return to the rim, revealing the main lens.
 blade.plate([[-.99,-.34],[.29,-.97],[1.21,-.85],[1.42,.07],[.85,.51],[-.36,.48]],.11,.53,steel,gold,.075,-.06,.17)
 blade.plate([[-.92,-.29],[.49,-.88],[1.17,-.81],[.67,-.11],[-.14,.24]],.18,.19,iron,pearl,.1,-.04,.17)
 blade.ray(-.88,-.31,.12,-.82,.119,.18,.23,.16,amber,copper)
 blade.ray(-.35,-.039,.94,-.66,.14,.025,.27,.09,gold,steel)
 blade.ring(.81,-.11,.277,.252,.39,.37,coal,10,0,TAU,copper)
 blade.ring(.81,-.11,.19,.16,.41,.11,pearl,6)
 blade.ring(.81,-.11,.11,.104,.43,.09,iron,6)
 const pupil=arrayOf(root,blade,12)
 const arc=batch(root,m,'Seraph / equatorial escapement')
 arc.ring(0,0,3.83,.105,.13,.32,gold,72,0,TAU,copper)
 arc.ring(0,0,3.6,.09,.02,.12,amber,72)
 for(let k=0;k<6;k++){
   arc.rotate(k*PI/3)
   arc.ring(0,0,4.13,.46,.24,.46,steel,11,.18,.867,gold)
   arc.ring(0,0,4.18,.08,.27,.12,pearl,11,.26,.781)
   arc.ring(0,0,3.94,.084,.28,.18,sun,9,.18,.486)
   arc.plate([[3.15,.12],[3.83,-.52],[4.49,-.26],[k%3?5.35:6.08,.16],[4.27,.39],[3.72,.51]],.42,.56,steel,gold,.18,-.097,.16)
   arc.ray(3.61,-.062,k%3?5.36:5.94,.153,.33,.025,.54,.29,gold,copper)
   arc.ray(3.67,-.075,4.64,.046,.117,.025,.57,.11,sun)
 }
 const escapement=arc.done()
 // The broken wing sockets reveal red-hot irregular tears. These remain
 // attached to the wreck when the remaining assemblies start moving again.
 const cut=batch(root,m,'Seraph / sheared bearing')
 for(let j=0;j<9;j++){
   const edge=sin(j*476.11)*.37
   cut.rotate(j*TAU/9)
   cut.ring(0,0,1.89+edge*.4,.36,.01,.24,coal,5,.13,.661,copper)
   cut.plate([[.19,.18],[.78,.09],[1.41,-.11],[1.81,.32+edge],[1.15,.82]],.13,.27,iron,copper,.069,edge,.13)
   cut.ray(.34,.15,1.13,.045,.056,.104,.33,.1,amber,copper)
   cut.ray(1.13,.045,1.41,.24+edge,.113,.025,.33,.16,plasma,copper)
   cut.ray(1.41,.24+edge,1.97,.19,.055,.02,.36,.18,amber,copper)
   cut.plate([[1.54,.71],[1.75,.15],[2.34+edge,.13],[2.29,.52]],.29,.28,j%2?steel:coal,copper,.086,edge+.18,.18)
 }
 cut.ring(0,0,.62,.55,.29,.48,coal,27)
 cut.ring(0,0,.42,.062,.34,.1,plasma,27)
 const left=cut.done(),right=left.clone();root.add(right)
 const breaks=[left,right]
 // Retractable lance batteries. The wing roots house three articulated
 // paired rails each. A pre-shot pulse runs along their gold conductors.
 const rail=batch(root,m,'Seraph / lance batteries')
 rail.plate([[-1.32,0],[-.87,-1.11],[1.28,-.91],[5.77,-.31],[6.22,.11],[1.11,1.1],[-.71,.69]],.09,1.47,steel,gold,.113,.059,-.161)
 rail.ring(0,0,.866,.831,.44,.76,coal,18,0,TAU,steel)
 rail.ring(0,0,.779,.124,.59,.24,copper,18)
 rail.ring(0,0,.57,.41,.61,.23,iron,12)
 rail.ring(0,0,.35,.311,.69,.25,amber,12)
 for(let i=0;i<2;i++){
   const s=i?1:-1
   rail.plate([[.61,s*.36],[1.47,s*1.14],[4.87,s*.78],[10.2,s*.173],[5.22,.19*s]],.53,.832,i?pearl:iron,gold,.096,.019,.15)
   rail.ray(1.47,s*.88,9.87,s*.17,.25,.033,.73,.191,copper,gold)
   rail.ray(3.23,s*.69,9.44,s*.17,.134,.028,.755,.083,sun,copper)
   for(let j=0;j<5;j++){
     const x=1.65+j*.381
     rail.ray(x,s*.41,x+.38,s*.88,.17,.18,.89,.24,j%2?steel:coal,copper)
   }
 }
 rail.ray(.88,0,11.31,0,.516,.044,.46,.41,coal,gold)
 rail.ray(.99,0,11.08,0,.306,.029,.63,.19,amber,copper)
 const battery=arrayOf(root,rail,6)
 const o=new T.Object3D()
 const set=(mesh,i,x,y,z,yaw,lift,a,s=1,h=1)=>{
   o.position.set(x,y,z);o.rotation.set(lift,yaw,a,'ZYX');o.scale.set(s,h,1)
   o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
 }
 return (t,d,phase,open,rage,diadem,charge,kick,bank,shrink,life)=>{
   pupil.visible=shrink>.16
   const aperture=clamp(.82+.03*sin(t*1.31)+.09*charge+.06*rage+.035*open-.06*kick)
   if(pupil.visible){
     for(let i=0;i<12;i++){
       const a=i*PI/6+.39*aperture+t*.197
       const radius=3.85+.69*aperture
       set(pupil,i,radius*cos(a),radius*sin(a),3.98-.71*aperture,
         -.31+.66*aperture,.31+.42*aperture,a+.29-.73*aperture,.71*shrink,.71*shrink)
     }
     pupil.instanceMatrix.needsUpdate=true
   }
   escapement.visible=phase===1&&!life
   if(escapement.visible){
     escapement.position.copy(diadem.position);escapement.position.z-=.39
     escapement.rotation.set(.34*sin(t*1.67),.427*cos(.92*t),-.69*t-charge*1.04,'YXZ')
     escapement.scale.setScalar(.92+.136*charge)
   }
   for(let i=0;i<2;i++){
     const s=i?1:-1,cut=breaks[i]
     cut.visible=!!((i?d.right:d.left)<=0&&!life)
     cut.position.set(s*13,2,3.51)
     cut.rotation.z=s*.91
   }
   const deploy=clamp(open*.37+rage*.63+charge*.33)
   const emergence=smooth(clamp(deploy*5.75))
   battery.visible=deploy>.008&&!life
   if(battery.visible){
     for(let i=0;i<6;i++){
       const s=i<3?-1:1,k=i%3
       const a=.96+(k-1)*(.12+.205*deploy)+.11*charge
       const roll=s<0?PI-a:a
       const x=s*(8.1+.87*k+deploy*1.8)
       const y=2.31+3.5*deploy+.3*k
       const yaw=s*(.92-.52*deploy-.5*charge+.14*k+.25*kick)
       const length=(.39+.71*deploy+.41*charge-.33*kick)*(k===1?1.31:1)
       set(battery,i,x,y,-2.4+.28*k-1.1*(1.-emergence),yaw,.14,roll+bank*.18,length*emergence,(.81+.2*deploy)*emergence)
     }
     battery.instanceMatrix.needsUpdate=true
   }
 }
}
