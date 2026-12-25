// Signed clearance at impact, the physical seam sampled by the projectiles,
// and the same function in GLSL. Measurements are in pilot-plane metres.
const {cos,sin,hypot,abs,atan2,round,PI,sqrt,min,max,acos}=Math
const cell=(x,w)=>x-round(x/w)*w
const hex=(x,y)=>max(abs(x),abs(x)*.5+abs(y)*.8660254038)
export function formCast(r,shape,idx,kind){
  // At the two boundaries always lean inwards. In the open, cut across
  // sustained horizontal movement on alternate beats of a combination.
  const s=abs(r.x)>34?-Math.sign(r.x):
      idx%3!==1&&abs(r.vx)>6?-Math.sign(r.vx):idx%2?-1:1
  const up=r.y<24?1:-1,sign=idx%2?-1:1
  let angle=0,radius=0,slope=0,spin=0
  let x=r.x,y=r.y,u=0,v=0
  switch(shape){
   case 13:
      x+=s*13.42;angle=.218*s*up;slope=(kind==='fishhook'?-.926:1)*s*6.23
      spin=.451*up
      break
   case 14:
      slope=kind==='braid'?-.216:.163
      angle=-.361*s*up;radius=kind==='braid'?12.13:10.83
      v=up*radius;spin=-.37*s
      break
   case 15:
      angle=atan2(.513*up,s);radius=kind==='blossom'?15.42:14.86
      slope=kind==='blossom'?-4.16:5.21
      u=radius+slope;spin=1.16*sign
      break
   case 16:
      x+=s*12.17;y+=up*6.03
      angle=kind==='orbits'?-.261*s*up:.314*s*up
      radius=25.75;slope=kind==='orbits'?.728:1.18;spin=.743*s
      break
   case 17:
      angle=.38*s*up;radius=12.6;slope=.376;u=s*radius;spin=.584*sign
      break
   case 18:
      angle=(kind==='fanout'?.691:.19)*s*up
      radius=kind==='fanout'?12.27:14.47;slope=kind==='fanout'?.55:.264
      u=s*radius;spin=-.51*sign
      break
   case 19:
      angle=atan2(.59*up,s);radius=16.63;slope=kind==='crown'?9.88:6.38
      u=radius;spin=.928*sign
      break
   case 20:
      slope=kind==='vortex'?-.0368:.0417
      angle=atan2(.574*up,s)+14.37*slope
      u=14.37*cos(14.37*slope);v=-14.37*sin(14.37*slope)
      spin=1.14*sign
      break
   case 21:
      x+=s*12.49;angle=.16*up*s;slope=.931*s;radius=25.5;spin=-.571*sign
      break
   case 22:
      x+=s*11.8;y+=up*7.22
      radius=25.8;slope=19.27;angle=kind==='chess'?-.407:.497;spin=.697*sign
      break
   case 23:
      x+=s*10.847;y+=up*2.74;angle=atan2(.419*up,s)
      radius=9.77;slope=7.09;u=5.89;spin=-1.153*sign
      break
   case 24:
      angle=atan2(.52*up,s);slope=1.73;radius=17.81;u=radius;spin=.94*sign
      break
   case 25:
      x+=s*13.26;angle=.147*s*up;radius=27.7;slope=6.17*s
      spin=.57*sign
      break
   case 26:
      angle=atan2(.43*up,s);radius=kind==='honeycomb'?13.61:16.24
      u=radius;spin=.867*sign
      break
   default:throw Error('Unknown night form '+shape)
  }
  const nx=cos(angle),ny=sin(angle)
  return {shape,x,y,nx,ny,angle,side:s,up,radius,slope,spin,goal:{x:x+nx*u-ny*v,y:y+ny*u+nx*v}}
}
export function formClear(a,X,Y,R,w){
  const m=a.slope,d=a.radius
  switch(a.shape){
    case 13:return w-abs(X-m*(1-cos(Y*.126)))
    case 14:return w-abs(abs(Y-4.31*sin(m*X))-d)
    case 15:return w-abs(R-d-m*cos(3*atan2(Y,X)))
    case 16:return w-hypot(cell(X,d),Y*m)
    case 17:return w-abs(abs(X)-sqrt(m*Y*Y+d*d))
    case 18:return w-abs(abs(X)-d-m*abs(Y))
    case 19:return min(w-abs(R-d),abs(X)-m)
    case 20:return .5*R*abs(cos(2*(atan2(Y,X)+R*m)))-w
    case 21:return w-abs(X-m*abs(cell(Y,d)))
    case 22:return w-max(abs(cell(X,d)),1.17*abs(cell(Y,m)))
    case 23:return min(w-R,hypot(X+m,Y)-d)
    case 24:return w-abs(hypot(X,Y*m)-d)
    case 25:return w-abs(cell(X-m*sin(.148*Y),d))
    case 26:return w-abs(hex(X,Y)-d)
  }
}
export function formEdge(a,i,n,h,s,q,w,point){
  const d=a.radius,m=a.slope,k=i%4<2?-1:1,C=cos(q),S=sin(q)
  switch(a.shape){
    case 13:return point(m*(1-cos(.126*s))+h*w,s)
    case 14:return point(s,4.31*sin(m*s)+k*(d+h*w))
    case 15:{
       const R=d+m*cos(q*3)+h*w
       return point(R*C,R*S)
    }
    case 16:return point((i%5-2)*d+w*C,w*S/m)
    case 17:return point(k*(sqrt(m*s*s+d*d)+h*w),s)
    case 18:return point(k*(d+m*abs(s)+h*w),s)
    case 19:{
       if(i%5===0){
          const x=sqrt((d-w)**2-m*m),y=sqrt((d+w)**2-m*m)
          return point(k*m,h*(x+(y-x)*(i+.5)/n))
       }
       const R=d+h*w,b=(q-PI)*acos(m/R)/PI
       return point(k*R*cos(b),R*sin(b))
    }
    case 20:{
       const R=2*w+abs(s),b=.5*(PI*(Math.floor(i/2)%4)+h*acos(2*w/R))-m*R
       return point(R*cos(b),R*sin(b))
    }
    case 21:return point(m*abs(cell(s,d))+h*w,s)
    case 22:{
       const R=w/max(abs(C),abs(S)),index=i%9
       return point((index%3-1)*d+R*C,(Math.floor(index/3)-1)*m+R*S/1.17)
    }
    case 23:{
       const K=(d*d-w*w-m*m)/(2*m),o=h>0?m:0,R=h>0?d:w
       const b=(q-PI)*acos((K+o)/R)/PI
       return point(R*cos(b)-o,R*sin(b))
    }
    case 24:return point((d+h*w)*C,(d+h*w)*S/m)
    case 25:return point((Math.floor(i/2)%5-2)*d+m*sin(.148*s)+h*w,s)
    case 26:{
       const R=(d+h*w)/hex(C,S)
       return point(R*C,R*S)
    }
  }
}

