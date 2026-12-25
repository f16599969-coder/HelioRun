// Isolated static captures using the same renderer, water and lens pipeline.
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const esbuild=require('esbuild'), sharp=require('sharp')
;(async()=>{
 const run=process.env.SHIP||'78',guns=!!process.env.ARMS,bay=!!process.env.HANGAR&&!guns,pre=process.env.PREFIX||(guns?'salvo':bay?'lens':'twin')
 const bundle=await esbuild.build({stdin:{contents:`
  ${guns?"import {armory} from './src/armory.js'; import {sequences,novaTime} from './src/weapons.js'":''}
  ${bay?"import {hangar} from './src/hangar.js'":''}
  import {createView} from './src/view.js'
  async function start(){
     const v=await createView(document.querySelector('canvas'),'hd',0)
     const {craft,cam}=v
     const armed=${guns},kit=armed&&armory(v.scene)
     const detail=${bay}
     let current,orbit
     if(detail){
       document.querySelector('canvas').id='c'
       document.body.dataset.mode='hangar'
       for(const id of 'bayHint detailBay swapBay openBay closeBay rotate lightScene thrustDemo magnify'.split(' ')){
         const el=document.createElement('button')
         el.id=id;el.style.display='none';document.body.append(el)
       }
       orbit=hangar(()=>current,()=>{},()=>{},()=>{})
     }
     window.draw=(i,theta,phi,range,t,boost=0,cast=0,turn=0,pitch=0)=>{
       let z=19
       const r={ship:i+7,s:z,world:0,x:0,y:armed?11.65:3.36,boost,max:boost,vx:0,vy:0,velocity:57,warp:0,flash:0,impact:0,gun:0}
       craft.select(i)
       if(detail){
         current=r
         document.getElementById('openBay').click()
         for(let j=0;j<phi;j++)document.getElementById('lightScene').click()
         craft.update(0,.01,0,0,0,0,0,0,false)
         for(let j=0;j<theta;j++)document.getElementById('detailBay').click()
         orbit(cam,craft,1.77,.65,r)
         v.draw(1.77,0,0,0,0,0,r)
         return
       }
       if(armed){
         const fire=!phi,age=theta
         const target={x:7,y:16,s:z+91,key:19}
         r.duel={target}
         kit.reset()
         const times=sequences[i+7]
         let hit=0
         if(fire)kit.action('shot',{targets:[target],power:2,blocked:false},r)
         for(let u=0;u<age;){
           const dt=Math.min(1/60,age-u)
           u+=dt
           r.nova=fire?0:novaTime-u
           if(!fire&&u>=times[hit]){
             hit++
             kit.action('pierce',target,r)
           }
           kit.update(u,dt,r)
         }
         craft.root.position.set(0,r.y,-z)
         craft.root.rotation.set(.022,0,0,'YXZ')
         craft.update(age,.0167,0,0,0,0,0,fire?0:Math.min(1,age*3.3,r.nova*3.3),false)
         cam.fov=fire?60.5:56.1
         cam.position.set(0,r.y+3.45,11.39-z)
         cam.rotation.set(-.052,0,0,'YXZ')
         v.draw(age,0,0,0,0,0,r)
         return
       }
       craft.root.position.set(0,r.y,-z)
       craft.root.rotation.set(.022,theta,-.092*turn,'YXZ')
       craft.update(t,.0167,boost,turn,pitch,0,boost,cast,false)
       cam.fov=42
       cam.position.set(0,r.y+range*Math.sin(phi),range*Math.cos(phi)-z)
       cam.lookAt(0,r.y+.31,-z)
       v.draw(t,boost,0,0,0,0,r)
     }
     window.ok=true
  }
  start().catch(e=>console.error(e.stack||e.message))
 `,resolveDir:process.cwd()},format:'iife',target:'es2020',bundle:true,minify:true,write:false,loader:{'.bin':'base64','.png':'dataurl','.jpg':'dataurl'},plugins:[{
   name:'chrysalis',
   setup(b){b.onLoad({filter:/[\\/]fleet\.js$/},a=>{
       const ops=run.includes('8')?'createLuciole,createNadir':'createLuciole'
       const src=fs.readFileSync(a.path,'utf8')
       return {contents:"import * as T from 'three';import {"+ops+"} from './chrysalis.js';const fleet=["+ops+"].map(create=>({create}));"+src.slice(src.indexOf('function installSweep')),resolveDir:path.dirname(a.path)}
   })}
 }]})
 const out='qa/chrysalis-review.html'
 fs.writeFileSync(out,'<!doctype html><meta charset=utf-8><style>body{margin:0;overflow:hidden}</style><canvas></canvas><script>'+bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>')
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
   const page=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
   const errors=[]
   page.on('pageerror',err=>errors.push(err.message))
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1024))})
   await page.goto(pathToFileURL(path.resolve(out)).href)
   await page.waitForFunction(()=>window.ok,null,{timeout:25000})
   for(const c of run){
     const views=bay?[['bay',0,0],['cockpit',1,0],['wing',2,0],['engine',3,0],['moon',1,12],['orbital',2,13],['gate',3,14]]:guns?[['shot',.067,0],['hit',.146,0],['takeoff',.2,1],['wave',.539,1],['salvo',1.031,1],['wrath',1.766,1],['release',2.117,1],['shock',2.258,1]]:[['bow',2.38,.493,8.36,.24],['aft',-.3,.352,8.42,1.61],['aft2',0,.274,9.6,2.45],['profile',1.55,.26,9.15,.13],['deck',3.142,1.197,10.84,.4],['cast',-.45,.6,9.9,2.7,.72,1],['bank',.14,.326,10.7,1.5,1,0,1,.6],['dive',2.84,.371,10.1,3.1,1,.4],['under',2.11,-.134,9.22,1.24]]
     for(const [name,...args] of views){
        if(process.env.VIEW&&!process.env.VIEW.split(',').includes(name))continue
        await page.evaluate(p=>window.draw(...p),[Number(c)-7,...args])
        await page.waitForTimeout(65)
        const picture=await page.screenshot({path:'qa/'+pre+c+'-'+name+'.jpg',quality:96})
        const pixels=await sharp(picture).resize(80).removeAlpha().raw().toBuffer()
        if(!pixels.some(v=>v>24))errors.push('Blank frame '+pre+c+'-'+name)
        if(errors.length)throw Error(errors.join('\n'))
     }
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
