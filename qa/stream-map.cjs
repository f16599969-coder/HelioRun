// A renderer-only fixture for the rolling cache. No simulation, actors or
// controls advance. Use after a local web build via qa/serve-check.cjs.
const {chromium}=require('playwright'),esbuild=require('esbuild'),path=require('node:path')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {firstPaint,creatures}=require('./sources.cjs')
const bundle=async()=>esbuild.build({
 stdin:{resolveDir:process.cwd(),contents:`
 import {createView} from './src/view.js'
 import {realms} from './src/realms.js'
 import {targets} from './src/targets.js'
 import {stageAssets,stageReady} from './src/material-bank.js'
 import {onward,routeStream} from './src/streaming.js'
 async function audit(){
   const v=await createView(document.querySelector('canvas'))
   realms(v.scene,v.map,v.skies)
   targets(v.scene)
   const run=routeStream(v)
   if(onward({world:0},'menu',true)!==-1||onward({world:14,loop:true,free:true},'play')!==0||
     onward({world:15},'play')!==-1||onward({world:5,duel:{}},'play')!==-1||
     onward({world:8,drakeOnly:true},'play')!==-1||onward({world:5,duel:{},journey:true},'play')!==6)
     throw Error('Unexpected resource window')
   const times=[]
   for(let i=0;i<14;i++){
     const events=[]
     window.note=(w,elapsed,done)=>{events.push(elapsed);if(done)window.complete=w}
     const started=performance.now()
     const state=stageAssets(i)
     if(state&&!state.loaded)throw Error('Arrival missing resources '+i)
     while(window.complete!==i+1){
       run({world:i},'play')
       await new Promise(requestAnimationFrame)
       if(performance.now()-started>24000)throw Error('Preflight timeout '+i)
     }
     if(!stageReady(i+1,true)||!v.skies[i+1].userData.loaded)throw Error('Missing original '+i)
     if(v.renderer.getRenderTarget()||v.renderer.getContext().getError())throw Error('Invalid GL state '+i)
     if(i<12&&v.skies[i+3].userData.loaded)throw Error('Stream exceeded window '+i)
     times.push({stage:i+2,steps:events.length,worst:+Math.max(...events).toFixed(1),ms:Math.round(performance.now()-started)})
     console.log('stage',JSON.stringify(times.at(-1)))
   }
   const gl=v.renderer.getContext()
   for(const program of v.renderer.info.programs){
     if(!gl.getProgramParameter(program.program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program.program))
   }
   return {crossings:times.length,linked:v.renderer.info.programs.length}
 }
 window.report=audit()
 `},bundle:true,format:'iife',target:'es2020',write:false,loader:{'.bin':'base64'},
 plugins:[{name:'local-stream',setup(build){
    build.onLoad({filter:/streaming\.js$/},a=>({contents:fs.readFileSync(a.path,'utf8')
      .replace('current.done=current.steps.next().done','const begin=performance.now();current.done=current.steps.next().done;window.note(current.w,performance.now()-begin,current.done)')}))
    build.onLoad({filter:/\.(jpg|png|bin)$/},a=>{
      const name=path.basename(a.path),key=path.parse(name).name
      if(name.endsWith('.bin')&&!creatures.some(([item])=>item===key))return
      const dest=name.endsWith('.bin')?key+'.json':firstPaint[name]||name
      return {contents:'./'+dest,loader:'text'}
    })
 }}]
})
;(async()=>{
 const url=new URL(process.argv[2])
 assert.equal(url.hostname,'127.0.0.1')
 const code=(await bundle()).outputFiles[0].text
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
   const p=await b.newPage({viewport:{width:840,height:480}}),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',m=>{
     if(/^(stage |Skipped scene)|shader error|GL_INVALID/.test(m.text()))console.log(m.text().slice(0,350))
     if(/Skipped scene|shader error|GL_INVALID/.test(m.text()))errors.push(m.text().slice(0,260))
   })
   await p.route(url.href,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body><canvas></canvas></body>'}))
   await p.goto(url.href)
   await p.addScriptTag({content:code})
   const report=await p.evaluate(()=>window.report)
   assert.deepEqual(errors,[])
   assert.equal(report.crossings,14)
   console.log('PASS',report)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
