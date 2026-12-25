import * as T from 'three'
import {node,batch,add,begin,end,bright,light,ray} from './stagekit.js'
import {mix,clamp,smooth} from './noise.js'
const {sin,cos,PI}=Math
const cream=[1.52,.981,.56],coral=[1.36,.197,.174],red=[.528,.037,.057],gilt=[3.21,1.381,.243],ink=[.084,.013,.033],white=[1.76,1.48,1.038]
// A folded bird flown out of the lamp. Each flight feather is a separate
// faceted kite with a flexible spar from the wrist to the leading edge.
function origami(){
 const points=[],color=[],weight=[]
 function tri(tint,a,b,c,wing=0){
    for(let v of [a,b,c]){
       points.push(...v)
       color.push(...tint)
       weight.push(wing)
    }
 }
 const beak=[0,1.589,-4.25],fore=[0,.172,-1.33],tail=[0,.82,2.774],head=[0,1.921,-2.421]
 for(const side of [-1,1]){
    const at=(x,y,z)=>[x*side,y,z]
    const body=at(.623,.13,.6),neck=at(.259,1.537,-2.31),throat=at(.18,1.37,-2.54)
    tri(white,body,fore,tail)
    tri(cream,fore,body,at(0,-.566,.391))
    tri(red,body,tail,at(0,-.566,.391))
    tri(cream,fore,head,body)
    tri(white,neck,fore,body)
    tri(coral,neck,throat,head)
    tri(ink,head,beak,throat)
    tri(gilt,head,beak,neck)
    const keel=at(.102,.164,1.63)
    for(let i=0;i<4;i++){
       const tip=at(.45+.286*i,.993-i*.23,3.084-i*.463)
       tri(i%2?goldTint(i):cream,keel,body,tip)
       tri(red,tail,keel,tip)
    }
    const elbow=at(2.072,.357,-1.146),tip=at(5.76,.582,-1.593),wrist=at(2.683,.421,-.21)
    tri(white,body,elbow,fore,1)
    tri(cream,body,wrist,elbow,1)
    tri(gilt,elbow,tip,wrist,1)
    tri(coral,at(.26,.148,-1.429),at(1.45,.493,-1.839),elbow,1)
    tri(cream,elbow,at(1.45,.493,-1.839),tip,1)
    for(let j=0;j<13;j++){
       const f=j/13,atBase=k=>at(.49+3.761*k,.21+.2*k,-.31-.48*k)
       const a=atBase(f),b=atBase(f+.117)
       const c=at(.965+4.821*f,.18+.35*f,2.162-2.216*f*f-.756*f**5)
       const v=at(.894+3.965*f,.281+.381*f,.581-.873*f)
       tri(j%3?white:cream,a,b,v,1)
       tri(j%2?cream:coral,a,v,c,1)
       tri(white,b,c,v,1)
       const end=at(c[0]*side-.113,c[1],c[2]+.111)
       tri(j<3?red:ink,c,end,v,1)
       tri(gilt,c,at(c[0]*side+.039,c[1]+.032,c[2]-.027),v,1)
    }
 }
 function goldTint(i){return i===1?coral:gilt}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setAttribute('feather',new T.Float32BufferAttribute(weight,1))
 return g
}
function fold(root,geometry,timeOffset){
 const material=new T.ShaderMaterial({
    uniforms:{tick:{value:0},offset:{value:timeOffset}},side:T.DoubleSide,vertexColors:true,
    vertexShader:`uniform float tick,offset; attribute float feather;varying vec3 pigment,W;
    void main(){
       vec3 p=position;
       float f=abs(p.x);
       float beat=tick*4.83+offset;
       float hinge=sin(beat-.19*f)*.68+.166;
       float distanceFromBody=max(0.,f-.48);
       if(feather>.5){
          p.x+=sign(p.x)*(cos(hinge)-1.)*distanceFromBody;
          p.y+=sin(hinge)*distanceFromBody;
          p.z+=.276*sin(beat-.6)*f*.18;
       }
       vec4 a=modelMatrix*vec4(p,1.);
       pigment=color;W=a.xyz;
       gl_Position=projectionMatrix*viewMatrix*a;
    }`,
    fragmentShader:`varying vec3 pigment,W;
    void main(){
       vec3 n=normalize(cross(dFdx(W),dFdy(W)));
       float sun=abs(dot(n,normalize(vec3(.618,.611,.38))));
       gl_FragColor=vec4(pigment*(.451+.846*sun),1.);
    }`
 })
 return node(root,geometry,material)
}
export function procession(group){
 const root=node(group,null,null,'纸鹤引路')
 const geometry=origami()
 const birds=[fold(root,geometry,0),fold(root,geometry,1.68),fold(root,geometry,2.68)]
 const ribbons=batch(root,new T.CylinderGeometry(1,1,1,5),light(),212)
 const flakes=batch(root,new T.OctahedronGeometry(),bright(),421)
 return (t,r,menu)=>{
   const a=r.mission.crane
   root.visible=!!a&&r.world===1&&!menu&&!r.free
   if(!root.visible)return
   const elapsed=a.age
   const f=clamp((elapsed-.19)/.798),rise=smooth(f),endFlight=smooth(clamp((elapsed-2.12)/1.383))
   const phase=clamp((a.s-r.s)/236)
   const fade=clamp(elapsed*3.75)*clamp((3.62-elapsed)/.467)
   const drift=a.i%2?1:-1
   root.position.z=-r.s
   begin(ribbons,flakes)
   for(let j=0;j<3;j++){
      const mesh=birds[j]
      mesh.visible=j===0||a.together||r.mission.blossoms>=3
      if(!mesh.visible)continue
      const side=j===2?-drift:drift
      const X=side*(j?21:11.89)+r.x+3.31*sin(2*elapsed+j*.736)
      const x=mix(a.x,X,rise)+side*endFlight*43
      const y=mix(a.y+2.411,Math.max(r.y+7.22,10.8)+2.66*cos(elapsed*2.18+j)+j*3.759,rise)+18*endFlight
      const z=-Math.max(29+9*j+sin(elapsed*3.3+j)*3.65,(a.s-r.s)*(.986-.64*rise))-66*endFlight
      const q=(j?.629:a.together?1.374:.991)*fade*(1+.21*phase)
      mesh.position.set(x,y,z);mesh.scale.setScalar(q)
      mesh.rotation.set(.178*sin(3.88*elapsed+j)+.27*endFlight,side*(.3-.817*endFlight)-.308*cos(elapsed*.97),side*(.17+.137*sin(elapsed*1.625)))
      mesh.material.uniforms.tick.value=t
      for(const leg of [-1,1]){
         let px=x+leg*.53*q,py=y,pz=z
         for(let k=1;k<=29;k++){
            const b=k/29,angle=b*8.36-4.622*elapsed+j
            const xx=x+q*(leg*(.46+2.12*b)+b*2.81*cos(angle))
            const yy=y+q*(b*2.86*sin(angle))-.74*b
            const zz=z+b*17*q
            ray(ribbons,leg<0?gilt:coral,px,py,pz,xx,yy,zz,.073*q*(1-b))
            px=xx;py=yy;pz=zz
         }
      }
      for(let k=0;k<124;k++){
         const u=(k*.618034+t*.671)%1,angle=u*6+k*8.22,h=q*(1-u*1.5+u*u)*.126
         add(flakes,k%3?gilt:coral,x+q*(1.37+4*u)*sin(angle),y+cos(angle)*q*(.66+4*u),z+2+u*q*19,h,h*.43,h*2.41,angle,t,k)
      }
   }
   end(ribbons,flakes)
 }
}
