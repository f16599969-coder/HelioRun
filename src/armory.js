import {signets} from './signet.js'
import {starblades} from './starblade.js'
import {artillery} from './echos.js'
import {frost} from './frost.js'
import * as T from 'three'
import {darkLance} from './dark-lance.js'
import {escortOffset} from './sorties.js'
import {rng,clamp,smooth} from './noise.js'
import {novaTime,corePos,bossStart} from './course.js'

// Each beam segment is an instanced ribbon. Its luminous core, falloff and
// penumbra share one draw call in both the world and the reflected view.
function ribbons(parent){
 const cap=5800
 const geo=new T.InstancedBufferGeometry()
 geo.setIndex([0,1,2,2,1,3])
 geo.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,0,1,0,1,-1,0,1,1,0],3))
 const data=new T.InstancedInterleavedBuffer(new Float32Array(cap*12),12)
 data.setUsage(T.DynamicDrawUsage)
 for(const [s,i] of [['startPos',0],['endPos',4],['tint',8]])geo.setAttribute(s,new T.InterleavedBufferAttribute(data,4,i))
 const shader=new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`attribute vec4 startPos,endPos,tint;
     varying vec2 offset; varying vec4 C; varying float above;
     void main(){
       vec3 a=(modelViewMatrix*vec4(startPos.xyz,1.)).xyz;
       vec3 b=(modelViewMatrix*vec4(endPos.xyz,1.)).xyz;
       vec2 d=b.xy/max(.01,-b.z)-a.xy/max(.01,-a.z);
       vec2 axis=length(d)<.00001?vec2(.707):normalize(d);
       vec3 pos=mix(a,b,position.x);
       float radius=mix(startPos.w,endPos.w,position.x);
       float minWidth=-pos.z*.0021;
       float w=max(radius,minWidth);
       pos.xy+=vec2(-axis.y,axis.x)*position.y*w + axis*(position.x-.5)*w*.6;
       C=tint;
       C.rgb*=min(1.,radius/max(.0001,minWidth));
       offset=position.xy;
       above=mix(startPos.y,endPos.y,position.x);
       gl_Position=projectionMatrix*vec4(pos,1.);
     }`,
   fragmentShader:`varying vec2 offset; varying vec4 C;varying float above;
     void main(){
       if(above<0.)discard;
       float d=abs(offset.y);
       float core=exp(-d*d*55.);
       float pen=(1.-d)*(1.-d);
       float fall=mix(1.,smoothstep(.0,.17,offset.x)*(1.-smoothstep(.82,1.,offset.x)),C.a);
       gl_FragColor=vec4((C.rgb*(core*1.3+pen*.41)+min(1.,length(C.rgb)*.16)*core*core*.6)*fall,1.);
     }`
 })
 const mesh=new T.Mesh(geo,shader);mesh.frustumCulled=false;mesh.renderOrder=9;parent.add(mesh)
 const a=data.array
 let k=0
 function line(x,y,z,u,v,w,w0,w1,col,power=1,taper=0){
   if(k>=a.length||power<.0001)return
   a[k++]=x;a[k++]=y;a[k++]=z;a[k++]=w0
   a[k++]=u;a[k++]=v;a[k++]=w;a[k++]=w1
   a[k++]=col[0]*power;a[k++]=col[1]*power;a[k++]=col[2]*power;a[k++]=taper
 }
 function flush(){
   geo.instanceCount=k/12;mesh.visible=!!k
   if(k){data.clearUpdateRanges();data.addUpdateRange(0,k);data.needsUpdate=true}
   k=0
 }
 return {line,flush}
}
const teal=[.026,1.39,2.72],blue=[.082,.34,2.63],gold=[3.6,.97,.088],sun=[3.4,2.32,.69],red=[3.31,.186,.049],lilac=[1.21,.38,2.82],ice=[.63,2.68,3.05]
const skyBolt=[.058,1.35,2.6]
const TAU=Math.PI*2
const {sin,cos,exp}=Math
export function armory(parent){
 const {line,flush}=ribbons(parent),bow=frost(parent)
 const lance=darkLance(parent)
 const extra=artillery(line,star,burst,arc,lance.project),blades=starblades(parent)
 const flash=signets(line,star,arc)
 const random=rng(177),volleys=[],sparks=[],rings=[]
 const pool=Array.from({length:2160},()=>[random(),random(),random(),random()])
 function burst(x,y,z,n,power,col,big=false,cold=false){
   for(let i=0;i<n;i++){
     const a=random()*TAU,s=power*(.2+random()**2),l=(big?.45:.13)+random()*(big?.86:.28)
     const dx=cos(a)*s,dy=sin(a)*s,dz=(random()-.36)*s*1.8
     sparks.push({x,y,z,dx,dy,dz,col:i%5?col:cold==='auric'?i%2?sun:[3.63,2.33,1.05]:i%2?ice:cold?skyBolt:sun,w:(big?.36:.104)*(.42+random()),l,t:0})
   }
 }
 function star(x,y,z,size,col,alpha=1){
   line(x-size,y,z,x+size,y,z,.072*size,.072*size,col,1.55*alpha,1)
   line(x,y-size*.41,z,x,y+size*.41,z,.135*size,.135*size,col,alpha,1)
   line(x-size*.11,y-size*.1,z,x+size*.11,y+size*.1,z,.33*size,.33*size,col,.6*alpha,1)
 }
 function arc(x,y,z,R,angle,length,Y,col,w,power,n,distort=0){
   let a=x+R*cos(angle),b=y+R*Y*sin(angle),c=z
   for(let i=1;i<=n;i++){
     const h=i/n,k=angle+length*h
     const rad=R*(1+distort*sin(k*9+.16*z)*sin(h*Math.PI))
     const u=x+rad*cos(k),v=y+rad*Y*sin(k),d=z+distort*R*2*sin(k*5)
     line(a,b,c,u,v,d,w,w,col,power)
     a=u;b=v;c=d
   }
 }
 function action(type,p,r){
   if(type==='assist'){
     const rays=[]
     for(let i=0;i<r.allies;i++){
       const sign=i?1:-1
       rays.push({x:r.x+sign*escortOffset(),y:r.y+1.13,z:-r.s-3.36,u:p.x,v:p.y,w:-p.s,bx:sign*5,by:3,col:teal,phase:0,len:.18,width:.55,leap:0})
     }
     volleys.push({rays,t:0,col:teal,power:1,targets:[p],blocked:false,hit:false,assist:true})
   }
   if(type==='shot'){
     if(r.ship>=2){
       volleys.push({...p,model:r.ship,x:r.x,y:r.y,s:r.s,t:0,hit:false})
       return
     }
     if(r.ship===1){
       volleys.push({...p,x:r.x,y:r.y+.11,s:r.s,arrow:true,t:0,hit:false})
       return
     }
     const strong=p.power===2,col=strong?gold:teal
     const rays=[],m=strong?6:5
     for(const sign of [-1,1]){
       for(let k=0;k<m;k++){
         const i=k*2+(sign===1?1:0),target=p.targets.length&&k<3?p.targets[i%p.targets.length]:null
         const xx=r.x+sign*(1.14+k*.305)
         let range=target?target.s-r.s-(p.blocked?8:0):143+random()*32
         if(range<2)continue
         let c=k/(m-1)
         const tx=target?target.x+sign*.72:r.x+sign*range*(.042+c*.22)
         const ty=target?target.y:r.y+(.018+.081*sin(k*2.24+r.shots*.62))*range
         const tz=-r.s-range
         rays.push({key:target?.key,x:xx,y:r.y+.07,z:-r.s-.79,u:tx,v:Math.max(.9,ty),w:tz,
           bx:sign*(target?3.95*k:4.3*c),by:target?(k-1)*4.2:3.3*cos(k+r.shots*.44),col:k===0?strong?sun:ice:col,
           phase:random()*TAU,len:clamp(.08+range*.00068,.09,.25),width:(strong?.365:.464)*(1-c*.38),leap:k*.004})
       }
       burst(r.x+sign*1.78,r.y+.2,-r.s-1.45,24,12,col)
     }
     volleys.push({rays,t:0,col,power:p.power,targets:p.targets,blocked:p.blocked,hit:false})
   }
   if(type==='kill'||type==='pierce'||type==='shatter'){
     const cold=r.ship===1||r.ship===3||r.ship===4,ink=r.ship===10?[3.44,1.48,.243]:r.ship===9?[.138,1.39,3.71]:r.ship===7?[1.85,.32,3.63]:r.ship===8?[.03,3.3,2.2]:r.ship===4?[.051,1.52,3.66]:r.ship===5?[3.66,.482,.019]:r.ship===6?[3.93,1.66,.19]:r.ship===3?[.136,2.26,1.19]:r.ship===2?[3.2,.332,.026]:null
     const big=p.id===-1&&type==='kill',h=type==='shatter'
     const x=p.x,y=p.y,z=-p.s
     burst(x,y,z,big?500:h?120:72,big?64:h?40:31,ink||(cold?ice:type==='pierce'?teal:gold),big,r.ship===10?'auric':cold)
     const tracked=type==='pierce'&&p.id===-1
     rings.push({x,y,z,key:tracked?p.key:null,rail:tracked?r.s:null,age:0,scale:big?87:h?33:ink?10:16,life:big?1.18:ink?.26:.61,col:ink||(cold?skyBolt:big?sun:h?red:gold),tint:ink||ice})
   }
 }
 // X-12 fires one heavy shaft. The two limbs converge, then a thin
 // crystalline wave travels down the same axis as the damage corridor.
 function arrow(dt,r,v){
   v.t+=dt
   const t=v.t,f=clamp(t/.126),fade=clamp((.31-t)/.19)
   const target=v.targets[0],focus=target?.key&&(r.duel||r.dragon||r.mini||r.relay)?.target?.key===target.key?(r.duel||r.dragon||r.mini||r.relay).target:target
   const X=focus?.x??v.x,Y=focus?.y??v.y,Z=focus?.key?-focus.s:-v.s-134
   const x=r.x,y=r.y+.11,z=-r.s-1.72
   const tz=(focus&&!focus.key?-focus.s:Z)+(v.blocked?6:0)
   if(tz>=z-.1)return
   const L=v.power===2?.39:.27
   for(const side of [-1,1]){
     const start=x+side*1.72
     if(t<.14)star(start,y,z,1.15,ice,1-t/.14)
     let a=start,b=y,c=z
     for(let j=1;j<=13;j++){
        const d=j/13*f
        const radius=(1-d)*1.72
        const q=x+(X-x)*d+side*radius*cos(d*5.74)
        const h=y+(Y-y)*d+side*radius*sin(d*5.74)*.77
        const w=z+(tz-z)*d
        line(a,b,c,q,h,w,L*.51,L*.8,skyBolt,.82*fade)
        a=q;b=h;c=w
     }
   }
   const at=d=>[x+(X-x)*d,y+(Y-y)*d,z+(tz-z)*d]
   const head=at(f),tail=at(Math.max(0,f-.32))
   line(...tail,...head,L*.3,L*2,ice,fade*1.35)
   star(...head,1.06+f*1.25,ice,fade)
   for(let k=0;k<4;k++){
     const a=k*1.570796+t*9
     const [xx,yy,zz]=at(f*.917)
     line(xx+cos(a)*1.6,yy+sin(a)*1.6,zz,...head,.25,.01,skyBolt,fade)
   }
   if(t>.104&&!v.hit){
      v.hit=true
      for(const p of v.targets){
         const at=p.key?focus:p
         burst(at.x,at.y,-at.s+(v.blocked?7:1.4),v.blocked?13:31,20,ice,false,true)
       }
   }
   if(t>.119){
     const R=1.3+(t-.119)*24
     arc(X,Y,tz,R,0,TAU,.97,skyBolt,.19,fade*.92,32)
     if(!v.blocked&&focus&&!focus.key)line(X,Y,tz,X,Y,tz-58,.47,.06,ice,fade*.79)
   }
 }
 function volley(dt,r,v){
   if(v.model){extra.shot(r,v,dt);return}
   if(v.arrow){arrow(dt,r,v);return}
   v.t+=dt
   const t=v.t
   if(!v.assist&&t<.1){
     for(let sign of [-1,1])star(r.x+sign*1.73,r.y+.12,-r.s-1.53,1.39*(1-t*6),v.col,.76)
   }
   const target=v.targets[0],focus=target?.key&&(r.duel||r.dragon||r.mini||r.relay)?.target?.key===target.key?(r.duel||r.dragon||r.mini||r.relay).target:null
   if(!v.hit&&t>.071){
     v.hit=true
     for(const p of v.targets){
       const at=focus||p
       burst(at.x,at.y,-at.s+(v.blocked?8:3),v.blocked?19:33,27,v.blocked?lilac:v.col)
     }
   }
   for(const b of v.rays){
     const travel=(t-b.leap)/b.len
     if(travel<0||travel>1.78)continue
     if(focus&&b.key===focus.key){
       b.u=focus.x;b.v=focus.y;b.w=-focus.s+(v.blocked?8:0)
     }
     let prev=null
     const end=clamp(travel+.065),tail=clamp(travel-.78)
     const fade=clamp((1.72-travel)*1.62)
     for(let k=0;k<=18;k++){
       const q=k/18,a=tail+(end-tail)*q,bulge=4*a*(1-a)
       const x=b.x+(b.u-b.x)*a+b.bx*bulge,y=b.y+(b.v-b.y)*a+b.by*bulge
       const z=b.z+(b.w-b.z)*a
       const width=b.width*(.32+q*1.15)*(1+a*1.9)
       if(prev&&z<-r.s-.3&&prev[2]<-r.s+.85){
         line(prev[0],prev[1],Math.min(-r.s-.22,prev[2]),x,y,z,prev[3],width,b.col,fade*(.26+q*q*1.12))
       }
       if(k%2&&z<-r.s-1&&a<.95){
         const ang=b.phase+k*8.4+t*13,rad=(.2+.31*(1-q))*(1+2*a)
         const sx=x+rad*cos(ang),sy=y+rad*sin(ang)
         line(sx,sy,z,sx+rad*.23*cos(ang),sy+rad*.23*sin(ang),z+.52+2.8*a,
           width*.24,.018,k%3===0?ice:b.col,.9*fade,1)
       }
       if(k===18&&a<.99&&z<-r.s-.5)star(x,y,z,width*2.69,b.col,fade)
       prev=[x,y,z,width]
     }
   }
 }
 // The corona opens in two beats: collapsing stardust, then a spiral of
 // lances. The inner lances intersect the core, outer rays cover the route.
 function nova(r){
   const h=novaTime-r.nova,t=h-.32
   const accent=gold,soft=sun,core=[2.85,1.65,.62]
   const x=r.x,y=r.y+.44,z=-r.s
   const exhaust=smooth(clamp(r.nova/.62)),u=clamp(h/.32)
   if(t<.16){
     const R=1.88+(1-u)**2*11.5+13*Math.max(0,t)
     const intensity=clamp(h*10)*clamp((.16-t)*6.25)
     for(let k=0;k<5;k++){
       arc(x,y,z-4.4-k*.26,R+.44*k,h*7+1.26*k,1.78,.92,k%2?accent:core,.14,intensity,27,.025)
     }
     for(let i=0;i<390;i++){
       const [a,b,c,d]=pool[i]
       const rad=R*(.6+b*.7)+(1-u)*9*c
       const angle=a*TAU+t*(3.1+c*2.7)
       const dx=rad*cos(angle),dy=rad*sin(angle),zz=z-4-d*9
       line(x+dx,y+dy,zz,x+dx*.84,y+dy*.84,zz-.3,.011,.087,b>.51?ice:gold,intensity,1)
     }
   }
   if(t<=0)return
   const duel=r.dragon||r.mini
   const overlay=duel?.beam||duel?.attack?.kind==='star'
   const energy=exhaust*smooth(clamp(t*10))*(duel?(overlay?.58:.78):1)
   const reach=clamp(t*3.95)
   const boss=(r.duel||r.dragon||r.mini||r.relay)?(r.duel||r.dragon||r.mini||r.relay).target:r.world===4&&r.s>=bossStart-150&&r.core>0?corePos(r.s,r):null
   const tx=boss?boss.x:x,ty=boss?boss.y:y+5,L=boss?boss.s-r.s:118
   const flare=exp(-t*6.5)*1.37
   // Rotating, broken launch halo and the radial filaments around it.
   for(let i=0;i<3;i++){
     let zz=z-5.2-i*1.14,rad=(5.25+i*.62)*(.61+.39*reach)
     for(let j=0;j<6;j++){
       let a=j*TAU/6+t*(i%2?-1.43:1.28)
       arc(x,y,zz,rad,a,.96,.86,i===1?ice:accent,.101+i*.016,energy*.93,14)
       star(x+rad*cos(a),y+rad*.86*sin(a),zz,.79,i===1?blue:sun,energy*.88)
     }
   }
   for(let j=0;j<46;j++){
     const a=j*TAU/46+t*.9,rad=6.6+.93*sin(3*a+t*5.2)
     const v=rad+(j%2?1:2.49)
     line(x+rad*cos(a),y+rad*sin(a)*.83,z-6,x+v*cos(a),y+v*sin(a)*.84,z-6.4,.09,.029,gold,.68*energy)
   }
   const ribbons=duel?overlay?10:14:20
   for(let j=0;j<ribbons;j++){
     const a=TAU*j/ribbons+t*1.3,outer=j%2===1
     const col=outer?(j%4===1?accent:soft):(j%4===0?core:ice)
     let xx=x+5.8*cos(a),yy=y+4.88*sin(a),zz=z-6
     const len=(outer?162:L)*reach
     const radius=outer?32:14
     for(let k=1;k<=28;k++){
       const s=k/28,depth=s*len,progress=s*reach
       const ang=a+progress*(outer?.82:-2.81)
       const width=(1-progress)*5.8+sin(progress*Math.PI)*radius+progress*(outer?62:1.33)
       const amount=(outer?0:smooth(progress))
       const dx=x+(tx-x)*amount+cos(ang)*width
       const dy=Math.max(.22,y+(ty-y)*amount+(sin(ang)*.84)*width+progress*(outer?5:0))
       const dz=z-6-depth+(outer?0:8*progress)
       const w=(.21+.83*progress)*(.86+.28*sin(26*s-20*t+2*j))*(duel?.65:1)
       line(xx,yy,zz,dx,dy,dz,w,w,col,(outer?.69:.84)*energy)
       if(k%6===0)star(dx,dy,dz,w*1.88,col,energy*.52)
       xx=dx;yy=dy;zz=dz
     }
   }
   // Beam pairs fuse in front of the ship. Auras brighten on each damage tick.
   for(let k=0;k<6;k++){
     const a=k*TAU/6-t*5.46,side=cos(a),sideY=sin(a)
     let xx=x+side*2.02,yy=y+sideY*.77,zz=z-3
     for(let j=1;j<=22;j++){
       const q=j/22*reach
       const angle=a+q*5
       const rad=(1-q)*2.1+.64*sin(q*12.41)
       const dx=x+(tx-x)*q+rad*cos(angle),dy=y+(ty-y)*q+rad*sin(angle)
       const dz=z-3-(L-6)*q
       let w=(.39+q*1.56)*(duel?.57:1)
       line(xx,yy,zz,dx,dy,dz,w,w,k%2?accent:core,energy*.47)
       xx=dx;yy=dy;zz=dz
     }
   }
   star(tx,ty,z-L+4,5+7*r.pulse,sun,energy*.64)
   for(let j=0;j<4;j++){
     const f=(t*1.21+j*.25)%1
     const rad=4+43*f
     arc(x,y,z-5-f*81,rad,0,TAU,.86,j%2?core:accent,.26+f*.65,energy*(1-f)*.84,83,.016)
   }
   // Wave of hot fragments flows ahead at a range of angles and speeds.
   for(let i=0;i<1780;i++){
     const [a,b,c,d]=pool[i],f=(t*(.56+1.1*d)+b)%1
     const A=a*TAU+t*(1-c)*1.62+f*.79
     const rr=3.3+f*41*(.21+c)
     const dx=rr*cos(A),dy=rr*sin(A)*.78,zz=z-2.5-f*(21+d*59)
     const w=(.025+d*d*.087)*(1+f)
     const du=.93-.12*d
     line(x+dx*du,y+dy*du,zz+1.4+d*d*2,x+dx,y+dy,zz,w*.34,w,
       i%3===0?ice:i%2?soft:accent,energy*.92*(1.16-f*.6),1)
   }
   if(flare>.013){
     arc(x,y,z-10-75*t,6+75*t,0,TAU,.96,sun,.71,flare,96,.018)
   }
 }
 function update(t,dt,r){
   for(let i=volleys.length-1;i>=0;i--){
     const v=volleys[i]
     volley(dt,r,v)
     if(v.t>.49)volleys.splice(i,1)
   }
   for(let i=sparks.length-1;i>=0;i--){
     const s=sparks[i];s.t+=dt
     if(s.t>s.l||s.z>-r.s+2.6){sparks[i]=sparks[sparks.length-1];sparks.pop();continue}
     s.dy-=dt*8.1;s.x+=s.dx*dt;s.y+=s.dy*dt;s.z+=s.dz*dt
     const fade=1-s.t/s.l
     line(s.x-s.dx*.056,s.y-s.dy*.056,s.z-s.dz*.056,s.x,s.y,s.z,s.w*.17,s.w,s.col,fade*1.26,1)
   }
   const boss=r.duel||r.dragon||r.mini||r.relay
   for(let i=rings.length-1;i>=0;i--){
     const f=rings[i];f.age+=dt
     if(f.rail!=null){
       // During MAX a world-fixed burst used to fly back through the player.
       const socket=boss?.spots?.find(p=>p.key===f.key)
       f.z-=r.s-f.rail;f.rail=r.s
       if(socket){f.x=socket.x;f.y=socket.y;f.z=-socket.s+1.66}
     }
     if(f.age>=f.life||f.z>-r.s+1){rings.splice(i,1);continue}
     const q=f.age/f.life,R=f.scale*q**.77
     arc(f.x,f.y,f.z,R,0,TAU,.92,f.col,.76,1-q,63,.023)
     arc(f.x,f.y,f.z+2,R*1.3,0,TAU,.38,f.tint,.41,.87*(1-q),49,.018)
     star(f.x,f.y,f.z+.65,f.scale*(.21+.23*q),f.col,(1-q)**3*2)
   }
   const active=boss?.target||(r.world===4&&r.s>=bossStart-150&&r.core?corePos(r.s,r):r.frostTarget)
   const to=active?[active.x,active.y,-active.s+2]:[r.x,r.y+4,-r.s-109]
   blades(r,to)
   flash(r,to)
   extra.update(t,r,active)
   bow(t,dt,r,r.ship===1&&r.nova>0)
   if(!r.ship&&r.nova>0)nova(r)
   lance.flush();flush()
 }
 function reset(){blades(null);bow(0,0,null,false);sparks.length=volleys.length=rings.length=0;lance.flush();flush()}
 return {action,update,reset}
}
