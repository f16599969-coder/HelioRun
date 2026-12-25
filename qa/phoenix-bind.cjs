// Derive the flying rig from the compact, UV-preserving Grab3D mesh.
// Bind in an anatomical coordinate system centered on the breastbone.
// Weld seams only in the weighting graph. The render UVs stay untouched.
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict')
const {cos,sin,min,max,abs,hypot,round,floor,PI,sqrt}=Math
const clamp=a=>max(0,min(1,a)),step=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const C=cos(.29),S=sin(.29)
function classify(x,y,z){
 const w=new Float32Array(25)
 const a=abs(x),right=+(x>0)
 const wing=step(.305,.777,a-.55*max(0,z-.078))*step(-.749,-.672,y)*step(-.778,-.346,y+.37*step(.681,.913,a))*step(.735,.157,z)*max(step(.713,.973,a),step(.714,.38,y-1.67*max(0,a-.46)))
 const neck=(1-wing)*step(.191,.838,y-.223*max(0,z+.22))
 const leg=(1-wing-neck)*step(-.533,-.991,y)*step(-.684,-.237,z+.188*x)*step(.054,.336,a+.132*max(0,-y-.5))
 const tail=(1-wing-neck-leg)*step(-.27,-.99,y+z*.827)*step(.11,-.53,z+.29*x)
 w[0]=1-wing-leg-tail-neck
 // Shoulder, elbow, carpus, digits and the ends of the primary feathers.
 const j=right?10:5,q=(a-.391)*.737+y*.546-z*.257
 const elbow=step(.223,1.101,q),wrist=step(.814,1.932,q)
 const hand=step(1.55,2.464,q),tip=step(2.221,2.697,q)
 w[j]=wing*(1-elbow);w[j+1]=wing*(elbow-wrist);w[j+2]=wing*(wrist-hand)
 w[j+3]=wing*(hand-tip);w[j+4]=wing*tip
 // Give the crest a little play while keeping the eyes and beak rigid.
 const n=step(.521,1.013,y+.1*z),h=step(.843,1.216,y+.25*z)
 const crown=step(1.451,2.121,y-.604*z-.56*x)*step(1.,1.46,y-.678*z)
 const jaw=step(.182,.397,x*.603+z*.795)*step(1.267,1.179,y+.09*z-.045*x)*step(.99,1.13,y)
 w[1]=neck*(1-n);w[2]=neck*(n-h)
 w[3]=neck*h*(1-crown)*(1-jaw);w[4]=neck*h*crown
 w[24]=neck*h*(1-crown)*jaw
 const heel=step(-1.082,-1.637,y),foot=step(-1.91,-2.239,y)
 w[15+right*2]=leg*(1-heel);w[16+right*2]=leg*(heel-foot);w[22+right]=leg*foot
 const mid=step(.742,1.97,-y*.47-z*.721)
 const end=step(1.66,2.573,-y*.47-z*.721)
 w[19]=tail*(1-mid);w[20]=tail*(mid-end);w[21]=tail*end
 return w
}
// Cosine weighted occlusion from orthographic depth maps. No lighting is
// baked into the albedo. Apply to ambient illumination, not to the hot tips.
function visibility(P,N,K,count){
 const n=P.length/3,R=704
 const pixel=new Float32Array(n*3),D=new Float32Array(R*R)
 const present=new Float32Array(n),total=new Float32Array(n)
 for(let dir=0;dir<count;dir++){
   D.fill(-8)
   const v=2*(dir+.5)/count-1,a=2.39996322973*dir,u=sqrt(1-v*v)
   const dx=u*sin(a),dy=v,dz=u*cos(a),xx=cos(a),xz=-sin(a)
   for(let k=0;k<P.length;k+=3){
      const x=P[k],y=P[k+1],z=P[k+2]
      pixel[k]=(x*xx+z*xz)*97+352
      pixel[k+1]=(-x*v*sin(a)+u*y-z*v*cos(a))*97+352
      pixel[k+2]=x*dx+y*dy+z*dz
   }
   for(let k=0;k<K.length;k+=3){
     const i=3*K[k],j=3*K[k+1],l=3*K[k+2]
     const x0=pixel[i],y0=pixel[i+1],z0=pixel[i+2],ax=pixel[j]-x0,ay=pixel[j+1]-y0,bx=pixel[l]-x0,by=pixel[l+1]-y0
     const det=ax*by-ay*bx
     if(abs(det)<.00005)continue
     const lo=Math.ceil(x0+min(0,ax,bx)),hi=floor(x0+max(0,ax,bx))
     const first=Math.ceil(y0+min(0,ay,by)),last=floor(y0+max(0,ay,by))
     const az=pixel[j+2]-z0,bz=pixel[l+2]-z0
     for(let y=first;y<=last;y++)for(let x=lo;x<=hi;x++){
       const u=((x-x0)*by-(y-y0)*bx)/det,v=((y-y0)*ax-(x-x0)*ay)/det
       if(u<0||v<0||u+v>1)continue
       const z=z0+u*az+v*bz,at=y*R+x
       if(z>D[at])D[at]=z
     }
   }
   for(let k=0;k<n;k++){
     const i=k*3,t=N[i]*dx+N[i+1]*dy+N[i+2]*dz
     if(t<=0)continue
     const d=D[round(pixel[i])+round(pixel[i+1])*R]-pixel[i+2]
     present[k]+=t*(d<.011+.01/(.1+t)?1:.11*smoothDistance(d))
     total[k]+=t
   }
 }
 function smoothDistance(d){return step(.1,2.3,d)}
 return Array.from(present,(a,i)=>a/max(total[i],.0001))
}
;(async()=>{
 const {sculpture}=await import('../src/bestiary.js')
 const g=sculpture(fs.readFileSync('assets/firebird.bin').toString('base64'))
 const {position:p,normal:n}=g.attributes
 const ids=new Map(),remap=[],W=[],edges=[],N=new Float32Array(p.count*3),P=new Float32Array(p.count*3),K=g.index.array
 for(let i=0;i<p.count;i++){
    const a=p.getX(i)+.416,b=p.getY(i)-2.45,c=p.getZ(i)-.91
    const x=C*a+S*c,y=b,z=-S*a+C*c
    const key=[p.getX(i),p.getY(i),p.getZ(i)].join(',')
    if(!ids.has(key)){
       ids.set(key,W.length);W.push(classify(x,y,z));edges.push(new Set())
    }
    remap.push(ids.get(key))
    P.set([x,y,z],3*i)
    N.set([C*n.getX(i)+S*n.getZ(i),n.getY(i),-S*n.getX(i)+C*n.getZ(i)],3*i)
 }
 for(let i=0;i<K.length;i+=3)for(let k=0;k<3;k++){
   const u=remap[K[i+k]],v=remap[K[i+(k+1)%3]]
   if(u!==v){edges[u].add(v);edges[v].add(u)}
 }
 const graph=edges.map(c=>[...c])
 const coordinates=Array(W.length)
 for(let i=0;i<p.count;i++)coordinates[remap[i]]=P.subarray(3*i,3*i+3)
 function islands(eligible){
   const seen=new Set(),out=[]
   for(let i=0;i<W.length;i++){
      if(seen.has(i)||!eligible(...coordinates[i]))continue
      let cc=[i];seen.add(i)
      for(const k of cc)for(const j of graph[k])if(!seen.has(j)&&eligible(...coordinates[j])){
        cc.push(j);seen.add(j)
      }
      out.push(cc)
   }
   return out.sort((a,b)=>b.length-a.length)
 }
 if(process.env.SEG){
    for(const test of [(x,y,z)=>y<-1.48,(x,y,z)=>y<-1.87,(x,y,z)=>Math.abs(x)>.77,(x,y,z)=>y>.807]){
      console.log(islands(test).slice(0,8).map(f=>[f.length,...[0,1,2].map(a=>{
       const s=f.map(i=>coordinates[i][a]);return min(...s).toFixed(2)+'..'+max(...s).toFixed(2)})]))
    }
    return
 }
 // The rear talons and the train overlap in projection. Use connectivity
 // below the hock so every claw inherits only its own leg's motion.
 for(const cc of islands((x,y,z)=>y< -1.48)){
    if(cc.length<200||!cc.some(i=>coordinates[i][2]>-.23))continue
    for(const i of cc){
       const [x,y]=coordinates[i],side=+(x>0),toe=step(-1.91,-2.239,y)
       W[i].fill(0);W[i][16+side*2]=1-toe;W[i][22+side]=toe
    }
 }
 // Neighbours across the folds of a feather are close in space but far on
 // the mesh. Smooth along the mesh to avoid dragging the thighs with the tail.
 const temp=W.map(()=>new Float32Array(25))
 for(let pass=0;pass<18;pass++){
   const src=pass%2?temp:W,dst=pass%2?W:temp
   for(let i=0;i<W.length;i++){
      const ring=graph[i],f=ring.length?.638:0
      const out=dst[i]
      for(let k=0;k<25;k++)out[k]=src[i][k]*(1-f)
      if(f)for(const j of ring){
         const a=src[j]
         for(let k=0;k<25;k++)out[k]+=f*a[k]/ring.length
      }
   }
 }
 const count=p.count,raw=Buffer.alloc(9*count),debug=Buffer.alloc(3*count)
 const baked=visibility(P,N,K,process.argv.includes('--quick')?12:112)
 const sums=W.map(()=>[0,0])
 for(let i=0;i<count;i++){const pair=sums[remap[i]];pair[0]+=baked[i];pair[1]++}
 const ao=sums.map(([a,n])=>a/n),v=ao.map((a,i)=>.67*a+.33*(graph[i].reduce((x,j)=>x+ao[j],0)/max(1,graph[i].length)))
 const colors=[0xd6a13d,0x78b41a,0x6fdd9a,0x639ad3,0x1841ac,0x8a2bd7,0xb956e8,0x51babd,0x22e3d6,0xe4fcff,0x8a2bd7,0xb956e8,0x51babd,0x22e3d6,0xe4fcff,0xfe335d,0xd37ca3,0xfe335d,0xd37ca3,0x984b16,0xc05d13,0xff6a18,0x4f2922,0x4f2922,0xfff81f]
 const list=Array(25).fill(0)
 for(let i=0;i<count;i++){
   const j=remap[i],bones=Array.from(W[j],(a,k)=>[a,k]).sort(([a],[b])=>b-a).slice(0,4)
   const total=bones.reduce((sum,[u])=>sum+u,0)
   let residual=255
   for(let slot=3;slot>=0;slot--){
      const [weight,k]=bones[slot],val=slot?round(255*weight/total):residual
      raw[i+count*slot]=val?k:0
      raw[i+count*(slot+4)]=val;residual-=val
      for(let a=0;a<3;a++)debug[i*3+a]+=floor(val/255*(colors[k]>>((2-a)*8)&255))
      list[k]+=val/255
   }
   assert.equal(residual,0)
   raw[8*count+i]=round(255*clamp(v[j]))
 }
 const pack=zlib.deflateSync(raw,{level:9})
 console.log({vertices:count,welded:W.length,bones:list.map(round),bytes:pack.length})
 if(process.argv.includes('--check'))assert.ok(pack.equals(fs.readFileSync('assets/solar-wings.bin')))
 else fs.writeFileSync('assets/solar-wings.bin',pack)
 fs.writeFileSync('qa/pho-weights.dat',debug)
})().catch(e=>{console.error(e);process.exitCode=1})
