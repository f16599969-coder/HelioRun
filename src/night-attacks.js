import {formCast,formClear,formEdge,formFormula} from './night-forms.js'
import {clamp} from './noise.js'
import {castStrike,clearance} from './strikes.js'
const {sin,cos,abs,PI,hypot,atan2,min,max,round}=Math
// The numerical shapes below also drive edgePoint and the fragment shader.
// Each pattern has one stable, reachable opening, plus alternative paths.
// The boss commits to a slice of space when it lifts its wings.
// Seconds from the onset of a telegraph to the strike, then half opening
// width in metres. The final four-beat chain has its own tempo.
const attacks={
  wing:['流萤斜掠','fang',1.228,8.3],
  weave:['星丝潮汐',7,1.201,6.36],
  halo:['月茧收束','coil',1.246,5.38],
  nectar:['并蒂双花','pyre',1.214,7.6],
  blade:['折翅回斩','return',.983,8.6],
  prism:['棱镜牢笼',8,1.089,5.72],
  shear:['天经地纬',9,1.056,6.36],
  scissor:['血羽交剪','embers',1.012,5.27],
  lance:['赤翼穿心','mudra',1.034,5.42],
  veil:['镜像光栅',11,1.021,5.16],
  iris:['双瞳轮舞',10,1.003,4.86],
  threads:['幻丝缠身',7,.957,5.11],
  spindle:['六芒割裂','wheel',1.014,4.32],
  moon:['镜月回响','pupil',.956,6.68],
  orchid:['终焉蝶印',12,.921,4.85],
  snare:['四象封禁',9,.873,7.17],
  flare:['烬光合拢',11,.847,4.89],
  well:['星海倒悬','eclipse',.864,4.44],
  dusk:['至暗坠星','pupil',.829,6.38],
  torrent:['断界逆流',7,.878,4.71],
  pulse:['逆鳞反噬',8,.898,5.21],
  twin:['双极坍缩',10,.916,4.4],
  arc:['弦月侧切',13,1.171,5.65],
  fishhook:['回钩月刃',13,.929,4.45],
  tides:['潮生双汐',14,1.191,5.41],
  braid:['赤绫双绞',14,1.021,4.95],
  lotus:['三瓣星莲',15,1.21,5.17],
  blossom:['业火轮回',15,.846,4.22],
  beads:['流珠星门',16,1.189,7.48],
  orbits:['悬镜残像',16,.988,5.68],
  split:['双曲断层',17,1.061,4.96],
  fanout:['血翅开扇',18,1.032,5.48],
  fork:['裂星飞剪',18,.867,4.55],
  interval:['断环日食',19,1.06,5.01],
  crown:['极昼断冕',19,.903,4.38],
  spiral:['幻镰回旋',20,1.028,4.25],
  vortex:['万象涡灭',20,.919,4.92],
  zig:['锯齿虹桥',21,1.003,5.05],
  chess:['九宫迷阵',22,1.041,5.56],
  grid:['禁星牢狱',22,.888,4.92],
  mooncut:['残月吞天',23,.921,10.69],
  ellipse:['斜轨月蚀',24,.995,4.93],
  shafts:['赤雨连廊',25,.999,4.75],
  honeycomb:['六角星茧',26,1.188,5.15],
  bloom:['虚空蜂巢',26,.869,4.26]
}
export const patterns=[
 [['wing'],['weave'],['halo'],['nectar'],['arc','blade'],['lotus'],['beads'],['honeycomb','tides'],['tides','wing'],['nectar','arc']],
 [['prism'],['shear','braid'],['lance','scissor'],['prism','blade'],['fanout','zig'],['interval','split'],['scissor','shafts'],['split','shear'],['braid','lance'],['shafts','interval']],
 [['iris','veil'],['veil','threads'],['spindle','moon'],['chess','orbits'],['fishhook','ellipse'],['spiral','iris'],['moon','chess'],['orbits','fishhook','threads'],['ellipse','spindle','veil'],['threads','spiral']],
 [['orchid','snare'],['well','dusk','mooncut'],['flare','torrent','pulse'],['twin','snare','vortex'],['pulse','dusk','orchid'],['torrent','well','dusk'],['crown','fork','blossom'],['grid','vortex','mooncut'],['bloom','flare','twin'],['blossom','grid','fork'],['mooncut','crown','bloom'],['vortex','twin','flare']]
]
export const sheetRange=f=>4.5+31*(1-f)**1.31
export const nightNames=Object.keys(attacks)
export function makeCast(r,kind,idx,previous=null,rage=false){
 const [name,form,span,size]=attacks[kind],x=r.x,y=r.y
 const s=x>3?-1:x< -3?1:idx%2?-1:1,up=y<24?1:-1
 let a
 if(typeof form==='string'){
    a=castStrike(form,r,idx,form==='pupil'?previous:null)
    if(form==='pyre'&&hypot(a.ports[0].x-a.ports[1].x,a.ports[0].y-a.ports[1].y)<2*size+.8){
       a.ports[1]={x,y:y+17.65*up}
    }
    if(form==='pupil'){
       // The end of a chain is faster. Even a rebound aimed at the old
       // centre must leave room to reverse a full vertical sidestep.
       a.x=clamp(a.x,-60,60);a.y=clamp(a.y,3.4,43)
       const f=min(1,18.65/max(.1,hypot(a.x-x,(a.y-y)*1.65)))
       a.x=x+f*(a.x-x);a.y=y+f*(a.y-y);a.goal={x:a.x,y:a.y}
    }
    if(form==='pupil'&&hypot(a.x-x,a.y-y)<12){
       a.x=x+s*13.4;a.y=y+up*6.1;a.goal={x:a.x,y:a.y}
    }
 }else if(form>=13){
    a=formCast(r,form,idx,kind)
 }else{
    a={x,y,side:s,up,shape:form,radius:0,slope:0}
    let angle=0,dx=0,dy=0
    switch(form){
      case 7:
        a.slope=up*s*(abs(x)>48?-.116:.116)
        a.y+=up*12.2
        dx=0;dy=0
        break
      case 8:
        a.radius=20.6;dx=12*s;dy=up*8.6
        break
      case 9:
        angle=s*up*(abs(x)>52||y>36?-.069:idx%2?.146:-.151)
        dx=s*13;dy=up*10.56
        break
      case 10:
        // Two overlapping arcs, safe only along the lit inner rim.
        a.radius=10.16;a.slope=10.82
        a.y+=up*10.72
        dx=s*(a.radius+a.slope);dy=0
        break
      case 11:
        angle=s*up*(idx%2?.328:-.254)
        a.radius=26.4
        a.x+=s*14.3;a.y+=up*4.14
        break
      case 12:
        angle=atan2(.64*up,s)
        a.radius=15.76
        dx=cos(angle)*20.66;dy=sin(angle)*20.66
        break
    }
    a.nx=cos(angle);a.ny=sin(angle);a.angle=angle
    a.goal={x:a.x+dx,y:a.y+dy}
 }
 a.name=name;a.kind=kind;a.size=size*(rage?([0,5,9,20].includes(a.shape)?1.06:.936):1)
 a.span=span-(rage?.126:0);a.age=0;a.enraged=rage
 return a
}
export function nightClear(a,x,y){
 if(a.shape<7)return clearance(a,x,y)
 const u=x-a.x,v=y-a.y,R=hypot(u,v),w=a.size
 const X=u*a.nx+v*a.ny,Y=v*a.nx-u*a.ny
 if(a.shape>=13)return formClear(a,X,Y,R,w)
 switch(a.shape){
    case 7:return w-abs(v-6.68*sin(a.slope*u))
    case 8:return w-abs(abs(u)+abs(v)-a.radius)
    case 9:return min(abs(X),abs(Y))-w
    case 10:return w-abs(hypot(abs(u)-a.slope,v)-a.radius)
    case 11:return w-abs(X-round(X/a.radius)*a.radius)
    case 12:return w-abs(R-a.radius-4.9*cos(4*atan2(Y,X)))
 }
}
// A direction marker should never point out through a boundary. Around curved
// lanes, consider alternatives a short turn from the pilot, not just goal #1.
export function nightExit(a,r){
 const x=r.x,y=r.y,prefer=a.goal
 const margin=min(2.38,a.size*.48)
 if(nightClear(a,x,y)>margin)return {x,y}
 const score=p=>max(abs(p.x-x),abs(p.y-y)*1.53)+.17*hypot(p.x-x,(p.y-y)*1.42)+
   .066*hypot(p.x,p.y-23)+.09*hypot(p.x-prefer.x,p.y-prefer.y)
 let best=prefer,travel=score(best)
 for(let i=0;i<32;i++){
    const u=cos(PI*i/16),v=sin(PI*i/16)
    for(let j=3;j<28;j+=1.5){
       const X=x+u*j,Y=y+v*j
       if(abs(X)>72||Y<.67||Y>48)break
        if(abs(X)>66&&abs(X)>abs(x)||Y<1.76&&Y<y||Y>45.2&&Y>y)continue
       if(nightClear(a,X,Y)<margin)continue
       const p={x:X,y:Y},s=score(p)
       if(s<travel){best=p;travel=s}
       break
    }
 }
 return best
}
// The seam formulas match the zeroes in nightClear. All local coordinates
// are relative to attack origin; the strike ribbon tracks the player's Z.
export function nightEdge(a,i,n){
 const h=i%2?1:-1,s=((i+.5)/n-.5)*118,q=(i+.5)*2*PI/n,w=a.size
 const point=(x,y)=>[x*a.nx-y*a.ny,x*a.ny+y*a.nx]
 if(a.shape>=13)return formEdge(a,i,n,h,s,q,w,point)
 switch(a.shape){
   case 7:return [s,6.68*sin(a.slope*s)+h*w]
   case 8:{
     const d=(a.radius+h*w)/(abs(cos(q))+abs(sin(q)))
     return [d*cos(q),d*sin(q)]
   }
   case 9:{
     const l=s+(s<0?-w:w)
     return i%4<2?point(l,h*w):point(h*w,l)
   }
   case 10:{
     const d=a.radius+h*w,b=i%4<2?-1:1
     const angle=(q-PI)*(d>a.slope?Math.acos(-a.slope/d)/PI:1)
     return [b*(a.slope+d*cos(angle)),d*sin(angle)]
   }
   case 11:return point((Math.floor(i/2)%5-2)*a.radius+h*w,s)
   case 12:{
     const d=a.radius+4.9*cos(4*q)+w*h
     return point(d*cos(q),d*sin(q))
   }
 }
}
export const nightFormula=`
    if(shape>6.5){
      if(shape<7.5)D=band-abs(p.y-6.68*sin(slope*p.x));
      else if(shape<8.5)D=band-abs(abs(p.x)+abs(p.y)-radius);
      else if(shape<9.5)D=min(abs(q.x),abs(q.y))-band;
      else if(shape<10.5)D=band-abs(length(vec2(abs(p.x)-slope,p.y))-radius);
      else if(shape<11.5)D=band-abs(mod(q.x+.5*radius,radius)-.5*radius);
      else if(shape<12.5)D=band-abs(R-radius-4.9*cos(4.*atan(q.y,q.x+.000001)));
      ${formFormula}
    }
`
