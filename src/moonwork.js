import * as T from 'three'
// A compact mesh builder for the chitin, rolled gold hems and antennae.
// Curved sections carry their local frame through the inflection points.
const {sin,cos,PI}=Math,tau=PI*2
export const gilt=0xe7a14c,lightGold=0xffdb83,umber=0x683921,jet=0x130f26,petrol=0x0d4755,ink=0x19234b,pearl=0xffecc1
export const vec=p=>new T.Vector3(...p)
export function forge(){
 const positions=[],normals=[],indices=[],shades=[],uv=[],color=new T.Color()
 function add(p,n,u,v,c){
   const i=positions.length/3
   positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);uv.push(u,v)
   Array.isArray(c)?color.setRGB(...c):color.setHex(c)
   shades.push(color.r,color.g,color.b)
   return i
 }
 function join(i,m){
   indices.push(i,i+1,i+m,i+1,i+m+1,i+m)
 }
 function sweep(fn,rad,c,n=24,m=6,flat=1,tilt=0){
   const pts=Array.from({length:n+1},(_,i)=>vec(fn(i/n)))
   let U=new T.Vector3(0,0,1)
   const first=positions.length/3
   for(let i=0;i<=n;i++){
      const p=pts[i],axis=pts[Math.min(n,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize()
      if(Math.abs(U.dot(axis))>.993)U.set(0,1,0)
      U.addScaledVector(axis,-U.dot(axis)).normalize()
      const V=new T.Vector3().crossVectors(axis,U).normalize()
      const r=typeof rad==='function'?rad(i/n):rad
      for(let j=0;j<=m;j++){
         const f=j*tau/m+tilt,h=cos(f),v=sin(f)
         const normal=U.clone().multiplyScalar(h/flat).addScaledVector(V,v).normalize()
         const point=p.clone().addScaledVector(U,r*h*flat).addScaledVector(V,v*r)
         add(point,normal,i/n,j/m,typeof c==='function'?c(i/n,j/m):c)
         if(i<n&&j<m)join(first+i*(m+1)+j,m+1)
      }
   }
 }
 function spline(pts,r,c,n,m,flat){
   const curve=new T.CatmullRomCurve3(pts.map(vec),false,'centripetal')
   sweep(t=>curve.getPoint(t).toArray(),r,c,n,m,flat)
 }
 function oval(pos,scale,c,roll=0,segments=20,stacks=12,pitch=0,yaw=0){
   const [X,Y,Z]=scale,a=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'))
   const base=vec(pos),start=positions.length/3
   for(let i=0;i<=stacks;i++)for(let j=0;j<=segments;j++){
     const angle=tau*j/segments,g=PI*(i/stacks-.5)
     const x=cos(g)*cos(angle),y=sin(g),z=cos(g)*sin(angle)
     const p=new T.Vector3(x*X,y*Y,z*Z).applyQuaternion(a).add(base)
     const k=new T.Vector3(x/X,y/Y,z/Z).normalize().applyQuaternion(a)
     add(p,k,j/segments,i/stacks,c)
     if(j<segments&&i<stacks){
        const q=start+i*(segments+1)+j,w=q+segments+1
        indices.push(q,w,q+1,q+1,w,w+1)
     }
   }
 }
 function ring(x,y,z,u,v,r,c,start=0,length=tau,segments=48,roll=0){
   sweep(t=>{
     const a=start+length*t,p=u*cos(a),q=v*sin(a)
     return [x+p*cos(roll)-q*sin(roll),y+q*cos(roll)+p*sin(roll),z]
   },r,c,segments,7)
 }
 function geometry(){
   const g=new T.BufferGeometry()
   for(const [k,a,s] of [['position',positions,3],['normal',normals,3],['uv',uv,2],['color',shades,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,s))
   g.setIndex(indices);g.computeBoundingSphere()
   return g
 }
 return {geometry,oval,sweep,ring,spline}
}
