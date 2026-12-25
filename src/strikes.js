import {clamp} from './noise.js'
const {PI,hypot,sin,cos,min,max,abs,atan2,round}=Math
// Negative distance means danger. Freeze the impact geometry when the
// boss commits, so neither a faster hull nor a late dodge moves the exit.
export const strikes={
 fang:   {shape:0,name:'龙牙斜斩',span:2.13,size:7.1},
 return: {shape:0,name:'龙尾回扫',span:1.73,size:6.6},
 coil:   {shape:1,name:'盘龙锁月',span:2.48,size:5.9},
 fan:    {shape:2,name:'千羽开屏',span:2.26,size:6.25},
 pyre:   {shape:3,name:'双凤火眼',span:2.29,size:8.61},
 embers: {shape:2,name:'回焰夹击',span:1.82,size:5.46},
 mudra:  {shape:4,name:'合掌天隙',span:2.34,size:6.65},
 wheel:  {shape:5,name:'六道轮回',span:2.36,size:3.74},
 eclipse:{shape:1,name:'黑日吞星',span:2.18,size:4.62},
 pupil:  {shape:6,name:'天目返照',span:1.93,size:7.2}
}
export function castStrike(kind,r,index,origin=null,enraged=false){
 const spec=strikes[kind]
 const side=r.x>4?-1:r.x< -4?1:index%2?-1:1,up=r.y<21?1:-1
 const a={...spec,x:r.x,y:r.y,kind,side,up,dir:side,angle:0,span:spec.span,
          radius:spec.size,r:spec.size,enraged,entry:0}
 if(enraged){a.span-=.129;a.size*=spec.shape===5?1.08:.94}
 // The preferred route always points inwards at the soft edges of the world.
 switch(a.shape){
   case 0:{
     const reversed=kind==='return'
     a.angle=(reversed?-.78:.78)*up*side
     a.goal={x:a.x+side*(reversed?18:13),y:reversed?a.y:a.y+up*11}
     break
   }
   case 1:{
     a.radius=kind==='coil'?16.8:17.6
     a.goal={x:a.x+side*a.radius*.8,y:a.y+up*a.radius*.6}
     break
   }
   case 2:{
     a.y+=up*(kind==='fan'?13:11.6)
     a.slope=-up*(kind==='fan'?.48:.62)
     a.goal={x:a.x+side*8,y:a.y+a.slope*8}
     break
   }
   case 3:{
     a.ports=[{x:a.x+side*15,y:a.y+up*8.1},{x:a.x-side*15,y:a.y+up*8.1}]
     // At boundaries, fold the outside window in towards the hangar side.
     if(abs(a.ports[1].x)>57)a.ports[1]={x:a.x-side*min(3,66-abs(a.x)),y:a.y+up*17}
     a.goal=a.ports[0]
     break
   }
   case 4:{
     a.angle=.834*side*up
     a.x+=side*11.4;a.y+=up*10.5
     a.goal={x:a.x,y:a.y}
     break
   }
   case 5:{
     a.angle=atan2(up*.74,side)+.13*sin(index*3.732)
     a.goal={x:a.x+cos(a.angle)*17.7,y:a.y+sin(a.angle)*17.7}
     break
   }
   case 6:{
     // The second hit closes the previous ring from the outside.
     if(origin){
       a.x=origin.x;a.y=origin.y
       const dist=hypot(a.x-r.x,a.y-r.y)
       if(dist>21.5){
         a.x=r.x+(origin.x-r.x)*21.5/dist
         a.y=r.y+(origin.y-r.y)*21.5/dist
       }
     }else{a.x+=side*13;a.y+=up*7}
     a.goal={x:a.x,y:a.y}
   }
 }
 a.nx=cos(a.angle);a.ny=sin(a.angle)
 return a
}
export function clearance(a,x,y){
 const u=x-a.x,v=y-a.y,w=a.size
 switch(a.shape){
   case 0:return abs(u*a.nx+v*a.ny)-w
   case 1:return w-abs(hypot(u,v)-a.radius)
   case 2:return w-abs(v-a.slope*abs(u))
   case 3:return w-min(...a.ports.map(q=>hypot(x-q.x,y-q.y)))
   case 4:return w-abs(u*a.nx+v*a.ny)
   case 5:{
     const dx=u*a.nx+v*a.ny,dy=-u*a.ny+v*a.nx
     return min(abs(.5*dx+.8660254*dy),abs(.5*dx-.8660254*dy),abs(dx))-w
   }
   case 6:return w-hypot(u,v)
 }
}
// Choose a reachable arc, retaining the player's direction if a dodge is
// already in progress. A far-side route is never forced on the player.
export function opening(a,x,y){
 if(a.shape===3){
   let [p,q]=a.ports
   return hypot(x-p.x,y-p.y)<=hypot(x-q.x,y-q.y)+1.2?p:q
 }
 if(a.shape===2){
   const dy=a.y+a.slope*abs(x-a.x)
   if(dy>=3.4&&dy<39.7)return {x,y:dy}
 }
 if(a.shape===5||a.shape===1){
   const dx=x-a.x,dy=y-a.y
   if(hypot(dx,dy)>6){
     const step=PI/3,angle=atan2(dy,dx)
     const dir=a.shape===1?angle:round((angle-a.angle)/step)*step+a.angle
     const R=a.shape===1?a.radius:17.7
     const p={x:a.x+cos(dir)*R,y:a.y+sin(dir)*R}
     if(abs(p.x)<52&&p.y>3.1&&p.y<39.5)return p
   }
 }
 if(a.shape===0||a.shape===4){
   const D=(x-a.x)*a.nx+(y-a.y)*a.ny
   const q=a.shape===4?-D:(D< -1.1?-1:abs(D)<=1.1?a.side:1)*(a.size+5)-D
   const p={x:x+a.nx*q,y:y+a.ny*q}
   if(p.y>2.1&&p.y<40&&abs(p.x)<51)return p
 }
 return a.goal
}
export function alertLine(a,r,touch,timer,canCounter=true){
 const safe=clearance(a,r.x,r.y)>=0,goal=opening(a,r.x,r.y)
 const x=goal.x-r.x,y=goal.y-r.y
 const across=abs(x)>abs(y)*1.9,vertical=abs(y)>abs(x)*1.9
 const arrow=across?x>0?'向右 →':'← 向左':vertical?y>0?'↑ 上升':'↓ 下降':
    x>0?y>0?'右上 ↗':'右下 ↘':y>0?'↖ 左上':'↙ 左下'
 const cue=safe?canCounter?(r.thrust?'反击就绪':touch?'按反击':'按 Shift 反击'):'安全　开火':
     ['避斩','进青环','穿羽隙','进青圈','进夹缝','避光刃','回青圈'][a.shape]+' '+arrow
 return {text:a.name+'　'+cue+'　'+max(0,timer).toFixed(1)+' s',
    color:safe?'#88ffe5':'#ffd3a2',bar:clamp(1-timer/a.span),goal:safe?null:goal}
}
