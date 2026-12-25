import * as T from 'three'
import {node} from './stagekit.js'
import {clamp} from './noise.js'
const {sin,cos,exp,pow,abs,max,min,PI}=Math
const bronze=0x8e4725,gold=0xeebb61,champagne=0xffdf91,shadow=0x120f19,teal=0x226668,blue=0x112334
const curve=points=>new T.CatmullRomCurve3(points.map(([x,y,z=0])=>new T.Vector3(x,y,z)),false,'catmullrom',.45)
// The cheek, ridge of the nose and eye sockets are part of the cast. Every
// raised boss and every chased line is draped on this same curved surface.
function surface(x,y){
 const dx=abs(x)
 return 10.34-.046*x*x-.012*(y-2)**2
   +2.68*exp(-x*x*.61-((y-1.37)**2)*.089)
   +.63*exp(-x*x*.44-((y+4.91)**2)*.36)
   +.83*exp(-((dx-5.94)**2)*.16-((y-.94)**2)*.37)
   -.71*exp(-((dx-4.08)**2)*.159-((y-3.41)**2)*.9)
}
function casting(){
 const xyz=[],uv=[],rgb=[],idx=[]
 function tile(nx,ny,f,a,b=a){
   const lo=xyz.length/3,gold=new T.Color(a),shade=new T.Color(b),C=new T.Color()
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny,[x,y,z,k=.5]=f(u,v)
      xyz.push(x,y,z+surface(x,y));uv.push(.083*x,.083*y)
      C.copy(gold).lerp(shade,clamp(k))
      rgb.push(C.r,C.g,C.b)
   }
   const at=(i,j)=>lo+i+(nx+1)*j
   const a0=at(nx>>1,ny>>1)*3,b0=a0+3,c0=a0+3*(nx+1)
   const ccw=(xyz[b0]-xyz[a0])*(xyz[c0+1]-xyz[a0+1])>(xyz[b0+1]-xyz[a0+1])*(xyz[c0]-xyz[a0])
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
     const r=at(i,j),q=r+nx+1
     if(ccw)idx.push(r,r+1,q,r+1,q+1,q)
     else idx.push(r,q,r+1,r+1,q,q+1)
   }
 }
 function panel(a,b,h,hi,low=bronze,n=34,m=9){
    const top=curve(a),bottom=curve(b)
    tile(n,m,(u,v)=>{
       const p=bottom.getPoint(u).lerp(top.getPoint(u),v),lv=pow(max(0,sin(PI*v)*sin(PI*u)),.52)
       // Rolled edges catch the key light even when the mask tilts.
       return [p.x,p.y,p.z+h*lv,.12+.57*(1-v)+.24*(1-lv)]
    },hi,low)
 }
 function wire(points,w,c=gold,d=bronze,taper=.08,n=32){
    const path=curve(points)
    tile(n,6,(u,v)=>{
      const p=path.getPoint(u),t=path.getTangent(u),a=PI*(v-.5),r=w*(taper+(1-taper)*pow(max(0,sin(PI*u)),.59)),k=sin(a)*r
      return [p.x-t.y*k,p.y+t.x*k,p.z+cos(a)*r,1-cos(a)]
    },c,d)
 }
 // Half shell. A thick return on the centre line is exposed in phases II and III.
 const side=curve([[.42,-7.46],[4.3,-6.13],[7.4,-3.3],[9.91,1.8],[9.9,6.4],[8.19,10.78],[4.63,13.69],[.5,14.36]])
 tile(50,62,(u,v)=>{
   const p=side.getPoint(v)
   return [u*p.x,p.y,0,.35+.52*sin(u*PI)+.082*cos(3*v*PI)]
 },0x122436,0x315663)
 tile(5,58,(u,v)=>[u*.18,-7.44+21.79*v,-2.42*(1-u),u],shadow,bronze)
 tile(7,64,(u,v)=>{const p=side.getPoint(v);return [p.x-1.32*(1-u),p.y,-3.31*(1-u),u]},shadow,bronze)
 // Diadem, swept temple and the green enamel bed underneath.
 panel([[.06,6.1],[2.27,11.8],[3.75,14.7],[6.15,16.8]],[[.06,6.1],[3.57,7.42],[6.51,11.7],[6.15,16.8]],.47,gold)
 panel([[.12,6.3,.48],[2.58,10.95,.54],[4.35,13.57,.6],[5.57,15.36,.69]],[[.12,6.3,.48],[3.5,8.73,.53],[4.99,11.83,.61],[5.57,15.36,.69]],.24,teal,blue)
 for(let j=0;j<3;j++){
    const x=4.34+1.05*j,y=7.77-1.37*j,a=9.2+1.75*j,b=16.3-3.28*j
    panel([[x,y,.26],[x+1.08,y+3.63,.42],[a-1.61,b-2.6,.62],[a,b,.99]],
      [[x,y,.26],[x+3.13,y+1.5,.43],[a-.5,b-3.22,.54],[a,b,.99]],.76,j===1?teal:gold,j===1?blue:bronze)
    wire([[x,y,.87],[x+2.02,y+2.86,1.19],[a-1.02,b-2.95,1.14],[a,b,1]],.095,champagne)
 }
 wire([[.25,5.43,.58],[2.24,7.66,.72],[3.33,10.14,.83],[3.86,12.02,.84],[5.18,14.42,.88]],.09)
 // Lower arch and temple fitting.
 panel([[.83,2.78,.23],[3.15,2.18,.3],[6.48,3.11,.4],[9.51,5.66,.38]],
       [[.83,2.78,.23],[3.29,.64,.24],[7.71,.8,.33],[9.51,5.66,.38]],.48,bronze,shadow)
 panel([[1.46,2.14,.72],[4.05,1.84,.68],[7.67,3.14,.71],[10.83,5.83,.49]],
       [[1.46,2.14,.72],[4.41,.85,.63],[8.27,1.97,.73],[10.83,5.83,.49]],.24,gold)
 wire([[1.44,2.04,.89],[3.99,1.32,.99],[7.17,2.26,.981],[9.62,4.16,.92],[10.87,5.78,.69]],.084,champagne)
 // Recessed eyelid and the heavy upturned sculpted brow.
 panel([[.59,3.94,.4],[3.38,5.64,.37],[6.46,6.24,.47],[9.12,5.98,.55]],
       [[.59,3.94,.4],[2.88,1.81,.46],[6.76,2.98,.45],[9.12,5.98,.55]],.04,shadow,0x130d17)
 for(const s of [-1,1]){
    const pts=[]
    for(let j=0;j<=12;j++){
       const [x,y,z]=eyePoint(j/12,s,false)
       pts.push([x,y,z+.044])
    }
    wire(pts,s<0?.135:.221,s<0?gold:bronze,s<0?bronze:shadow,.38)
 }
 panel([[.1,4.47,.84],[2.9,6.89,.9],[8.24,8.21,.89],[11.7,11.96,.96]],
       [[.1,4.47,.84],[3.16,4.55,.98],[9.31,5.89,1.05],[11.7,11.96,.96]],.87,gold)
 panel([[.17,4.43,1.08],[3.26,6.46,1.48],[8.22,7.82,1.63],[11.42,11.68,1.07]],
       [[.17,4.43,1.08],[3.32,5.58,1.47],[8.46,6.97,1.67],[11.42,11.68,1.07]],.21,teal,blue)
 wire([[.05,4.33,.98],[1.46,4.32,1.24],[4.21,5.05,1.49],[8.82,6.03,1.34],[11.67,11.93,1.12]],.19,champagne,gold)
 // Fine chasing on both brows, cut around the central jewel.
 wire([[.5,5.01,1.26],[2.22,6.48,1.54],[3.98,7.03,1.6],[7.17,7.95,1.38],[10.77,10.12,1.3]],.133,gold)
 for(let j=0;j<7;j++){
    const x=2.72+j*.74,y=5.87+(x-3)*.29
    wire([[x,y,1.87],[x+.42,y+.46,1.871],[x+.55,y+.53,1.86]],.067,champagne,bronze,.24,6)
 }
 // A keel and two chased wings form the nose. No floating teeth or decal.
 panel([[.02,6.44,1.04],[.02,2.77,1.14],[.02,.71,1.34],[.02,-.56,.63]],
       [[.02,6.44,1.04],[1.26,3.24,.66],[1.77,.62,.67],[.02,-.56,.63]],.28,bronze,gold)
 wire([[.03,6.45,1.04],[.052,4.16,1.19],[.05,1.15,1.42],[.07,-.45,.86]],.083,champagne)
 wire([[.11,-.51,.832],[.74,.003,.99],[1.5,.32,1.04],[2.03,.18,.81],[2.55,.59,.62]],.187,shadow)
 // Segmented cheek guards. The inner channel forms a single stern, sealed jaw.
 panel([[1.29,1.19,.53],[3.53,.69,.56],[7.3,1.04,.46],[9.99,3.63,.27]],
       [[1.29,1.19,.53],[3.74,-2.64,.53],[5.14,-5.17,.44],[9.99,3.63,.27]],.29,teal,blue)
 for(let j=0;j<3;j++){
    const k=.93*j
    wire([[2.19+.49*j,.47-.47*j,.73],[3.52+.84*j,-.33-.54*j,.94],[6.48+.14*j,-.12-.92*j,.92],[9.8-.31*j,3.26-1.22*j,.62]],j===0?.146:.08,j===1?bronze:gold)
    wire([[2.19+.49*j,.27-.47*j,.71],[3.52+.84*j,-.49-.54*j,.89],[6.48+.14*j,-.29-k,.88],[9.65-.31*j,2.87-1.22*j,.56]],.093,shadow)
 }
 panel([[.06,-.64,.43],[1.65,-.04,.42],[3.08,-1.28,.64],[4.27,-2.75,.62]],
       [[.06,-.64,.43],[.13,-3.96,.52],[1.73,-4.29,.69],[4.27,-2.75,.62]],.48,0x284952,shadow)
 wire([[0,-1.55,1],[1.04,-1.46,.99],[2.71,-1.87,1.2],[4.07,-2.63,1.02]],.23,shadow,shadow,.55)
 wire([[0,-1.37,1.07],[1.17,-1.24,1.13],[2.71,-1.76,1.18],[4.02,-2.56,.99]],.129,gold,bronze,.25)
 wire([[0,-2.11,1.12],[1.29,-2.12,1.11],[2.95,-2.54,1.17],[4.23,-2.83,.91]],.125,bronze,shadow)
 panel([[.03,-3.39,.74],[2.23,-3.31,.91],[5.02,-3.26,1.03],[8.6,-.71,.56]],
       [[.03,-6.91,.4],[2.23,-6.51,.78],[4.8,-5.06,.85],[8.6,-.71,.56]],.46,0x936637,0x261d1b)
 wire([[.022,-3.58,.73],[2.37,-3.53,1.16],[4.31,-3.32,1.11],[6.48,-2.49,1.04],[8.67,-.61,.69]],.141,gold,bronze,.39)
 wire([[.014,-6.74,.62],[2.32,-6.11,1.01],[4.56,-4.86,1.1],[8.67,-.61,.69]],.19,gold)
 for(let i=0;i<2;i++){
    const h=i*.52
    wire([[.14,-4.08-h,1.21],[1.04,-4.69-h,1.38],[2.09,-4.1-h,1.38],[3.03,-4-h,1.32],[4.67,-3.67-.71*h,1.16]],.089,i?gold:shadow)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
function eyePoint(u,v,third){
 const a=u*2-1,b=pow(max(0,sin(u*PI)),.8)*v
 return third?[b*1.32,a*2.32,.79+1.22*(1-a*a)*(1-b*b)]
 :[4.08+a*3,3.46+1.02*a+.215*a*a+.91*b,.752+.63*(1-a*a)*(1-b*b)]
}
function cornea(third){
 const g=new T.PlaneGeometry(2,2,42,20),P=g.attributes.position,U=g.attributes.uv
 for(let i=0;i<P.count;i++){
    const u=U.getX(i),v=U.getY(i)*2-1,[x,y,z]=eyePoint(u,v,third)
    P.setXYZ(i,x,y,third?z:z+surface(x,y))
    U.setXY(i,third?x:x-4.08,third?y:y-3.46)
 }
 return g
}
// Hand-shaped corneas, animated lid occlusion, parallax, radial iris fibres and glints.
function eyeMaterial(uniforms,side){
 return new T.ShaderMaterial({
   uniforms:{...uniforms,side:{value:side}},side:T.DoubleSide,
   vertexShader:`varying vec2 local;
   void main(){
      local=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec2 local;
   uniform float side,blink,time,might,heat;uniform vec2 gaze;
   void main(){
      bool seal=side==0.;
      vec2 q=local;
      float lid=seal?1.:blink;
      float cut=abs(q.y-.34*q.x-.024*q.x*q.x);
      float light=seal?1.:1.-smoothstep(lid-.048,lid+.03,cut);
      if(seal)q=q.yx;
      vec2 p=q-(seal?vec2(.08*gaze.y,.03*gaze.x):vec2(gaze.x*side,gaze.y));
      float r=length(p),phi=atan(p.y,p.x);
      float strand=.55+.21*sin(45.*phi+3.7*sin(phi*13.)-6.*r)+.16*cos(phi*79.+r*6.)+.084*sin(132.*phi-3.*r);
      float outer=seal?1.16:.926;
      float iris=1.-smoothstep(outer-.03,outer+.018,r);
      vec3 fire=mix(vec3(3.23,1.04,.096),vec3(3.45,.17,.023),heat);
      if(seal)fire=mix(vec3(.09,2.43,2.66),fire,heat);
      vec3 c=vec3(.13,.024,.006)+fire*(.12+.16*might+.053*sin(phi*16.+time));
      c=mix(c,(.68+1.55*strand)*fire,iris);
      c+=vec3(2.9,1.86,.54)*exp(-26.*abs(r-outer))*(.77+.53*might);
      float pupil=seal?length(p):length(p*vec2(1.55,1.));
      c=mix(vec3(.013,.003,.009),c,smoothstep(.48-.09*might,.53-.09*might,pupil));
      vec2 glint=seal?vec2(.24,-.31):vec2(-.26*side,.32);
      c+=vec3(4.)*exp(-36.*dot(p-glint,p-glint));
      c+=vec3(.93,.57,.37)*exp(-127.*dot(p+.78*glint,p+.78*glint));
      gl_FragColor=vec4(mix(vec3(.055,.016,.009),c,light),1.);
   }`
 })
}
export function gildedMask(face,mat){
 const halves=[],uniforms={time:{value:0},heat:{value:0},might:{value:0},blink:{value:1},gaze:{value:new T.Vector2()}}
 const shell=casting(),lens=cornea(false),burnish=mat.clone()
 burnish.vertexColors=true;burnish.metalness=.59;burnish.roughness=.406;burnish.bumpScale=.08
 for(const s of [-1,1]){
   const half=node(face);halves.push(half);half.scale.x=s
   node(half,shell,burnish,'Gilded mask')
   node(half,lens,eyeMaterial(uniforms,s),'Solar eye')
 }
 const seal=node(face)
 const body=new T.MeshStandardMaterial({color:gold,metalness:.66,roughness:.29,roughnessMap:mat.roughnessMap})
 const knot=new T.MeshStandardMaterial({color:teal,metalness:.49,roughness:.37})
 for(let i=0;i<3;i++){
    const h=node(seal,new T.OctahedronGeometry(1,i===1?1:0),i===1?knot:body)
    h.scale.set(2.55-.32*i,4.53-.56*i,1.05-.1*i)
    h.position.z=-.62+.45*i
 }
 node(seal,cornea(true),eyeMaterial(uniforms,0),'Eye of the eclipse')
 return (t,b,down)=>{
   const o=b.opened,w=b.rebirth,q=uniforms
   q.heat.value=w;q.might.value=clamp(b.wind+b.strike);q.time.value=t
   q.gaze.value.set(.21*sin(t*1.04)+.61*b.yaw,.08*cos(t*1.34)-.085)
   const beat=(t+1.1+sin(t*.49)*.31)%5.7
   q.blink.value=1-.976*Math.exp(-((beat-3.7)**2)*114)*(1-q.might.value)
   seal.position.set(0,9.6+4.74*o+1.37*w,10.76-1.69*o-.56*w)
   seal.rotation.x=-.16+.065*sin(t*1.16)
   seal.scale.setScalar(max(.001,(1+.04*sin(2.3*t)+.11*b.wind)*(1-down)))
   for(let i=0;i<2;i++){
     const s=i?1:-1,h=halves[i]
     h.position.set(s*(.008+4.62*o+2.59*w+12*down),1.49*o+.48*w-8*down,-.77*o-.86*w)
     h.rotation.set(-.07*o-.11*w,s*(.097*o+.084*w+down),s*(-.077*o-.285*w+.746*down))
   }
 }
}

// The inner crown sits on the actual weak point. Its overlapping shutters
// rotate in opposite directions to reveal the eclipse without a bare sphere.
export function irisCrown(core,mat){
 const leaves=node(core),inscription=node(core)
 const lacquer=mat.clone();lacquer.vertexColors=true;lacquer.roughness=.34;lacquer.bumpScale=.028
 function relief(parent,n,radial){
   const xyz=[],rgb=[],uv=[],indices=[]
   const color=new T.Color()
   function band(a,b,z0,z1,z2,ink,k,shear=.23,span=.95){
      for(let j=0;j<n;j++){
         const start=xyz.length/3
         const theta=j*2*PI/n
         const N=9,V=6
         for(let i=0;i<=N;i++)for(let l=0;l<=V;l++){
            const u=i/N,v=l/V,h=sin(u*PI)
            const arc=theta+(u*span+shear*v)*2*PI/n
            const r=a+(b-a)*(1-k*(1-h))*v
            const z=z0+(z1-z0)*v+z2*pow(max(0,h*sin(PI*v)),.62)
            const x=r*cos(arc),y=r*sin(arc)
            xyz.push(x,y,z);uv.push(x+r,y)
            color.set(ink).multiplyScalar(.68+.26*v+.21*h-.147*(j%3===0))
            rgb.push(color.r,color.g,color.b)
            if(i<N&&l<V){
               const o=start+i*(V+1)+l
               indices.push(o,o+1,o+V+1,o+V+1,o+1,o+V+2)
            }
         }
      }
   }
   if(radial){
      band(.934,1.59,.43,.16,.19,blue,.17)
      band(1.044,1.598,.494,.18,.173,gold,.28,.31,.96)
      band(1.123,1.527,.557,.234,.165,teal,.28,.31,.64)
      band(1.15,1.464,.61,.312,.159,champagne,.37,.31,.151)
   }else{
      band(1.46,1.976,.078,-.31,.1,bronze,.57,-.51,.96)
      band(1.52,1.93,.167,-.21,.14,gold,.5,-.51,.78)
      band(1.05,1.163,.59,.54,.08,champagne,.08,-.14,.923)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(indices);g.computeVertexNormals()
   node(parent,g,lacquer)
 }
 relief(leaves,20,true);relief(inscription,32,false)
 const bead=new T.MeshBasicMaterial()
 const belt=node(core,new T.TorusGeometry(1.037,.021,7,96),bead)
 const rim=node(core,new T.TorusGeometry(1.469,.018,7,96),bead)
 belt.position.z=.585;rim.position.z=.285
 return (t,b)=>{
   const speed=b.wind
   leaves.rotation.z=t*.251+.41*speed
   inscription.rotation.z=-t*.154-.63*speed
   inscription.scale.setScalar(1+.021*sin(2.65*t)+.037*speed)
   bead.color.setRGB(1.34+1.41*b.rebirth,.76+.39*(1-b.rebirth)+.36*speed,.15+.83*(1-b.rebirth))
 }
}
