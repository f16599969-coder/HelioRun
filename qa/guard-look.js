const prefix=process.env.PREFIX||'view12'
await page.waitForTimeout(750)
for(let i=9;i<12;i++){
 await page.evaluate(i=>{
    document.getElementById('back').click()
    document.querySelector('#fleet [data-ship="'+(i-5)+'"]').click()
    document.getElementById('beyond').click()
    document.querySelector('[data-realm="'+i+'"]').click()
    qa.sim(2)
 },i)
 await shot(prefix+'-chart-'+i)
 await ev(()=>{document.querySelector('#depart').click();qa.sim(309)})
 console.log(await ev(()=>{let r=qa.state;return [r.mode,r.world,r.mini.t,r.x,r.y,r.core,r.mini.target?.label,r.ship,qa.canvas]}))
 await shot(prefix+'-boss-'+i)
 await ev(()=>qa.sim(68))
 await shot(prefix+'-warn-'+i)
 await ev(()=>{document.getElementById('back').click();qa.sim(1)})
}
