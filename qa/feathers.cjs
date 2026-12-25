const fs=require('fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
const src=require('esbuild').buildSync({stdin:{contents:`export * as T from 'three'
export {createLuan} from './src/luan.js'
export {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'`,resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'app',write:false}).outputFiles[0].text
;(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist'],headless:true})
 try{
  const p=await b.newPage({viewport:{width:1400,height:860},offline:true})
  p.on('pageerror',e=>console.error(e.message))
  await p.addScriptTag({content:src})
  const results=await p.evaluate(()=>{
   const {T,createLuan,RoomEnvironment}=app
   const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
   r.setSize(1680,1160)
   const scene=new T.Scene()
   scene.background=new T.Color(0x142538)
   scene.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture
   const light=new T.DirectionalLight(0xffe6c5,2.2)
   light.position.set(0,3,-4);scene.add(light,new T.HemisphereLight(0xe3f4ff,0x95c4e3,1.3))
   const cam=new T.OrthographicCamera(-3.63,3.63,2.505,-2.505,.1,80)
   const ship=createLuan();scene.add(ship.root)
   const shots={},rows=[]
   for(let mode=0;mode<2;mode++){
     ship.update(.68,3,mode,0,0,0,mode)
     ship.root.updateMatrixWorld(true)
     const t=ship.tips.map(o=>o.getWorldPosition(new T.Vector3()).toArray())
     const groups=ship.root.children.filter(o=>o.isGroup&&o.children.some(v=>v.isMesh&&v.name.endsWith('vector pod')))
     let error=0
     const a=new T.Vector3(),b=new T.Vector3()
     for(const name of ['crest','secondary','flap','vector pod']){
       const [L,R]=groups.map(g=>g.getObjectByName('X-12 / '+name))
       for(let i=0;i<L.geometry.attributes.position.count;i++){
         a.fromBufferAttribute(L.geometry.attributes.position,i).applyMatrix4(L.matrixWorld)
         b.fromBufferAttribute(R.geometry.attributes.position,i).applyMatrix4(R.matrixWorld)
         a.x*=-1
         error=Math.max(error,a.distanceTo(b))
       }
     }
     rows.push({mode,error,t})
     for(let [name,x,y,z,s] of [['rear',0,1.64,10,1],['top',0,10,.001,.845],['nose',0,1,-10,1],['iso',4,6,7,.886]]){
       cam.zoom=s;cam.updateProjectionMatrix()
       cam.position.set(x,y,z);cam.lookAt(0,0,0);r.render(scene,cam)
       shots[name+'-'+mode]=r.domElement.toDataURL('image/jpeg',.957).split(',')[1]
     }
   }
   return {shots,rows}
  })
  for(const [name,val] of Object.entries(results.shots))fs.writeFileSync('qa/'+(process.argv[2]||'astra')+'-'+name+'.jpg',Buffer.from(val,'base64'))
  console.log(JSON.stringify(results.rows))
  for(const row of results.rows)assert.ok(row.error<1e-6)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
