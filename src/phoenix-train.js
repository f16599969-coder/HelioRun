import * as T from 'three'
import {smooth,clamp} from './noise.js'
const {abs,sin,cos,PI}=Math

// Sections run all the way around the quill. Both faces have convex volume,
// a darker underside, a ridged rachis, combed barbs and a flame-shaped eye.
const sections=48,ribs=12,plumes=7
const vertex=`
 varying vec2 v;
 varying vec3 n,p;
 varying float lane;
 attribute float indexLane;
 void main(){
   v=uv;lane=indexLane;
   vec4 w=modelMatrix*vec4(position,1.);
   n=mat3(modelMatrix)*normal;
   p=w.xyz;
   gl_Position=projectionMatrix*viewMatrix*w;
 }`
const fragment=`
 varying vec2 v;
 varying vec3 p,n;
 varying float lane;
 uniform float clock,heat,shell,fade,strike;
 void main(){
    float u=v.y,x=v.x,k=abs(x);
    float split=sin(lane*7.49);
    float t=u-.058*k+.006*sin(7.31*x+u*19.+split);
    float tooth=sin(279.*t)*.67+sin(573.*t)*.33;
    float wave=.5+.5*cos(24.*u+3.*x-4.*clock+split);
    float ash=max(fade*1.2+u*.81,smoothstep(.113,.89,shell)*1.19+u*.456)+tooth*.034;
    if(ash>1.09)discard;
    vec3 V=normalize(cameraPosition-p),N=normalize(n);
    N=faceforward(N,-V,N);
    float l=dot(N,normalize(vec3(-.41,.77,.38)));
    float edge=pow(1.-max(0.,dot(V,N)),1.81);
    float stem=1.-smoothstep(.014,.154,k);
    float chevron=.5+.5*cos(50.*t);
    vec3 red=mix(vec3(.070,.005,.023),vec3(.616,.021,.011),.24+.659*sin(3.14159*u)+.086*tooth);
    red*=vec3(.54,.46,.72)+vec3(.744,.554,.061)*(.21+.79*max(0.,l));
    red*=.76+.24*chevron+.12*tooth;
    float tip=smoothstep(.427,.938,u);
    float line=smoothstep(.16,.93,k)*(.23+.47*tip)+.37*smoothstep(.89,.987,k);
    line*=.64+.29*chevron+.24*tooth;
    float rim=length(vec2(x*1.076,(u-.759+.083*k)*9.65));
    float eye=1.-smoothstep(.08,.42,rim);
    float gilt=exp(-14.*abs(rim-.61))+eye*.864;
    float enamel=1.-smoothstep(.438,.626,rim);
    red=mix(red,vec3(.092,.009,.024),enamel);
    vec3 light=vec3(1.96,.674,.072);
    vec3 col=red+line*vec3(.842,.157,.018)*(1.+.493*heat);
    col+=light*(.323+.471*tip)*(.813*stem+gilt)*(.847+.31*wave+.311*heat);
    col+=light*eye*(.419+wave);
    col+=vec3(1.3,.109,.011)*heat*.713*pow(wave,5.)*(.39*stem+gilt+.34*k);
    col+=vec3(1.08,.41,.08)*edge*(.102+.213*wave+heat*.24);
    col+=vec3(2.16,.629,.052)*(smoothstep(.904,1.,u)*(.44+.27*wave+.31*strike)+smoothstep(.863,1.06,ash));
    col=mix(col,vec3(.637,.173,.124),.35*smoothstep(91.,185.,distance(p,cameraPosition)));
    gl_FragColor=vec4(col,1.);
 }`

