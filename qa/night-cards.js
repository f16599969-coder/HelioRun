// Fixed menu frames only. No gameplay input and no simulation steps.
const label=process.env.LABEL||'night',assert=require('node:assert/strict')
await ev(()=>window.qa.orbit(.34))
assert.equal(await ev(()=>document.querySelectorAll('#fleet button').length),11)
for(const k of (process.env.ZONE||'home,0,1,2,3,classic').split(',')){
   if(k==='home'&&await ev(()=>document.body.dataset.mode==='tour'))await ev(()=>document.querySelector('#back').click())
   if(k==='classic')await ev(()=>{document.getElementById('missionMode').click();document.querySelector('[data-realm="5"]').click();window.qa.orbit(.18,1.21)})
   else if(k!=='home')await page.evaluate(i=>{
     if(document.body.dataset.mode!=='tour'||document.body.dataset.special!=='yes')document.getElementById('special').click()
     document.querySelector('[data-instar="'+i+'"]').click()
     window.qa.orbit(.173,[2.841,3.44,5.63,32.59][Number(i)])
   },k)
   assert.equal(await ev(()=>document.body.dataset.mode),k==='home'?'menu':'tour')
   assert.equal(await ev(()=>document.body.innerText.includes('undefined')),false)
   if(k==='0')await page.waitForTimeout(312)
   await shot(label+k)
}
console.log('Static menu',label)
