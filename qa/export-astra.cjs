// node qa/export-astra.cjs — bake the flight model into an editable, self-contained glTF.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const out=path.resolve(__dirname,'../逐日号-星鸾.glb')
global.FileReader=class {
 readAsArrayBuffer(blob){blob.arrayBuffer().then(data=>{this.result=data;this.onloadend()})}
}
async function main(){
 const T=await import('three')
 const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js')
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
 const {createLuan}=await import('../src/luan.js')
 const {root,update}=createLuan()
 root.name='X12_Astra'
 const hinges=[],rotors={},morphs=[],materials=new Map()
 const group=(parent,name)=>{
   const g=new T.Group();g.name=name;parent.add(g);return g
 }
 const colorNames={ffb85c:'Gilt',404365:'Steel',101022:'Carbon',e9f4ff:'Pearl',282270:'Midnight','7352fc':'Amethyst',bcbfe6:'Chrome','915127':'Bronze','14fcec':'Aqua',ff318c:'Fuchsia',e70f7b:'Ruby'}
 function material(id,values){
   const rgb=new T.Color(...values),hex=rgb.getHexString()
   const name=['Ceramic','Titanium','Opal','Lumen','Canopy'][id]+'_'+(colorNames[hex]||hex)
   if(materials.has(name))return materials.get(name)
   const props={name,color:rgb,metalness:[.31,.76,.46,.08,.43][id],roughness:[.25,.279,.188,.19,.087][id],side:T.DoubleSide}
   let mat
   if(id===4){
     mat=new T.MeshPhysicalMaterial({...props,color:0x152f56,clearcoat:1,clearcoatRoughness:.06,iridescence:.46,ior:1.54,opacity:.9,transparent:true})
   }else if(id===2){
     mat=new T.MeshPhysicalMaterial({...props,iridescence:.52,iridescenceIOR:1.34,clearcoat:.85,clearcoatRoughness:.14,emissive:0x10062b})
   }else if(id===3){
     const strength=Math.max(1,...values),tint=rgb.clone().multiplyScalar(1/strength)
     mat=new T.MeshStandardMaterial({...props,color:tint.clone().multiplyScalar(.14),emissive:tint,emissiveIntensity:1.5*strength})
   }else mat=new T.MeshStandardMaterial(props)
   materials.set(name,mat)
   return mat
 }
 let expected=0
 function split(src,parent,prefix){
   const a=src.geometry.attributes, color=a.color||a.pigment,parts=new Map()
   assert.equal(src.geometry.index,null)
   for(let i=0;i<a.position.count;i+=3){
     const spin=a.drive?.getX(i)||0
     const hinge=spin>0?'Iris':spin<0?'Turbine':a.drive?'Stator':''
     const rgb=[color.getX(i),color.getY(i),color.getZ(i)]
     const type=a.finishId?.getX(i)??(Math.max(...rgb)>1.1?3:1)
     const mat=material(type,rgb)
     const name=[prefix,hinge,mat.name].filter(Boolean).join('_')
     const p=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(a.position,i+j))
     const fallback=T.Triangle.getNormal(...p,new T.Vector3())
     if(!fallback.lengthSq())continue
     const part=parts.get(name)||{mat,hinge,p:[],n:[],m:[]}
     parts.set(name,part)
     for(let j=0;j<3;j++){
       const normal=new T.Vector3().fromBufferAttribute(a.normal,i+j)
       if(!normal.lengthSq())normal.copy(fallback)
       const v=p[j];part.p.push(v.x,v.y,v.z);part.n.push(...normal.normalize().toArray())
       if(hinge==='Iris'){
         // Bake the same radial opening used by the ion drive vertex shader.
         const w=.4*T.MathUtils.clamp((.295-Math.hypot(v.x,v.y))*6.5,0,1)
         part.m.push(v.x*w,v.y*w,-.031)
       }
     }
   }
   for(const [name,{mat,hinge,p,n,m}] of parts){
     const geom=new T.BufferGeometry()
     geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
     geom.setAttribute('normal',new T.Float32BufferAttribute(n,3))
     if(m.length){
       geom.morphTargetsRelative=true
       geom.morphAttributes.position=[new T.Float32BufferAttribute(m,3)]
     }
     const mesh=new T.Mesh(geom,mat);mesh.name=name
     if(m.length){mesh.morphTargetDictionary={Aperture:0};morphs.push(mesh)}
     const holder=hinge?(rotors[hinge]??=group(parent,'Flux_'+hinge)):parent
     holder.add(mesh);expected+=p.length/9
   }
 }
 const source=[...root.children]
 for(const child of source){
   if(child.isMesh){
     if(child.geometry.attributes.finishId)split(child,group(root,'Fuselage'),'Hull')
     root.remove(child)
   }else if(child.name.includes('annular')){
     const stator=child.children.find(m=>m.geometry.attributes.drive)
     assert.ok(stator)
     child.name='Main_engine';child.clear();split(stator,child,'Drive')
   }else{
     const side=child.scale.x<0?'Port':'Starboard'
     child.name=side
     let k=0
     for(const part of [...child.children]){
       if(part.isMesh){
         child.remove(part);split(part,group(child,side+'_Nacelle'),side+'_Pod')
       }else{
         const mesh=part.children.find(o=>o.isMesh)
         const prefix=side+'_'+['Crest','Secondary','Flap'][k++]
         part.name=prefix+'_Pivot';hinges.push(part)
         part.remove(mesh)
         const mount=group(part,prefix)
         mount.position.copy(mesh.position)
         split(mesh,mount,prefix)
       }
     }
   }
 }
 assert.equal(hinges.length,6);assert.ok(morphs.length)
 // Keep the game pivot response and quantise rotor travel to full revolutions.
 const fps=30,length=6,last=length*fps,step=1/fps
 const times=Array.from({length:last+1},(_,i)=>i/fps)
 const throttle=t=>T.MathUtils.smoothstep(t,.4,1.8)*(1-T.MathUtils.smoothstep(t,3.2,4.8))
 const power=[],phase=[0],channels=hinges.map(()=>[])
 let u=0
 for(let i=0;i<=last;i++){
   const t=times[i],b=throttle(t)
   update(t,step,b,0,0,0,b)
   u+=(b-u)*(1-Math.exp(-step*12))
   power.push(i===last?0:u)
   if(i)phase.push(phase[i-1]+step*(1.19+u*3.03+b*1.26))
   hinges.forEach((o,n)=>{
     const q=o.quaternion.clone()
     if(i&&t>5)q.slerp(new T.Quaternion().fromArray(channels[n]),T.MathUtils.smoothstep(t,5,6))
     channels[n].push(...q.toArray())
   })
 }
 const tracks=hinges.map((o,i)=>new T.QuaternionKeyframeTrack(o.name+'.quaternion',times,channels[i]))
 for(const [part,speed] of [['Iris',.79],['Turbine',-.53]]){
   const turns=Math.round(phase[last]*speed/(Math.PI*2))
   const values=phase.flatMap(v=>{const a=v/phase[last]*turns*Math.PI;return [0,0,Math.sin(a),Math.cos(a)]})
   tracks.push(new T.QuaternionKeyframeTrack(rotors[part].name+'.quaternion',times,values))
 }
 for(const leaf of morphs)tracks.push(new T.NumberKeyframeTrack(leaf.name+'.morphTargetInfluences',times,power))
 update(0,5,0,0,0,0,0)
 const clip=new T.AnimationClip('Astra_MAX',length,tracks)
 assert.ok(clip.validate())
 const bin=await new GLTFExporter().parseAsync(root,{binary:true,trs:true,animations:[clip]})
 const model=await new GLTFLoader().parseAsync(bin,'')
 assert.equal(model.animations.length,1);assert.equal(model.animations[0].duration,length)
 assert.equal(model.animations[0].tracks.length,tracks.length)
 let count=0,read=0,lights=0,glass=0
 model.scene.traverse(node=>{
   if(!node.isMesh)return
   const a=node.geometry.attributes;read++
   for(let key of ['normal','position'])assert.ok(a[key].array.every(Number.isFinite))
   count+=a.position.count/3
   if(node.material.emissiveIntensity>1)lights++
   if(node.material.name.startsWith('Canopy'))glass++
 })
 assert.equal(count,expected);assert.ok(lights&&glass)
 const mixer=new T.AnimationMixer(model.scene)
 mixer.clipAction(model.animations[0]).play()
 const node=o=>model.scene.getObjectByName(o.name)
 mixer.setTime(0)
 const bind=hinges.map(o=>node(o).quaternion.clone())
 mixer.setTime(2.21)
 hinges.forEach((o,i)=>assert.ok(node(o).quaternion.angleTo(bind[i])>.15))
 for(const obj of morphs)assert.ok(node(obj).morphTargetInfluences[0]>.98)
 for(const key of ['Turbine','Iris'])assert.ok(Math.abs(node(rotors[key]).quaternion.z)>.03)
 mixer.setTime(5.998)
 hinges.forEach((o,i)=>assert.ok(node(o).quaternion.angleTo(bind[i])<.002))
 for(const obj of morphs)assert.ok(node(obj).morphTargetInfluences[0]<.001)
 const bounds=new T.Box3().setFromObject(model.scene).getSize(new T.Vector3())
 assert.ok(Math.abs(bounds.x-7.156)<.02&&bounds.z>5&&bounds.z<7)
 fs.writeFileSync(out,Buffer.from(bin))
 assert.deepEqual(fs.readFileSync(out),Buffer.from(bin))
 console.log('Verified',out,bin.byteLength,'bytes,',read,'editable meshes,',count,'triangles,',materials.size,'materials,',tracks.length,'tracks,',morphs.length,'aperture morphs',bounds.toArray())
}
main().catch(e=>{console.error(e);process.exitCode=1})
