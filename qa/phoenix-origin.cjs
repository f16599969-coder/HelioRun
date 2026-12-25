// Trace the game's flight mesh back to its CC0 source, without touching assets.
// Run with qa/library/phoenix.glb present. See 美术与参考.md for the source URL.
const fs=require('node:fs'),{createHash}=require('node:crypto'),zlib=require('node:zlib')
const {source}=require('./skin.cjs'),assert=require('node:assert/strict'),sharp=require('sharp')
;(async()=>{
 const bytes=fs.readFileSync('qa/library/phoenix.glb')
 const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
 const hash=createHash('sha256').update(bytes).digest('hex')
 assert.equal(hash,'44802f73ea1ee3c7d9a64924d35d7307ee2532bdbdbb81b46bfcccdc81306e3c')
 const {pos,norm,uv,idx,albedo,bump,orm}=source('phoenix')
 console.log('Grab3D Phoenix',hash,doc.nodes[0].extras.license)
 console.log('source triangles',idx.length/3,'vertices',pos.length/3,'skins',doc.skins?.length||0,'animations',doc.animations?.length||0)
 const mesh=zlib.inflateSync(fs.readFileSync('assets/firebird.bin'))
 const n=mesh.readUInt32LE(0),K=mesh.readUInt32LE(4)/3
 const pack=new Set(),v=Buffer.alloc(13)
 for(let i=0;i<n;i++){
    for(let j=0;j<13;j++)v[j]=mesh[8+i+j*n]
    pack.add(v.toString('hex'))
 }
 const size=pack.size,clip=(x,a,b)=>Math.min(b,Math.max(a,x))
 for(let i=0;i<pos.length/3;i++){
    for(let k=0;k<3;k++){
       v.writeInt16LE(Math.round(pos[i*3+k]*8192),k*2)
       v[6+k]=Math.round(clip(norm[i*3+k],-1,1)*127)
    }
    for(let k=0;k<2;k++)v.writeUInt16LE(Math.round(clip(uv[2*i+k],0,1)*65535),9+2*k)
    pack.delete(v.toString('hex'))
 }
 assert.equal(pack.size,0)
 console.log('game triangles',K,'vertices',n,'unique position/normal/UV records matched',size-pack.size,'of',size)
 for(const [img,key,width,quality] of [[albedo,'',3072,91],[bump,'-relief',2048,89],[orm,'-orm',1536,88]]){
    const url='assets/firebird'+key+'.jpg'
    const map=await sharp(img).resize({width,withoutEnlargement:true}).jpeg({quality,chromaSubsampling:'4:4:4',mozjpeg:true}).toBuffer()
    assert(map.equals(fs.readFileSync(url)),'Texture re-encode differs. Check sharp version. '+url)
    console.log('verified',url)
 }
})().catch(e=>{console.error(e);process.exitCode=1})
