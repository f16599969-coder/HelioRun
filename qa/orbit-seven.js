const prefix=process.env.MOBILE?'seven-phone':'seven'
for(let id=4;id<7;id++){
 await page.evaluate(id=>{
   document.querySelector('#fleet [data-ship="'+id+'"]').click()
   for(let i=0;i<17;i++)qa.sim(1)
 },id)
 for(const [suffix,angle] of [['aft',.673],['side',1.87],['bow',3.795],['top',-.11]]){
    await page.evaluate(angle=>qa.orbit(angle),angle)
    await shot(prefix+id+'-'+suffix)
 }
}
console.log(await ev(()=>[qa.display,qa.canvas]))
