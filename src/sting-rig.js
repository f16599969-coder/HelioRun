import {clamp,smooth} from './noise.js'
// Cut at the thorax, weld the UV seams of the quantized asset, then flood
// each appendage. The left claw tip crosses x=0 and the front legs share
// longitudinal positions with the pincers, so position masks alone tear.
export function bindScorpion(g){
 const p=g.attributes.position,n=p.count,parent=new Int32Array(n).fill(-1)
 const find=i=>{
    if(parent[i]<0)return -1
    while(parent[i]!==i)i=parent[i]=parent[parent[i]]
    return i
 }
 const link=(i,j)=>{const a=find(i),b=find(j);if(a!==b&&a>=0&&b>=0)parent[a]=b}
 const seam=new Map()
 for(let i=0;i<n;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(Math.abs(x)<=.77&&z<=1.13)continue
    parent[i]=i
    const key=(x*4096*32768+y*4096)*32768+z*4096
    const j=seam.get(key)
    if(j!=null)link(i,j);else seam.set(key,i)
 }
 const ix=g.index.array
 for(let i=0;i<ix.length;i+=3){
    link(ix[i],ix[i+1]);link(ix[i+1],ix[i+2]);link(ix[i+2],ix[i])
 }
 const parts=new Map()
 for(let i=0;i<n;i++)if(parent[i]>=0){
    const k=find(i)
    if(!parts.has(k))parts.set(k,{x:0,z:0,count:0,front:-Infinity})
    const v=parts.get(k)
    v.x+=p.getX(i);v.z+=p.getZ(i);v.front=Math.max(v.front,p.getZ(i));v.count++
 }
 for(const side of [-1,1]){
    const pieces=[...parts.values()].filter(v=>v.count>100&&Math.sign(v.x)===side)
    pieces.sort((a,b)=>a.z/a.count-b.z/b.count)
    pieces.forEach((v,j)=>{v.side=side;v.leg=v.front<2?j+1:0})
 }
 const weights=new Float32Array(3*n)
 for(let i=0;i<n;i++){
    const v=parts.get(find(i))
    if(!v?.side)continue
    const x=Math.abs(p.getX(i)),z=p.getZ(i)
    if(v.leg){
       weights[3*i]=smooth(clamp((x-.77)/.77))
       weights[3*i+1]=v.leg
    }else{
       weights[3*i+2]=v.side*smooth(clamp((z-1.13)/.64))
    }
 }
 g.setAttribute('hinges',new p.constructor(weights,3))
 return g
}
export const pincer=(b,side)=>[(side<0?-.858:1.02)+side*.35*b.lift,.384+b.lift,2.37]
export function spineTip(t,wind){
 const angle=.105*Math.cos(t*1.84)*(1-wind)+wind*.151
 const u=1.116-.45,v=-1.04+2.7
 return [-.218+.354*Math.sin(t*1.73)+.146*Math.sin(t*3.43),
    .45+u*Math.cos(angle)-v*Math.sin(angle)+.059*Math.sin(t*1.42),
    -2.7+u*Math.sin(angle)+v*Math.cos(angle)]
}
// A complete step belongs to one limb. Adjacent feet alternate support
// phases, the carapace never follows the knee, and broken claws shed outwards.
export const gaitShader=`
   float leg=hinges.x,slot=hinges.y;
   float phase=steps*6.84+3.14159*(slot+step(0.,d))+.139*slot;
   float forward=sin(phase);
   float rise=max(0.,cos(phase));
   float angle=d*leg*.135*forward;
   p.xz=rot(angle)*(p.xz-vec2(.76*d,(slot-2.55)*.426))+vec2(.76*d,(slot-2.55)*.426);
   n.xz=rot(angle)*n.xz;
   p.y+=leg*(.039+.222*rise*rise);
   p.x+=leg*d*(.043+.041*rise);
   float grasp=abs(hinges.z);
   float side=sign(hinges.z);
   float broken=clamp((side<0.?claws.x:claws.y)*1.75,0.,1.);
   p.x+=grasp*side*(stroke*.35+broken*.226);
   p.y+=grasp*(stroke+.106*broken);
   float claw=grasp*smoothstep(2.38,2.94,p.z);
   p.x+=side*claw*(.048+.089*sin(t*2.26))*(1.-wind);
   removed=grasp*broken;
   float curl=(1.-smoothstep(.56,.74,x))*smoothstep(.55,1.05,p.y)*(1.-smoothstep(-1.,-.73,p.z));
   float flick=curl*(.105*cos(1.84*t)*(1.-wind)+wind*.151);
   p.yz=rot(flick)*(p.yz-vec2(.45,-2.7))+vec2(.45,-2.7);
   n.yz=rot(flick)*n.yz;
   p.x+=curl*(.354*sin(t*1.73)+.146*sin(t*3.43));
   p.y+=curl*.059*sin(t*1.42);
`