export function createTrain(group,uniforms){
 const count=(sections+1)*ribs*plumes
 const g=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
 const normal=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(2*count),2)
 const lane=new T.BufferAttribute(new Float32Array(count),1)
 const index=[],C=[],S=[]
 for(let j=0;j<ribs;j++){
    C.push(cos(2*PI*j/ribs));S.push(sin(2*PI*j/ribs))
 }
 for(let k=0;k<plumes;k++)for(let i=0;i<=sections;i++)for(let j=0;j<ribs;j++){
    const a=(k*(sections+1)+i)*ribs+j
    uv.setXY(a,C[j],i/sections);lane.setX(a,k)
    const b=a+(j===ribs-1?1-ribs:1)
    if(i<sections)index.push(a,b,a+ribs,b,b+ribs,a+ribs)
 }
 g.setIndex(index);g.setAttribute('position',xyz);g.setAttribute('normal',normal)
 g.setAttribute('uv',uv);g.setAttribute('indexLane',lane)
 const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,side:T.DoubleSide}))
 m.frustumCulled=false;m.name='七翎 · 流金';group.add(m)
 const line=Array.from({length:sections+1},()=>new T.Vector3())
 const tangent=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),U=new T.Vector3(),V=new T.Vector3()
 const root=new T.Vector3(),sky=new T.Vector3(),anchor=new T.Vector3(),right=new T.Vector3()
 const delayed=new T.Matrix4(),body=new T.Matrix4(),coord=new T.Euler(),trail=new T.Vector3()
 const envelope=Array.from({length:sections+1},(_,i)=>{
   const u=i/sections
   return .005+Math.pow(sin(u*PI),.69)*(.146+.028*cos(8.39*u)+.157*Math.exp(-54*(u-.735)**2))
 })
 return (b,t,palette)=>{
    m.visible=b.shell<.804&&uniforms.fade.value<.955
    if(!m.visible)return
    sky.set(cos(b.pitch)*sin(b.roll),cos(b.pitch)*cos(b.roll),-sin(b.pitch))
    const reach=1-smooth(clamp(b.dead*1.67))
    const fan=smooth(clamp((b.unveil-.131)/.77))
    body.makeRotationFromEuler(coord.set(b.pitch,b.yaw,b.roll,'YXZ')).transpose()
    right.setFromMatrixColumn(body,0)
    delayed.makeRotationFromEuler(coord.set(b.fanPitch,b.fanYaw,b.fanRoll,'YXZ')).premultiply(body)
    for(let k=-3;k<=3;k++){
       const q=k/3,a=abs(q),h=1.-a
       root.set(-.259+q*.329,-1.127+.037*a,-.984+.134*a)
       anchor.copy(root).applyMatrix4(palette[20])
       root.applyMatrix4(palette[19]).lerp(anchor,.251)
       const length=(3.42+h*2.86+.291*sin(k*2.72+.61))*(.91+.256*b.heat+.094*b.rush)*(1-.69*b.shell)
       const open=(1-.611*b.fold+.173*b.heat+.31*b.flare+.412*b.unveil)*(1.-b.shell)
       // At two spans out the crest of the wave arrives nearly a beat later.
       // Left/right separation is longest in a glide and pinches on a dive.
       for(let i=0;i<=sections;i++){
          const u=i/sections,u2=u*u
          const d=u*length,v=t-.77*u
          const arc=sin(5.59*u-1.947*t+.43*q)
          const whip=.74*sin(2.47*v-3.59*u+.63*q)+.26*sin(1.1*v-3.96*u+a)
          const spread=open*(1.983*sin(u*2.076)+.16*u2+.286*u*arc)*q
          const drift=u2*(-.39*b.yaw-.53*b.roll+.976*whip-.024*b.drift)-.299*u*cos(t*.77)
          const bend=sin((3.752+.491*a)*u)*(.68+.166*whip)
          const rise=(.748+h*.92)*u2*(.23+.716*arc)+q*.409*u+.337*u2*sin(1.94*k-1.73*t+3.*u)
          const beat=.219*u*sin(b.stroke-u*3.74)
          line[i].set(spread+drift,
             -.106*d-bend+rise+beat+u*(.46*b.pullout-.747*b.gather+.361*whip)-b.unveil*(2.8*u-1.45*u2),
             -d+.542*u2*arc+.371*u2*a)
          trail.copy(line[i]).applyMatrix4(delayed)
          line[i].lerp(trail,.936*u*reach)
          if(fan>0){
             // At first light the quills fan apart, then flex downstream.
             const sweep=q*(2.811*u+.176*sin(PI*u))
             const drop=.284*u+u*(2.33-1.492*a*a)-.092*sin(PI*u)
             trail.set(sweep,-drop,-u*(2.29+.84*h))
             line[i].lerp(trail,fan)
          }
          line[i].add(root)
          // Downwash turns the outer shafts up before they reach the mist.
          const gap=(b.y-3.9+4.7*fan)/b.scale+line[i].dot(sky)
          line[i].addScaledVector(sky,.5*(Math.sqrt(gap*gap+.414)-gap)*reach*smooth(clamp(u*4)))
          // Bank the long outer vanes in the air deflected by the arcade.
          // Ease into the bend over 20 m, before an outer tip can graze it.
          const x=b.x+b.scale*line[i].dot(right)
          const bendIn=abs(x)-57.
          if(bendIn>0){
             const offset=bendIn*(1.-20./Math.sqrt(400.+bendIn*bendIn))
             line[i].addScaledVector(right,-Math.sign(x)*offset/b.scale)
          }
       }
       for(let i=0;i<=sections;i++){
          const u=i/sections,at=((k+3)*(sections+1)+i)*ribs
          tangent.subVectors(line[Math.min(i+1,sections)],line[Math.max(i-1,0)]).normalize()
          const r=q*.711+(sin(u*4.49-t*1.84+k*.374)*.627+.159*b.roll)*(1.-fan)
          A.set(cos(r),sin(r),0)
          B.crossVectors(A,tangent).normalize()
          A.crossVectors(tangent,B).normalize()
          const w=envelope[i]*(1.23-.28*a)*(.93+.13*b.heat+.183*fan)
          for(let j=0;j<ribs;j++){
             const c=C[j],s=S[j]
             const thick=.214+.232*(1-abs(c))**4
             U.copy(line[i]).addScaledVector(A,c*w).addScaledVector(B,w*s*thick)
             V.copy(A).multiplyScalar(c*thick).addScaledVector(B,s).normalize()
             xyz.setXYZ(at+j,U.x,U.y,U.z)
             normal.setXYZ(at+j,V.x,V.y,V.z)
          }
       }
    }
    xyz.needsUpdate=normal.needsUpdate=true
 }
}
