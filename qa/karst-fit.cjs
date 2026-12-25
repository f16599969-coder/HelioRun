// Check the physical forest geometry, including instanced shelves, cliffs
// and tree crowns. The first frame and water reflection use these same meshes.
const check=require('node:assert/strict')
const js=require('esbuild').buildSync({stdin:{contents:"export * as T from 'three';export {karst} from './src/karst.js'",resolveDir:process.cwd()},platform:'node',format:'cjs',bundle:true,write:false,loader:{'.jpg':'text'}})
const moduleRef={exports:{}}
new Function('module','exports',js.outputFiles[0].text)(moduleRef,moduleRef.exports)
const {T,karst}=moduleRef.exports
const root=new T.Group(),u=karst(root,new T.Texture(),new T.Texture()),M=new T.Matrix4()
u(4,{s:64800})
root.updateMatrixWorld(true)
const gaps={},numbers={}
root.traverse(o=>{
 if(!o.isInstancedMesh)return
 const g=o.geometry,p=g.attributes.position
 const shape=g.attributes.tone?p.count>2000?'cliff':p.count>350?'shelf':'tree':g.type
 check.ok(p.count>30&&p.array.every(Number.isFinite),shape+' vertex data')
 if(!o.count&&shape==='SphereGeometry')return // Some patches have no mushrooms.
 check.ok(o.count<=o.instanceMatrix.count&&o.count>0,shape)
 numbers[shape]=(numbers[shape]||0)+o.count
 let gap=gaps[shape]||Infinity
 for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,M);M.premultiply(o.matrixWorld)
    const a=M.elements,v=p.array
    check.ok(a.every(Number.isFinite))
    for(let k=0;k<v.length;k+=3){
       const y=a[1]*v[k]+a[5]*v[k+1]+a[9]*v[k+2]+a[13]
       if(y<0||y>76)continue
       const x=a[0]*v[k]+a[4]*v[k+1]+a[8]*v[k+2]+a[12]
       gap=Math.min(Math.abs(x),gap)
    }
 }
 gaps[shape]=gap
})
console.log('Forest / instance counts',numbers,'inner edge in metres',gaps)
check.ok(numbers.cliff>=220&&numbers.tree>1600)
for(const [part,x] of Object.entries(gaps))check.ok(x>72.05,part+' clips the free-flight lane')
