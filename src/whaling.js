import * as T from 'three'
import {node,batch,begin,end,add,ray,gateGlow,light,bright,solid,tau} from './stagekit.js'
import {rng,clamp,mix,smooth} from './noise.js'
import {sprayOffSkin} from './whale-spray.js'
import {humpbacks,impact} from './leviathan.js'
import {objective,inTow,cutRange,openWater,towRadius} from './missions.js'
import {breach,impactPoint,whaleContact,bodyContact,tailContact} from './breach.js'
const {sin,cos,abs,floor}=Math
const jade=[.061,2.31,1.43],mint=[.833,2.56,2.28],blue=[.141,.73,1.62],gold=[3.22,.81,.127],pink=[2.84,.217,.36]
function fractured(){
 const pts=[],n=17,seed=rng(9441),wall=[]
 const geometry=new T.BufferGeometry()
 const bands=[[0,1.11], [.24,1],[.64,.82],[.76,.789],[.857,.68],[.9,.204]]
 const dent=Array.from({length:n},()=>seed()*.49+.57)
 for(const [y,w] of bands){
    const corners=[]
    for(let i=0;i<n;i++){
       const a=i*tau/n+.047*y,R=w*dent[i]*(.93+.14*seed())
       corners.push([cos(a)*R-.13*y,y*(1+sin(a+.88)*.133+.052*dent[i]+.04*seed()),sin(a)*R+y*.13])
    }
    wall.push(corners)
 }
 const tr=(a,b,c)=>pts.push(...a,...b,...c)
 for(let j=1;j<wall.length;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n
    tr(wall[j-1][i],wall[j][i],wall[j-1][k])
    tr(wall[j-1][k],wall[j][i],wall[j][k])
 }
 for(let i=0;i<n;i++)tr(wall.at(-1)[i],[0,.944,.099],wall.at(-1)[(i+1)%n])
 geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geometry.computeVertexNormals();return geometry
}
function floes(root,map){
 const ice=new T.ShaderMaterial({side:T.DoubleSide,
   uniforms:{tex:{value:map}},
   vertexShader:`varying vec3 P,l,n;
    void main(){
      l=position;
      mat3 m=mat3(instanceMatrix);
      vec4 p=instanceMatrix*vec4(position,1.);P=p.xyz;
      n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
   fragmentShader:`
    varying vec3 P,l,n; uniform sampler2D tex;
    void main(){
       if(P.y<-.01)discard;
       vec3 V=normalize(cameraPosition-P),N=normalize(n);
       vec2 uv=vec2(P.x+P.z*.733,P.y);
       vec4 vapor=texture2D(tex,uv*.029);
       vec4 crack=texture2D(tex,vec2(.108,.012)*uv+vapor.ba*.024);
       vec3 fine=texture2D(tex,uv*.236).rgb;
       N=normalize(N+vec3(crack.gb-.5,.0)*.26+.135*(fine-.5));
       vec3 L=normalize(vec3(.68,.465,-.59));
       float high=max(0.,dot(N,L)),rim=pow(1.-abs(dot(V,N)),2.48);
       float frost=smoothstep(.22,.66,N.y+.24*(vapor.r-.36));
       float vein=exp(-103.*abs(crack.r-.411-vapor.a*.14));
       vec2 strata=vec2(P.x+P.z*1.17,P.y+sin(P.x*.51)*.13);
       float cut=texture2D(tex,strata*vec2(.16,.014)+.014*fine.xy).a;
       float band=texture2D(tex,strata*vec2(.008,.181)+.053*crack.rg).r;
       float streak=pow(max(0.,crack.r+.22*vapor.r-.1),2.24);
       vec3 p=mix(vec3(.002,.021,.087),vec3(.03,.422,.558),streak+.33*high+.08*vapor.g);
       p+=vec3(.021,.59,.649)*smoothstep(.24,.93,l.y)*(.1+high*.54+.48*crack.a);
       p+=vec3(.14,.88,.93)*(rim*.43+vein*.154);
       vec3 snow=mix(vec3(.195,.328,.611),vec3(1.13,.794,.632),pow(high,1.831));
       p=mix(p,snow*(.756+.27*vapor.a+.19*fine.x),frost);
       p*=.644+.42*band+.429*cut;
       p+=vec3(.07,.331,.413)*pow(1.-abs(band-.39),7.)*smoothstep(.28,.66,cut);
       p+=vec3(.04,.28,.39)*exp(-P.y*.39);
       p+=vec3(.32,.67,.91)*exp(-4.1*P.y)*smoothstep(.29,.54,fine.r);
       p*=.78+.22*smoothstep(8.,22.,P.y);
       p+=vec3(1.3,.986,.716)*pow(max(0.,dot(normalize(V+L),N)),34.);
       float f=length(P-cameraPosition);
       p=mix(p,vec3(.102,.225,.398),1.-exp(-f*.00235));
       gl_FragColor=vec4(p,1.);
    }`})
 const pieces=batch(root,fractured(),ice,264)
 const seed=rng(69516),bergs=[]
 for(let i=0;i<260;i++){
    const side=i%2?1:-1,peak=i<54,shard=i<116
    const w=peak?16+29*seed():shard?2+seed()*9:2+7*seed()
    const h=peak?16+72*seed()**2:shard?7+28*seed():1.4+seed()*4
    const tilt=shard?(seed()-.5)*.44:.055
    const x=side*((peak?58:shard?39:30)+seed()*(peak?133:shard?52:34)+w)
    bergs.push([x,seed()*734,w,h,w*(.566+.921*seed()),tilt,seed()*tau,seed()])
 }
 const drift=batch(root,new T.OctahedronGeometry(),bright(),850)
 const dust=Array.from({length:810},()=>[seed()*151-75,seed()*83,seed()*167,seed()])
 return (t,r)=>{
    begin(pieces,drift)
    for(const [x,z,w,h,d,tilt,a,k] of bergs){
       const s=(z-r.s%734+734)%734
       const b=smooth(clamp((734-s)/123))*smooth(clamp(s/40))
       if(b<.004)continue
       add(pieces,undefined,x,-h*.162+(h<12?.24*sin(t*1.8+a):0),-r.s-s+83,w*b,h*b,d*b,tilt,a,tilt*k)
    }
    for(const [x,y,z,k] of dust){
       const s=(z-r.s%167+167)%167
       const b=(.04+k*k*.109)*clamp((167-s)/28)
       add(drift,k>.753?mint:blue,x+sin(.143*y+t)*5.6,(y-t*(.42+k*.47)%83+83)%83,-r.s-s+8,b*.53,b*.63,b*(.93+r.max*6),k*t,k+t,1)
    }
    end(pieces,drift)
 }
}


const fire=[5.4,.094,.022],amber=[4.1,.67,.127],aqua=[.016,2.27,2.77],red=[2.66,.016,.052]
const brass=0xc78461
function mooring(root){
 const lane=batch(root,new T.CylinderGeometry(1,1,1,6),bright(),138)
 const curl=batch(root,new T.OctahedronGeometry(),bright(),381)
 const aerate=batch(root,new T.TorusGeometry(1,.022,5,58),bright(),21)
 const housing=batch(root,new T.CylinderGeometry(.886,1,1,12),solid(0xffffff,.758,.263),78)
 const braces=batch(root,new T.BoxGeometry(),solid(0xffffff,.71,.322),104)
 const shell=batch(root,new T.TorusGeometry(1,.14,8,50),solid(0x182035,.71,.26),26)
 const cables=batch(root,new T.CylinderGeometry(1,1,1,7),solid(0x241c32,.619,.366),184)
 const glow=batch(root,new T.CylinderGeometry(1,1,1,7),light(),289)
 const meter=batch(root,new T.BoxGeometry(),light(),164)
 const hoops=batch(root,new T.TorusGeometry(1,.033,7,54),light(),56)
 const lens=batch(root,new T.SphereGeometry(1,17,12),light(),17)
 const glitter=batch(root,new T.OctahedronGeometry(),bright(),564)
 const sets=[lane,curl,aerate,housing,braces,shell,cables,glow,meter,hoops,lens,glitter]
 const halo=gateGlow(root)
 return (a,t,r,catchPoint,freed)=>{
   begin(...sets)
   halo.mesh.visible=false
   if(!a){end(...sets);return}
   const m=r.mission,d=a.end-r.s,u=freed?a.age:0
   const x=a.x,y=a.y,z=-a.s,phase=m.hooked?m.tension:m.ice
   const hooked=!freed&&m.hooked
   const cutting=hooked||!freed&&d<cutRange&&inTow(a,r)
   // S-shaped edges and foaming blue chevrons mark only the towable strip.
   // The line reeled onto the ship turns upright as the player climbs.
   if(!freed){
      const reach=towRadius(a),launch=a.end-cutRange
      const shown=smooth(clamp((710-d)/157))*(hooked?.23:1.)
      for(let i=0;i<17;i++){
        const q=(i+t*.95)%17/17,at=launch+q*cutRange,dz=at-r.s
        if(dz<-4||dz>410)continue
        const f=shown*smooth(clamp((dz+4)/12))*smooth(clamp((411-dz)/109))*smooth(clamp((1-q)*9))
        for(const j of [-1,1]){
           const u=reach-.37+.54*cos(q*38+t*1.92)
           const X=x+j*u
           const p=q*137,hot=1.45+sin(p+3*t)*.68,c=[.038*f,1.41*f*hot,2.31*f*hot]
           ray(lane,c,X,.356,-at+8,X-.4*j,.289,-at-8,.099+.061*f)
           ray(lane,c,X-j,.44,-at+2,X-j*3.61,.37,-at-2.23,.133*f)
           ray(lane,[.22*f,1.43*f,2*f],x+j*3.23,.194,-at+2.29,x,.174,-at,.125*f)
           for(let k=0;k<8;k++){
             const f0=(k*.3261+q*18+t*.71)%1
             const X0=X+sin(k*9.83+p)*.89,sz=(.077+.16*sin(Math.PI*f0))*f
             add(curl,c,X0,.21+f0*(1-f0)*3.17,-at-9+18*(k/8),sz,sz*1.41,sz*(3+4*f0),0,.12*j,p)
           }
        }
      }
      if(d<cutRange+130){
         const w=clamp((cutRange+130-d)/98)
         for(let i=0;i<4;i++){
           const q=(t*.853+i/4)%1
           const y0=hooked?(-.3+q*(a.lift+3)):6.38-q*6
           const tone=hooked?[.245,2.389,1.025]:[.04,1.32,2.174]
           for(const j of [-1,1])ray(lane,tone,x+j*2.65,y0,(hooked?-r.s-25:-Math.max(r.s+20,a.end-278)),x,y0+(hooked?1.4:-1.4),(hooked?-r.s-25:-Math.max(r.s+20,a.end-278)),.141*w*sin(q*Math.PI))
         }
      }
      if(hooked){
        const force=m.tension
        for(let i=0;i<5;i++){
           const q=(i/5+t*.514)%1
           add(aerate,[.03,(1-q)*1.513,(1-q)*1.14],r.x,.129,-r.s-2.69,3+8*q,.96+q*8,.9,1.571)
        }
        for(const s of [-1,1]){
           let ax=r.x+s*1.846,ay=r.y-.171,az=-r.s-.76
           for(let i=1;i<=34;i++){
             const f=i/34,xx=mix(r.x+s*1.846,x+s*1.29,f)
             const yy=mix(r.y-.171,y,f)-Math.min(r.y*.41,3.84)*(1-force)*sin(Math.PI*f)
             const zz=mix(-r.s-.76,z+1.74,f)
             ray(cables,undefined,ax,ay,az,xx,yy,zz,.088+.044*force)
             ray(glow,(i+floor(37*t))%7<2?mint:jade,ax,ay+.1,az,xx,yy+.1,zz,.056+.049*force)
             ax=xx;ay=yy;az=zz
           }
        }
      }
   }
   const f=freed?1-smooth(clamp(u/.58)):smooth(clamp((760-d)/163))
   const center=0x1d2338
   if(f>.001){
      const tone=cutting||freed?jade:aqua
      // Flotation collar, rotating jaws and a ceramic cutting target.
      add(housing,center,x,.293,z,5.18*f,1.31*f,5.18*f,0,t*.15)
      add(housing,brass,x,.87,z,4.238*f,.39*f,4.238*f,0,t*.15)
      add(shell,undefined,x,1.12,z,3.969*f,3.969*f,3.969*f,1.571,0,t)
      add(hoops,tone,x,1.6,z,4.14*f,4.14*f,4.14*f,1.571)
      add(housing,0x333241,x,y*.471,z,1.13*f,y*.861*f,1.13*f)
      for(const j of [-1,1]){
         ray(cables,undefined,x+j*3.35*f,1,z,x+j*2.85*f,y,z,.494*f)
         ray(glow,tone,x+j*3.35*f,1,z+.496,x+j*2.83*f,y,z+.496,.112*f)
      }
      add(shell,undefined,x,y,z,3.313*f,3.313*f,3.313*f)
      add(hoops,tone,x,y,z+.41,3.11*f,3.11*f,3.11*f)
      add(hoops,tone,x,y,z+.52,1.89*f,1.89*f,1.89*f)
      add(housing,0x4a1424,x,y,z,2.14*f,1.62*f,2.14*f,1.571,0,t*.281)
      add(lens,tone,x,y,z+.77,1.368*f,1.368*f,.566*f)
      add(lens,cutting?mint:amber,x,y,z+1.229,.802*f,.802*f,.281*f)
      for(let k=0;k<6;k++){
         const b=k*tau/6+.371*t
         const l=3.39+phase*1.26,X=x+sin(b)*l*f,Y=y+cos(b)*l*f
         add(braces,center,X,Y,z,1.33*f,2.31*f,1.876*f,0,0,-b)
         add(meter,tone,X,Y,z+.996,.61*f,1.55*f,.096*f,0,0,-b)
         add(braces,brass,X,Y,z+.971,1.43*f,.29*f,.27*f,0,0,-b)
      }
      for(let k=0;k<32;k++){
         const b=k*tau/32
         add(meter,phase*32>k?aqua:red,x+sin(b)*5.27*f,y+cos(b)*5.27*f,z,.73*f,(k%8?.23:.94)*f,.22*f,0,0,-b)
      }
      if(!freed){
         halo.mesh.visible=true
         halo.mesh.position.set(x,y,z+.174)
         halo.mesh.scale.setScalar(f*(8.31+clamp((d-55)/324)*7.5+.481*sin(t*3.98)))
         halo.u.tint.value.setRGB(...tone);halo.u.time.value=t;halo.u.power.value=d>cutRange?.62:.366
         const ping=(t*.746)%1,rad=(7.4+ping*19)*f
         add(hoops,[2.94*(1-ping),.085,.027],x,.112,z,rad,rad,rad*.41,1.571)
         for(let j=0;j<4;j++){
            const a=(j*.25+t*.325)%1
            add(glitter,cutting?mint:fire,x,y+(7.1+17*a)*f,z,.568*(1-a)*f,3.72*(1-a)*f,.561*(1-a)*f,0,t,0)
         }
         ray(glow,tone,x,y+5.37*f,z,x,y+17.61*f,z,.135*f)
      }
      for(const j of [-1,1]){
         const cableT=freed?smooth(clamp(u/.485)):0
         const span=clamp(1-cableT)
         const ax=x+a.side*2.417,az=z+1.47*j
         const bx=catchPoint.x+j*4.65,by=catchPoint.y,bz=catchPoint.z+j*2.61
         let px=ax,py=y,pz=az
         for(let i=1;i<=38;i++){
            const p=i/38*span,X=mix(ax,bx,p),Z=mix(az,bz,p),Y=mix(y,by,p)-sin(Math.PI*p)*(1.46+5*cableT)+p*(.427*sin(i*.53-5*t)-2.4*cableT)
            ray(cables,undefined,px,py,pz,X,Y,Z,(i%2?.32:.239)*f)
            ray(glow,i%4?tone:amber,px,py+.213,pz+.144,X,Y+.213,Z+.144,.128*f)
            if(i%5===2)add(housing,brass,X,Y,Z,.441*f,.641*f,.436*f,1.571,.59)
            px=X;py=Y;pz=Z
         }
      }
      if(cutting&&!hooked){
         for(const side of [-1,1]){
           const A=r.x+side*1.66,B=r.y+.041,C=-r.s-2.15
           ray(glow,aqua,A,B,C,x,y,z+1,.119+phase*.095)
           ray(glow,mint,A,B+.04,C,x,y+.04,z+1,.061+phase*.039)
           for(let i=0;i<65;i++){
              const k=(t*1.99+i/65)%1,h=k*2.17+side*1.74+t*3.1,rad=(.063+.84*k)*sin(k*3.14)
              add(glitter,i%5?mint:jade,mix(A,x,k)+cos(h*13)*rad,mix(B,y,k)+sin(h*13)*rad,mix(C,z,k),.083,.081,1.34)
           }
         }
      }
   }
   if(freed){
     const p=clamp(u/1.3)
     if(p<1)for(let i=0;i<160;i++){
       const rad=(2+p*(7+15*(.5+.5*sin(i*375.8)))),b=i*2.39996
       const X=x+cos(b)*rad,Y=y+sin(b)*rad+19*p-28*p*p,Z=z+rad*cos(i*6.88)
       if(Y<0)continue
       const w=(.09+(.5+.5*sin(4.66*i))*.34)*(1-p)
       if(i%4)add(glitter,i%3?mint:aqua,X,Y,Z,w,w*3.16,w,1,b,b-1.57)
       else add(braces,center,X,Y,Z,w*1.67,w*3.14,w*1.72,t*8,b*3,t+b)
     }
     // The open lane is marked by foam and three low, blue chevrons.
     if(d>-28){
       for(let k=0;k<6;k++){
          const l=(k/6+t*.613)%1,z0=z+7+55*l
          for(const j of [-1,1]){
             const X=x+j*(8.2+1.44*cos(3*l))
             ray(glow,aqua,X,1.91,z0,X-j*3.43,.68,z0-3.32,.144)
             add(glitter,mint,X-j*1.613,1.12,z0-1.52,.27,.18,1.036,.24,0,j*.661)
          }
       }
     }
   }
   end(...sets)
 }
}


function rescue(root,map,wake){
 const creature=humpbacks(root,map),whale=creature(),lock=mooring(root)
 const beads=sprayOffSkin(root,whale.mesh)
 const rise=impact(root,map),fall=impact(root,map),release=impact(root,map)
 const fountain=impact(root,map),chest=impact(root,map),tail=impact(root,map)
 let previous=-1,beginning=0
 const still=batch(root,new T.TorusGeometry(1,.014,6,78),bright(),13)
 return (t,r,menu)=>{
   const m=r.mission,free=menu||r.free
   if(previous<0||t-previous>.28)beginning=t
   previous=menu?t:-1
   let a=free?null:m.pod||objective(r),saved=!free&&!!m.pod
   const ambient=free||r.s<31495||r.s>36178&&m.cut>=3&&!saved
   let h=0,age=0,jump=0,side=1,phase=0,show=false
   let x=0,z=0,originX=0,originZ=0,scale=3.54
   if(ambient){
      // In free flight, breaches are separated by long stretches of open water.
      // The introductory whale submerges before the tow lane opens.
      const track=openWater(r.s,free),{lane,at:s}=track
      const d=s-r.s
      show=menu||d>-106&&d<410
      side=track.side
      originX=menu?-1:side*(21.4+sin(lane*.65)*5)
      originZ=menu?-r.s-89:-s
      if(menu){
        const cycle=(t-beginning+.695)%6.58
        jump=cycle<4.276?cycle:0
        if(cycle>=4.276)h=-23.1*(1-smooth(clamp((cycle-4.276)/1.86)))
        originX=16.67
      }else jump=free||lane?clamp((r.s-track.launch)/track.rate,0,4):0
      if(!lane&&!free)h=-smooth(clamp((86-d)/66))*13
      if(!menu&&free)h-=smooth(clamp((d-304)/102))*18
      if(!free&&lane)h-=smooth(clamp((d-270)/57))*17.3
      if(menu)scale=3.22
      a=null
   }else if(a){
      const d=a.end-r.s
      show=d<712
      side=a.side
      originX=a.x+side*(29.4+2.4*sin(7*a.i))
      originZ=-a.s-26.4
      scale=3.965+.19*cos(a.i*3.14)
      if(saved){age=a.age;jump=a.jump}
      phase=a.i*4.379
      h=.35-smooth(clamp((d-570)/144))*9
   }
   if(!show){
     whale.mesh.visible=false;beads();lock(null,t,r);wake.w=0
     begin(still);end(still)
     for(const f of [rise,fall,release,fountain,chest,tail])f(0,0,-1)
     return
   }
   const bob=.237*sin(t*1.174+phase)+h
   const {x:cx,y:cy,z:cz,yaw,pitch,roll,speed}=breach(jump,side,scale,originX,originZ,bob,t+phase)
   x=cx;z=cz
   const y=cy
   whale.mesh.visible=true
   whale.turn(t+phase,x,y,z,scale,yaw,pitch,roll,speed,ambient?0:saved?1-clamp(age/.26):1,saved?clamp(age*4)*clamp(1-age*.24):0,jump)
   beads(jump,side,scale,originX,originZ)
   lock(a,t,r,whale.tether,saved)
   const n=sin(pitch)
   const dist=Math.abs(n)>.05?clamp(-cy/n,-6.51*scale,6.71*scale)*cos(pitch):0
   const contact=.76*(1-smooth(clamp((Math.abs(cy)-Math.abs(n)*5.92*scale-2.04)/6.6)))
   wake.set(cx+sin(yaw)*dist,cz+cos(yaw)*dist,yaw,contact)
   begin(still)
   if(wake.w>.041){
      for(let j=0;j<5;j++){
         const k=(t*.391+.2*j)%1
         add(still,[.045* (1-k),.381* (1-k)*wake.w,.49*(1-k)*wake.w],x,.125,z,(5+6*k),(18.1+7*k),2,1.571,yaw)
      }
   }
   end(still)
   const jaw=impactPoint(whaleContact,side,scale,originX,originZ,'jaw')
   const body=impactPoint(bodyContact,side,scale,originX,originZ,'chest')
   const fluke=impactPoint(tailContact,side,scale,originX,originZ,'tail')
   rise(originX+side*7.63,originZ-1.16,jump>0?jump:-1,13.42,.79)
   fall(jaw.x,jaw.z,jump-whaleContact,14.89,.86)
   chest(body.x,body.z,jump-bodyContact,18.18,.62)
   tail(fluke.x,fluke.z,jump-tailContact,11.28,.878)
   const blow=(t+phase)%4.81
   fountain(x-side*13.1,z+6.7,jump===0&&y>-3?blow-.28:-1,3.16,3.43)
   if(saved)release(a.x,-a.s,age,14.42,.631,true)
   else release(0,0,-1)
 }
}
export function whaleBay(scene,map){
 const root=node(scene,null,null,'极光鲸湾')
 const wake=scene.userData.whaleWake
 const ice=floes(root,map),whales=rescue(root,map,wake)
 return (t,r,menu)=>{
   root.visible=r.world===6
   if(!root.visible)return
   ice(t,r);whales(t,r,menu)
 }
}
