const prefix=process.env.MOBILE?'swan-phone':'swan'
await page.waitForTimeout(860)
for(const id of [0,1,2,3,4,5,6]){
  console.log('extent',id,await page.evaluate(id=>{
   document.querySelector('#fleet [data-ship="'+id+'"]').click()
   for(let i=0;i<18;i++)qa.sim(1)
   qa.orbit(.72)
   const r=document.querySelector('.hero').getBoundingClientRect()
   return [qa.sweep(),[r.right/innerWidth*100,r.top/innerHeight*100].map(Math.round)]
  },id))
  if(id<4)continue
  await shot(prefix+id+'-title')
}
for(let id=4;id<=6;id++){
  await page.evaluate(id=>{
    document.querySelector('#fleet [data-ship="'+id+'"]').click()
    qa.show(1279,1,8,1,0,0,false,1)
  },id)
  await shot(prefix+id+'-max')
  await ev(()=>{qa.show(19640,0,11);document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ',key:'q',bubbles:true}));qa.sim(62)})
  await shot(prefix+id+'-nova')
  console.log('ship',id,await ev(()=>[qa.state.ship,qa.state.nova,qa.state.charge]))
  await ev(()=>document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyQ',key:'q',bubbles:true})))
}
