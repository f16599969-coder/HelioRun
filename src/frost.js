import * as T from 'three'
import {corePos,bossStart} from './course.js'
import {novaTime,frostBeats} from './weapons.js'

// 霜弦天落 · three releases from one folding crystal bow.
// Local +Z is towards the chase camera. Components are built in the player's
// frame so a fast overdrive does not leave the string or the plume behind.
const {sin,cos,PI,exp,pow,min,max,abs,sqrt}=Math,TAU=PI*2
const clip=x=>min(1,max(0,x)),ease=x=>{x=clip(x);return x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t
const point=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t)]
const move=(p,x,y,z=0)=>[p[0]+x,p[1]+y,p[2]+z]
const hash=i=>{const k=sin(641.183*i+91.21)*43623.578;return k-Math.floor(k)}
const frostBlue=[.013,.46,1.16],aqua=[.024,1.02,1.57],silver=[.695,1.55,2.04],white=[1.97,2.85,3.43]
const dark=[.006,.049,.146],steel=[.018,.218,.412],glass=[.027,.582,.96],sky=[.072,.886,1.33],light=[.28,1.1,1.43]
// Two batches, one translucent for faceted arrow heads and one additive for
// their caustics, afterimages and needle glints. No per-feather scene nodes.
function emitter(root){
 const meshMat=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
  vertexShader:`attribute vec4 frostTint;varying vec4 C;varying float H;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    C=frostTint;H=world.y;gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`varying vec4 C;varying float H;
   void main(){if(H<.03)discard;gl_FragColor=C;}`
 })
 const linesMat=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
  vertexShader:`attribute vec4 p0,p1,lum;varying vec4 colorF;varying vec2 U;varying float heightF;
   void main(){
    vec4 wp0=modelMatrix*vec4(p0.xyz,1.),wp1=modelMatrix*vec4(p1.xyz,1.);
    vec3 a=(viewMatrix*wp0).xyz,b=(viewMatrix*wp1).xyz;
    vec2 d=b.xy/max(.01,-b.z)-a.xy/max(.01,-a.z);
    vec2 axis=length(d)>.000001?normalize(d):vec2(1.,0.);
    float t=position.x,m=mix(p0.w,p1.w,t);
    vec3 p=mix(a,b,t);
    float w=max(m,-p.z*.00165);
    p.xy+=vec2(-axis.y,axis.x)*position.y*w;
    heightF=mix(wp0.y,wp1.y,t);
    colorF=vec4(lum.rgb*min(1.,m/max(.00001,w)),lum.a);
    U=position.xy;gl_Position=projectionMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec4 colorF;varying vec2 U;varying float heightF;
   void main(){
    if(heightF<.02)discard;
    float f=abs(U.y),k=1.-f;
    float beam=exp(-f*f*56.)+.47*k*k;
    float soft=smoothstep(.0,.48,min(U.x,1.-U.x));
    float shape=colorF.w<-.1?pow(k,2.)*soft:beam*mix(1.,soft,colorF.a);
    gl_FragColor=vec4(colorF.rgb*shape,1.);
   }`
 })
 const solid=new T.BufferGeometry(),rays=new T.InstancedBufferGeometry()
 const vert=new T.InterleavedBuffer(new Float32Array(7000*7),7).setUsage(T.DynamicDrawUsage)
 const beam=new T.InstancedInterleavedBuffer(new Float32Array(4000*12),12).setUsage(T.DynamicDrawUsage)
 solid.setAttribute('position',new T.InterleavedBufferAttribute(vert,3,0))
 solid.setAttribute('frostTint',new T.InterleavedBufferAttribute(vert,4,3))
 rays.setIndex([0,1,2,2,1,3])
 rays.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,0,1,0,1,-1,0,1,1,0],3))
 for(const [key,k] of [['p0',0],['p1',4],['lum',8]])rays.setAttribute(key,new T.InterleavedBufferAttribute(beam,4,k))
 const slab=new T.Mesh(solid,meshMat),fire=new T.Mesh(rays,linesMat)
 slab.frustumCulled=fire.frustumCulled=false
 slab.renderOrder=7;fire.renderOrder=8
 root.add(slab,fire)
 const v=vert.array,b=beam.array
 let x=0,y=0
 function put(p,c,alpha){v[x++]=p[0];v[x++]=p[1];v[x++]=p[2];v[x++]=c[0];v[x++]=c[1];v[x++]=c[2];v[x++]=alpha}
 function tri(p,q,r,c,d,e,a){if(x+21>v.length||a<.002)return;put(p,c,a);put(q,d,a);put(r,e,a)}
 function line(A,B,w,h,col,strength,falloff=0){
   if(y+12>b.length||strength<.0001)return
   b[y++]=A[0];b[y++]=A[1];b[y++]=A[2];b[y++]=w
   b[y++]=B[0];b[y++]=B[1];b[y++]=B[2];b[y++]=h
   b[y++]=col[0]*strength;b[y++]=col[1]*strength;b[y++]=col[2]*strength;b[y++]=falloff
 }
 function finish(){
   solid.setDrawRange(0,x/7);rays.instanceCount=y/12
   for(const [attr,size] of [[vert,x],[beam,y]]){
     attr.clearUpdateRanges();attr.addUpdateRange(0,size);attr.needsUpdate=true
   }
   x=0;y=0
 }
 return {tri,line,finish}
}

export function frost(parent){
 const root=new T.Group();root.name='Astra / Froststring';root.visible=false;parent.add(root)
 const {tri,line,finish}=emitter(root)
 const radiate=(p,s,c,f)=>{
   line(move(p,-s,0),move(p,s,0),s*.178,s*.178,c,1.28*f,1)
   line(move(p,0,-s*.68),move(p,0,s*.68),s*.11,s*.11,c,.86*f,1)
   line(move(p,-s*.61,0),move(p,s*.61,0),s*.67,s*.67,c,.81*f,-1)
 }
 const arc=(o,rad,lo,hi,aspect,width,c,alpha,n=28,tilt=0)=>{
   let p
   for(let j=0;j<=n;j++){
     const a=mix(lo,hi,j/n),q=move(o,rad*cos(a),rad*sin(a)*aspect,tilt*rad*sin(a))
     if(p)line(p,q,width,width,c,alpha)
     p=q
   }
 }
 function crystal(base,tip,w,slant,alpha,sweep,brightness=1,etched=true){
   const dx=tip[0]-base[0],dy=tip[1]-base[1],k=1/max(.1,Math.hypot(dx,dy))
   const vx=-dy*k*w*slant,vy=dx*k*w*slant
   const cross=(f,width,z)=>move(point(base,tip,f),vx*width,vy*width,z*w)
   const a=cross(.32,1,.12),b=cross(.44,-.73,slant*.11),c=cross(.25,-.2,.59),d=cross(.72,.04,.31)
   tri(base,a,c,dark,steel,light,alpha*.88);tri(a,c,d,steel,light,glass,alpha*.93)
   tri(base,c,b,steel,sky,dark,alpha*.84);tri(c,b,d,glass,dark,steel,alpha)
   tri(a,tip,d,sky,light,steel,alpha*.81);tri(d,b,tip,glass,dark,light,alpha*.93)
   const g=alpha*brightness
   line(base,a,.041,.058,aqua,.54*g);line(a,tip,.078,.014,silver,.78*g)
   line(b,tip,.041,.02,aqua,g*.76)
   line(base,c,.029,.039,frostBlue,g*.52);line(c,tip,.043,.009,silver,.78*g)
   if(etched){
     const inner=cross(.3,.41,.48),r=cross(.87,.153,.36)
     line(inner,r,.016,.033,white,.62*g)
     const h=point(inner,r,sweep)
     radiate(h,w*.49,silver,g*.68)
     for(let j=0;j<3;j++){
       const u=.41+j*.063
       line(cross(u,-.54,.22),cross(u+.07,-.26,.38),.014,.018,aqua,g*.75)
     }
     line(a,tip,.49,.041,frostBlue,.36*g,1)
   }
 }
 function bow(time,aspect,open,alpha,recoil){
   const flap=.11*sin(time*7.1)-recoil*.77
   const top=1+.13*(1-aspect)
   const handle=[0,.95,-4.1]
   const lean=.18*sin(3*time)*open
   for(let s of [-1,1]){
     // Independent flight feathers hinge open in succession. Negative space
     // between shafts is maintained even through the recoil.
     const axis=(u,h,z)=>[s*u*aspect,h*top+lean*s,z]
     const arch=u=>axis((2.1+u*7.36)*(.56+.44*open),
        .44+u*(.98+flap)+u*u*(2.77+open),-4.25-1.83*sin(PI*u)+2.48*u-1.1*recoil)
     for(let i=0;i<8;i++){
       const t=i/7,fold=ease((time-.022*i)/.367)
       const release=ease((time-1.8-.032*i)/.31)
       const view=alpha*fold*(1-release)
       if(view<=0)continue
       const base=arch(.026+t*.812)
       const length=(4.5+2.12*(1-t)+.92*sin(PI*t))*(.18+.82*fold)
       const a=mix(-.086,1.07,t)+.05*sin(time*6.+t*3.)+.078*flap-.4*(1-fold)
       const tip=move(base,s*aspect*length*cos(a),length*sin(a)*top+.17*flap,-1.9+2.6*t-.84*recoil)
       const w=(.495-.104*t)*(.79+.21*aspect)
       crystal(base,tip,w,s,view,(time*1.18+1.-.068*i)%1,.79)
       const joint=point(base,tip,.24)
       const blade=move(point(base,tip,1.055),-.25*s*aspect,.21,-.025)
       line(move(joint,-.35*s,.35),blade,.018,.012,silver,view*.69)
       radiate(tip,.39+.11*t,white,.46*view*(.72+.28*sin(19*time+4*i)))
     }
     for(let i=0;i<6;i++){
       const f=i/6,h=(i+.98)/6,A=arch(f),B=arch(h)
       const a=move(A,-s*.06,.24,.11),b=move(B,-s*.06,.24,.11)
       tri(A,B,a,dark,steel,glass,.91*alpha);tri(a,B,b,glass,steel,sky,.92*alpha)
       line(a,b,.056,.064,silver,alpha*.91)
       line(A,B,.035,.051,aqua,alpha*.83)
       line(A,a,.06,.06,silver,alpha*.85)
       line(move(A,.043*s,-.135),move(B,.043*s,-.135),.033,.022,aqua,.65*alpha)
       if(i===0)line(handle,A,.067,.046,aqua,.75*alpha)
     }
     const joint=arch(.03)
     const strut=axis(.56,.32,-1.1)
     line(strut,joint,.155,.107,silver,.57*alpha)
     line(strut,joint,.58,.32,frostBlue,.21*alpha)
     const barb=axis(2.97,.19,-2.8)
     tri(strut,joint,barb,dark,sky,light,.65*alpha)
     line(strut,barb,.061,.019,frostBlue,.84*alpha)
     line(joint,barb,.061,.031,silver,.53*alpha)
     const nock=arch(1),charge=clip(time/.68)
     const string=[0,1.08+.43*recoil,-2.78+charge*1.42-recoil*3]
     line(nock,string,.039,.052,silver,alpha*.89)
     line(move(nock,-.24*s,.07),move(string,0,.12),.012,.019,aqua,alpha*.6)
     const moving=point(nock,string,(time*2.27)%1)
     radiate(moving,.42,silver,alpha*.75)
     const o=arch(.47)
     arc(o,.43,0,TAU,1,.029,aqua,alpha*.78)
     arc(o,.34,0,TAU,1,.045,white,alpha*.47)
     radiate(o,.55,white,alpha)
     for(let k=0;k<2;k++)arc(o,.54,k*PI+time*s*2.24,k*PI+time*s*2.24+2.22,1,.026,silver,alpha*.72,12)
   }
 }

 function release(x,index,target,aspect,fade){
   if(x<-.22||x>.66)return
   const strength=(index===0?1:index===1?.78:1.13)*fade
   const throwTime=clip((x+.058)/.13)
   const n=index===0?1:index===1?2:12
   const peak=exp(-max(x,0)*6.5),count=n===1?36:n===2?32:20
   const launch=ease((x+.22)/.16)*peak
   for(let i=0;i<n;i++){
     const s=i%2?1:-1,w=Math.floor(i/2)/5
     const origin=n===1?[0,1.14,-2.83]:n===2?[s*4.41*aspect,2.26,-3.13]:
      [s*(5.1+4.52*w)*aspect,1.17+5.31*w,-3.61]
     const reach=n===1?1:n===2?.89:.71
     const power=strength*launch*reach
     if(power<.002)continue
     const time=clip(throwTime*(n===12?1.24-.26*w:1))
     // Paired arrows split, then cross at the live socket. The last volley
     // folds in like a fan, drawing the feather tips into its impact point.
     const path=q=>{
       const arch=sin(q*PI)
       const out=n===1?0:n===2?10.3:(3.65+w*11.)
       const spin=n===1?0:n===2?.22:w*1.36+.15
       return [
         mix(origin[0],target[0],q)+arch*s*aspect*out*cos(q*1.7+spin*.24),
         mix(origin[1],target[1],q)+arch*(n===1?.68:n===2?2.44:out*(.24+.54*sin(spin*1.85))),
         mix(origin[2],target[2],q)
       ]
     }
     let prev=null
     for(let j=0;j<=count;j++){
       const f=j/count,q=(.024+.976*time)*f,p=path(q)
       const taper=(1+q*1.64)*(.44+.56*f)
       const rad=(n===1?.45:n===2?.224:.093)*taper
       if(prev){
         line(prev,p,rad,rad,n===1?white:silver,power*(n===12?.53:1.04))
         if(n<3)line(prev,p,rad*4.77,rad*4.77,frostBlue,power*.18)
       }
       if(n<3&&j>0){
         const width=q*(1.-q)*9+.16
         for(const side of [-1,1]){
           const term=(k,g)=>move(g,cos(k)*width*side,sin(k)*width*side)
           let a=f*11.6+x*5.
           line(term(a-11.6/count,prev),term(a,p),.055*taper,.064*taper,aqua,power*.78)
         }
       }
       prev=p
     }
     const head=path(time),tail=path(max(0,time-.21))
     if(x<.074&&time>.018){
       const size=(n===1?1.49:n===2?.79:.5)*(.34+time)
       for(const side of [-1,1]){
         const vane=move(tail,side*size,.52*size)
         tri(tail,vane,head,glass,steel,white,power*.86)
         line(vane,head,.07,.035,silver,power)
       }
     }
     radiate(origin,n===1?1.14:.62,aqua,power*.93)
     radiate(head,n===1?2.09:.82,silver,power*.56)
   }
   if(x<0)return
   const f=clip(x/.54),u=sqrt(f),after=pow(1.-f,1.57)*strength
   if(after<=0)return
   const radius=(index===2?47:index===1?29:36)*u
   const o=move(target,0,0,2.5)
   const halo=exp(-x*15.2)
   // A six-pointed ice fracture grows around the pierced target, leaving the
   // centre clear again once the strobe has passed.
   for(let k=0;k<6;k++){
     const a=k*PI/3+.5*PI+u*.165
     const polar=(d,z,h=0)=>move(o,cos(a+h)*d,sin(a+h)*d*.9,z)
     const base=polar(radius*.26,1.5),tip=polar(radius*1.21,-1.8)
     const bar=polar(radius*.41,1.27),knee=polar(radius*.71,-1.2)
     line(base,tip,.33,.069,silver,after*.95)
     for(const side of [-1,1]){
       const q=polar(.58*radius,.69,side*.336),q2=polar(.78*radius,-.9,side*.173)
       tri(base,q,tip,steel,sky,glass,after*.29)
       line(bar,q,.17,.186,aqua,after*.76);line(q,tip,.086,.053,silver,after*.75)
       line(knee,q2,.12,.12,silver,after)
       const p=polar(radius*.63,.47,side*.50)
       line(bar,p,.078,.16,aqua,after)
     }
     arc(o,radius*.605,a+.06,a+PI/3-.06,.89,.196,aqua,after,13)
     arc(o,radius,a+.18,a+.87,.89,.126,silver,after*.78,13)
     radiate(tip,1.46,silver,after*.68)
   }
   for(let j=0;j<105;j++){
     const a=TAU*hash(j+45),b=hash(j+726),c=hash(j+701)
     const R=(.24+1.1*b)*radius,z=1+radius*c*.66
     const pos=move(o,cos(a)*R,sin(a)*R,z),size=(.076+.37*c*c)*(1.-f)
     const tail=move(pos,-cos(a)*size*7,-sin(a)*size*7,-c)
     line(tail,pos,.045,size,silver,after*1.27)
     if(j%4===0)tri(pos,tail,move(pos,size*1.46,size),light,glass,sky,after*.85)
   }
   radiate(o,4+8.7*halo,silver,after*(.31+halo*1.66))
   line(move(o,-64,0),move(o,64,0),1.18,1.18,aqua,halo*.86*after,1)
   arc(o,1+u*56,0,TAU,.92,.68,aqua,after*.93,78,.09)
 }
 return (t,dt,r,active)=>{
   root.visible=!!(active&&r&&r.nova>0)
   if(!root.visible)return
   const time=novaTime-r.nova
   const open=ease(time/.375),fade=ease((novaTime-time)/.33)
   const portion=clip((typeof innerWidth==='undefined'?1.77:innerWidth/innerHeight)/1.45)
   const aspect=.565+.435*portion
   const focus=(r.duel||r.dragon||r.mini)?.target||(r.world===4&&r.core&&r.s>bossStart-150?corePos(r.s,r):r.frostTarget)
   const target=focus&&focus.s-r.s>7?[focus.x-r.x,focus.y-r.y,r.s-focus.s]:[0,5,-94]
   root.position.set(r.x,r.y,-r.s)
   const pulses=frostBeats
   const recoil=pulses.reduce((a,k)=>a+(time>k?sin(PI*clip((time-k)/.341))*exp(-5*(time-k)):0),0)
   bow(time,aspect,open,ease(time/.26)*fade,recoil)
   const centre=[0,1.19,-4.14]
   const energy=clip(time/.48)*fade*(1-.52*recoil)
   const f=1.-ease((time-1.9)/.32)
   for(let k=0;k<3;k++){
     const a=k*TAU/3+time*2.7,R=1.21+.13*sin(time*6.7)+.49*recoil
     arc(centre,R,a,a+1.76,.94,.031,silver,energy*f*.78,17)
     arc(centre,R+.13,-a,-a+1.28,.94,.026,aqua,energy*f*.74,17)
     radiate(move(centre,R*cos(a),R*sin(a)*.94),.28,silver,energy*f)
   }
   radiate(centre,.66+.29*pow(sin(time*5),4.),silver,energy*f)
   // Star dust accelerates into the nock, then travels away along the shaft.
   for(let i=0;i<246;i++){
      const a=hash(i+81)*TAU
      const u=(hash(i+574)+6.-time*(.87+hash(i+17)*1.18))%1
      const d=(.32+u*u*10.9)*(1-.82*ease(time/.68))+.3
      const alt=sin(a)*d*.78
      
      const p=move(centre,cos(a)*d,alt,-1-13.*u)
      const q=move(p,-.12*cos(a)*d,-.12*alt,.95)
      line(p,q,.027,.009,iceColor(i),open*fade*sin(PI*u)*.65)
   }
   pulses.forEach((at,i)=>{
     // A split wing can disappear in the very simulation tick that hit it.
     // Keep its expanding ice ring where the shot landed, while the next
     // arrow follows the newly selected socket.
     const prev=(r.duel||r.dragon||r.mini)?.lastHit
     const linger=prev&&time>=at&&abs(time-at-prev.age)<.06&&prev.key!==focus?.key
     const aim=linger?[prev.x-r.x,prev.y-r.y,target[2]]:target
     release(time-at,i,aim,aspect,fade)
   })
   finish()
 }
}
const iceColor=i=>i%4?frostBlue:silver
