import {skullPoint,skullPorts} from './dragon-flight.js'
import {strikeView} from './strike-view.js'
import * as T from 'three'
import {clamp,mix,smooth,rng} from './noise.js'
import {node,batch,add,ray,begin,end,light,bright,solid,pulsePlane,tau} from './stagekit.js'
import {dragonSafe,solarPoint,changeTime,unravelAt,unravelTime} from './dragon.js'
const {PI,sin,cos,abs,sqrt,min,max,pow,exp}=Math
const pale=[3.89,2.68,1.13],gold=[2.74,1.093,.139],ember=[2.73,.136,.027],fire=[3.12,.64,.058]
const blue=[.381,1.49,3.35],jade=[.116,1.83,1.37],white=[3.1,3.14,3.25],deep=[.147,.051,.032]
const soft=x=>smooth(clamp(x))
const glowShader=`
 uniform vec3 tint;
 void main(){
   float d=length(p),q=dot(p,p);
   float glint=.14*exp(-abs(p.y)*63.-abs(p.x)*1.71)+.059*exp(-abs(p.x)*32.-abs(p.y)*3.);
   float l=exp(-q*8.)*.22+exp(-q*34.)*.34+glint;
   gl_FragColor=vec4(tint,l*power*(1.-smoothstep(.72,1.,d)));
 }`
const haloShader=`
 uniform float rise,pulse;
 void main(){
   float r=length(p),a=atan(p.y,p.x),x=r-.711;
   float w=sin(19.*a+time*1.91)*.008+cos(12.*a-time*1.12)*.009;
   float sparks=pow(.5+.5*cos(36.*a),10.);
   float s=exp(-130.*abs(x))+.13*exp(-22.*abs(x-w));
   s+=exp(-420.*abs(r-.664))*.48+exp(-191.*abs(r-.849))*.24;
   s+=exp(-190.*abs(r-.816))*.58*step(.26,sin(9.*a+time*.34));
   s+=.25*exp(-43.*abs(r-.785))*step(.36,sin(180.*a-time*.46));
   s+=exp(-139.*abs(r-.742))*.64*step(.27,cos(a*6.-time*.48));
   s+=.33*exp(-11.*abs(x))*sparks;
   float mask=1.-smoothstep(.84,.99,r);
   vec3 hue=mix(vec3(1.31,.47,.104),vec3(2.55,1.44,.392),rise);
   gl_FragColor=vec4(hue,(s+.021*exp(-3.*r))*mask*power*(.61+pulse*.68));
 }`
// A forecast plane at a fixed depth in front of the ship is drawn in
// metres, using the exact snapshot and radius from the simulation. Angular
// ticks show time remaining. Beams themselves are separate world geometry.
const forecastShader=`
 uniform vec2 centre;
 uniform float radius,style,progress,guard,after;
 void main(){
   vec2 v=P.xy-centre;
   float r=length(v),a=atan(v.y,v.x);
   bool circle=style<1.5||style>4.5;
   float edge=r-radius;
   if(!circle){
      vec2 q=abs(v)-radius;
      edge=style<2.5?q.x:style<3.5?q.y:min(q.x,q.y);
   }
   bool gather=style<1.5;
   float area=1.-smoothstep(-.14,.14,edge);
   float f=abs(edge),plate=smoothstep(-18.,0.,edge)*(1.-smoothstep(0.,.09,edge));
   float line=exp(-9.*f),glow=exp(-.72*f);
   float gates=pow(.5+.5*cos(8.*a-.73*time),13.);
   float sweep=1.-smoothstep(0.,.25,abs(edge-5.*(1.-progress)));
   float warning=.53+.47*sin(6.*time+progress*progress*12.);
   float strip=step(.76,fract((v.x+v.y)*.38-time*.28));
   vec3 danger=mix(vec3(1.26,.055,.033),vec3(1.38,.46,.09),warning*.67);
   vec3 hue=gather?(style<.5?vec3(.695,.154,1.48):vec3(.015,1.19,.96)):danger;
   if(gather)hue=mix(hue,vec3(.19,1.27,.899),guard*.94);
   float tell=area*(gather?.033:.069+.034*warning+.026*strip)+plate*.042;
   tell+=line*.66+glow*.227+sweep*.21;
   if(circle){
      float arc=step(.1,cos(a*3.-time*.86));
      tell+=.61*exp(-7.*abs(edge+.72))*arc+gates*exp(-1.1*f)*.58;
      tell+=.33*exp(-10.*abs(edge-1.36))*step(.7,sin(a*60.));
      tell+=.81*exp(-5.*abs(edge+1.51))*step(fract(.25-a/6.2831853),progress);
   }else{
      tell+=.47*exp(-7.*abs(edge+.78))+.24*exp(-2.*abs(edge+1.4))*strip;
   }
   if(style>.5&&style<1.5)tell+=(1.-area)*(.052+.04*warning+.022*strip);
   tell*=1.-smoothstep(26.,56.,r);
   gl_FragColor=vec4(hue,power*tell*(.78+.22*progress)*(1.+after*.452));
 }`
