const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
const src=require('esbuild').buildSync({stdin:{contents:`export * as T from 'three'
export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
export {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'`,resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'modules',write:false}).outputFiles[0].text
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
 try{
 const page=await b.newPage({viewport:{width:1920,height:1080},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,422))})
 await page.addScriptTag({content:src})
 for(const [id,name] of ['烛龙','玉衡','惊蛰','玄武','金乌','流萤','归墟','太一','无极'].entries()){
  if(process.argv.includes('--wuji')&&name!=='无极')continue
  const result=await page.evaluate(async ({file,id})=>{
    const {T,GLTFLoader,RoomEnvironment}=modules
    const array=Uint8Array.from(atob(file),x=>x.charCodeAt(0))
    const model=await new GLTFLoader().parseAsync(array.buffer,'')
    const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.31;r.setSize(1920,1080)
    const p=new T.PMREMGenerator(r),s=new T.Scene()
    s.environment=p.fromScene(new RoomEnvironment(),.04).texture
    s.background=new T.Color('#101a2b')
    const a=new T.DirectionalLight(0xffdcaa,2.7);a.position.set(-2,6,-5);s.add(a)
    const f=new T.DirectionalLight(id?0x08ebd4:0xff4f12,2.93);f.position.set(2,3,6);s.add(f)
    let mats=0,t=0,lights=0
    const bad=[]
    model.scene.traverse(o=>{
       if(!o.isMesh)return
       t+=o.geometry.index.count/3
       if(o.material.normalMap?.image.width===1024)mats++
       if(o.material.emissive.getHex()!==0)lights++
       if(!o.geometry.attributes.position.array.every(Number.isFinite))bad.push(o.name)
    })
    const mixer=new T.AnimationMixer(model.scene)
    const action=mixer.clipAction(model.animations[0])
    s.add(model.scene)
    const cam=new T.PerspectiveCamera(39,16/9,.1,100)
    if(id===8)cam.position.set(.62,2.24,8.57);else cam.position.set(-4.2,6.23,-8.721);cam.lookAt(0,0,.22)
    action.play();mixer.setTime(1.11);r.render(s,cam)
    const still=r.domElement.toDataURL('image/jpeg',.969).split(',')[1]
    mixer.setTime(3.84);r.render(s,cam)
    const over=r.domElement.toDataURL('image/jpeg',.959).split(',')[1]
    const tr=model.animations[0].tracks.length
    const duration=model.animations[0].duration
    p.dispose();r.dispose()
    return {mats,t,bad,lights,tr,duration,still,over}
  },{file:fs.readFileSync('逐日号-'+name+'.glb').toString('base64'),id})
  const {still,over,...m}=result
  assert.ok(still.length>34000&&over.length>34000&&still!==over)
  assert.ok(m.tr===[7,17,6,9,12,14,19,19,20][id]&&m.duration===8&&m.mats>0&&m.lights>0&&m.t>20000)
  assert.deepEqual(m.bad,[])
  fs.writeFileSync('qa/glb-'+id+'.jpg',Buffer.from(still,'base64'));fs.writeFileSync('qa/glb-over-'+id+'.jpg',Buffer.from(over,'base64'))
  console.log(name,m)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
