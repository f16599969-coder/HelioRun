const pre=process.env.PREFIX||'bank'
await ev(()=>{document.querySelector('#fleet [data-ship="6"]').click();qa.sim(40)})
let worst=1
for(const [x,y] of [[0,44],[0,29],[0,.67],[-65,42],[65,4]]){
 await page.evaluate(([x,y])=>qa.show(58681,x,y),[x,y])
 let prior=0
 for(const frame of [198,269,384,494,543,563]){
    let q=await page.evaluate(n=>{
       qa.sim(n)
       let box=document.querySelector('#gunSight g circle').getBoundingClientRect()
       return [ (box.x+box.width/2)/innerWidth,(box.y+box.height/2)/innerHeight,qa.display.rotation[0]]
    },frame-prior)
    prior=frame
    if(q[0]<.027||q[0]>.973||q[1]<.19||q[1]>.581)console.log('check',x,y,frame,q)
    worst=Math.min(worst,q[0],1-q[0],q[1],.779-q[1])
    await shot(pre+'-'+x+'-'+Math.round(y)+'-'+frame)
 }
}
console.log('margin',worst)
