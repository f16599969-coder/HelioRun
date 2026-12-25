// Runtime LODs for SP 01, no painting or colour grading baked in.
// Source credit and the CC BY 4.0 licence are in the briefing and 美术与参考.md.
const sharp=require('sharp'), fs=require('node:fs'), path=require('node:path')
const crypto=require('node:crypto')
process.chdir(path.join(__dirname,'..'))
;(async()=>{
  for(const [source,id,width,quality] of [['potw2508a','veilfield',3584,94],['heic0910h','starlace',2304,93]]){
    const file='qa/'+source+'-large.jpg'
    const url='https://cdn.esahubble.org/archives/images/large/'+source+'.jpg'
    if(!fs.existsSync(file)){
      const res=await fetch(url)
      if(!res.ok)throw new Error('Hubble image unavailable '+source)
      fs.writeFileSync(file,Buffer.from(await res.arrayBuffer()))
    }
    const image=fs.readFileSync(file)
    const rgb=sharp(image).resize({width,withoutEnlargement:true,kernel:'lanczos3'})
    const info=await rgb.jpeg({quality,mozjpeg:true}).toFile('assets/'+id+'.jpg')
    console.log(source,crypto.createHash('sha256').update(image).digest('hex'),info.width,info.height,info.size)
  }
})().catch(e=>{console.error(e);process.exitCode=1})
