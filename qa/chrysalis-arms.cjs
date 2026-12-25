// Validate the same entry points used in armory.js, including the two-lock
// convoy branch, at both low and high frame rates. No GL or page required.
const assert=require('node:assert/strict')
const bundle=require('esbuild').buildSync({
 stdin:{contents:"export {artillery} from './src/echos.js';export {novaTime,sequences,releaseWave,startCast} from './src/weapons.js'",resolveDir:process.cwd()},
 format:'cjs',target:'node20',bundle:true,write:false,platform:'node'
})
const exp={};new Function('module','require',bundle.outputFiles[0].text)(exp,require)
const {artillery,novaTime,sequences,releaseWave,startCast}=exp.exports
const check=(...q)=>assert(q.every(Number.isFinite),'Non-finite beam: '+q)
for(const ship of [7,8,9,10]){
  let count=0,hits=[],peak=0
  const kit=artillery(
    (x,y,z,a,b,c,w,u,col,p=1,t=0)=>{count++;check(x,y,z,a,b,c,w,u,...col,p,t);assert(w>=0&&u>=0)},
    (x,y,z,w,col,p=1)=>{count+=3;check(x,y,z,w,...col,p);assert(w>=0)},
    (x,y,z,n,p,col)=>{hits.push([x,y,z]);check(x,y,z,n,p,...col)},
    (x,y,z,w,start,len,H,col,r,p,n)=>{count+=n;check(x,y,z,w,start,len,H,...col,r,p,n);assert(w>=0)}
  )
  for(const fps of [20,30,60,144]){
    for(const mode of ['duel','dragon','mini','relay','free']){
      const a={key:31,x:0,y:12,s:72003.4},b={key:32,x:2,y:6,s:72033.4}
      const r={s:71940,seconds:4.1,ship,x:0,y:7,novaCount:0}
      const targets=mode==='free'?[]:mode==='relay'?[a,b]:[a]
      if(targets.length)r[mode]={target:a,spots:targets}
      const dt=1/fps
      for(const power of [1,2]){
        hits=[]
        const blocked=power===1
        const v={x:r.x,y:r.y,s:r.s,t:0,model:ship,power,blocked,hit:false,targets:targets.map(p=>({...p}))}
        for(let j=0;j<=Math.ceil(.49*fps);j++){
           a.x=3+j*.13;b.x=-3-j*.13
           count=0;kit.shot(r,v,dt)
           peak=Math.max(peak,count)
        }
        assert.equal(hits.length,targets.length?(ship===8||ship===10?1:3):0)
        for(const [i,[x]] of hits.entries()){
           if(i===1&&mode==='relay')assert(x<-3)
           else assert(x>3)
        }
      }
      startCast(r)
      let n=0,damage=0
      for(let j=0;j<Math.ceil(novaTime*fps);j++){
         r.s+=.027
         const age=j*dt
         r.nova=novaTime-age
         const hit=releaseWave(r)
         if(hit){
            assert(Math.abs(sequences[ship][n++]-age)<dt+1e-6)
            damage+=hit
         }
         count=0;kit.update(age,r,null)
         peak=Math.max(peak,count)
      }
      assert.equal(n,ship===10?10:ship===9?9:ship===7?18:4)
      assert.equal(damage,ship===10?52:ship===9?39:ship===7?36:37)
    }
  }
  assert(peak>170&&peak<1550)
  console.log('Ship',ship,'peak base ribbons',peak,'/ 5800. 20-144 FPS, all 5 target modes OK.')
}
