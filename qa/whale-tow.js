const A=require('node:assert/strict'),id=process.env.ID||'tow',errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
page.on('pageerror',m=>errors.push(m.message))
const sim=async (n,key)=>{
 const v=await page.evaluate(n=>{qa.sim(n);const {x,y,s,world,mission:m,velocity}=qa.state
 return [Math.round(x),+y.toFixed(1),Math.round(s),+m.ice.toFixed(2),m.hooked,m.cut,+m.pod?.jump?.toFixed(2)||0,Math.round(velocity),m.surges]},n)
 console.log(key,v.join(' '))
 if(key)await shot(id+'-'+key)
}
await ev(()=>{document.querySelector('[data-ship="1"]').click();qa.show(31580,11,8.5)})
await sim(3,'a')
await page.keyboard.down('s');await sim(23,'b');await page.keyboard.up('s')
await sim(81,'c')
await sim(27,'d')
await page.keyboard.down('Space');await sim(40,'e');await page.keyboard.up('Space')
await sim(77,'f')
await page.keyboard.down('s');await sim(35,'g');await page.keyboard.up('s')
while(!await ev(()=>qa.state.mission.pod?.jump>0||qa.state.s>32060))await ev(()=>qa.sim(2))
for(let i=0;i<26;i++)await sim(10,'n'+i)
await sim(97,'exit')
A.equal(await ev(()=>qa.state.mission.cut),1)
A.equal(await ev(()=>qa.state.mission.surges),1)
A.deepEqual(errors,[])