// Project the original skin into arclength, bind the limbs and smooth the
// envelopes across shared positions (including duplicate UV seam vertices).
const fs=require('node:fs'),zlib=require('node:zlib'),path=require('node:path'),esbuild=require('esbuild'),T=require('three')
const bundle=esbuild.buildSync({entryPoints:['src/vertebra.js'],bundle:true,write:false,format:'cjs',external:['three']}).outputFiles[0].text
const m={exports:{}}
new Function('module','exports','require',bundle)(m,m.exports,require)
const {bones,links,rest}=m.exports
const file=zlib.inflateSync(fs.readFileSync('assets/long.bin')),n=file.readUInt32LE(0),k=file.readUInt32LE(4)
const V=()=>new T.Vector3()
const axis=V(),P=V(),a=V(),step=(u,v,x)=>{const t=Math.max(0,Math.min(1,(x-u)/(v-u)));return t*t*(3-2*t)}
const lerp=(x,y,t)=>x+(y-x)*t
function project(x,y,z){
 P.set(x,y,z)
 let link=0,dd=1e5
 for(let j=0;j<rest.length-1;j++){
   axis.subVectors(rest[j+1],rest[j])
   const t=Math.min(1,Math.max(0,a.subVectors(P,rest[j]).dot(axis)/axis.lengthSq()))
   const err=a.addScaledVector(axis,-t).lengthSq()
   if(err<dd){link=j+t;dd=err}
 }
 return link
}
const arm=project(0,1.783,2.19),front=project(0,1.41,1.668),back=project(0,1.31,-1.802)
const bind=new Float32Array(n),ids=new Uint32Array(n),unique=new Map(),list=[]
const p=(i,k)=>((file[i+8+k*n]|file[i+8+(k+1)*n]<<8)<<16>>16)/4096
console.log('bones',links,'neck',bones.getLength(),arm,front,back)
for(let i=0;i<n;i++){
 const x=p(i,0),y=p(i,2),z=p(i,4),ax=Math.abs(x)
 let link=project(x,y,z)
 if(z>0){
   const toe=Math.max(step(1.27,.93,y),step(.506,.769,ax)*step(2.12,1.63,y)*step(2.36,1.85,z))
   link=lerp(link,front,toe)
   const grip=Math.max(step(2.726,3.057,z),step(.42,.655,-x)*step(2.09,2.567,z)*step(2.53,2.12,y))*step(3.14,2.888,y)
   link=lerp(link,arm,grip)
   const jaw=Math.max(step(3.45,3.925,y),step(2.28,2.754,z)*step(2.954,3.298,y))
   link*=1-jaw
 }else if(z>-2.566){
   const toe=Math.max(step(1.25,.8,y),step(.476,.76,ax)*step(1.93,1.64,y))*step(-2.566,-2.219,z)
   link=lerp(link,back,toe)
 }
 const tag=[x,y,z].join('_')
 if(!unique.has(tag)){unique.set(tag,list.length);list.push({link,links:new Set()})}
 ids[i]=unique.get(tag)
}
let off=8+13*n,last=0
function decode(){
 let d=0,b=0,v
 do{v=file[off++];d|=(v&127)<<b;b+=7}while(v&128)
 last+=(d>>>1)^-(d&1)
 return ids[last]
}
for(let i=0;i<k;i+=3){
 const a=decode(),b=decode(),c=decode()
 list[a].links.add(b).add(c);list[b].links.add(a).add(c);list[c].links.add(a).add(b)
}
const coef=new Float32Array(list.length)
for(let j=0;j<11;j++){
 for(let l=0;l<list.length;l++){
   const b=list[l];let total=b.link*4,w=4
   for(let q of b.links){total+=list[q].link;w++}
   coef[l]=total/w
 }
 for(let l=0;l<list.length;l++)list[l].link=coef[l]
}
const data=Buffer.alloc(n*3)
for(let i=0;i<n;i++){
 const a=list[ids[i]]
 const t=Math.round(a.link/(links-1)*65535)
 data[i]=t>>8;data[i+n]=t&255
}
fs.readFileSync('qa/long.ao').copy(data,2*n)
const res=zlib.deflateSync(data,{level:9})
fs.writeFileSync('assets/ligature.bin',res)
fs.writeFileSync('assets/fluke-ao.bin',zlib.deflateSync(fs.readFileSync('qa/fluke.ao'),{level:9}))
console.log(list.length,'welded vertices',res.length,'bytes')
