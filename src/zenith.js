import {riftField} from './rift.js'
import * as T from 'three'
import {clamp, smooth} from './noise.js'

// Broken instruments orbit the outside of the causeway. Each cell uses a
// world-space index so its spin and damage pattern survive a change in speed.
export function zenith(scene){
 const g=new T.Group();scene.add(g)
 const {sin,cos,abs,floor,PI}=Math,TAU=PI*2
 const o=new T.Object3D()
 const brass=new T.MeshStandardMaterial({metalness:.69,roughness:.34})
 const stone=new T.MeshStandardMaterial({metalness:.41,roughness:.41})
 const light=new T.MeshBasicMaterial()
 function batch(geo,mat,n){
   const mesh=new T.InstancedMesh(geo,mat,n)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false;g.add(mesh);return mesh
 }
 const arc=batch(new T.TorusGeometry(1,.034,7,48,4.77),brass,48)
 const thread=batch(new T.TorusGeometry(1,.0064,4,56,5.08),light,48)
 const blocks=batch(new T.BoxGeometry(),brass,310)
 // Chamfered obelisk with a polished metal belt. Separate edges catch light as it tumbles.
 const positions=[],tints=[]
 const strata=[[-1,.01],[-.24,.85],[-.115,1],[-.055,.98],[-.03,.86],[.022,.86],[.053,.98],[.1,1],[.32,.68],[1,.01]]
 const face=(i,j,tint)=>{
   const [height,radius]=strata[i]
   positions.push(radius*cos(j*TAU/6),height,radius*sin(j*TAU/6))
   tints.push(1,tint,tint*.88)
 }
 for(let j=0;j<6;j++)for(let i=0;i<strata.length-1;i++){
   const c=i===2||i===6?.59:1
   face(i,j,c);face(i+1,j,c);face(i+1,j+1,c)
   face(i,j,c);face(i+1,j+1,c);face(i,j+1,c)
 }
 const obelisk=new T.BufferGeometry()
 obelisk.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 obelisk.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 obelisk.computeVertexNormals()
 stone.vertexColors=true
 const shards=batch(obelisk,stone,600)
 const gleams=batch(new T.OctahedronGeometry(1),light,640)
 const stars=batch(new T.CylinderGeometry(.01,1,1,4),light,36)
 const sets=[arc,thread,blocks,shards,gleams,stars]
 const navy=new T.Color(0x433369),bronze=new T.Color(0xc68c49),rim=new T.Color(0xf7c578)
 const amber=new T.Color(2.5,.93,.17),violet=new T.Color(.52,.21,1.71),ice=new T.Color(.27,1.05,1.66)
 const temp=new T.Color()
 function put(m,x,y,z,w,h,d,a,b,c,color){
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(a,b,c,'YXZ')
   o.updateMatrix()
   m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,color)
 }
 function hash(n){const x=sin(n*653.4+17.2)*2153.21;return x-floor(x)}
 return (t,r)=>{
   g.visible=r.world===5&&riftField(r)<.63
   if(!g.visible)return
   for(const mesh of sets)mesh.count=0
   const here=r.s-24000
   const origin=floor(here/151)
   for(let k=origin-1;k<=origin+5;k++){
     const sign=k%2?1:-1
     const q=hash(k+3),u=hash(k+29),a=hash(k+211)
     const dist=151*k+55+q*43-here
     if(dist< -62||dist>=661)continue
     const appear=smooth(clamp((661-dist)/234))*smooth(clamp((dist+62)/60))
     const R=(17+13*a)*appear
     if(R<.02)continue
     const x=((r.duel?121:101)+u*63)*sign, y=19+q*39+2.5*sin(.32*t+k)
     const z=-r.s-dist
     const yaw=-sign*(.68+.44*a),jump=t*.17+u*TAU
     const hue=q<.4?ice:q<.68?violet:amber
     const spin=.19*t*sign+a*TAU
     put(arc,x,y,z,R,R,R,.03,yaw,spin,bronze)
     put(thread,x,y,z,R*.95,R*.95,R*.95,.03,yaw,spin+.18,amber)
     put(arc,x,y,z,.83*R,.83*R,.67*R,.33*cos(jump),yaw+.6*sin(jump),-.73*spin,rim)
     put(thread,x,y,z,.769*R,.769*R,.769*R,.33*cos(jump),yaw+.6*sin(jump),-.73*spin+.06,hue)
     put(thread,x,y,z,R*1.13,R*1.13,R*1.13,1.12+.32*sin(jump),yaw,-spin*2,hue)
     const a0=cos(yaw),b0=sin(yaw)
     for(let n=0;n<26;n++){
       const f=spin+n*.189
       if(hash(n*14+k)<.125)continue
       const h=n%5?.09:.23
       const px=x+R*cos(f)*a0,py=y+R*sin(f),pz=z-R*cos(f)*b0
       put(blocks,px,py,pz,R*h,R*.062,R*.134,0,yaw,f,n%5?bronze:rim)
       if(n%5===0)put(gleams,px+.08*R*b0,py,pz+.08*R*a0,R*.154,R*.022,R*.015,0,yaw,f,amber)
     }
     const twist=.39*t+a*4
     put(shards,x,y,z,R*.204,R*.66,R*.198,.12,twist,.14,navy)
     put(gleams,x,y,z,R*.092,R*.808,R*.092,.12,twist,.14,hue)
     put(gleams,x,y,z,R*.23,R*.092,R*.23,.12,twist,.14,amber)
     for(let j=0;j<31;j++){
       const n=153*k+j,b=hash(n-81),v=hash(n+99)
       const size=(.05+b*b*v*.25)*R
       const f=jump*.12+j*1.62
       const px=x+sign*R*(hash(n+55)*2.3-.76)
       const py=5+(1-v)*80+sin(f)*4,pz=z+R*(hash(n)*3.6-1.8)
       put(shards,px,py,pz,size*.6,size*1.56,size*.79,f,n,t*.11+b*5,j%6?navy:bronze)
       if(j%3===0)put(gleams,px,py,pz,size*.13,size*1.9,size*.18,f,n,t*.11+b*5,hue)
     }
   }
   // Lower fragments skim past the camera with much higher parallax.
   const cell=floor(here/29)
   for(let i=cell-1;i<=cell+13;i++){
     const sign=i%2?1:-1
     const dz=i*29+10-here
     const opacity=smooth(clamp((404-dz)/146))*smooth(clamp((dz+24)/23))
     if(!opacity)continue
     const phase=t*.33+i
     // Keep the near debris outside both sight lines throughout a wide bank.
     const clear=r.duel?47*smooth(clamp((220-dz)/108)):0
     const x=sign*(57+clear+hash(i)*26),y=3+hash(i+3)*24
     for(let k=0;k<5;k++){
       const n=i*106+k
       const size=(1.33+hash(n+68)*3.6)*opacity
       const a=x+sign*hash(n+24)*12,b=y+4.33*sin(k+phase)+k*1.7,c=-r.s-dz+hash(n+38)*24
       const tilt=.58*cos(i+phase*.3)
       put(shards,a,b,c,size*.44,size*1.48,size*.52,.24,phase+k,tilt,navy)
       put(gleams,a,b,c,size*.697,size*.057,size*.809,.24,phase+k,tilt,k===1?violet:amber)
     }
   }
   // Falling star trails sit far above the target plane.
   for(let i=0;i<22;i++){
     const phase=(t*(.18+.14*hash(i+64))+hash(i+329))%1
     const fade=Math.sin(PI*phase)**2
     const x=(i%2?1:-1)*(112+161*hash(i+225))+phase*89
     const y=178+78*hash(i+49)-113*phase,z=-r.s-250-hash(i)*169
     const w=.126*fade,h=35*fade
     if(w<.001)continue
     temp.copy(i%3?amber:ice).multiplyScalar(fade)
     put(stars,x,y,z,w,h,w,0,0,.667,temp)
     put(gleams,x+.309*h,y-.393*h,z,w*1.66,w*6,w*1.66,0,0,.667,temp)
   }
   for(const m of sets){
     m.visible=!!m.count
     if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
   }
 }
}
