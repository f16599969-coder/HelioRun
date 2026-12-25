// Offline authoring. Keep the original UVs, bake the surface maps only once.
const {convert}=require('./skin.cjs')
const sharp=require('sharp'),fs=require('node:fs'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const {MeshoptSimplifier:S,MeshoptEncoder:E}=await import(pathToFileURL(resolve('qa/mesh-tools/node_modules/meshoptimizer/index.js')))
 await Promise.all([S.ready,E.ready])
 let sum=0
 async function store(file,to,width,q,grey=false){
   let img=sharp(fs.readFileSync(file)).resize({width,withoutEnlargement:true})
   if(grey)img=img.greyscale()
   const bytes=await img.jpeg({quality:q,chromaSubsampling:'4:4:4',mozjpeg:true}).toBuffer()
   fs.writeFileSync(to,bytes)
   sum+=bytes.length
 }
 for(const [name,key,n,scale] of [['scorpion','sting',100002,40],['jellyfish','medusa',91002,16],['phoenix','firebird',136002,2]]){
   await convert(name,key,n,S,E,scale)
   for(const [suffix,w,q] of [['',3072,91],['-relief',2048,89],['-orm',1536,88]]){
     const p='assets/'+key+suffix+'.jpg'
     await store(p,p,w,q)
   }
   sum+=Math.ceil(fs.statSync('assets/'+key+'.bin').size*4/3)
   console.log(key,'sum',sum)
 }
 for(const [name,key] of [['moon_04','luna'],['coral_mud_01','reef'],['white_marble','ivory']]){
   for(const [layer,suffix,w,q] of [['Diffuse','',2048,90],['nor_gl','-normal',1024,90],['Rough','-rough',1024,88]]){
     const f='qa/library/'+name+'_'+layer+'.jpg'
     if(fs.existsSync(f))await store(f,'assets/'+key+suffix+'.jpg',w,q,layer==='Rough')
   }
   console.log(key,'sum',sum)
 }
})().catch(e=>{console.error(e);process.exitCode=1})
