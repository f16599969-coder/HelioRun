const fs=require('node:fs'),http=require('node:http'),{spawn}=require('node:child_process'),path=require('node:path')
const dist=require('./sources.cjs').distribution(!!process.env.DISTRIBUTED)
const media={'.webp':'image/webp','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg','.html':'text/html; charset=utf-8','.json':'application/json'}
const server=http.createServer((req,res)=>{
 const file=req.url.slice(1).split('?')[0]||'index.html'
 if(!dist.pages.includes(file)){res.writeHead(404);res.end();return}
 const data=fs.readFileSync(path.join(dist.folder,file))
 res.writeHead(200,{'Content-Type':media[path.extname(file)],'Content-Length':data.length,'Cache-Control':'public,max-age=900'})
 res.end(data)
})
server.listen(0,'127.0.0.1',async()=>{
 let code=0
 try{
  for(const script of process.argv.slice(2)){
    const url='http://127.0.0.1:'+server.address().port+'/'+(script==='pc-link'?'pc.html':'')
    const worker=spawn(process.execPath,['qa/'+script+'.cjs',url],{stdio:'inherit'})
    code=(await new Promise(resolve=>worker.once('exit',resolve)))||code
  }
 }finally{server.close();process.exitCode=code}
})
