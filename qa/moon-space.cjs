const {buildSync}=require('esbuild'),assert=require('node:assert/strict')
// Test the actual instanced mesh, including every overhanging point of each
// spire and every vertex of the deformed basalt boulders, after all transforms.
;(async()=>{
const T=await import('three')
const src=buildSync({entryPoints:['src/hollows.js'],format:'cjs',bundle:true,platform:'node',external:['three'],loader:{'.jpg':'dataurl'},write:false}).outputFiles[0].text
const box={};new Function('require','module',src)(name=>name==='three'?T:require(name),box)
const root=new T.Group();root.userData.terrain={}
const render=box.exports.moonField(root,null,null)
const [shards,basalt]=root.children
const mat=new T.Matrix4(),point=new T.Vector3()
function inspect(r,sample=false){
 render(1,r)
 const result=[]
 for(const geo of [shards,basalt]){
    const p=geo.geometry.attributes.position
    let low=Infinity,near=Infinity,position=[0,0,0],conflict=0
    for(let i=0;i<geo.count;i++){
       geo.getMatrixAt(i,mat)
       const v=mat.elements
       const midx=v[12],midz=v[14]+r.s
       const reach=1.6*Math.max(Math.hypot(v[0],v[4],v[8]),Math.hypot(v[2],v[6],v[10]))
       if(sample&&(Math.abs(midz)>reach+5||Math.abs(r.x-midx)>reach+7))continue
       const side=Math.sign(midx)
       let minX=Infinity
       for(let j=0;j<p.count;j++){
          point.fromBufferAttribute(p,j).applyMatrix4(mat)
          minX=Math.min(minX,side*point.x)
          if(point.y<-.37)continue
          const d=Math.hypot(point.x-r.x,point.y-r.y,point.z+r.s)
          if(d<near){near=d;position=[point.x,point.y,-point.z].map(k=>+k.toFixed(2))}
       }
       if(minX<(r.free?85:63)+6)conflict++
       low=Math.min(low,minX)
    }
    result.push({low,near,position,conflict,number:geo.count})
 }
 return result
}
for(const free of [false,true]){
 const w=free?85:63
 const d=inspect({x:0,y:1,s:48218,free})
 console.log(free?'free':'battle',d)
 if(!process.argv.includes('--study')){
    for(const s of [48000,48789,49105,52500,62349,178933]){
       const a=inspect({x:0,y:1,s,free}),b=inspect({x:-w,y:1,s,free}),c=inspect({x:w,y:1,s,free})
       for(const [i,q] of a.entries()){
          assert.ok(q.number>95)
          assert.ok(q.low>=w+9,'inside protected corridor '+q.low)
          assert.equal(q.conflict,0)
          assert.equal(q.low,b[i].low,'scenery must stay still')
          assert.equal(q.low,c[i].low)
       }
    }
 }else{
   let best=Infinity,details
   for(let x=-w;x<=w;x+=4)for(let s=48000;s<48900;s+=3){
     const a=inspect({x,y:1,s,free},true)
     for(const q of a)if(q.near<best){best=q.near;details=[x,s,q.position]}
   }
   console.log('closest old point',best,details)
 }
}
console.log('Measured scorpion canyon')
})().catch(e=>{console.error(e);process.exitCode=1})
