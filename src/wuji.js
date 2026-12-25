// 无极 · a self-intersecting stream of dark glass held in orbit by two
// gravitational wells. The waist is a true over-under crossing in 3D.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {wujiAO} from './wuji-ao.js'
import {trim} from './livery.js'
import {atelier,pivot} from './shipyard.js'
import {horizon} from './horizon.js'
import {foldDrive} from './fold-drive.js'
import {clamp,smooth,rng} from './noise.js'
const {sin,cos,PI,abs,pow,max,min}=Math,TAU=PI*2
const obsidian=0x080810,basalt=0x141218,onyx=0x201b1c,gold=0xe7a341,honey=0xffac35,amber=0xf07d0c,light=0xffde81
const quad=(a,b,c,d)=>[a,b,c,a,c,d]
function skin(maps,timer){
 const m=trim(maps,false),hook=m.onBeforeCompile
 m.name='玄质 · Black auric condensate'
 m.customProgramCacheKey=()=>'wuji-umbra-v7'
 m.envMapIntensity=.86
 if(maps)m.onBeforeCompile=function(s,r){
   hook.call(this,s,r)
   s.uniforms.polarTime=timer
   s.fragmentShader='uniform float polarTime;\n'+s.fragmentShader
    .replace('outgoingLight+=tube*watt*(1.+1.45*uPower);',`
       // Grazing light reveals a family of fine, molten veins under the
       // black glass. The emission at the waist never flashes to pure white.
       float a0=atan(vHull.y-.616*vHull.z,vHull.x+.0001);
       float a1=atan(vHull.y-.545*vHull.z,abs(vHull.x)-2.06);
       float pulse0=pow(.5+.5*cos(a1*2.5-6.6*polarTime+sin(vHull.x*2.71)*.45),8.);
       float pulse1=pow(.5+.5*sin(2.82*vHull.x+3.1*vHull.z+3.4*polarTime),8.);
       float shape0=dot(vHull,vec3(8.54,11.19,8.6))+.73*sin(6.3*vHull.z)+2.14*vein+1.77*grain;
       float cracks=pow(max(0.,cos(shape0)),73.)*smoothstep(.43,.79,grain+.16*mark);
       vec3 goldFlame=vec3(1.,.406,.067);
       float metalTag=tag(11.);
       float black=1.-min(1.,metalTag+tag(3.)+tag(4.)+tag(6.)+tag(16.));
       // The surface samples a second star field in refracted space.
       // Only slender windward edges return the gold light of the disc.
       vec3 ray0=inverseTransformDirection(reflected,viewMatrix);
       vec3 ray1=inverseTransformDirection(refract(-eyeDir,normal,.61),viewMatrix);
       vec3 pocket=vHull+ray1*.47+ray0*.039;
       vec2 stars=vec2(pocket.x-.43*pocket.z,pocket.y-.86*pocket.z);
       stars+=.084*vec2(sin(1.73*stars.y+.52*polarTime),cos(2.38*stars.x-.38*polarTime));
       vec2 cell=stars*12.2;
       float id=fract(41.41*fract(dot(floor(cell),vec2(.31931,.21763))));
       vec2 off=fract(cell)-.26-.49*fract(id*vec2(7.43,51.11));
       float tiny=1.-smoothstep(.27,1.1,length(fwidth(cell)));
       float field=exp(-129.*dot(off,off))*step(.63,id)*tiny*(.52+.39*sin(id*57.+2.48*polarTime));
       float f0=pow(clamp(1.-nDotV,0.,1.),3.);
       float flash=exp(-63.*abs(dot(ray0,vec3(-.41,.73,.51))+.094));
       float tide=abs(sin(3.8*stars.y+.91*sin(2.14*stars.x+polarTime*.46)+1.6*stars.x+.18*grain));
       float fringe=exp(-48.*tide)*(.35+.65*vein);
       vec3 dark=vec3(.00028,.00021,.0014)+vec3(.0016,.0021,.0041)*grain+
            min(vec3(.3),outgoingLight)*.034+softbox*.017+
            vec3(.16,.083,.018)*flash*(.42+.58*mark)+
            goldFlame*(.019+.35*f0)*f0;
       dark+=vec3(.73,.463,.185)*field*(1.+.71*uPower);
       dark+=goldFlame*(cracks*(.017+.39*pulse0+.31*uPower)+fringe*(.053+.42*pulse1));
       outgoingLight=mix(outgoingLight,dark*mix(.86,1.,shade),black);
       outgoingLight+=goldFlame*metalTag*(.019+.29*pulse1+.149*f0);
       outgoingLight+=tube*watt*(.329+.79*pulse0+.45*pulse1+.289*uPower);
       outgoingLight+=goldFlame*tag(16.)*(.178+1.55*pulse0+.673*uPower);
    `)
 }
 return m
}
function ambient(root){
 const group=wujiAO[0],pieces=[]
 root.traverse(o=>{if(o.isMesh&&!o.userData.fx)pieces.push(o)})
 const ok=!!group&&group.names.length===pieces.length&&pieces.every((o,i)=>o.name===group.names[i][0]&&o.geometry.attributes.position.count===group.names[i][1])
 const bytes=ok?unzlibSync(Uint8Array.from(atob(group.data),c=>c.charCodeAt(0))):null
 let ix=0
 for(const part of pieces){
    const n=part.geometry.attributes.position.count*2
    part.geometry.setAttribute('access',new T.BufferAttribute(ok?bytes.subarray(ix,ix+n):new Uint8Array(n).fill(255),2,true))
    ix+=n
 }
 root.userData.ambientBake=ok
}
function line(b,F,a,z,n,color,r,type=0,q=r){
 let p=F(a)
 for(let i=1;i<=n;i++){
   const v=F(a+(z-a)*i/n)
   b.bar(color,p,v,r+(q-r)*(i-1)/n,type,r+(q-r)*i/n,5);p=v
 }
}
function knot(a){
 const s=sin(a),c=cos(a),loop=sin(2*a)*(.878+.15*s*s)
 return new T.Vector3(3.47*s,1.202*loop+.158*c+.075*s*s,-1.193*loop+.521*c+.215*s*s)
}
const frameCache=new Map()
function frame(a){
 let g=frameCache.get(a)
 if(g)return g
 const P=knot(a),u=knot(a+.0001).sub(knot(a-.0001)).normalize()
 const v=new T.Vector3(.007,.712,.711).cross(u).normalize()
 const twist=.66*sin(2*a-.37)+.383*sin(5*a)+a
 v.applyAxisAngle(u,twist)
 const n=new T.Vector3().crossVectors(u,v).normalize()
 g={P,v,n,width:.273+.062*cos(4*a+.34)+.051*cos(6*a-.81)+.064*sin(3*a)**2}
 frameCache.set(a,g)
 return g
}
function ribbon(a,h,r=1,offset=0){
 const {P,v,n,width}=frame(a)
 return P.clone().addScaledVector(v,width*r*cos(h)).addScaledVector(n,(width*.73*r)*sin(h)+offset).toArray()
}
function body(b){
 // A continuous obsidian heart, a lozenge cross section and long seed-shaped
 // splinters that lift off to reveal the brightly flowing material below.
 const seg=16
 for(let j=0;j<seg;j++){
   const a=j*TAU/seg,A=(j+1)*TAU/seg,L=[]
   for(let i=0;i<204;i++){
      const t=i*TAU/204,T=(i+1)*TAU/204
      L.push(...quad(ribbon(t,a,.843),ribbon(t,A,.843),ribbon(T,A,.843),ribbon(T,a,.843)))
   }
   b.poly(L,j%8===1?honey:j%3?obsidian:basalt,j%8===1?3:8)
 }
 for(let j=0;j<6;j++){
   const a=j*TAU/6+.163
   const path=(t,h=0)=>ribbon(t,a+.221*sin(4*t)+h,1.043+.053*cos(6*t+j))
   line(b,t=>path(t),0,TAU,188,j%2?honey:amber,j%2?.015:.012,j%2?4:3)
   line(b,t=>path(t,.101),0,TAU,174,gold,.007,11)
 }
}
function shard(b,f,base,spread,start,end,wide,high,rise,ink,k=8,vein=false,N=12){
 const alpha=(t,h,scale=1)=>{
   const a=start+t*(end-start),bulge=pow(max(.00001,sin(PI*t)),.64)
   const phi=base+spread*(t-.5)+.163*sin(3*a)+wide*h*bulge
   return f(a,phi,rise+bulge*(high*scale-.18*abs(h)))
 }
 const parts=[[],[],[],[],[]],profile=[[-1,.13],[-.84,.571],[.07,1.], [.91,.445],[1,.091]]
 let prev
 for(let i=0;i<=N;i++){
   const p=profile.map(u=>alpha(i/N,...u))
   if(prev)for(let q=0;q<p.length;q++){
     const n=(q+1)%p.length
     parts[q].push(...quad(prev[q],prev[n],p[n],p[q]))
   }
   prev=p
 }
 parts.forEach((p,i)=>b.poly(p,i===0&&vein?gold:i===4?obsidian:i===1?ink:basalt,i===0&&vein?11:i===4?8:k))
 if(vein){
    line(b,t=>alpha(t,-.92,.493),.065,.94,N,honey,.0026,3,.0093)
    line(b,t=>alpha(t,.084,1.023),.012,.986,N,gold,.008,11,.001)
 }
}
function shell(b){
 const rand=rng(67625)
 for(let j=0;j<6;j++)for(let i=0;i<13;i++){
   const a=(i+.18*j)*TAU/13+j*.032,span=(.84+rand()*.62)*TAU/13
   shard(b,ribbon,j*TAU/6+.64,.46*(rand()-.45),a,a+span,.429+.113*rand(),.202+.311*rand(),.81+.12*rand(),i%3?obsidian:onyx,8,(i+j)%3!==0,11)
 }
 for(let i=0;i<41;i++){
   const a=i*TAU/41,h=i*2.399+.61
   shard(b,ribbon,h,.61*sin(3*a),a,a+.19+.67*rand(),.103+.304*rand(),.34+.48*rand(),.98+.45*rand(),basalt,8,i%3===0,10)
 }
 for(const k of [-1,1]){
    const f=a=>ribbon(a,k*1.46+.66*sin(3*a+.61),1.48+.18*sin(4*a+k))
    line(b,f,0,TAU,236,honey,.0095,4)
    for(let i=0;i<34;i++){
       const a=i*TAU/34
       b.orb(i%4?gold:honey,...f(a),.028,.026,.024,i%4?11:4,6)
    }
 }
}
// Two gyroscopic crescents. Their tips never meet, and each counter-rotates
// on a separate axis around its actual massless centre.
function lenses(root,m,moves,s){
 const pivot0=pivot(root,'空洞 / '+s,2.069*s,.079,.121)
 const disk=horizon(pivot0,1.341,0xff8f18,0xffe9b0,-s*.29)
 const dark=new T.Mesh(new T.SphereGeometry(.251,28,16),new T.MeshBasicMaterial({color:0x030104}))
 dark.userData.fx=true;dark.name='Photon shadow';pivot0.add(dark)
 for(let j=0;j<2;j++){
   const arm=pivot(pivot0,'Tidal sickle '+j),b=atelier(arm,m,'Black crescent')
   const F=(a,h,r)=>{
     const d=.641+j*.216+.066*r*cos(h)
     return [d*cos(a),d*sin(a),.103*r*sin(h)+.065*sin(a*2)]
   }
   for(let i=0;i<3;i++){
     const a=i*TAU/3
     shard(b,F,.87,.876,a,a+1.613,.8,1.38,.42,obsidian,8,true,22)
     line(b,t=>F(t,2.4,1),a+.11,a+1.794,23,gold,.019,11,.004)
     line(b,t=>F(t,1.27,2.2),a+.38,a+1.94,23,honey,.012,4,.001)
     const [x,y,z]=F(a-.103,1,1)
     b.orb(light,x,y,z,.03,.03,.03,4,7)
   }
   b.done()
   moves.push((t,p,amp)=>{
     const rate=.64*t+1.263*p+2.53*amp
     arm.rotation.set((j?-.98:.59)+.34*sin(rate+j),s*(.38*cos(t*.51+j)+.276),s*(j?-rate:.827*rate),'YXZ')
   })
 }
 moves.push((t,p,amp)=>{
    disk.mesh.userData.fold=p
    disk.mesh.scale.setScalar(1.346+.146*p+.121*amp)
    pivot0.position.y=.039+.081*cos(t*1.713+s)
    disk.update(t*1.963,.176*p+.441*amp,-s*(.219+.101*sin(t*.79)+.089*p),.49+.321*cos(t))
 })
 return pivot0
}
// Free streams have two motions. Dust on the periphery falls into each
// singularity. The inner filaments braid around the full knot without breaks.
function flux(parent,moves){
 const N=234,S=16,verts=[],ids=[]
 for(let j=0;j<N;j++)for(let i=0;i<=S;i++){
    const k=verts.length/3
    for(const s of [-1,1])verts.push(i/S,j,s)
    if(i<S)ids.push(k,k+1,k+2,k+2,k+1,k+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(ids)
 const u={t:{value:0},thrust:{value:0},amplify:{value:0}}
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float t,thrust,amplify;varying vec3 tint;
     vec3 knot(float a,float offset,float h){
       float s=sin(a),c=cos(a),k=sin(2.*a)*(.878+.15*s*s);
       return vec3((3.47+offset)*s,(1.202+.513*offset)*k+.158*c+.075*s*s+h,
          -(1.193+.451*offset)*k+.521*c+.215*s*s+h);
     }
     void main(){
       float i=position.y,u=position.x,w=position.z,s=mod(i,2.)*2.-1.;
       float seed=fract(i*.61803),f=fract(.3417*i+t*(.397+seed*.416));
       float k=f-u*(.083+.128*thrust+.145*amplify)*(.53+seed*.52);
       float age=clamp(k,0.,1.),phi=2.*i+age*(3.1+seed*2.4)+t*1.38;
       float r=.229+(1.281+1.21*seed+.47*amplify)*pow(1.-age,1.46);
       float q=(1.-u)*smoothstep(0.,.112,k)*smoothstep(.0,.12,1.-age);
       vec3 p=vec3(s*(2.068+r*cos(phi)),.089+.779*r*sin(phi)+r*.281*cos(i-t),.118-.746*r*sin(phi));
       float width=.004+.011*seed*seed;
       if(i<72.){
          float a=6.2831853*(s*(t*(.114+seed*.131)+.34*thrust+.157*amplify)+seed-.082*u-.095*u*thrust-.089*u*amplify);
          float radius=.331+.34*seed+.146*sin(i*1.79+.79*t);
          float v=3.*a+t+s*i;
          p=knot(a,radius*cos(v),radius*.86*sin(v));
          q=(1.-u)*(.43+.339*sin(2.*a+1.78*t+i));
          if(i<14.){
             p=knot(a,radius+.181*abs(sin(2.*a)),.058*sin(3.*a));
             q=(1.-u)*.738;
          }
          if(i<10.)width*=1.63;
       }else if(i>147.){
          float a=6.2831853*(s*(t*.071+.27*thrust)+seed-.0033*u);
          float rise=fract(i*.99763+t*(.226+.21*seed));
          p=knot(a,rise*.87,.869*sin(i)*rise);
          p.z+=.87*rise*rise;
          width=.023*seed+.005;q=sin(rise*3.14159)*(1.-u*u);
       }
       vec4 eye=modelViewMatrix*vec4(p,1.);
       eye.xy+=vec2(cos(phi),sin(phi))*w*width*(.52+.38*q+.36*amplify);
       tint=mix(vec3(2.73,.692,.054),vec3(3.42,2.11,.55),age)*q*(.71+thrust*.122+.41*amplify);
       gl_Position=projectionMatrix*eye;
     }`,fragmentShader:`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.); }`
 })
 mat.userData.movingRibbon=true
 const mesh=new T.Mesh(g,mat);mesh.userData.fx=true
 mesh.name='流金 · Captured photons';mesh.frustumCulled=false;mesh.renderOrder=5;parent.add(mesh)
 moves.push((t,p,a)=>{u.t.value=t;u.thrust.value=p;u.amplify.value=a})
}
function fragments(root,m,moves){
 const rand=rng(104433)
 for(let j=0;j<4;j++){
   const drift=pivot(root,'Unbound obsidian'),b=atelier(drift,m,'Shards of night')
   for(let k=0;k<16;k++){
     const a=(k/16+j*.214)*TAU+.14*rand()
     shard(b,ribbon,rand()*TAU,rand()*.54-.27,a,a+.028+.156*rand(),
        .086+.13*rand(),.21+.264*rand(),1.38+.716*rand(),k%3?obsidian:gold,k%3?8:11,j===3,6)
   }
   b.done()
   moves.push((t,p,amp)=>{
     const a=t*(.813+.06*j)+1.571*j
     drift.rotation.set(.069*cos(a),.073*sin(a),(.058+.037*p+.085*amp)*cos(a+.773))
     drift.scale.setScalar(1+.043*sin(a)+.042*p+.113*amp)
   })
 }
}
// The same axis is used to place the two launch points. The flight attitude
// is eased back close to the water so a steep bank cannot clip the surface.
// Keep the optical centre attached to the wake. At low altitude the
// crossing levitates above the crest and the two wells steer almost level.
export const wellLift=y=>1.436*smooth(clamp((4.069-y)/3.399))
export const wellBank=y=>.031+.681*smooth(clamp((y-1.411)/2.785))
export function inclination(t,p,turn,amp,altitude=8){
 const v=smooth(clamp((altitude-.82)/3.14))
 return (.293+.161*sin(t*.72)+.82*smooth(p)+.223*sin(t*1.083)*p+.161*turn+.31*amp)*v
}
export function createWuji(maps){
 const root=new T.Group(),clock={value:0},m=skin(maps,clock),moves=[],tips=[]
 root.name='无极 · AN INFINITE FOLD';root.position.set(0,.143,0)
 const coil=pivot(root,'Eternal crossing')
 const heart=atelier(coil,m,'Folded void')
 body(heart);shell(heart);heart.done()
 fragments(coil,m,moves)
 for(const s of [-1,1]){
    tips.push(lenses(coil,m,moves,s))
 }
 flux(coil,moves)
 foldDrive(coil,moves)
 frameCache.clear()
 function update(t,dt,boost=0,turn=0,pitch=0,damage=0,max=0,amplify=0,display=false,altitude=8){
    clock.value=t
    const p=.285*boost+.715*max
    m.userData.poke.value=damage;m.userData.power.value=.697*p+.588*amplify
    const hover=.091+.088*sin(t*.674)
    const bank=display?hover*(1-p)+p*(1.30+.169*sin(t*.814)):inclination(t,p,turn,amplify,altitude)
    // View from above retains the readable loop. During flight the well
    // tips up about the optical axis while its surrounding shards precess.
    coil.rotation.set(.119*sin(t*.824)-.059+.167*amplify-.07*pitch,.171*cos(t*.541)+.124*turn,bank,'YXZ')
    // The two orbits precess about their own axis. On edge, the lower
    // well would otherwise be eclipsed by its own leading lip.
    if(!display||p>0)coil.rotateX((.388*p+.114*amplify+.027)*smooth(clamp((altitude-.76)/2.54)))
    const size=display?.847-.152*smooth(p):.827-.142*smooth(p)-.032*amplify
    coil.scale.setScalar(size)
    for(const move of moves)move(t,p,amplify)
 }
 update(0,0,0,0,0,0,0,0,true);ambient(root)
 return {root,tips,update}
}
