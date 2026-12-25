// Static fixtures only: no pilot, pointer, game ticks or advancing clock.
const {newRun}=await import('../src/course.js')
const {aim,nightHP}=await import('../src/empress.js')
const {makeCast,nightNames,patterns}=await import('../src/night-attacks.js')
const {novaTime}=await import('../src/weapons.js')
const assert=require('node:assert/strict')
const tests=[
 [0,4.14,0,11], [1,6.79,4,21,'prism'], [2,8.373,0,13], [3,4.769,-5,13,'orchid'],
 [3,11.715,11,18,null,1.27,1.49], [3,9.604,0,35,'twin',3.23], [1,16.537,0,37],
 [3,5.67,-24,.67], [3,8.371,0,14,null,2.22,null,0],
 [2,4.75,4,22,'veil',2.18], [3,6.731,1,13,'torrent'], [0,3.76,0,11,null,1.49,1.103],
 [1,4.611,0,37,'scissor'], [3,6.173,0,13,'well'], [0,8.611,0,6,'halo'], [2,7.316,0,21,'iris',null,null,2,-1],
 [3,7.381,0,11,null,null,null,2,0,1.86],[3,7.381,0,11,null,null,null,2,0,3.14],
 [2,4.28,3,23,'moon'], [2,7.495,3,22,'moon'], [3,4.32,0,13,'snare',1.44], [3,6.27,2,23,'snare',1.41]
]
const label=process.env.LABEL||'hud'
for(const j of (process.env.ZONE||'0,1,2,3,4,5,6,7').split(',')){
 if(+j===22||+j===23){
   const r=newRun(false,4)
   Object.assign(r,{ship:10,x:9,y:18,s:22811,velocity:224,autoMax:true,phase:1,seconds:21.53,max:1,boost:1,core:58})
   if(+j===23)r.rift={age:1.056,world:4,at:r.s-65,beat:1,impact:.69}
   await page.evaluate(v=>qa.still(v,5.341),r)
   await page.waitForTimeout(220)
   await shot(label+j)
   continue
 }
 const fresh=+j>=30?nightNames[(+j-30)%nightNames.length]:null
 const form=fresh?patterns.findIndex(row=>row.flat().includes(fresh)):0
 const [h,t,x,y,attack,rift,nova,guard=2,slot=0,dead=0]=fresh?
    [form,5.6+(+j%15)*.37,+j%3*4-4,14+5*(+j%4),fresh,null,null,2,+j%3-1]:
    tests[+j>=24?[0,6,2,3,8,0][+j-24]:+j]
 const r=newRun(false,15),ship=(Number(process.env.HULL)||11)-1,d=r.mini
 Object.assign(r,{phase:h,ship,x,y,autoMax:h>0,max:h?1:0,boost:h?1:0,velocity:h?224:77,seconds:8.41+t,
   core:nightHP.slice(h).reduce((n,v)=>n+v),points:h*16623,s:82080+Math.round(223.4*t)})
 Object.assign(d,{t,grace:0,phaseTime:6.43,wingL:nightHP[1]/2,wingR:nightHP[1]/2,guard:h===3?guard:0,shieldDown:guard?0:3.64,trueSlot:slot})
 if(attack){
   const rage=!!fresh&&h===3
   if(rage)r.core=Math.round(nightHP[3]*.124)
   const a=d.attack=makeCast(r,attack,4,null,rage)
   a.age=a.span*.739;a.total=2;a.step=1
   if(fresh){a.age=a.span*(+j%3===2?.331:+j%3===1?.631:.827);a.enraged=rage;a.total=rage?4:2;a.step=rage?3:2}
   else if(+j>=18){r.x=a.goal.x;r.y=a.goal.y;a.age=a.span-.208;if(+j%2)d.shiftAt=d.t-.061}
 }
 if(rift){r.rift={age:rift,world:15,at:r.s-224*rift,beat:2,impact:rift-.23};r.riftCD=38-rift}
 if(nova){r.nova=novaTime-nova;r.novaCount=1;r.charge=0}
 if(+j>=24&&+j<30)r.studyShot={power:+j%2?2:1,age:[.058,.103,.13,.162,.179,.217][+j-24]}
 aim(r,{})
 if(dead){
   const b=d.body
   d.fall={x:b.x,y:b.y,depth:b.s-r.s,pitch:b.pitch,roll:b.roll,yaw:b.yaw,scale:b.scale,beat:b.beat}
   d.dead=dead
   const {mothPose}=await import('../src/moth-flight.js')
   d.body=mothPose(r);d.target=d.real=null;d.spots=[];r.core=0
 }
 await page.evaluate(v=>qa.still(v,v.mini.t),r)
 const errors=await ev(()=>document.body.innerText.match(/undefined|NaN|Infinity/g))
 assert.equal(errors,null)
 if(!Number(j))await page.waitForTimeout(350)
 await shot(label+j)
}
console.log('Static HUD',label)
