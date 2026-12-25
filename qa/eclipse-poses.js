// Discrete posed tableaux only. The frame clock is off and no pilot is attached.
const {aim,nightHP}=await import('../src/empress.js')
const {newRun}=await import('../src/course.js')
const {makeCast}=await import('../src/night-attacks.js')
const label=process.env.LABEL||'eX',bounds=[1,2,3].map(()=>[1,0,1,0])
const cases=[]
for(const h of [1,2,3]){
 for(const x of [-72,72])for(const y of [.67,48])for(const index of [0,1,2,3]){
   const r=newRun(false,15),d=r.mini,slot=(index%3)-1
   const t=[2.54,4.31,11.18,26.37][index]
   Object.assign(r,{phase:h,x,y,ship:10,velocity:224,seconds:t+98,s:112000,autoMax:true,max:1,boost:1,
      vx:(index%2?1:-1)*51,vy:(y>10?-1:1)*29,core:nightHP.slice(h).reduce((n,v)=>n+v)})
   Object.assign(d,{t,phaseTime:4.13,grace:0,wingL:nightHP[1]/2,wingR:nightHP[1]/2,
      guard:h===3?2:0,trueSlot:slot})
   if(index>1){
      d.attack=makeCast(r,['','prism','spiral','crown'][h],index,null,false)
      d.attack.age=d.attack.span*.44
      d.attack.total=d.attack.step=1
   }
   if(index===2)r.rift={age:1.262,world:15,at:r.s-287,beat:2}
   aim(r,{})
   const spots=await page.evaluate(u=>{
      qa.still(u,u.mini.t)
      return Array.from(document.querySelectorAll('#gunSight > g')).slice(0,u.mini.spots.length).map(g=>{
         const tr=g.transform.baseVal.getItem(0).matrix
         return [tr.e/innerWidth,tr.f/innerHeight]
      })
   },r)
   const b=bounds[h-1]
   for(const [u,v] of spots){
      b[0]=Math.min(b[0],u);b[1]=Math.max(b[1],u)
      b[2]=Math.min(b[2],v);b[3]=Math.max(b[3],v)
      if(u<.029||u>.971||v<.059||v>.933)cases.push([h,x,y,index,u,v])
   }
   if(index===3||index===2&&y<1)await shot(label+h+(x<0?'L':'R')+(y<1?'D':'U')+index)
 }
}
console.log('Weak point centres in normalized frame',bounds.map(row=>row.map(x=>Math.round(1000*x)/10)),cases.length,JSON.stringify(cases.slice(0,3)))