// The preview ribbons rotate down onto the committed seam. The opaque red
// and cyan guide always indicates the final coordinates, even during a turn.
export const formFormula=`
   else if(shape<13.5)D=band-abs(q.x-slope*(1.-cos(q.y*.126)));
   else if(shape<14.5)D=band-abs(abs(q.y-4.31*sin(slope*q.x))-radius);
   else if(shape<15.5)D=band-abs(R-radius-slope*cos(3.*atan(q.y,q.x+.000001)));
   else if(shape<16.5)D=band-length(vec2(mod(q.x+.5*radius,radius)-.5*radius,q.y*slope));
   else if(shape<17.5)D=band-abs(abs(q.x)-sqrt(slope*q.y*q.y+radius*radius));
   else if(shape<18.5)D=band-abs(abs(q.x)-radius-slope*abs(q.y));
   else if(shape<19.5)D=min(band-abs(R-radius),abs(q.x)-slope);
   else if(shape<20.5)D=.5*R*abs(cos(2.*(atan(q.y,q.x+.000001)+R*slope)))-band;
   else if(shape<21.5)D=band-abs(q.x-slope*abs(mod(q.y+.5*radius,radius)-.5*radius));
   else if(shape<22.5)D=band-max(abs(mod(q.x+.5*radius,radius)-.5*radius),1.17*abs(mod(q.y+.5*slope,slope)-.5*slope));
   else if(shape<23.5)D=min(band-R,length(q+vec2(slope,0.))-radius);
   else if(shape<24.5)D=band-abs(length(vec2(q.x,q.y*slope))-radius);
   else if(shape<25.5)D=band-abs(mod(q.x-slope*sin(.148*q.y)+.5*radius,radius)-.5*radius);
   else D=band-abs(max(abs(q.x),abs(q.x)*.5+abs(q.y)*.8660254038)-radius);`
