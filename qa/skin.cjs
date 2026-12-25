// Convert CC0 glTF sources into indexed meshes. Preserve UV seams and original JPEGs.
// Run npm install --prefix qa/mesh-tools meshoptimizer, then node qa/skin.cjs.
const fs=require('node:fs'),zlib=require('node:zlib'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
process.chdir(resolve(__dirname,'..'))
const source=(name)=>{
 const file=fs.readFileSync('qa/library/'+name+'.glb'),n=file.readUInt32LE(12)
 const doc=JSON.parse(file.toString('utf8',20,20+n)),bin=28+n
 assert.equal(doc.nodes[0].extras.license,'CC0-1.0')
 const mesh=doc.meshes[0].primitives[0],mat=doc.materials[mesh.material]
 const views=doc.bufferViews
 function read(j,C,k){
  const a=doc.accessors[j],v=views[a.bufferView]
  const base=bin+(v.byteOffset||0)+(a.byteOffset||0)
  if(!v.byteStride)return new C(file.buffer,file.byteOffset+base,a.count*k).slice()
  const packed=new C(file.buffer,file.byteOffset+base,((a.count-1)*v.byteStride)/4+k)
  const values=new C(a.count*k)
  for(let i=0;i<a.count;i++)for(let x=0;x<k;x++)values[i*k+x]=packed[i*v.byteStride/4+x]
  return values
 }
 function image(tex){
  const im=doc.images[doc.textures[tex.index].source],v=views[im.bufferView]
  assert.equal(im.mimeType,'image/jpeg')
  return file.subarray(bin+v.byteOffset,bin+v.byteOffset+v.byteLength)
 }
 const pos=read(mesh.attributes.POSITION,Float32Array,3),norm=read(mesh.attributes.NORMAL,Float32Array,3)
 const uv=read(mesh.attributes.TEXCOORD_0,Float32Array,2),idx=read(mesh.indices,Uint32Array,1)
 return {pos,norm,uv,idx,albedo:image(mat.pbrMetallicRoughness.baseColorTexture),bump:image(mat.normalTexture),orm:image(mat.pbrMetallicRoughness.metallicRoughnessTexture)}
}
exports.source=source
exports.convert=convert
async function convert(name,out,count,S,E,scale=1){
 const {pos,norm,uv,idx,albedo,bump,orm}=source(name)
 if(scale!==1)for(let j=0;j<pos.length;j++){pos[j]*=scale;assert(Math.abs(pos[j])<7.999)}
 const attrs=new Float32Array(pos.length/3*5)
 for(let j=0;j<pos.length/3;j++){
  attrs.set(norm.subarray(j*3,j*3+3),j*5)
  attrs.set(uv.subarray(j*2,j*2+2),j*5+3)
 }
 const [simp,error]=S.simplifyWithAttributes(idx,pos,3,attrs,5,[.005,.005,.005,.08,.08],null,count*3,.009,['Permissive','RegularizeLight'])
 const [remap,n]=E.reorderMesh(simp,true,true)
 const v=Buffer.alloc(8+13*n),blocks=[...Array(13)].map((_,k)=>v.subarray(8+k*n,8+(k+1)*n))
 v.writeUInt32LE(n,0);v.writeUInt32LE(simp.length,4)
 const set=(k,i,p)=>{blocks[k][i]=p&255;blocks[k+1][i]=p>>8}
 const clip=(f,a,b)=>Math.max(a,Math.min(b,f))
 for(let j=0;j<pos.length/3;j++){
   const i=remap[j]
   if(i>=n)continue
   for(let k=0;k<3;k++){
     set(k*2,i,Math.round(pos[j*3+k]*4096))
     blocks[k+6][i]=Math.round(clip(norm[j*3+k],-1,1)*127)
   }
   for(let k=0;k<2;k++){
     const p=uv[j*2+k]
     assert(p>-.00005&&p<1.00005,'uv '+p)
     set(9+2*k,i,Math.round(clip(p,0,1)*65535))
   }
 }
 const ids=Buffer.alloc(simp.length*4)
 let last=0,off=0
 for(let i of simp){
   let d=i-last;last=i
   d=(d<<1)^(d>>31)
   while(d>=128){ids[off++]=128|(d&127);d>>>=7}
   ids[off++]=d
 }
 const result=zlib.deflateSync(Buffer.concat([v,ids.subarray(0,off)]),{level:9})
 fs.writeFileSync('assets/'+out+'.bin',result)
 fs.writeFileSync('assets/'+out+'.jpg',albedo)
 fs.writeFileSync('assets/'+out+'-relief.jpg',bump)
 fs.writeFileSync('assets/'+out+'-orm.jpg',orm)
 console.log(name,{triangles:simp.length/3,n,error,bytes:result.length,jpegs:[albedo.length,bump.length,orm.length]})
}
if(require.main===module)(async()=>{
 const {MeshoptSimplifier:S,MeshoptEncoder:E}=await import(pathToFileURL(resolve('qa/mesh-tools/node_modules/meshoptimizer/index.js')))
 await Promise.all([S.ready,E.ready])
 await convert('chinese-dragon','long',159000,S,E)
 await convert('humpback-whale','fluke',39000,S,E)
 const k='golden-sahara-wind-rippled-sand-dunes'
 for(const [suffix,out] of [['BaseColor','erg'],['NormalGL','erg-normal'],['Roughness','erg-rough']])fs.copyFileSync('qa/library/'+k+'-1k/'+k+'_'+suffix+'.png','assets/'+out+'.png')
 fs.copyFileSync('qa/library/'+k+'-1k/LICENSE-CC0.txt','assets/erg-CC0.txt')
})().catch(e=>{console.error(e);process.exitCode=1})