// The lens has a refractive-looking rim and fine animated solar prominences.
// Colour and emissive energy are kept separate from the solid gold filigree.
function lens(parent){
 const u={tick:{value:0},hue:{value:new T.Color()},power:{value:0},umbra:{value:0}}
 const material=new T.ShaderMaterial({uniforms:u,
   vertexShader:`varying vec3 P,N,L;
   void main(){
     L=position;
     vec4 w=modelMatrix*vec4(position,1.);
     N=normalize(mat3(modelMatrix)*normal);P=w.xyz;
     gl_Position=projectionMatrix*viewMatrix*w;
   }`,
   fragmentShader:`varying vec3 P,N,L;
   uniform vec3 hue;
   uniform float tick,power,umbra;
   void main(){
     vec3 v=normalize(cameraPosition-P),n=normalize(N);
     float ndv=clamp(dot(v,n),.0,1.);
     float f=1.-ndv;
     float a=atan(L.y,L.x);
     float r=length(L.xy);
     float t=tick*.83;
     float bands=sin(18.*a+.6*sin(33.*L.y-t)+17.*L.z-t*2.)*.5+.5;
     float swirl=sin(7.*a+10.*L.z+t*3.+1.9*sin(a*8.-t*2.))*.5+.5;
     float glint=pow(max(0.,dot(normalize(v+vec3(-.58,.74,.32)),n)),42.);
     float flare=exp(-21.*abs(f-.29-.033*swirl));
     float core=pow(ndv,11.);
     vec3 color=hue*(.32*bands+.44*swirl+.7*core+.73*flare+.26);
     color=mix(color,vec3(.012,.006,.023)+hue*(swirl*bands*.09+.44*pow(f,5.)),umbra*(1.-smoothstep(.2,.32,f)));
     color+=hue*(.81*pow(f,3.)+.66*power*swirl)+vec3(1.92,1.47,.72)*flare*.61;
     color+=vec3(1.8,1.43,.87)*(glint*1.5+core*power);
     gl_FragColor=vec4(color,1.);
   }`})
 const body=node(parent,new T.SphereGeometry(1,36,24),material)
 const haze=pulsePlane(parent,2,2,glowShader,{tint:{value:u.hue.value}})
 return {body,haze,hide(){body.visible=haze.mesh.visible=false},
   set(x,y,z,R,c,t,p=0,dark=0){
     body.visible=haze.mesh.visible=R>.003
     body.position.set(x,y,z);body.scale.setScalar(R)
     body.rotation.set(.17*sin(t*1.42),.22*cos(t*.64),t*.44)
     u.hue.value.setRGB(...c);u.tick.value=t;u.power.value=p;u.umbra.value=dark
     haze.mesh.position.set(x,y,z+R*.68)
     haze.mesh.scale.setScalar(R*(4.18+p))
     haze.u.power.value=.611+.371*p
   }}
}
const styles={star:0,haven:1,column:2,row:3,cross:4,claw:5}
export function corona(parent,dragon){
 const root=node(parent,null,null,'衔日龙 · 星冕')
 const drawStrike=strikeView(root,8)
 const hoop=batch(root,new T.TorusGeometry(1,.012,5,84),light(),67)
 const line=batch(root,new T.CylinderGeometry(1,1,1,6),bright(),1190)
 const fleck=batch(root,new T.OctahedronGeometry(),bright(),1950)
 const scale=batch(root,new T.OctahedronGeometry(1),solid(0xffffff,.76,.23),1080)
 const bone=batch(root,new T.CylinderGeometry(.172,1,1,8),solid(0xffffff,.618,.242),12)
 const firefly=batch(root,new T.TetrahedronGeometry(1),light(),380)
 const group=[hoop,line,fleck,scale,bone,firefly]
 const left=lens(root),right=lens(root),heart=lens(root),sun=lens(root)
 const halo=pulsePlane(root,2,2,haloShader,{rise:{value:0},pulse:{value:0}})
 const shock=pulsePlane(root,2,2,glowShader,{tint:{value:new T.Color(...gold)}})
 const alarm=pulsePlane(root,122,122,forecastShader,{
   centre:{value:new T.Vector2()},style:{value:0},radius:{value:1},progress:{value:0},guard:{value:0},after:{value:0}
 })
 const seed=rng(330339)
 const scatter=Array.from({length:966},(_,i)=>({
   i,f:(i+.47)/966,a:seed()*tau,q:seed(),h:seed(),speed:.35+.65*seed(),born:false,from:new T.Vector3()
 }))
 const joint=new T.Vector3(),tail=new T.Vector3()
 const jointPoint=(v,i)=>v.copy(dragon.pos[i]).multiplyScalar(dragon.mesh.scale.x).add(dragon.mesh.position)
 function ring(x,y,z,R,c,tilt=0,spin=0,yaw=0){
   if(R>.01)add(hoop,c,x,y,z,R,R,R,tilt,yaw,spin)
 }
 function starburst(x,y,z,t,R,c=gold,radial=56){
    const h=clamp(t),fade=(1-h)**2,dist=(1-fade)*R
    if(!fade)return
    ring(x,y,z,dist,c,.42*sin(x))
    ring(x,y,z,dist*.79,pale,-.53*cos(x),h*PI*.17,.22)
    for(let i=0;i<radial;i++){
       const a=i*2.39996,b=sin(i*71.67),k=(.67+.33*cos(i*14.78)),s=dist*k
       const w=fade*(.121+.195*k)
       add(fleck,i%4?c:pale,x+cos(a)*s,y+sin(a)*s,z+b*s*.46,w,w*(2.1+k*5),w,.43*b,0,a-PI*.5)
    }
 }
 function gear(x,y,z,R,spin,col,rays=12){
    ring(x,y,z,R,col,.01,spin)
    ring(x,y,z,R*1.25,pale,.9*cos(spin),spin,.87*sin(spin))
    for(let i=0;i<rays;i++){
       const a=tau*i/rays+spin,k=i%3?1:1.78
       add(fleck,i%3?col:pale,x+R*cos(a),y+R*sin(a),z+.06,.044*R,k*.139*R,.057*R,0,0,a-PI*.5)
    }
 }


 function crown(t,r,d){
   const b=d.body,depth=-b.depth,fireForm=soft(d.form),night=soft(d.form-1)
   const alive=1-soft(d.dead/1.42),turn=sin(PI*clamp(d.grace/changeTime))**2
   const power=d.breath*.64+turn*.76+d.hit*.68
   const crestSize=fireForm*alive,ports=skullPorts(b)
   if(crestSize>.014){
     const v=halo.u
     halo.mesh.visible=true;halo.mesh.position.set(b.x,b.y+4,depth-41)
     halo.mesh.scale.setScalar((33+19*night+6*turn)*crestSize)
     halo.mesh.rotation.z=t*.084
     v.time.value=t;v.power.value=crestSize*(.275+.298*night);v.rise.value=night;v.pulse.value=power
     for(let i=0;i<36;i++){
       const a=i*tau/36+t*.084,R=(26.4+15.3*night)*crestSize
       const x=b.x+R*cos(a),y=b.y+4+R*sin(a),z=depth-41
       const w=crestSize*(.56+.3*sin(a*6-t*1.3)),l=w*(i%3?2.42:5.23)
       add(scale,night>.5?0xe7aa46:0xaf3a18,x,y,z,w,l,w,.4,.42,a-PI*.5)
       if(!(i%3))add(fleck,night>.5?pale:fire,x,y,z+.64,w*.31,l*.85,w*.31,0,0,a-PI*.5)
     }
     // Flow little sparks along the actual 65-bone ridge.
     for(let i=6;i<63;i++){
       jointPoint(joint,i)
       const u=crestSize*(.74+.24*sin(t*2.77-i*.57)),side=i%2?1:-1
       for(let j=0;j<3;j++){
         const k=(.11*i+t*.58+j/3)%1,a=i*2.4+k*.55
         const R=5.6+5*k,h=u*(1-k)*(.24+.12*cos(43*i))
         add(fleck,night>.5?(j?gold:blue):j?ember:fire,joint.x+R*cos(a),joint.y+R*sin(a)+k*7,joint.z+side*3.61,h,h*4.3,h,.17,.41,a*.168)
       }
     }
   }
   for(const p of d.spots){
     const x=p.x,y=p.y,z=r.s-p.s
     const hit=d.lastHit?.side===p.key?1-soft(d.lastHit.age/.31):0
     if(p.key===4){
       // The vulnerable scale sits between the brow ridges.
       const w=1.37+.097*sin(t*3.3)
       add(fleck,jade,x,y,z+.29,w*.74,w*1.31,w*.79,0,t*.92,.04)
       ring(x,y,z+.76,2.3,hit?pale:jade,.23,0,t*.47)
     }else if(p.key===5||p.key===6){
       const side=p.key===5?-1:1,crystal=side<0?left:right
       const grow=soft((1-d.grace/changeTime)*1.55),flare=1-p.hp/p.cap
       if(!grow)continue
       // The crown grows out from the actual rotating skull. Each branch
       // follows both the horn socket and the gem as they spread apart.
       const base=side<0?ports.left:ports.right
       const cx=mix(base.x,x,grow),cy=mix(base.y,y,grow),cz=mix(-base.depth,z,grow)
       const size=(1+.061*sin(t*4+side))*(2.185+.236*power)*grow
       const f=.59
       const X=mix(base.x,cx,f),Y=mix(base.y,cy,f)-.546*grow,Z=mix(-base.depth,cz,f)
       ray(bone,0xe29948,base.x,base.y,-base.depth,X,Y,Z,1.39*grow)
       ray(bone,0xffbd49,X,Y,Z,cx,cy,cz,1.13*grow)
       for(let j=0;j<3;j++){
         const p=skullPoint(b,side*(12.24+2.41*j),14.34-2.86*j,-4.58+.8*j)
         const tx=mix(X,p.x,grow),ty=mix(Y,p.y,grow),tz=mix(Z,-p.depth,grow)
         ray(bone,j===1?0xeb7715:0xeebe61,X,Y,Z,tx,ty,tz,(.848-.089*j)*grow)
         ray(line,fire,X,Y,Z+.684*grow,tx,ty,tz,.092*grow)
       }
       crystal.set(cx,cy,cz,size,ember,t+side*1.14,hit*.746+.125+flare*.244)
       gear(cx,cy,cz+.87,size*1.426,t*side*.82,gold,9)
       for(let i=0;i<30;i++){
         const k=(i/30+t*.514)%1,a=i*2.399+t*.68
         const R=size*(1.36+k*.94),w=(1-k)*(.109+flare*.211)*grow
         add(fleck,i%3?fire:pale,cx+R*cos(a)+side*2.4*k,cy+R*sin(a)+6*k,cz+.846,w,w*4,w,0,.1,-side*.36)
       }
     }else{
       const w=soft(1-d.grace/changeTime)*(.94+.123*sin(t*3.188)**6)
       const R=w*(3.111+.333*power)
       if(R<.05)continue
       heart.set(x,y,z,R,gold,t,hit*.66+.17,.91)
       gear(x,y,z+1,R*1.42,-t*.71,pale,12)
       ring(x,y,z+.76,R*1.732,gold,.6*sin(t),t*.51,.69*cos(t))
       // Two streams of molten gold hang down from the jaw into the heart.
       for(const side of [-1,1]){
         const base=skullPoint(b,side*4.43,-7.15,3.84)
         let X=base.x,Y=base.y,Z=-base.depth
         for(let j=1;j<=16;j++){
           const k=j/16,rad=sin(PI*k)
           const xx=mix(base.x,x,k)+side*rad*(3.54+.57*sin(t*2.5+k*4))
           const yy=mix(base.y,y,k)-1.93*rad,zz=mix(-base.depth,z+.93,k)
           ray(line,gold,X,Y,Z,xx,yy,zz,w*(.084+.053*rad))
           X=xx;Y=yy;Z=zz
         }
       }
     }
   }
   if(turn>.002)starburst(b.x,b.y,depth-7,1-d.grace/changeTime,61,night>.5?gold:fire,130)
   for(const p of d.shattered)if(p.age<1.3){
      starburst(p.x,p.y,-p.depth,p.age/1.27,29,ember,69)
      for(let j=0;j<46;j++){
         const a=j*2.4,k=1-soft(p.age/1.3),l=p.age*(11+13*(.5+.5*cos(j*91.37)))
         add(scale,j%2?0xc86229:0x6c1204,p.x+l*cos(a),p.y+l*sin(a)-12*p.age*p.age,-p.depth+sin(j)*l*.64,k*.61,k*1.94,k*.54,a+t*4,j+t*3.1,a)
      }
   }
 }


 function omen(t,r,d){
    const a=d.attack||d.scar
    if(!a||a.shape!=null||a.age>.81)return
    const b=d.body,star=a.kind==='star',haven=a.kind==='haven',safe=dragonSafe(a,r.x,r.y)
    const after=d.scar===a,progress=after?1:clamp(1-a.ttl/a.duration)
    const fade=after?1-soft(a.age/.81):soft(progress*6.1)
    const u=alarm.u
    alarm.mesh.visible=true
    alarm.mesh.position.set(a.x,a.y,-(star?31:haven?23:19))
    u.time.value=t;u.power.value=fade;u.progress.value=progress
    u.style.value=styles[a.kind];u.guard.value=+safe;u.radius.value=a.r;u.after.value=+after
    u.centre.value.set(a.x,a.y)
    if(star)return
    // Talons physically cut a diagonal path. The three travelling hooks
    // have staggered tips, narrow golden cores and a falling ember trail.
    const cross=a.kind==='cross',claw=a.kind==='claw',down=a.kind==='column'||cross
    const port=skullPorts(b).muzzle
    const source=claw?dragon.claw:null
    const x0=source?source.x:port.x,y0=source?source.y:port.y,z0=source?source.z:-port.depth
    const time=after?a.age:-a.ttl
    const fireAt=soft((time+.49)/.49),retreat=soft((time+.046)/.436)
    const strength=(.089+.911*fireAt)*fade
    const c=haven?jade:fire
    if(!after&&progress>.03){
      const R=(.746+2.256*progress)*fade
      if(!claw){
         ring(x0,y0,z0,R*1.448,c,t*.72,.466)
         ring(x0,y0,z0,R*1.613,pale,t*.63,.66,PI*.42)
      }
      for(let i=0;i<62;i++){
        const ang=i*2.4+t*1.5,k=(i/62+t*1.22)%1,l=R*(.93+k*2.37),sz=.158*(1-k)*progress
        add(fleck,i%5?c:pale,x0+cos(ang)*l,y0+sin(ang)*l,z0+sin(i)*l,sz,sz*4.3,sz,0,0,ang+1.57)
      }
    }
    if(claw){
       if(!fireAt)return
       for(let i=-1;i<=1;i++){
         const run=soft((time+.511-.062*i)/.541)
         const tip=clamp((time+.521-.051*i)/.478)
         const trail=soft((time-.016-.051*i)/.472)
         if(trail>=tip)continue
         let px,py,pz
         for(let j=0;j<=32;j++){
            const u=j/32,v=mix(trail,tip,u),bow=sin(v*PI)
            const X=a.x+a.dir*(4.57*i+13.2*(.5-v)-5.52*bow)
            const Y=a.y+(1-2*v)*14.21+1.19*i
            const Z=-14.36+7.18*bow+1.54*i
            const x=mix(x0,X,run),y=mix(y0,Y,run),z=mix(z0,Z,run)
            const w=Math.pow(sin(PI*u),.647)*(.76+.24*bow)*fade*run
            if(j){
               ray(line,ember,px,py,pz,x,y,z,w*.278)
               ray(line,pale,px,py,pz+.082,x,y,z+.082,w*.094)
               for(let k=0;k<3;k++){
                  const h=sin(67.153*j+22.351*k)
                  const m=(.115+.044*h)*w,l=1.87*cos(19.45*j+k*4.471)
                  add(fleck,k?ember:gold,x+l-w*h,y+l*(1+trail)-6.97*trail,z-.3,m,m*(3.7+2*h),m,.09,.24,-.528*a.dir)
               }
            }
            px=x;py=y;pz=z
         }
       }
       return
    }
    if(haven){
       // The eye of the storm opens from the mouth. Its empty centre
       // stays clear even at full power so the pilot can see the refuge.
       for(let j=0;j<4;j++){
         const u=soft((time+.883-j*.107)/.688)
         if(!u)continue
         const x=mix(x0,a.x,u),y=mix(y0,a.y,u),z=mix(z0,-23,u)
         const R=mix(1.93,a.r,u)*(1+.14*j)+retreat*(13+j*3.4)
         if(time<.272)ring(x,y,z,R,j?jade:pale,.036,t*.572+j)
         for(let i=0;i<47;i++){
           const f=i*tau/47+t*(j%2?.678:-.898)
           const w=(.101+.053*cos(6*f+t))*fade
           add(fleck,i%5?jade:pale,x+cos(f)*R,y+sin(f)*R,z,w,w*4.173,w,0,.2,f)
         }
       }
       return
    }
    // Each tongue of flame spans a moving interval. The trailing end
    // separates from the muzzle before the head finishes recoiling.
    const count=cross?16:8
    for(let i=0;i<count;i++){
      const h=(i%8-3.5)/3.5,vertical=down&&i<8
      const x=a.x+(vertical?(i%2?1:-1)*a.r:32*h)
      const y=a.y+(vertical?26*h:(i%2?1:-1)*a.r)
      const size=strength*(.182+.054*cos(i*2.355))
      if(i%4<2){
        for(let j=0;j<5;j++){
          const Z=-8-((j*12.7-t*24)%63+63)%63
          add(fleck,c,x,y,Z,.096*fade,.096*fade,1.28*fade,0,0,i*2.299+t)
        }
      }
      if(!fireAt)continue
      const glow=i%3?ember:fire
      if(retreat<1){
         let px,py,pz
         for(let k=0;k<=18;k++){
            const u=k/18,f=mix(retreat,fireAt,u),v=sin(PI*f),arc=v*(.328+.26*sin(6.4*f+t*15+i))
            const X=mix(x0,x,f)+arc*sin(PI*f+i)*3
            const Y=mix(y0,y,f)+arc*cos(PI*f+i)*3
            const Z=mix(z0,-3,f)
            const w=size*(.51+v)*(.58+.42*sin(u*PI))
            if(k){
               ray(line,glow,px,py,pz,X,Y,Z,w)
               if(i%2===0)ray(line,gold,px,py,pz+.06,X,Y,Z+.06,.383*w)
            }
            px=X;py=Y;pz=Z
         }
      }
      if(after&&a.age<.62){
        const rad=12*(1-(1-a.age/.62)**2)
        for(let j=0;j<7;j++){
          const w=(1-a.age/.62)*.132,h=j*7.91+i*.573
          add(fleck,j%3?glow:pale,x+cos(h)*rad,y+sin(h)*rad,-5-sin(j)*rad,w,w*3,w,.69,0,h)
        }
      }
    }
 }

 function sunlight(t,r,d){
    const p=solarPoint(r)
    if(p){
       const k=1-d.sun.ttl/d.sun.duration,f=1-p.f
       const size=(1.74+1.35*(1-k))*(.29+.71*f)*soft(k*6.7)
       const {x,y,z}=p
       const at=d.sun
       if(p.f<.5){
         ring(at.x,at.y,-36,at.r,gold,.03,f)
         ring(at.x,at.y,-36,at.r*.91,pale,.02,f)
       }
       sun.set(x,y,z,size,gold,t,1.15)
       gear(x,y,z,size*1.51,-t*1.63,pale,18)
       for(let i=0;i<82;i++){
          const a=i*tau/82+t*.743,w=i%2?.062:.106
          const u=1.9+1.17*(.5+.5*cos(a*6+t))**6
          add(fleck,i%5?gold:pale,x+cos(a)*size*u,y+sin(a)*size*u,z+.28,size*w,size*w*u,size*w,.17,0,a-PI*.5)
       }
       for(let i=0;i<174;i++){
          const h=(i/174+t*.827)%1,l=2.5*size*(1+.59*sin(i))*(1-h)
          const a=7.699*h+i*tau/3+t*.66
          add(fleck,i%3?pale:gold,x+cos(a)*l,y+sin(a)*l,z-(1-h)*(32+f*14),.113,.124,.73*h,0,0,a)
       }
    }
    const q=d.target,e=d.beam
    if(!q||!e)return
    const u=e.age,X=q.x,Y=q.y,Z=r.s-q.s+3
    const f=soft((u-.29)/.15),cutoff=1-soft((u-2.36)/.58),flash=exp(-10*max(0,(u-.42+.32)%.32))
    const wide=soft(u/.437)*cutoff,amp=(.822+flash*.463)*wide
    // A pair of interlocking celestial wheels opens around the ship. The
    // white core and two gold helices converge on the moving heart.
    const x=r.x,y=r.y-1.54,z=-4.73
    for(let s=0;s<2;s++){
       const spin=(s?1:-1)*t*1.47,R=wide*(s?4.84:4.13)
       gear(x,y,z-s*2.2,R,spin,s?gold:pale,18)
       for(let j=0;j<6;j++){
          const a=spin+j*tau/6
          const xx=x+cos(a)*R,yy=y+sin(a)*R,zz=z-s*2.2
          const bx=mix(xx,X,.26*f),by=mix(yy,Y,.26*f),bz=mix(zz,Z,.26*f)
          ray(line,j%2?pale:gold,xx,yy,zz,bx,by,bz,.079*amp)
       }
    }
    for(let i=0;i<4;i++){
       const n=i===0?1:44
       let xp=x,yp=y,zp=z
       for(let j=1;j<=n;j++){
          const k=j/n*f,a=k*16.28+t*7+i*tau/3
          const R=i?(1.3+.78*sin(t*3.41+k*4.78))*sin(k*PI)*2.43*wide:0
          const xx=mix(x,X,k)+cos(a)*R,yy=mix(y,Y,k)+sin(a)*R,zz=mix(z,Z,k)
          ray(line,i?gold:white,xp,yp,zp,xx,yy,zz,amp*(i?.108:.68))
          if(!i)ray(line,[1.13,.36,.042],xp,yp,zp,xx,yy,zz,amp*1.245)
          xp=xx;yp=yy;zp=zz
       }
    }
    for(let i=0;i<216;i++){
       const k=(i*.0397+t*1.352)%1,a=i*2.396+t,fork=sin(k*PI)
       const l=(2.03+3.33*sin(i*12.25))*wide*fork
       add(fleck,i%3?gold:pale,mix(x,X,k)+l*cos(a),mix(y,Y,k)+l*sin(a),mix(z,Z,k),.062*wide,.065*wide,(1.3+.82*sin(i))*amp)
    }
    if(u>.415){
       shock.mesh.visible=true;shock.mesh.position.set(X,Y,Z+3)
       shock.mesh.scale.setScalar(13+flash*9.77);shock.u.power.value=amp
       starburst(X,Y,Z+2,(u-.415)% .32/.32,21,gold,81)
    }
 }


 function release(t,r,d,run){
   const b=d.body,u=d.dead,origin=d.fallFrom
   if(u<1.87){
      shock.mesh.visible=true
      shock.mesh.position.set(b.x,b.y-10,-b.depth+3)
      shock.mesh.scale.setScalar(16+10*sin(PI*u/1.87))
      shock.u.power.value=1.76*(1-soft(u/1.81))
      starburst(origin.x,origin.y-12,-origin.depth,u/1.79,57,gold,221)
   }
   // Emit individual scales as the luminous edge actually reaches a bone.
   // Store the release point in the star field so the particles retain
   // inertia instead of being glued to the descending skeleton.
   for(const o of scatter){
     const start=o.f*.762+.212*(.17+o.h*.696)
     if(run<start){o.born=false;continue}
     const age=u-unravelAt-unravelTime*start,life=1.15+1.16*o.speed,k=clamp(age/life)
     if(k>=1)continue
     const f=64*o.f,j=Math.floor(f)
     if(!o.born){
       jointPoint(joint,j);jointPoint(tail,min(j+1,64));joint.lerp(tail,f-j)
       o.from.copy(joint);o.born=true
     }
     const w=(1-k*k)*(.17+o.q*.66)*soft(age/.14)
     const v=age*o.speed,l=(3.1+v*15)*(.62+.48*o.h)
     const x=o.from.x+cos(o.a)*l+6.1*v*origin.dir
     const y=o.from.y+sin(o.a)*l+6*v-7.19*age*age
     const z=o.from.z+v*32+8.71*cos(o.i*9.36)
     const a=o.a+age*(.67+o.q*4.31)
     if(o.i%3){
       add(scale,o.i%4?0xcc8431:0x433128,x,y,z,w*1.26,w*2.94,w*.39,a,o.h*4.61,a*1.72)
     }else add(firefly,o.i%4?gold:pale,x,y,z,w*.74,w*2,w*.61,a,a*1.73,o.a)
     add(fleck,o.i%6?gold:pale,x,y,z+.3,w*.31,w*1.94,w*.31,a,o.h*4.61,a*1.72)
   }
 }
 let dying=false
 return (t,r,d,run)=>{
   root.visible=!!(d&&d.dead<5.92)
   if(!root.visible)return
   begin(...group)
   left.hide();right.hide();heart.hide();sun.hide()
   shock.mesh.visible=halo.mesh.visible=alarm.mesh.visible=false
   const glyph=d.attack||d.scar
   const mouth=glyph?.shape!=null?skullPorts(d.body).muzzle:null
   drawStrike(t,r,glyph,mouth?[{x:mouth.x,y:mouth.y,z:-mouth.depth}]:null)
   if(d.dead<=1.42)crown(t,r,d)
   if(d.dead){
     if(!dying)for(const o of scatter)o.born=false
     release(t,r,d,run)
   }else{
     omen(t,r,d);sunlight(t,r,d)
   }
   dying=!!d.dead
   end(...group)
 }
}
