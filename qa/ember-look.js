const pre=process.env.PREFIX||'ember'
await ev(()=>{document.querySelector('#fleet [data-ship="6"]').click();qa.sim(40);qa.show(58681,0,10)})
const snaps=(process.env.FRAMES||'35 76 112 143 167 195 217 243 269 289 312 339 376 401 427 453 491 524 554 581 611 655 698 732').split(' ').map(Number)
let prior=0
for(const frame of snaps){
  await page.evaluate(n=>qa.sim(n),frame-prior);prior=frame
  await shot(pre+'-'+frame)
}
if(!process.env.SKIPROCK){
for(const [n,x,h,f] of [[0,0,6,false],[1,49,3,false],[2,-47,4,false],[3,61,.67,false],[4,-61,.67,false],[5,79,3,true],[6,-79,4,true]]){
 await page.evaluate(([x,y,free])=>{qa.show(48020,x,y,0,0,0,free);qa.sim(192);qa.place({x,y})},[x,h,f])
 await shot(pre+'-rock-'+n)
}
}
console.log('ready', await ev(()=>qa.canvas))