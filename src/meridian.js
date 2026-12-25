import * as T from 'three'
import {stationMaterial,crownRail,milledBlock} from './crown-rail.js'
import {node,batch,begin,end,add,ray,bright,solid,pulsePlane,tau} from './stagekit.js'
import {clamp,rng} from './noise.js'
import {convoyAt,convoyWall,raiderPosition} from './relay.js'
const {sin,cos,PI}=Math
const silver=0xb8bcca,metal=0x454661,hull=0x262d40,gold=0xdba364
const ice=[.18,2.14,3.39],amber=[3.12,.91,.08],red=[3.76,.071,.024]
function carrier(group,mat){
 const node0=node(group),beam=batch(node0,new T.BoxGeometry(),mat,495)
 const ports=batch(node0,new T.BoxGeometry(),bright(),457)
 const jet=batch(node0,new T.CylinderGeometry(.72,1,1,24),mat,48)
 const fire=batch(node0,new T.CylinderGeometry(1,.43,1,24),bright(),45)
 const rand=rng(316)
 for(let i=0;i<11;i++){
   const k=1-i*.042,z=11-i*3.1
   add(beam,hull,0,0,z,9*k,7*k,3.4)
   add(beam,silver,0,3.57*k,z,8*k,.74,2.94)
   if(i<5)add(beam,metal,0,5*k,z,3.71*k,4,2.85)
   for(const s of [-1,1]){
     add(beam,i%4?silver:gold,s*5*k,.5,z,2.34*k,5.03*k,2.85,0,0,-s*.33)
     add(ports,ice,s*6.09*k,.48,z,.154,.21,2.72)
     for(let j=0;j<4;j++){
       const x=s*rand()*3.41*k
       add(beam,j%2?metal:hull,x,4.21*k,z+rand()-.5,.35+rand(),.16+rand(),.29+rand()*1.52)
     }
   }
 }
 add(beam,hull,0,8,1,3,5,5)
 add(beam,silver,0,10.51,1,6.8,1.19,3.45)
 add(ports,ice,0,10.43,2.81,6.1,.38,.12)
 for(const s of [-1,1]){
   add(beam,hull,s*10,.69,3,16,2.05,6.7,0,-s*.34,s*.13)
   add(beam,metal,s*10,-1.5,6,16,1.56,4.4,0,-s*.21,-s*.29)
   add(beam,gold,s*11,1.3,4,15,1.75,1.53,0,-s*.34,s*.13)
   for(let j=0;j<3;j++){
     const x=s*(3.04+j*6),z=14.1-j*2.52,y=j===2?2.05:-.4
     if(j){
       add(beam,hull,x,y,z-9.47,4.1,3.8,18)
       for(let i=0;i<7;i++){
         add(beam,i===1?gold:silver,x,y+.62,z-2.57*i-1.31,4.56,3.3,2.32)
         add(ports,ice,x+s*2.32,y+1,z-2.55*i-1.35,.081,.33,1.97)
       }
       add(beam,metal,x,y+3,z-7,.74,7,6.46,-.63,0,-s*.23)
       add(ports,amber,x+s*1.2,y+6,z-9,.97,.64,5.26)
     }
     add(jet,metal,x,y,z-2,2.62,4,2.62,PI*.5)
     add(jet,gold,x,y,z,2.12,.6,2.12,PI*.5)
     add(fire,ice,x,y,z+.21,1.79,.88,1.79,PI*.5)
     add(fire,[1.4,3.45,4],x,y,z+.71,.95,1.05,.95,PI*.5)
   }
   for(let i=0;i<38;i++)add(ports,i%7?ice:amber,s*(rand()*5+.22),rand()*5.6-2.3,12.76,.17,.071,.15)
   add(beam,metal,s*2,12.3,0,.17,4,.25)
   add(ports,amber,s*2,14.34,0,.22)
 }
 end(beam,ports,jet,fire)
 return node0
}
export function meridian(scene){
 const root=node(scene),mat=stationMaterial(scene.userData.panels)
 const crown=crownRail(root,scene.userData.panels,mat)
 const rods=batch(root,new T.CylinderGeometry(1,1,1,6),mat,540)
 const fleet=carrier(root,mat)
 const dust=batch(root,new T.OctahedronGeometry(),bright(),289)
 const drones=batch(root,new T.BoxGeometry(),mat,290),lights=batch(root,new T.BoxGeometry(),bright(),215)
 const claws=batch(root,new T.ConeGeometry(1,1,7),mat,108)
 const wall=pulsePlane(root,176,74,`uniform float sgn;
 void main(){
   float h=p.y*sgn;
   float a=p.x*.14+time*1.8;
   float n=.46*sin(a*2.)+.197*cos(17.*a+time)+.29*sin(a*5.-time*7.);
   float arc=exp(-5.4*abs(h+.7*n+.38));
   float scan=fract(h*.21-time*.64),dash=smoothstep(.25,.3,fract(.14*p.x));
   float lines=(.19+dash*.71)*exp(-4.3*abs(h));
   float cells=.08*step(.945,fract(p.x*.176))+step(.973,scan)*.26;
   vec3 c=h>0.?vec3(.12,1.5,1.34):vec3(1.96,.057,.015);
   gl_FragColor=vec4(c,power*(h>0.?lines*.68:arc+lines+.11+cells+.1*exp(h*.083)));
 }`,{sgn:{value:1}})
 const shield=pulsePlane(root,64,44,`
 void main(){float d=length(p/vec2(24.,15.));float q=abs(d-.98);
 gl_FragColor=vec4(.21,1.5,2.3,power*(exp(-46.*q)+.4*exp(-13.*q)));}`)
 const track=node(root),girder=batch(track,milledBlock(),mat,1064),lamps=batch(track,new T.BoxGeometry(),bright(),884)
 return (t,r,menu)=>{
    root.visible=r.world===13
    if(!root.visible)return
    const d=r.relay,v=convoyAt(r),a=convoyWall(r),s=r.s-68700
    fleet.position.set(v.x,v.y,-v.s)
    fleet.rotation.set(.07*sin(s*.006),-.13*cos(s*.00475),-.12*sin(.0033*s))
    shield.mesh.position.set(v.x,v.y,-v.s+18)
    shield.u.power.value=.086+(d?.flash||0)+.45*(d?.glow||0)
    crown(t,r,s)
    rods.position.set(0,14,-r.s);rods.rotation.z=-.34*cos(s*.003)
    track.position.set(0,14,-r.s);track.rotation.z=-.34*cos(s*.003)
    begin(drones,lights,claws,dust,rods,girder,lamps)
    for(let i=0;i<15;i++){
       const z=(r.s+42*i)%630-551
       for(const h of [-1,1]){
         const X=148*h
         add(girder,metal,X,-6,z,11,12,42)
         for(let k=0;k<3;k++){
            const Y=k*20-21,l=12+6*sin(i*81+k*13)
            add(girder,k===1?gold:silver,X,Y,z,l,7,39)
            add(lamps,k%2?ice:amber,X-h*(l*.5+.1),Y,z,1,.47,k%2?31:17)
            add(girder,hull,X-h*(l*.5+.14),Y-1.812,z,.63,1.77,33)
            for(let j=0;j<4;j++)add(lamps,j%3?ice:amber,X-h*(l*.5+.54),Y-1.804,z-12.51+8.47*j,.23,.46,1.29)
            add(girder,silver,X-h*(l*.5+.36),Y-2.84,z,.57,.69,35)
            add(girder,hull,X+3*h,Y+4,z,8,3.2,26)
            ray(rods,silver,X-5*h,Y+3,z,X+3*h,Y+19,z-22,1.27)
         }
         const H=58+15*cos(i*19)
         add(girder,hull,X,0,z,22,H,9)
         add(girder,silver,X-10.9*h,0,z,2,H-3,6.5)
         add(girder,metal,X-11.9*h,0,z,.73,H-6,4.7)
         add(lamps,i%3?amber:ice,X-12.33*h,0,z,.27,H-9,.89)
         add(girder,metal,X,.62*H,z,26,24,11,0,0,h*.26)
         add(girder,gold,X-h*12.18,.62*H,z,3.8,13,9,0,0,h*.225)
         for(let j=0;j<4;j++)add(lamps,j===3?ice:amber,X-h*(12.96+j*.91),H*.62-6.2+j*4.1,z,.7,1.5,j===3?4.12:6.74,0,0,h*.22)
         if(i%3===0){
            add(girder,metal,0,-104,z,306,12,17)
            add(lamps,amber,0,-97,z,225,.48,1)
            add(girder,silver,0,-99,z,237,.58,16)
            add(girder,gold,0,-103,z+8.9,240,1.34,.56)
            add(girder,hull,X,-64,z,18,101,18)
            for(let n=0;n<6;n++){
               add(girder,n%3===2?gold:metal,X,-34-12*n,z,20,10.83,19)
               add(lamps,n%3===2?amber:ice,X,-36-12*n,z+9.56,12.1,.84,.51)
            }
            ray(rods,metal,X*.96,-65,z,X*.727,-99,z,4.2)
            ray(rods,silver,X*.96,-73,z,X*.811,-99,z,2.44)
         }
       }
    }
    const pr=rng(784)
    for(let i=0;i<268;i++){
       const x=pr()*238-119,y=pr()*220-95,z=-r.s+(r.s+pr()*533)%533-492
       add(dust,i%6?[.78,.87,1.26]:amber,x,y,z,.094,.091,.36)
    }
    for(const q of d?.raiders||[]){
       const p=raiderPosition(r,q),X=p.x,Y=p.y,Z=-p.s,b=p.bank
       add(drones,q.hit?0xffffff:hull,X,Y,Z,2.34,1.78,5.4,.15,0,b)
       add(lights,red,X,Y,Z+2.67,2.41,.72,.83,.1,0,b)
       for(const h of [-1,1]){
          const dx=h*cos(b),dy=h*sin(b)
          add(drones,0xc12812,X+dx*2,Y+dy*2,Z,3.81,1.29,1.91,0,-h*.46,b)
          add(claws,0x83202c,X+dx*3,Y+dy*3,Z,1.14,7.1,1.15,-PI*.5)
          add(lights,red,X+dx*3,Y+dy*3,Z+3.54,.78,.74,2.21)
          add(lights,[2.8,.41,.15],X+dx*3,Y+dy*3,Z+5.8,.19,.2,4.11)
       }
    }
    wall.mesh.visible=!!(a&&d&&a.delta<337)
    if(wall.mesh.visible){
       wall.mesh.position.set(0,a.y,-a.s);wall.u.time.value=t;wall.u.sgn.value=a.high?1:-1
       wall.u.power.value=clamp((330-a.delta)/56)*clamp(a.delta/22)
    }
    end(drones,lights,claws,dust,rods,girder,lamps)
 }
}
