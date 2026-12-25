// Replay real course inputs and check the rendered encounter at important beats.
const {buildSync}=require('esbuild'), assert=require('node:assert/strict')
const b=buildSync({stdin:{contents:"export * from './src/course.js';export * from './qa/ascend-pilot.js'",resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false})
const lib={exports:{}}
new Function('module','exports',b.outputFiles[0].text)(lib,lib.exports)
const {newRun,step,assist}=lib.exports
const key=mobile?'narrow':'iris'
const title=async name=>shot(key+name)
await ev(()=>{document.querySelector('#fleet [data-ship="8"]').click();for(let i=0;i<26;i++)qa.sim(1)})
await title('0')
await ev(()=>{document.querySelector('#beyond').click();qa.sim(30)})
await title('1')
await ev(()=>qa.show(64800,0,8))
const seen=new Set(),r=newRun(false,12)
r.ship=8
for(let i=0;i<36000&&!r.done;i++){
  step(r,1/120,assist(r),()=>{})
  let k
  const a=r.relay,d=r.mini
  if(r.world===12&&r.s>65142)k=r.s>65200?'echo':'ray'
  if(r.world===13&&r.s>68889)k= r.s>69240?'wall':'ship'
  if(d){
    if(!r.phase&&d.t>3)k='face'
    if(r.phase===1&&d.phaseTime>3)k=d.seal?'seal':'lock'
    if(r.phase===2&&d.phaseTime>3)k=d.attack?'well':'sun'
    if(d.dead>.4)k=d.dead<1.2?'broken':'end'
  }
  if(k&&!seen.has(k)){
    seen.add(k)
    await page.evaluate(data=>qa.place(data),r)
    await title(k)
    const rgb=await require('sharp')('qa/'+key+k+'.jpg').stats()
    assert(rgb.channels.some(c=>c.stdev>23),k+' contrast')
  }
}
assert.equal(r.done,'win')
console.log('new scenes',Array.from(seen))