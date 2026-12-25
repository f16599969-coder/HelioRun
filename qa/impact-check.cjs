// Deterministic geometry and balance invariants only, no game loop.
const assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
 const {castStrike,clearance,opening,strikes}=await import('../src/strikes.js')
 const {edgePoint}=await import('../src/strike-view.js')
 const {dragonHP,formHP}=await import('../src/dragon.js')
 const {sentinels,plumageHP}=await import('../src/guardians.js')
 const {rahuCaps,rahuInfo}=await import('../src/rahu.js')
 const {sculpture}=await import('../src/bestiary.js')
 const {bindScorpion}=await import('../src/sting-rig.js')
 const total=parts=>parts.reduce((a,b)=>a+b,0)
 assert.equal(total(formHP),dragonHP)
 assert.equal(total(plumageHP),sentinels[2].hp)
 assert.equal(total(rahuCaps)+rahuCaps[0],rahuInfo.hp)
 assert.deepEqual([dragonHP,sentinels[2].hp,rahuInfo.hp],[2016,2240,3084])
 let samples=0,markers=0
 for(const kind in strikes){
   const w=['fang','return','coil'].includes(kind)?64:['fan','pyre','embers'].includes(kind)?66:68,h=w-22
   for(let x=-w;x<=w;x+=4)for(const y of [.67,2,4,6,9,13,19,20.8,21,23,31,36,h-1,h])for(let j=0;j<4;j++){
     const a=castStrike(kind,{x,y},j,{x:x+(x>0?-1:1)*17,y:y>16?y-4:y+11},!!(j%2))
     const p=opening(a,x,y),label=kind+' ('+[x,y,j]+')'
     assert.ok(clearance(a,x,y)<0,label+' must threaten the current position')
     assert.ok(p.y>=.67&&p.y<=h&&Math.abs(p.x)<=w&&clearance(a,p.x,p.y)>1,label+' needs a reachable exit')
     const n=a.shape===5?96:a.shape===6?44:84
     for(let i=0;i<n;i++){
        const [u,v]=edgePoint(a,i,n)
        assert.ok(Math.abs(clearance(a,a.x+u,a.y+v))<1e-5,label+' outline does not match damage')
     }
     samples++;markers+=n
   }
 }
 const g=bindScorpion(sculpture(fs.readFileSync('assets/sting.bin').toString('base64')))
 const p=g.attributes.position,hs=g.attributes.hinges
 const legs=new Map(),grips=[0,0]
 for(let i=0;i<p.count;i++){
    const foot=hs.getY(i)*Math.sign(p.getX(i)),grip=Math.sign(hs.getZ(i))
    if(foot)legs.set(foot,1+(legs.get(foot)||0))
    if(grip)grips[grip<0?0:1]++
    assert.ok(!grip||!foot,'a foot cannot also control the claw')
    if(p.getZ(i)>2.87)assert.equal(grip,-1,'the long claw must move as one, even across the centerline')
 }
 assert.equal(legs.size,8)
 for(const count of legs.values())assert.ok(count>2000)
 assert.ok(Math.min(...grips)>6900)
 console.log('Stage HP',dragonHP,sentinels[2].hp,rahuInfo.hp,'| Aim points',samples,'| Boundary markers',markers)
 console.log('Scorpion',p.count,'vertices,',legs.size,'legs, grips',grips)
})().catch(e=>{console.error(e);process.exitCode=1})
