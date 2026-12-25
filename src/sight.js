import * as T from 'three'
import {sockets} from './duel.js'
import {clamp} from './noise.js'
const NS='http://www.w3.org/2000/svg'
const names={'-1':'左翼',1:'右翼',2:'星冠',3:'主眼'}
function svg(parent,tag,attrs){
 const el=document.createElementNS(NS,tag)
 for(const k in attrs)el.setAttribute(k,attrs[k])
 parent.appendChild(el)
 return el
}
const at=(e,x,y,k=1)=>e.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') scale('+k.toFixed(3)+')')
function targetRing(root){
 const g=svg(root,'g',{'stroke-linecap':'round',fill:'none'})
 const ghost=svg(g,'circle',{r:25,stroke:'#011425','stroke-width':4,opacity:.68})
 const ring=svg(g,'circle',{r:25,stroke:'currentColor','stroke-width':2.55,pathLength:100,transform:'rotate(-90)'})
 const brackets=svg(g,'path',{stroke:'currentColor','stroke-width':2,d:'M-18 -27Q-27 -22 -30 -12M18 -27Q27 -22 30 -12M-18 27Q-27 22 -30 12M18 27Q27 22 30 12'})
 svg(g,'path',{d:'M-32 0h11m42 0h11M0 -30v9m0 42v9',stroke:'currentColor','stroke-width':2})
 const dot=svg(g,'path',{d:'M0 -4L4 0 0 4 -4 0Z',fill:'#fff'})
 const leader=svg(g,'path',{fill:'none',stroke:'currentColor','stroke-width':1.27,opacity:.9})
 const tag=svg(g,'g',{transform:'translate(0 -45)'})
 svg(tag,'rect',{x:-39,y:-11,width:78,height:21,rx:4,fill:'#050f21',opacity:.84})
 const text=svg(tag,'text',{y:5,'text-anchor':'middle',fill:'currentColor','font-size':13,'font-weight':700})
 const hit=svg(g,'path',{d:'M-14 -14L-7 -7M14 -14L7 -7M-14 14L-7 7M14 14L7 7',stroke:'#fff','stroke-width':3})
 const blast=svg(g,'circle',{r:32,stroke:'#dcffff','stroke-width':1.2})
 return {g,ring,brackets,dot,tag,text,hit,blast,leader}
}
// Project the pilot and its safest exit into the attack plane itself.
// A normal target reticle is much farther away than an approaching blade.
function approach(root,project){
 const g=svg(root,'g',{'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'})
 const path=svg(g,'path',{stroke:'#6affef','stroke-width':2.32,'stroke-dasharray':'4 8'})
 const marker=svg(g,'g',{stroke:'#88ffef','stroke-width':2.54})
 svg(marker,'path',{d:'M-18 0l6 -6m-6 6l6 6M18 0l-6 -6m6 6l-6 6M0 -18l-6 6m6 -6l6 6M0 18l-6 -6m6 6l6 -6'})
 svg(marker,'circle',{r:3.11,fill:'#9afff9',stroke:'none'})
 const axis=svg(g,'g',{})
 const arrow=svg(axis,'path',{d:'M22 -6l11 6 -11 6 2 -6Z',fill:'#84fff0',stroke:'#011528','stroke-width':1.28})
 const target=svg(g,'g',{})
 svg(target,'circle',{r:14.1,fill:'#091329',opacity:.592,stroke:'#071428','stroke-width':3.35})
 svg(target,'circle',{r:13.6,stroke:'#fff','stroke-width':1.34,opacity:.29})
 const notch=svg(target,'circle',{r:17.36,stroke:'#110e24','stroke-width':4.41,opacity:.81,pathLength:100,transform:'rotate(-90)'})
 const zone=svg(target,'circle',{r:17.36,stroke:'#ffdc70','stroke-width':2.53,pathLength:100,transform:'rotate(-90)'})
 const clock=svg(target,'circle',{r:13.6,stroke:'currentColor','stroke-width':2.42,pathLength:100,transform:'rotate(-90)'})
 svg(target,'circle',{r:3.63,stroke:'#071224','stroke-width':1.26,fill:'currentColor'})
 const hint=svg(target,'g',{})
 svg(hint,'rect',{x:-22,y:21,width:44,height:18,rx:5,fill:'#030f1f',opacity:.86})
 const title=svg(hint,'text',{y:34,'text-anchor':'middle',fill:'currentColor','font-size':12,'font-weight':800})
 function hide(){g.style.display='none'}
 function draw(r,cam,info,touch){
   if(!info.plane)return
   g.style.display=''
   const s=r.s+info.plane,scale=clamp(Math.min(innerWidth/1350,innerHeight/766),.84,2.41)
   const [x,y]=project({x:r.x,y:r.y,s},cam)
   const k=info.open?1.09+.14*Math.cos(19.37*r.seconds):1
   g.style.color=info.open?'#ffdc70':info.color
   at(target,x,y,scale*k)
   clock.setAttribute('stroke-dasharray',100*info.bar+' 100')
   notch.style.display=zone.style.display=info.beat?'':'none'
   if(info.beat){
      const length=100*info.beat,part='0 '+(100-length)+' '+length+' 0'
      zone.setAttribute('stroke-dasharray',part)
      notch.setAttribute('stroke-dasharray',part)
      zone.setAttribute('opacity',info.open?1:.82)
      zone.setAttribute('stroke',info.primed?'#fff5c7':'#ffce57')
   }
   marker.style.display=path.style.display=axis.style.display=info.goal?'':'none'
   hint.style.display=info.open?'':'none'
   if(info.open)title.textContent=info.primed?'已锁定':touch?'反击':'Shift'
   if(info.goal){
      const [u,v]=project({...info.goal,s},cam)
      const dx=u-x,dy=v-y,L=Math.max(.001,Math.hypot(dx,dy)),a=dx/L,b=dy/L
      const dist=Math.max(0,Math.min(L,a>0?(innerWidth*.935-x)/a:a<0?(innerWidth*.065-x)/a:L,
            b>0?(innerHeight*.855-y)/b:b<0?(innerHeight*.176-y)/b:L))
      const endX=x+dist*a,endY=y+dist*b
      axis.setAttribute('transform','translate('+x+' '+y+') rotate('+Math.atan2(dy,dx)*180/Math.PI+') scale('+scale+')')
      at(marker,endX,endY,scale)
      marker.style.display=dist>60*scale?'':'none'
      path.style.display=dist>92*scale?'':'none'
      path.setAttribute('d','M'+(x+a*37*scale)+' '+(y+b*37*scale)+'L'+(endX-a*23*scale)+' '+(endY-b*23*scale))
      path.setAttribute('stroke-dashoffset',-r.seconds*36)
      path.setAttribute('stroke-width',1.81*scale)
   }
 }
 return {draw,hide}
}
// Screen picking and HUD use the exact projection used for the boss mesh.
export function gunsight(){
 const root=svg(document.getElementById('instruments'),'svg',{id:'gunSight','aria-hidden':'true'})
 const guide=svg(root,'path',{fill:'none',stroke:'#fff4cc','stroke-dasharray':'3 7','stroke-linecap':'round',opacity:.9})
 const center=svg(root,'path',{d:'M-15 0h8m14 0h8M0 -15v8m0 14v8M0 -3L3 0 0 3 -3 0Z',stroke:'#fff',fill:'#fff','stroke-width':1.6})
 const rings=[targetRing(root),targetRing(root),targetRing(root)]
 const feedback=svg(root,'text',{'font-style':'italic','font-size':19,'font-weight':800,'text-anchor':'middle',fill:'#fff'})
 const temp=new T.Vector3(),points=[],lane=approach(root,project)
 function project(v,camera){
    const p=temp.set(v.x,v.y,-v.s).project(camera)
    return [(1+p.x)*.5*innerWidth,(1-p.y)*.5*innerHeight]
 }
 function pick(x,y,touch=false){
   let best=null,distance=Infinity
   for(const p of points){
     const delta=Math.hypot(p.x-x,p.y-y)
     if(delta>Math.max(touch?33:20,p.r*(touch?1.75:1.36))||delta>=distance)continue
     distance=delta;best={key:p.key,precise:delta<=Math.max(touch?13:8,p.r*.53)}
   }
   return best
 }
 function update(r,camera,play){
   const d=r.duel||r.dragon||r.mini||r.relay
   lane.hide();points.length=0
   const show=!!(play&&d&&r.core&&!d.grace&&d.target)
   root.style.display=show?'block':'none'
   if(!show)return
   const W=innerWidth,H=innerHeight
   root.setAttribute('viewBox','0 0 '+W+' '+H)
   const scale=clamp(Math.min(W/1430,H/810),.805,2.4),q=d.target
   const [ax,ay]=project({x:r.x,y:r.y,s:q.s},camera)
   const spots=r.dragon||r.mini||r.relay?d.spots:sockets(r)
   const [tx,ty]=project(q,camera)
   const assist=!q.locked&&!r.nova&&!r.barrier
   at(center,ax,ay,scale)
   center.style.display=assist?'':'none'
   const L=Math.hypot(tx-ax,ty-ay)||1
   const dx=(tx-ax)/L,dy=(ty-ay)/L
   guide.style.display=assist&&L>54*scale?'':'none'
   guide.setAttribute('d','M'+(ax+dx*19*scale)+' '+(ay+dy*19*scale)+'L'+(tx-dx*36*scale)+' '+(ty-dy*36*scale))
   guide.setAttribute('stroke-width',1.5*scale)
   const last=d.lastHit
   feedback.style.display='none'
   for(let j=0;j<rings.length;j++){
     const a=rings[j],p=spots[j]
     a.g.style.display=p?'':'none'
     if(!p)continue
     const active=p.key===q.key,locked=active&&q.locked&&!r.barrier
     const [x,y]=project(p,camera)
     const fire=r.world===11&&r.mini&&p.key===15
     const eye=r.world===8&&p.key===4
     const small=fire||eye||r.world===8&&p.key===7||r.world===14||r.world===13||r.world===15
     const size=scale*(active?(eye?.65:small?.802:1):.77)
     const hit=last?.side===p.key?clamp(1-last.age/.22):0
     const color=r.barrier?'#d5bdff':r.nova&&r.ship?'#b7f2ff':locked?'#70ffeb':active?'#ffda85':'#fef4d8'
     // Keep the same pick area even with the smaller sternum marker.
     points.push({x,y,r:25*(small?scale:size),key:p.key})
     at(a.g,x,y,size)
     a.g.style.color=color;a.g.style.opacity=active?'1':'.69'
     a.dot.style.display=locked?'':'none'
     a.brackets.style.display=active?'':'none'
     a.ring.setAttribute('stroke-dasharray',(Math.max(0,p.hp)/p.cap*100)+' 100')
     a.tag.style.display=active?'':'none'
     a.leader.style.display=small&&active?'':'none'
     if(small){
        const side=x+159*size>W?-1:1,h=eye?-1:1
        a.leader.setAttribute('d','M'+(19*side)+' '+(23*h)+'l'+(13*side)+' '+(15*h)+'h'+(14*side))
        at(a.tag,side*(eye?98:88),h*38,eye?1.326:1.096)
     }else at(a.tag,0,-45)
     const label=r.barrier?'护盾':p.label||names[p.key]
     const hp=Math.max(0,p.hp)
     a.text.textContent=label+'  '+hp
     a.hit.style.opacity=hit
     a.blast.style.opacity=hit*.88
     a.blast.setAttribute('r',27+(1-hit)*15)
     if(last?.side!==p.key||last.age>.39)continue
     feedback.style.display=''
     const off=x>W-100*scale?-1:1
     feedback.setAttribute('fill',last.critical?'#9bffff':'#fff')
     feedback.textContent=(last.critical?'✦ ':'')+'−'+last.amount
     at(feedback,x+off*(fire?85:58)*scale,y+(fire?5:-13)*scale-last.age*47*scale,scale*(1+hit*.21))
     feedback.style.opacity=clamp((.39-last.age)/.14)
   }
 }
 return {pick,update,approach:lane.draw}
}
