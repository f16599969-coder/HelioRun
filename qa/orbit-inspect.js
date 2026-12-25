const test=async(id,angle)=>{await page.evaluate(({id,angle})=>{
 document.querySelector('#fleet [data-ship="'+id+'"]').click()
 for(let i=0;i<18;i++)qa.sim(1)
 qa.orbit(angle)
},{id,angle});await shot('orbit-'+(process.env.MOBILE?'phone-':'')+id+'-'+Math.round(10*angle))}
for(const [id,a] of [[2,.65],[1,1.58],[0,3.52],[3,4.79]])await test(id,a)
console.log(await ev(()=>qa.display))