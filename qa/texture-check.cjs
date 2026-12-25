// Compare raw GPU texels against a single full upload, including all seams.
const {chromium}=require('playwright'),esbuild=require('esbuild'),assert=require('node:assert/strict')
;(async()=>{
 const url=new URL(process.argv[2])
 assert.equal(url.hostname,'127.0.0.1')
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
   const p=await b.newPage()
   const code=esbuild.buildSync({stdin:{resolveDir:process.cwd(),contents:`
     import * as T from 'three'
     import {uploadSurface} from './src/texture-stream.js'
     const r=new T.WebGLRenderer(),gl=r.getContext()
     const fb=gl.createFramebuffer()
     function rows(tex,level){
       gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
       gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,r.properties.get(tex).__webglTexture,level)
       const w=tex.image.width>>level,h=tex.image.height>>level
       const data=new Uint8Array(w*h*4)
       gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
       gl.bindFramebuffer(gl.FRAMEBUFFER,null)
       if(gl.getError())throw Error('Framebuffer read failed')
       return data
     }
     window.test=async(name,flip,cancel)=>{
       const img=new Image()
       img.src=name;await img.decode()
       const file=await (await fetch(name)).blob()
       const make=()=>{
         const t=new T.Texture(img)
         t.flipY=flip;t.anisotropy=4
         if(!name.includes('-'))t.colorSpace=T.SRGBColorSpace
         t.needsUpdate=true
         return t
       }
       const a=make(),b=make(),times=[]
       let at=performance.now(),partial=0
       r.initTexture(a)
       const one=performance.now()-at
       const it=uploadSurface(r,b,file)
       while(true){
         await new Promise(requestAnimationFrame)
         at=performance.now()
         const s=it.next()
         times.push(+(performance.now()-at).toFixed(2))
         if(s.done)break
         if(cancel&&!b.mipmapsAutoUpdate&&++partial===3){it.return();r.initTexture(b);break}
       }
       const mismatch=[]
       for(const level of [0,1,6]){
         const orig=rows(a,level),other=rows(b,level)
         if(orig.length!==other.length)throw Error('dimension mismatch')
         for(let i=0;i<orig.length;i++)if(orig[i]!==other[i]){mismatch.push([level,i,orig[i],other[i]]);break}
       }
       a.dispose();b.dispose()
       return {name,flip,cancel,one:Math.round(one),max:Math.max(...times),total:Math.round(times.reduce((a,b)=>a+b,0)),steps:times.length,mismatch}
     }
   `},write:false,bundle:true,format:'iife'}).outputFiles[0].text
   await p.route(url.href,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
   await p.goto(url.href);await p.addScriptTag({content:code})
   const issues=[]
   p.on('console',m=>{if(/INVALID_|GL_ERROR/.test(m.text()))issues.push(m.text())})
   const planes=['long','fluke','sting','medusa','firebird'].flatMap(key=>
     ['.jpg','-relief.jpg','-orm.jpg'].map(t=>[key+t,false,false]))
   for(const n of ['moss','luna','reef','ivory'])planes.push([n+'.jpg',true,false])
   planes.push(['firebird.jpg',false,true])
   for(const args of planes){
     const res=await p.evaluate(args=>test(...args),args)
     console.log(JSON.stringify(res))
     if(res.mismatch.length)issues.push(res.name)
   }
   assert.deepEqual(issues,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
