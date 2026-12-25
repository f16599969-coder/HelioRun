// Reproducible offline pass. Read the original bind and AO data, then
// constrain how far adjacent vertices progress along the skeleton.
// Keeping the correction out of the game avoids a long task on mobile.
const fs=require('node:fs'),zlib=require('node:zlib')
const check=require('node:assert/strict')
;(async()=>{
 const {sculpture}=await import('../src/bestiary.js')
 const mesh=sculpture(fs.readFileSync('assets/long.bin').toString('base64'))
 const original=zlib.inflateSync(fs.readFileSync('assets/ligature.bin'))
 const n=mesh.attributes.position.count
 check.equal(original.length,3*n)
 const bind=new Uint16Array(n)
 for(let i=0;i<n;i++)bind[i]=(original[i]<<8)|original[i+n]
 relaxWeights(mesh.index.array,mesh.attributes.position.array,bind)
 const data=Buffer.from(original)
 let touched=0
 for(let i=0;i<n;i++){
    if((original[i]<<8|original[i+n])!==bind[i])touched++
    data[i]=bind[i]>>8;data[i+n]=bind[i]&255
 }
 check.equal(data.compare(original,n*2,n*3,n*2,n*3),0,'AO changed')
 const result=zlib.deflateSync(data,{level:9})
 fs.writeFileSync('assets/long-flex.bin',result)
 const geometry=fs.readFileSync('assets/long.bin').toString('base64')
 const binding=result.toString('base64')
 const payload=JSON.stringify({world:8,version:1,geometry,binding})
 console.log(touched,'weights adjusted,',result.length,'bytes in long-flex.bin,',Buffer.byteLength(payload),'bytes in long.json')
})().catch(e=>{console.error(e);process.exitCode=1})
// Shared position keys keep the same bone on either side of a UV seam.
// Limit the gradient on short mesh edges, where the artist's tail hairs
// turn through a very tight loop. The rest of the rig stays unchanged.
function relaxWeights(index,p,d){
 const ids=new Uint32Array(d.length),canonical=new Map()
 const values=new Float32Array(d.length)
 for(let i=0;i<d.length;i++){
   // Vertices are stored in signed 16-bit streams with 1/4096 units.
   const key=(p[3*i]*65536+p[3*i+1])*268435456+p[3*i+2]*4096
   if(!canonical.has(key))canonical.set(key,i)
   ids[i]=canonical.get(key)
   values[i]=d[i]
 }
 const bounds=new Float32Array(index.length)
 for(let j=0;j<index.length;j++){
   const a=index[j],b=index[j%3===2?j-2:j+1]
   const x=p[3*a]-p[3*b],y=p[3*a+1]-p[3*b+1],z=p[3*a+2]-p[3*b+2]
   const k=(d[a]+d[b])/131070
   bounds[j]=Math.sqrt(x*x+y*y+z*z)*65535*(k>.81&&k<.914?.057:.0995)
 }
 for(let n=0;n<162;n++)for(let j=0;j<index.length;j++){
   const a=ids[index[j]],b=ids[index[j%3===2?j-2:j+1]]
   const gap=values[b]-values[a],limit=bounds[j]
   if(Math.abs(gap)<=limit)continue
   const change=.51*(gap-Math.sign(gap)*limit)
   values[a]+=change;values[b]-=change
 }
 for(let i=0;i<d.length;i++)d[i]=Math.round(values[ids[i]])
}
