import * as T from 'three'
import {clamp,smooth,mix} from './noise.js'
import {novaTime,sequences} from './weapons.js'
const {PI,sin,cos,hypot}=Math
const ease=x=>smooth(clamp(x))
// Eight short swords unfold from the rear pylons. An arc through a high
// turning point ends at the live socket on the corresponding damage beat.
// Both the solid blade and the optical trail use this analytic pose.
export function swordPath(r,target,i,age=novaTime-r.nova){
 const last=i===8,beat=sequences[9][i]
 const [x,y,z]=target,depth=-r.s-z
 const dist=clamp(depth/91,.38,1.36)
 const j=i>>1,side=i%2?1:-1
 const A=last?1.93:.178+.037*j
 const life=ease((age-(last?1.33:.021*j))/(last?.4:A))*(1-ease((age-beat)/(last?.29:.22)))
 if(life<.001)return null
 const launch=last?1.795:beat-.361
 const fly=clamp((age-launch)/(beat-launch)),dive=fly*fly*(2-fly)
 const curve=sin(PI*dive),through=ease((age-beat)/.171)
 // Clockwise lean of the hilt. The near blades are staggered in
 // altitude and depth to preserve the nose and the target in between.
 let tx,ty,tz,lean,length,width,retreat
 if(!last){
    const open=ease((age-.032*j)/(.235+j*.023))
    const dx=side*(2.08+(2.36+j*2.12)*open)
    const dy=.66+(3.32+.61*j+.45*sin(age*4.4+j))*open
    const dz=-2.63-(5.84+2.19*j)*open
    const S=r.x+dx,H=r.y+dy,D=-r.s+dz
    const crest=dist*(16.54+2.88*j)
    tx=mix(S,x,dive)+side*curve*dist*(10.46+3.15*j)
    ty=mix(H,y,dive)+curve*crest
    tz=mix(D,z,dive)-9.62*dist*curve-3.22*dist*through
    lean=side*mix(.15+j*.189,.72+.089*j,dive)+.046*sin(2.73*age+j)
    length=mix(6.5+1.24*j,dist*18.36,dive)*life
    width=mix(.824+.084*j,dist*2.25,dive)*life
    retreat=mix(.33,.57,dive)
 }else{
    // The imperial sword waits just above the star dial and plunges
    // uninterrupted for the last 285 ms, then continues through the seal.
    const lift=ease((age-1.39)/.38)
    tx=x+dist*(6.86+3.72*lift)*(1-dive)-through*dist*2.38
    ty=y+dist*(14.1+6.73*lift)*(1-dive)-through*dist*7.95
    tz=z+dist*(14.32*(1-dive)-through*3.51)
    lean=.29+.124*(1-dive)
    length=dist*(23.66+12.45*lift+3.28*curve)*life
    width=dist*6.24*life
    retreat=.16
 }
 const Y=[sin(lean)*length,cos(lean)*length,length*retreat]
 const X=[cos(lean)*width,-sin(lean)*width,0]
 const L=hypot(...Y)
 return {tip:[tx,ty,tz],X,Y,width,life,fly,curve,through,length:L,side,
   point:(h,k=0)=>[tx+h*Y[0]+k*X[0],ty+h*Y[1]+k*X[1],tz+h*Y[2]+k*X[2]]}
}
// A faceted double-edged crystal, two fluted guards, floating collar,
// open rhombic pommel and small gold inlays. Local +Y runs tip to pommel.
function forge(){
 const p=[],c=[],metal=[]
 const navy=[.013,.078,.29],indigo=[.018,.26,.943],cyan=[.076,1.56,3.69],
    pearl=[2.12,3.54,4.22],gold=[2.77,1.416,.223],bronze=[.51,.162,.031]
 function triangle(a,b,d,C,t=0){
    p.push(...a,...b,...d);c.push(...C,...C,...C);metal.push(t,t,t)
 }
 function strip(rows,C,t){
    for(let i=1;i<rows.length;i++){
       const [a,b]=rows[i-1],[d,e]=rows[i]
       triangle(a,b,d,C,t);triangle(b,e,d,C,t)
    }
 }
 function facet(a,b,w,C,n){
    const steps=[a,b].map(([x,y,z])=>[[x-w,y,z],[x+w,y,z]])
    strip(steps,C,n)
 }
 for(const s of [-1,1]){
    const rows=[[0,.0,0],[.106,.187,.127],[.51,.335,.223],[.684,.405,.263],[.754,.219,.22]]
    const cut=(a,z)=>rows.map(([y,w,h])=>[s*w*a,y,h*z])
    const flute=(l,a,u,b,C,t=0)=>strip(cut(l,a).map((p,i)=>[p,cut(u,b)[i]]),C,t)
    flute(0,1.23,.106,1.12,pearl,1)
    flute(.106,1.12,.41,.66,s>0?cyan:indigo,.6)
    flute(.41,.66,.69,.54,navy,.54)
    flute(.69,.54,.931,.19,s>0?indigo:cyan,.64)
    flute(.931,.19,1,0,pearl,1)
    flute(1,0,.0,-1.05,indigo,.26)
    const side=(x,y,z)=>[x*s,y,z]
    const guard=[side(.0,.752,.31),side(.53,.686,.28),side(1.48,.61,.17),side(.82,.771,.18),side(.34,.792,.2)]
    const center=side(.65,.745,.437)
    for(let i=0;i<5;i++)triangle(center,guard[i],guard[(i+1)%5],i===2||i===4?bronze:gold,.21)
    triangle(side(.22,.769,.39),side(1.44,.62,.196),side(.799,.725,.443),pearl,1)
    triangle(side(.04,.698,.347),side(.682,.545,.096),side(.39,.723,.331),gold,.2)
    triangle(side(.25,.745,.37),side(1.029,.881,.15),side(.56,.727,.273),cyan,.73)
    triangle(side(.08,.742,.59),side(.32,.762,.332),side(.02,.897,.273),bronze,.29)
    strip([[[0,.77,.2],side(.144,.78,.03)],[[0,.919,.2],side(.106,.93,0)]],s>0?gold:bronze,.28)
    for(let j=0;j<5;j++)facet([s*.061,.801+j*.022,.227],[s*.074,.805+j*.022,.239],.084,cyan,.9)
    strip([[side(0,.898,.061),side(.052,.9,.061)],[side(.109,.95,.071),side(.193,.95,.091)],
         [side(0,1,.081),side(.041,1,.091)]],gold,.45)
    triangle(side(0,.686,.346),side(.216,.752,.36),side(0,.752,.53),s>0?pearl:cyan,1)
    triangle(side(0,.803,.434),side(.216,.752,.36),side(0,.752,.53),s>0?indigo:pearl,1)
    for(let i=0;i<5;i++){
       const h=.446+i*.042
       triangle(side(.12,h,.186),side(.176,h+.021,.222),side(.163,h+.009,.237),gold,.71)
    }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('pigment',new T.Float32BufferAttribute(c,3))
 g.setAttribute('fire',new T.Float32BufferAttribute(metal,1))
 return g
}
export function starblades(parent){
 let blades,material
 const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),M=new T.Matrix4()
 return (r,target)=>{
    if(!r?.nova||r.ship!==9){if(blades)blades.visible=false;return}
    if(!blades){
       material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{beat:{value:0}},
        vertexShader:`attribute vec3 pigment;attribute float fire;varying vec3 ink;varying float q,y;
           void main(){ink=pigment;q=fire;y=position.y;
              gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform float beat;varying vec3 ink;varying float q,y;
           void main(){
              float line=pow(max(0.,cos(6.283185*(y*1.631+beat*2.54))),13.);
              gl_FragColor=vec4(ink*(1.+.547*line*q)+q*line*.13,1.);
           }`})
       blades=new T.InstancedMesh(forge(),material,9)
       blades.name='太一 · 九曜星裁';blades.frustumCulled=false
       blades.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(blades)
    }
    material.uniforms.beat.value=novaTime-r.nova
    blades.count=0
    for(let i=0;i<9;i++){
       const q=swordPath(r,target,i);if(!q)continue
       X.fromArray(q.X);Y.fromArray(q.Y)
       Z.crossVectors(X,Y).normalize().multiplyScalar(q.width)
       M.makeBasis(X,Y,Z).setPosition(...q.tip)
       blades.setMatrixAt(blades.count++,M)
    }
    blades.instanceMatrix.needsUpdate=true;blades.visible=blades.count>0
 }
}
