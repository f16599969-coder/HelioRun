import * as T from 'three'
import {rng,clamp} from './noise.js'
// Light emitted by engine wash, condensed air, sparks, dust and spray.
export function effects(scene,craft){
 const random=rng(44321)
 function streaks(count){
   const g=new T.BufferGeometry(),p=new Float32Array(count*6),c=new Float32Array(count*6)
   g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage))
   g.setAttribute('color',new T.BufferAttribute(c,3).setUsage(T.DynamicDrawUsage))
   const m=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,transparent:true,fog:false,depthWrite:false}))
   m.frustumCulled=false;m.renderOrder=6;scene.add(m)
   let j=0
   function stroke(x,y,z,dx,dy,dz,r,b,g,fade=0){
     p[j]=x;p[j+1]=y;p[j+2]=z;p[j+3]=x+dx;p[j+4]=y+dy;p[j+5]=z+dz
     c[j]=r;c[j+1]=b;c[j+2]=g;c[j+3]=r*fade;c[j+4]=b*fade;c[j+5]=g*fade
     j+=6
   }
   function done(){
     g.setDrawRange(0,j/3)
     g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;j=0
   }
   return {stroke,done}
 }
 const {stroke,done}=streaks(3000)
 const motes=Array.from({length:820},()=>[random()*78-39,random()**1.3*38,random()*120,random(),random()])

 const burstParticles=[]
 function burst(hit){
   burstParticles.length=0
   for(let i=0;i<165;i++){
     const a=random()*6.283,d=hit?random()*1.6:2.1+random()*2.84
     burstParticles.push({x:Math.cos(a)*d,y:Math.sin(a)*d,z:random()*5-6,
        vx:Math.cos(a)*random()*8,vy:Math.sin(a)*random()*7,vz:random()*19+8,ttl:.27+random()*.42,age:0,hit})
   }
 }
 // Linear HDR pairs for the core and the cooler end of each wake.
 const exhaust=[
   [[.12,1,1.6],[.88,2.2,2.8]],[[.12,1,1.6],[.88,2.2,2.8]],[[2.85,.23,.045],[3.2,.42,.06]],
   [[.12,1.9,1.14],[.88,2.2,1.27]],[[.073,.89,2.996],[.371,2.42,4.08]],
   [[2.911,.637,.068],[3.312,1.373,.146]],[[3.401,1.113,.089],[4.372,2.598,.482]],[[1.17,.19,3.1],[2.7,1.13,3.7]],[[.03,1.86,1.51],[.53,3.4,2.98]],[[.081,.78,3.05],[.81,2.57,3.27]],[[2.78,.943,.104],[3.85,2.01,.484]]
 ]
 const traces=[[],[]],tip=new T.Vector3()
 const N=34
 const ribbonGeometry=new T.BufferGeometry()
 const pp=new Float32Array(N*2*2*3),cc=new Float32Array(pp.length),idx=[]
 for(let side of [0,1])for(let j=0;j<N-1;j++){
   const at=side*N*2+2*j;idx.push(at,at+1,at+2,at+2,at+3,at+1)
 }
 ribbonGeometry.setAttribute('position',new T.BufferAttribute(pp,3).setUsage(T.DynamicDrawUsage))
 ribbonGeometry.setAttribute('color',new T.BufferAttribute(cc,3).setUsage(T.DynamicDrawUsage))
 ribbonGeometry.setIndex(idx)
 const ribbon=new T.Mesh(ribbonGeometry,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true,fog:false}))
 ribbon.material.forceSinglePass=true;ribbon.frustumCulled=false;ribbon.renderOrder=6;scene.add(ribbon)
 function update(t,dt,r,menu){
   const {x,y,s,boost}=r
   const speed=menu?0:clamp(r.velocity/48),folding=craft.userData.ship===10
   for(const [xx,yy,zz,size,red] of motes){
     const d=120-((zz+s+t*(1+size))%120)-15
     const l=size**4+.06,k=l*clamp((104-d)*.029)*clamp((d+7)*.26)
     const lane=Math.abs(xx-x)
     if(d<14&&lane<3&&Math.abs(y-yy)<1.9)continue
     let z=-s-d
     let tail=(.06+speed*(folding?.34:.45+boost*1.46+r.max*2.6))*l
     let a=k*(.71+boost*.48)*(r.autoMax?.52:1)*(folding?.62:1)
     stroke(xx+Math.sin(t*.35+yy),yy,z,-.027,.024,tail,a*(red>.25?1.8:.61),a*.99,a*(red>.25?.42:1.63),.04)
   }
   // A gravitational drive never leaves a wake of exhaust at its two poles.
   ribbon.visible=!folding
   for(let side=0;side<2;side++){
     const trace=traces[side]
     if(folding){trace.length=0;continue}
     if(menu||!r.seconds||trace.length&&Math.abs(trace[0].p.z-craft.position.z)>18)trace.length=0
     const type=craft.userData.ship||0,astra=type===1
     const [outer,inner]=exhaust[type]
     if(type)craft.userData.tips[side].getWorldPosition(tip)
     else tip.set(side?2.355:-2.355,.21,1.65).applyQuaternion(craft.quaternion).add(craft.position)
     if(type&&speed>0&&r.max>.07){
       // Twin streams of ionized flecks shed from the actual moving tips.
       const direction=side?1:-1
       for(let i=0;i<(type===9?80:type===6?97:62);i++){
          const a=i*2.39996+t*.42
          const f=(i*.618034+t*(1.82+.5*Math.cos(i*69.11)))%1
          const spread=(.24+.16*Math.cos(i*3))*f
          const u=tip.x+direction*(f*.55+spread*Math.cos(a))
          const v=tip.y+spread*Math.sin(a)-.65*f*f
          const amp=(1-f)**1.9*speed*r.max*(.36+.31*Math.sin(i*1.07))
          const tint=astra&&i%2&&!r.nova?[2.9,.26,3.4]:i%2?inner:outer
          stroke(u,v,tip.z+f*6.8,direction*(.037+.065*f),.014*Math.sin(a)-.09*f,.08+.37*f,amp*tint[0],amp*tint[1],amp*tint[2])
       }
     }
     if(!trace.length||t-trace[0].t>1/110)trace.unshift({p:tip.clone(),t})
     if(trace.length>N)trace.pop()
     for(let j=0;j<N;j++){
       const sample=trace[Math.min(trace.length-1,j)],p=j?sample.p:tip
       const h=clamp((t-sample.t)*3.8)
       const fade=(1-h)**2*speed
       const w=(.032+.027*boost+(type===6||type===9?r.max*.014:0))*(1+h)
       const i=(side*N+j)*6
       pp[i]=p.x-w;pp[i+1]=p.y;pp[i+2]=p.z
       pp[i+3]=p.x+w;pp[i+4]=p.y;pp[i+5]=p.z
       const k=fade*(.31+boost*.74)
       const wave=astra&&!r.nova?Math.min(1,h*3):0
       for(let j2 of [i,i+3]){cc[j2]=(outer[0]+wave*1.53)*k;cc[j2+1]=(outer[1]-wave*.92)*k;cc[j2+2]=k*outer[2]}
       if(j>0&&j<trace.length){
         const b=trace[j-1].p
         stroke(p.x,p.y,p.z,b.x-p.x,b.y-p.y,b.z-p.z,fade*(inner[0]+wave*1.8),fade*(inner[1]-wave*2.07),fade*inner[2],1)
       }
     }
   }
   ribbonGeometry.attributes.position.needsUpdate=ribbonGeometry.attributes.color.needsUpdate=true

   if(!r.seconds)burstParticles.length=0
   for(const a of burstParticles)if(a.age<a.ttl){
     a.age+=dt
     a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt
     let k=clamp(1-a.age/a.ttl)
     stroke(x+a.x,y+a.y,-s+a.z,.07*a.vx,.07*a.vy,.089*a.vz,(a.hit?5:.44)*k,(a.hit?.52:3)*k,(a.hit?.07:3.6)*k)
   }
   done()
 }
 return {update,burst}
}
