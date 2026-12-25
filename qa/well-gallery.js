// Hangar close-ups, independently posed. Never launches the course.
const label=process.env.LABEL||'well',assert=require('node:assert/strict')
for(let i=0;i<6;i++){
  await page.evaluate(i=>{
    if(!i)document.getElementById('openBay').click()
    if(i===1||i===2)document.getElementById('thrustDemo').click()
    if(i>=2)document.getElementById('detailBay').click()
    qa.orbit(0,[1.54,3.413,8.034,7.34,7.86,8.37][i],i?.916:0)
  },i)
  assert.equal(await ev(()=>document.body.dataset.mode),'hangar')
  if(!i)await page.waitForTimeout(321)
  await shot(label+i)
}
console.log('Static hangar',label)