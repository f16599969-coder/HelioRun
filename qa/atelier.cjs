const {chromium}=require('playwright'),build=require('esbuild').buildSync,assert=require('node:assert/strict')
const js=build({entryPoints:['qa/atelier.js'],bundle:true,format:'iife',target:'es2020',minify:true,write:false,
 loader:{'.mp3':'dataurl','.bin':'base64','.jpg':'dataurl','.png':'dataurl','.woff2':'dataurl'}}).outputFiles[0].contents
;(async()=>{
 const server=require('node:http').createServer((req,res)=>{
   if(req.url==='/atelier.js'){
      res.writeHead(200,{'Content-Type':'application/javascript','Content-Length':js.byteLength})
      return res.end(js)
   }
   res.writeHead(200,{'Content-Type':'text/html'})
   res.end('<style>*{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas><script src="atelier.js"></script>')
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 server.unref()
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
   const p=await b.newPage({viewport:{width:1728,height:972}})
   const errors=[]
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,377))})
   p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,525))}})
   await p.goto('http://127.0.0.1:'+server.address().port+'/model',{timeout:70000})
   await p.waitForFunction(()=>window.ready||window.problem,null,{timeout:65000})
   assert.equal(await p.evaluate(()=>window.problem),undefined)
   for(const plate of JSON.parse(process.env.PLATES)){
      await p.evaluate(o=>window.plate(o),plate)
      await p.screenshot({path:'qa/'+plate.name+'.jpg',quality:95})
      console.log(plate.name)
   }
   assert.equal(errors.length,0)
 }finally{server.close();await b.close()}
})().catch(e=>{console.error(e.message.slice(0,512));process.exitCode=1})
