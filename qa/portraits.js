// Static chapter selection only. Do not launch a run.
const label=process.env.LABEL||'alcove',assert=require('node:assert/strict')
await ev(()=>document.querySelector('#beyond').click())
for(const k of (process.env.ZONE||'6,9,10,11,12,15').split(',')){
  const times=(process.env.POSES||'0').split(',')
  for(const [frame,time] of times.entries()){
    await page.evaluate(([i,t])=>{
       document.querySelector('[data-realm="'+(i-1)+'"]').click()
       window.qa.orbit(.96,t)
    },[Number(k),Number(time)])
    assert.equal(await ev(()=>document.body.dataset.mode),'tour')
    await shot(label+k+(times.length>1?'-'+frame:''))
  }
}
console.log('Static map only',label)
