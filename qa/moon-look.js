const pre=process.env.PREFIX||'canyon'
await ev(()=>{document.querySelector('#fleet [data-ship="6"]').click();qa.sim(45)})
let i=0
for(const [s,x,y,free] of [[48876,-59,1],[48039,-85,1,true],[48035,-85,1,true],[48048,-85,1,true],[48869,-59,1],[48881,-59,1],[48899,0,8],[48876,61,1],[48218,0,14,true],[48079,-30,3],[49321,0,6],[48977,49,.67],[48120,-57,6]]){
 await page.evaluate(([s,x,y,free])=>{qa.show(s,x,y,0,0,0,free);qa.place({x,y,s})},[s,x,y,!!free])
 await shot(pre+'-'+(i++))
}