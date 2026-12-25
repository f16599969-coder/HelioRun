const assert=require('node:assert/strict'), label=process.env.LABEL||'omega'
await page.keyboard.press('0')
await ev(()=>{for(let n=0;n<22;n++)qa.sim(1)})
assert.equal(await ev(()=>document.body.dataset.ship),'9')
for(const [a,p] of [[.67,'rear'],[2.414,'fore'],[3.14159,'bow'],[-1.71,'side'],[0,'aft']]){
  await page.evaluate(a=>qa.orbit(a),a)
  await shot(label+p)
}
await ev(()=>qa.show(65002,4,12,1,0,0,false,1))
await shot(label+'air')
await ev(()=>qa.show(69113,-4,11,1,0,0,false,1))
await shot(label+'wall')
