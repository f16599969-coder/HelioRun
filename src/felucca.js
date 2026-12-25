import * as T from 'three'
import {batch,begin,end,ray,add,bright,solid,light,tau} from './stagekit.js'
// Loft a clinker-built hull around a raised prow and an arched keel.
// Port/starboard share vertex normals along the strakes.
const {cos,sin,PI,pow,abs}=Math
const gold=0xe7a544,bronze=0x9b522b,lapis=0x0c2a3a,copper=0x9b3b1d,turquoise=0x03807b
const silk=[1.41,.573,.121],sun=[3.21,1.69,.38],cool=[.062,2.4,1.93]
function section(k){
 const h=abs(k),belly=.68+.32*(1-k*k)
 return [9.11*k,.93+2.52*pow(h,3.33)+.38*k*k*k,2.14*pow(Math.max(.001,1-k*k),.66),belly]
}
function cedar(){
 const points=[],C=[],ids=[],V=new T.Color()
 const strips=[[0,-3.03,bronze],[.19,-2.79,gold],[.31,-2.59,lapis],[.51,-2.17,copper],[.79,-1.64,lapis],[.9,-1.29,gold],[.907,-1.192,bronze],[.99,-.899,turquoise],[1,-.74,lapis],[.996,-.35,lapis],[.987,-.254,gold],[1.041,-.119,bronze],[1.027,.05,gold],[.918,.058,gold],[.887,-.24,copper],[0,-.29,bronze]]
 for(const side of [-1,1]){
   for(let i=-36;i<=36;i++){
     const k=i/36,[x,y,b,w]=section(k)
     for(const [z,h,c] of strips){
        const offset=points.length/3,n=strips.length
        points.push(x,y+w*h,b*z*side)
        V.setHex(c).multiplyScalar((i%4===0?.87:1)*(.72+.23*cos(i*3.13+h)))
        C.push(V.r,V.g,V.b)
        if(i!==36&&h!==-.29){
          if(side>0)ids.push(offset,offset+n,offset+1,offset+1,offset+n,offset+n+1)
          else ids.push(offset,offset+1,offset+n,offset+1,offset+n+1,offset+n)
        }
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(C,3))
 g.setIndex(ids);g.computeVertexNormals()
 return g
}
export function felucca(root){
 const mat=solid(0xffffff,.445,.371);mat.vertexColors=true
 const hull=batch(root,cedar(),mat,9)
 const ribs=batch(root,new T.CylinderGeometry(.83,1,1,8),solid(0xffffff,.651,.306),965)
 const cords=batch(root,new T.CylinderGeometry(1,1,1,5),solid(0xffffff,.295,.465),413)
 const wheels=batch(root,new T.TorusGeometry(1,.084,8,40),solid(gold,.721,.261),58)
 const rim=batch(root,new T.TorusGeometry(1,.032,5,40),light(),60)
 const lamps=batch(root,new T.SphereGeometry(1,9,6),light(),380)
 const gems=batch(root,new T.OctahedronGeometry(),solid(0xffffff,.71,.238),300)
 const spray=batch(root,new T.SphereGeometry(1,7,5),bright(),324)
 const set=[hull,ribs,cords,wheels,rim,lamps,gems,spray]
 for(const m of [hull,ribs,wheels,gems])m.layers.enable(3)
 return {open:()=>begin(...set),close:()=>end(...set),
 draw(t,x,y,z,w,side,ghost,flags){
   const anchor=(a,b,c)=>[x+w*side*a,y+w*b,z+w*c]
   const bar=(mesh,color,from,to,r)=>ray(mesh,color,...anchor(...from),...anchor(...to),r*w)
   const part=(m,c,a,b,l,r,h=r,d=r,az=0,ay=0)=>add(m,c,...anchor(a,b,l),r*w,h*w,d*w,0,ay*side,az*side)
   add(hull,ghost?0xaf9faf:0xffffff,x,y,z,w,w,w,0,side>0?0:PI)
   const ion=ghost?sun:cool
   for(const k of [-1,1]){
      const [A,h]=section(k)
      const peak=[k*10.37,h+1.19,0]
      bar(ribs,gold,[k*5.8,-.671,0],peak,.188)
      part(gems,gold,k*10.37,h+1.31,0,.28,.96,.23,-k*.94)
      part(lamps,sun,k*10.61,h+1.474,0,.158)
      const stem=k*2.97,mast=11.412-.78*k
      bar(ribs,gold,[stem,.47,0],[stem+.29,mast,0],.147)
      bar(ribs,bronze,[stem-2.33,mast-.96,0],[stem+3.5,mast-.96,0],.104)
      for(const d of [-1,1]){
         bar(cords,lapis,[stem+.28,mast-.06,0],[k*7.2,1.92,d*1.14],.032)
         bar(cords,bronze,[stem+.24,mast-1.08,0],[k*1.84,1.19,d*1.92],.038)
      }
      part(lamps,ion,stem+.29,mast,0,.124,.442,.126)
      part(flags,ghost?[.17,.042,.097]:k>0?[.009,.174,.188]:[.017,.102,.151],stem-.21,mast*.523+.368,.54,5.47,mast-2.2,3.55,k*.074,k*.395)
      for(let j=0;j<2;j++){
         const r=1.54-.29*j
         part(wheels,undefined,k*4.49,-1.237,1.606+j*.056,r,r,r)
         part(rim,j===1?ion:silk,k*4.49,-1.237,1.73+j*.03,r*.907,r*.907,r*.907)
      }
      for(let j=0;j<9;j++){
         const a=j*tau/9+t*(.86+k*.45)
         part(gems,gold,k*4.49+.735*cos(a),-1.237+.735*sin(a),1.815,.651,.185,.173,a+.43)
      }
      part(lamps,ion,k*4.49,-1.237,1.926,.368,.368,.16)
      part(gems,turquoise,k*6.65,-.32,.751,2.19,.753,.706,k*.312)
      part(lamps,ion,k*6.65,-.46,.95,1.89,.112,.61,k*.312)
      for(let i=0;i<23;i++){
         const u=(t*.57+i/23)%1
         part(spray,i%3?silk:ion,-7.2-u*18,k*.47-u*.562+u*sin(i*7+t)*1.32,1.87*cos(i*2),.06+(1-u)*.83,.024*(1-u),.066)
      }
   }
   for(let i=-13;i<=13;i++){
      const k=i/15,[a,b,d,f]=section(k),[A,B,D]=section(k+1/15)
      bar(ribs,gold,[a,b-.08,d],[a,b+.43,d],.043)
      if(i!==13)bar(ribs,gold,[a,b+.41,d],[A,B+.41,D],.052)
      part(lamps,i%3?sun:ion,a,b-.568*f,d,.12,.19,.081)
      if(i%2===0)bar(ribs,bronze,[a,b-2.46*f,d*.42],[a,b-1.12*f,d*.976],.069)
   }
   for(let i=-2;i<=2;i++){
       const u=i*1.12,v=abs(i)*.31-2.61
       part(gems,gold,u,v,.4,.38,.9,.3)
       part(lamps,ion,u,v-.17,.623,.121,.431,.091)
   }
 }}
}
