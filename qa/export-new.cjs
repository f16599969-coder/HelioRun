// Rebuild both new fighters in standard glTF 2.0. Main-game procedural
// exhaust and post effects stay in the engine. Articulations are keyframed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
process.chdir(path.resolve(__dirname,'..'))
global.FileReader=class{
 readAsArrayBuffer(blob){blob.arrayBuffer().then(b=>{this.result=b;this.onloadend()})}
}
function addDetail(buf){
 const base=Buffer.from(buf),length=base.readUInt32LE(12)
 const doc=JSON.parse(base.subarray(20,20+length).toString())
 const bin=base.subarray(28+length)
 const payloads=[bin]
 doc.images=[];doc.textures=[]
 doc.samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}]
 function attach(file,label){
   const image=fs.readFileSync('assets/'+file),extra=Buffer.alloc((image.length+3)&~3)
   image.copy(extra)
   const index=doc.textures.length
   doc.images.push({name:label,bufferView:doc.bufferViews.length,mimeType:'image/jpeg'})
   doc.bufferViews.push({buffer:0,byteOffset:payloads.reduce((n,b)=>n+b.length,0),byteLength:image.length})
   doc.textures.push({sampler:0,source:index})
   payloads.push(extra)
   return index
 }
 const normal=attach('patina.jpg','Machined steel | OpenGL normal')
 const alloy=attach('alloy.jpg','Metal Plate 02 | roughness, metalness')
 const stone=doc.materials.some(m=>m.extras?.finish===12)?attach('nacre.jpg','Marble 005 | fine grain'):-1
 for(const m of doc.materials){
    const type=m.extras?.finish,p=m.pbrMetallicRoughness
    if([0,7,8,9,11,13,15,17].includes(type)){
       m.normalTexture={index:normal,scale:type===13?.105:.193}
       if(type!==11&&type!==15){
         p.metallicRoughnessTexture={index:alloy}
         p.roughnessFactor=Math.min(1,(p.roughnessFactor??1)*2.088)
       }
    }
    if(type===12&&stone>=0)p.baseColorTexture={index:stone}
 }
 doc.asset.generator='Helio Run / Three.js GLTFExporter'
 const storage=Buffer.concat(payloads);doc.buffers[0].byteLength=storage.length
 const text=Buffer.from(JSON.stringify(doc),'utf8'),desc=Buffer.alloc((text.length+3)&~3,32);text.copy(desc)
 const h=Buffer.alloc(20)
 h.write('glTF',0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+desc.length+storage.length,8)
 h.writeUInt32LE(desc.length,12);h.write('JSON',16)
 const b=Buffer.alloc(8);b.writeUInt32LE(storage.length,0);b.write('BIN',4)
 return Buffer.concat([h,desc,b,storage])
}
async function exportOne(T,GLTFExporter,GLTFLoader,mergeVertices,factory,name,tag){
 const {root,update}=factory(),materials=new Map()
 assert.ok(root.userData.ambientBake,'Rebuild assembly AO before exporting')
 // The runtime lenses are depth-aware shaders. Supply a wholly geometric
 // photon shadow and tilted disk for viewers without the custom shaders.
 const wuji=name==='无极',discs=[]
 if(wuji){
    const {atelier}=await import('../src/shipyard.js')
    for(const side of [-1,1]){
        const frame=root.getObjectByName('空洞 / '+side)
        const forge=atelier(frame,{userData:{rework:true}},'Lensed disc')
        // A light-absorbing 3D shadow, narrow photon arcs and differential
        // rings approximate the larger in-game lens in ordinary glTF viewers.
        const pi=Math.PI
        forge.orb(0x010102,0,0,0,.479,.479,.479,8,52)
        forge.ring(0xffedba,0,0,0,.485,.009,4,0,pi*2,0,0,101)
        forge.ring(0xff9f31,0,0,0,.509,.007,3,0,pi*2,0,0,98)
        for(let i=0;i<5;i++){
           const rx=1.872-.027*i
           forge.ring(i%2?0xffd278:0xf19436,0,0,0,.567+.088*i,.012-i*.0016,3,0,2*pi,rx,.124*side,105)
           forge.ring(i%2?0xffc25c:0xfa8828,0,0,0,.532+.017*i,.008-i*.0009,3,.117+.124*i,pi-.228-.246*i,-.046*i,0,97)
        }
        // A handful of condensed grains close to the equatorial arc.
        for(let i=0;i<38;i++){
           const a=2*pi*i/38,r=.587+.264*Math.sin(8.17*i)**2,h=r*Math.sin(a),R=.004+.009*Math.cos(2.01*i)**6
           forge.orb(i%3?0xffbc48:0xffeece,r*Math.cos(a),-.23*h,.976*h,R,R,R,4,5)
        }
        const mesh=forge.done(),n=mesh.geometry.attributes.position.count
        discs.push({mesh,side})
        mesh.geometry.setAttribute('access',new T.BufferAttribute(new Uint8Array(n*2).fill(255),2,true))
    }
 }
 root.name=tag
 const items=[],skip=[]
 root.traverse(o=>{if(o.userData.fx){skip.push(o);return}
    if(o!==root)o.name=(o.name||'Panel').replace(/[^a-zA-Z0-9_]/g,'_')+'_'+items.length
    items.push(o)
 })
 for(const e of skip)e.removeFromParent()
 const vector=new T.Vector3()
 const start=new T.Vector3(),middle=new T.Vector3(),last=new T.Vector3(),regular=new T.Vector3()
 const take=(a,i)=>[a.getX(i),a.getY(i),a.getZ(i)]
 let tris=0
 for(const mesh of items){
    if(!mesh.isMesh)continue
    const {position,normal,uv,plate,color,access,finishId}=mesh.geometry.attributes
    assert.ok(plate&&position&&color&&uv&&normal)
    const parts=new Map()
    for(let i=0;i<position.count;i+=3){
       const [metalness,roughness,emit]=take(plate,i)
       const rgb=new T.Color(...take(color,i))
       const kind=finishId.getX(i)
       const key='PBR_'+kind+'_'+[rgb.getHexString(),Math.round(metalness*100),Math.round(roughness*100),Math.round(emit*10)].join('_')
       if(!materials.has(key)){
          const props={name:key,color:rgb.clone(),metalness,roughness,side:T.DoubleSide,vertexColors:true}
          if(wuji&&kind===8){
             const shadow=rgb.getHex()===0x010102
             props.metalness=shadow?1:.877;props.roughness=shadow?.89:.317
             props.color.multiplyScalar(shadow?.004:.36)
          }
          if(kind===2){
             Object.assign(props,{opacity:.508,transparent:true,side:T.FrontSide,depthWrite:false,metalness:.225,roughness:.094})
          }else if(emit>.01){
             props.color.multiplyScalar(kind===16?.78:.212)
             props.emissive=rgb;props.emissiveIntensity=kind===16?.215:emit*.691
          }
          const polished=[1,2,10,11,12,13,15,16].includes(kind)
          const panel=polished?new T.MeshPhysicalMaterial({...props,clearcoat:kind===2?1:.626,clearcoatRoughness:kind===2?.067:.139}):new T.MeshStandardMaterial(props)
          panel.userData.finish=kind
          materials.set(key,panel)
       }
       T.Triangle.getNormal(start.fromBufferAttribute(position,i),middle.fromBufferAttribute(position,i+1),last.fromBufferAttribute(position,i+2),regular)
       if(regular.lengthSq()<.5)continue
       let part=parts.get(key)
       if(!part){part={p:[],n:[],uv:[],c:[],m:materials.get(key)};parts.set(key,part)}
       for(let j=i;j<i+3;j++){
          part.p.push(...take(position,j))
          const ao=Math.max(access.getX(j),access.getY(j))
          const aoFactor=emit>0?1:.157+.843*ao**1.3
          part.c.push(aoFactor,aoFactor,aoFactor)
          vector.fromBufferAttribute(normal,j)
          if(vector.lengthSq()<=.5)vector.copy(regular)
          part.n.push(...vector.normalize().toArray());part.uv.push(uv.getX(j),uv.getY(j))
       }
       tris++
    }
    const dst=new T.BufferGeometry(),ps=[],ns=[],ts=[],colors=[],palette=[]
    for(const part of parts.values()){
       dst.addGroup(ps.length/3,part.p.length/3,palette.length)
       palette.push(part.m)
       for(const [d,src] of [[ps,part.p],[ns,part.n],[ts,part.uv],[colors,part.c]])for(const v of src)d.push(v)
    }
    dst.setAttribute('position',new T.Float32BufferAttribute(ps,3))
    dst.setAttribute('normal',new T.Float32BufferAttribute(ns,3))
    dst.setAttribute('uv',new T.Float32BufferAttribute(ts,2))
    dst.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    mesh.geometry=mergeVertices(dst,1e-6)
    mesh.material=palette
 }
 const frames=240,fps=30,times=[]
 const views=items.map(o=>({o,pos:[],rot:[],scale:[]}))
 const clamp=x=>Math.max(0,Math.min(x,1)),sw=x=>clamp(x)**2*(3-2*clamp(x))
 for(let frame=0;frame<=frames;frame++){
    const t=frame/fps,f=frame/frames
    const boost=sw((t-.47)/1.56)*sw((6.77-t)/1.452)
    const peak=sw((t-1.66)/.961)*sw((5.33-t)/1.072)
    const cast=sw((t-3.71)/.766)*sw((6.918-t)/1.362)
    update(t,1/fps,boost,Math.sin(f*4*Math.PI)*.513,Math.sin(f*6*Math.PI)*.46,0,peak,cast)
    for(const {mesh,side} of discs){
       mesh.rotation.z=side*(.219+.101*Math.sin(.79*t)+.089*peak)
       mesh.scale.setScalar(1+.108*peak+.089*cast)
    }
    times.push(t)
    for(const {o,pos,rot,scale} of views){
       scale.push(o.scale.clone());pos.push(o.position.clone());rot.push(o.quaternion.clone())
    }
 }
 const tracks=[]
 for(const {o,pos,rot,scale} of views){
    if(wuji&&scale.some(v=>v.distanceTo(scale[0])>.001)){
       const diff=scale[0].clone().sub(scale.at(-1));scale.forEach((v,i)=>v.addScaledVector(diff,sw(i/frames)))
       tracks.push(new T.VectorKeyframeTrack(o.name+'.scale',times,scale.flatMap(v=>v.toArray())))
    }
    const total=pos[0].clone().sub(pos.at(-1))
    const angle=rot.at(-1).clone().invert().multiply(rot[0])
    if(angle.w<0)angle.set(-angle.x,-angle.y,-angle.z,-angle.w)
    for(let j=0;j<=frames;j++){
       const f=sw(j/frames)
       pos[j].addScaledVector(total,f)
       rot[j].multiply(new T.Quaternion().slerp(angle,f)).normalize()
       if(j&&rot[j-1].dot(rot[j])<0)rot[j].set(-rot[j].x,-rot[j].y,-rot[j].z,-rot[j].w)
    }
    o.position.copy(pos[0]);o.quaternion.copy(rot[0])
    if(pos.some(p=>p.distanceTo(pos[0])>.001))tracks.push(new T.VectorKeyframeTrack(o.name+'.position',times,pos.flatMap(p=>p.toArray())))
    if(rot.some(p=>p.angleTo(rot[0])>.001))tracks.push(new T.QuaternionKeyframeTrack(o.name+'.quaternion',times,rot.flatMap(p=>p.toArray())))
    assert.ok(rot[0].angleTo(rot.at(-1))<.0001&&pos[0].distanceTo(pos.at(-1))<.00001)
 }
 const clip=new T.AnimationClip('Launch_and_overdrive',frames/fps,tracks);clip.optimize()
 const bin=await new GLTFExporter().parseAsync(root,{binary:true,trs:true,animations:[clip]})
 const check=await new GLTFLoader().parseAsync(bin,'')
 let faces=0,lights=0,meshes=0
 check.scene.traverse(o=>{
    if(!o.isMesh)return
    meshes++
    if(o.material.emissiveIntensity>.8&&o.material.emissive.getHex()!==0)lights++
    for(const k of ['position','normal','uv','color'])assert.ok(o.geometry.attributes[k].array.every(Number.isFinite))
    faces+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3
 })
 assert.equal(faces,tris)
 assert.ok(meshes>25&&lights>3&&tracks.length>=5)
 const play=new T.AnimationMixer(check.scene)
 play.clipAction(check.animations[0]).play()
 play.setTime(0)
 const size=new T.Box3().setFromObject(check.scene).getSize(new T.Vector3())
 play.setTime(3.24)
 const surge=new T.Box3().setFromObject(check.scene).getSize(new T.Vector3())
 if(wuji)assert.ok(size.x>5.6&&size.z>2&&surge.y>size.y+1&&size.x>surge.x+1)
 else assert.ok(size.x>5.8&&size.z>5&&size.distanceTo(surge)>.1)
 const payload=addDetail(bin),out='逐日号-'+name+'.glb'
 fs.writeFileSync(out,payload)
 assert.deepEqual(fs.readFileSync(out),payload)
 console.log('Verified',out,payload.length,'bytes',faces,'triangles',meshes,'submeshes',tracks.length,'tracks',materials.size,'materials',size.toArray(),surge.toArray())
}
async function main(){
 const T=await import('three')
 const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js')
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
 const {mergeVertices}=await import('three/addons/utils/BufferGeometryUtils.js')
 const {createJade,createDragon}=await import('../src/forge.js')
 const {createBolt,createBastion,createSunbird}=await import('../src/eclipse.js')
 const {createLuciole,createNadir}=await import('../src/chrysalis.js')
 const {createTaiyi}=await import('../src/taiyi.js')
 const fleet=[[createDragon,'烛龙','R27_Draconis'],[createJade,'玉衡','Y09_Equinox'],[createBolt,'惊蛰','B31_Fulmen'],[createBastion,'玄武','V46_Bastion'],[createSunbird,'金乌','S99_Sol_Invictus'],[createLuciole,'流萤','L57_Luciole'],[createNadir,'归墟','N00_Nadir'],[createTaiyi,'太一','Omega01_Taiyi']]
 const {createWuji}=await import('../src/wuji.js')
 fleet.push([createWuji,'无极','Infinity_Wuji'])
 const subset=process.argv.includes('--wuji')?fleet.slice(-1):process.argv.includes('--taiyi')?fleet.slice(-2,-1):process.argv.includes('--chrysalis')?fleet.slice(5,7):process.argv.includes('--eclipse')?fleet.slice(2,5):fleet
 for(const [factory,name,tag] of subset){
   await exportOne(T,GLTFExporter,GLTFLoader,mergeVertices,factory,name,tag)
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
