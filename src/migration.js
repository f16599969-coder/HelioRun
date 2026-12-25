import * as T from 'three'
import {tau,node} from './stagekit.js'
import {clamp} from './noise.js'
const {sin,cos,PI}=Math
// Local -Z is the snout. A common animated backbone keeps the flukes,
// ventral folds, mouth, eyes and fins attached during a swimming stroke.
function animal(){
 const xyz=[],uv=[],zone=[],idx=[]
 function grid(kind,w,h,fn){
   const off=zone.length
   for(let i=0;i<=w;i++)for(let j=0;j<=h;j++){
      const u=i/w,v=j/h,p=fn(u,v)
      xyz.push(...p);uv.push(u,v);zone.push(kind)
      const k=off+i*(h+1)+j
      if(i&&j)idx.push(k-h-2,k-h-1,k,k-h-2,k,k-1)
   }
 }
 const stations=
  [[-11.1,.19,.27,.09],[-10.36,1.73,.19,.9],[-8.2,2.992,.022,1.7],[-6.28,3.37,.19,2.54],[-4.34,3.651,.32,3.07],[-1.312,3.452,.45,3.37],[2.11,2.905,.58,2.97],[4.3,2.29,.44,2.46],[7.96,1.44,.012,1.69],[10.286,.912,-.16,.866],[12.5,.75,-.06,.49],[13.12,.019,.02,.041]]
 function sample(u){
    const n=clamp(u)*(stations.length-1),i=Math.floor(n),f=n-i
    return stations[0].map((_,j)=>{
       const at=k=>stations[Math.max(0,Math.min(i+k,stations.length-1))][j]
       const a=at(-1),b=at(0),c=at(1),d=at(2)
       return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(-a+3*b-3*c+d)))
    })
 }
 function hull(u,a,k=1){
   const [z,w,y,h]=sample(u)
   return [w*k*cos(a),y+h*k*sin(a),z]
 }
 grid(0,72,56,(u,v)=>hull(u,v*tau))
 // Fin profiles follow curved triangular sections with a sharp trailing edge.
 function fin(kind,stations){
    const A=new T.CatmullRomCurve3(stations.map(v=>new T.Vector3(...v[0])))
    const B=new T.CatmullRomCurve3(stations.map(v=>new T.Vector3(...v[1])))
    grid(kind,28,12,(u,v)=>{
       const a=A.getPoint(u),b=B.getPoint(u)
       const p=a.lerp(b,.5-.5*cos(v*tau))
       p.y+=sin(PI*u)*.249*sin(v*tau)
       return p.toArray()
    })
 }
 function ball(k,p,w,h,d){
   grid(k,15,10,(u,v)=>[p[0]+cos(u*tau)*sin(v*PI)*w,p[1]+cos(v*PI)*h,p[2]+sin(u*tau)*sin(v*PI)*d])
 }
 for(let s of [-1,1]){
   function mirror(kind,arr){fin(kind,arr.map(([p,q])=>[[p[0]*s,p[1],p[2]],[q[0]*s,q[1],q[2]]]))}
   const u=.31
   const eye=hull(u,s===1?.002:PI,1.014)
   ball(3,eye,.29,.434,.434)
   ball(4,[eye[0]+s*.183,eye[1]+.037,eye[2]-.073],.207,.29,.32)
   ball(5,[eye[0]+s*.38,eye[1]+.147,eye[2]-.136],.057,.087,.087)

   mirror(1,[[[.03,.06,10.12],[.01,.06,13.25]],[[1.73,.24,10.96],[1.63,.31,14.04]],[[4.17,.52,12.07],[4.04,.31,14.5]],[[5.89,.43,13.282],[5.84,.23,14.72]],[[7.28,.08,15.19],[7.29,.075,15.16]]])
   mirror(2,[[[1.93,-.78,-4.93],[1.8,-1.04,-.73]],[[4.8,-.99,-3.41],[4.5,-1.62,.14]],[[8.713,-1.62,.163],[8.23,-2.04,2.37]],[[10.52,-1.36,2.81],[10.07,-1.74,3.93]],[[11.68,-.89,5.55],[11.72,-.88,5.58]]])
   grid(6,24,2,(u,v)=>hull(.028+.268*u,(s===1?0:PI)+s*(-.064-.164*u+v*.027),1.015))
   for(let i=0;i<7;i++){
      const p=hull(.097+i*.0226,s===1?.58:PI-.58,1.008)
      ball(7,p,.083,.078,.117)
   }
 }
 const dy=4.34
 fin(1,[[[0,2.19,1.74],[0,1.6,7]],[[.03,dy-.81,1.91],[.16,dy-1.3,5.74]],[[0,dy,5.08],[.02,dy+.034,5.11]]])
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('zone',new T.Float32BufferAttribute(zone,1));g.setIndex(idx);g.computeVertexNormals()
 return g
}
let whaleBody
export function swimmer(parent){
 const geo=whaleBody??=animal()
 const uniforms={time:{value:0},net:{value:0}}
 const mat=new T.ShaderMaterial({side:T.DoubleSide,forceSinglePass:true,uniforms,
    vertexShader:`
      uniform float time;
      attribute float zone;
      varying vec3 n,l,P;varying vec2 v;varying float k;
      void main(){
       v=uv;k=zone;l=position;
       vec3 p=position;
       float b=clamp((p.z+8.5)/23.,0.,1.);
       float phase=time*1.94-.199*p.z;
       float sway=sin(phase);
        p.y+=sway*(.27+3.26*b*b);p.x+=.69*b*sin(time*.77-b*3.);
       if(k>1.5&&k<2.5)p.y+=1.319*sin(1.84*time-uv.x*2.35)*uv.x;
       n=mat3(modelMatrix)*normal;
       vec4 a=modelMatrix*vec4(p,1.);P=a.xyz;
       gl_Position=projectionMatrix*viewMatrix*a;
      }`,
    fragmentShader:`
    uniform float time,net;
    varying vec3 n,l,P;varying vec2 v;varying float k;
    float hash(vec2 u){return fract(sin(dot(u,vec2(127.1,311.7)))*43758.5453);}
    void main(){
      vec3 V=normalize(cameraPosition-P),N=normalize(n);
      if(dot(N,V)<0.)N=-N;
      float rim=pow(1.-max(0.,dot(V,N)),2.5);
      float grain=hash(floor(v*vec2(148.,114.)));
      float ridges=abs(cos(v.y*137.+sin(3.1*l.z)));
      float band=.5+.5*cos(1.31*l.z+1.62*l.y+.71*sin(1.16*l.x));
      float caustic=pow(.5+.5*sin(2.82*l.z+1.38*sin(2.54*l.x+time)+3.5*l.y+time),4.);
        float light=max(0.,dot(N,normalize(vec3(-.51,.79,.18))));
        float chin=1.-smoothstep(-1.5,-.48,l.y+.12*sin(l.z));
        vec3 c=mix(vec3(.01,.033,.139),vec3(.047,.363,.497),.46*band+.45*light+.074*grain);
        c=mix(c,vec3(.52,.89,.82)*(.51+.24*ridges),chin);
        float spots=step(.949,grain)*smoothstep(-.54,.5,l.y);
        c+=vec3(.32,1.46,1.19)*spots*(.7+.33*sin(time*3.+l.z));
        c+=vec3(.059,.441,.571)*caustic*(1.-chin);
        if(k>.5&&k<2.5)c+=vec3(.09,1.1,1.17)*(.16*pow(ridges,5.)+pow(abs(sin(tau*v.y)),6.)*.47);
        if(k>2.5)c=k<3.5?vec3(1.5,.79,.211):k<4.5?vec3(.001,.019,.041):k<5.5?vec3(2.6):k<6.5?vec3(.003,.036,.043):vec3(.06,1.473,1.27);
        c+=vec3(.179,1.05,.928)*rim*(1.11+.28*net);
        c*=.57+.83*light;
        c=mix(c,vec3(.159,.395,.68),smoothstep(49.,399.,length(P-cameraPosition)));
        gl_FragColor=vec4(c,1.);
    }`.replace('tau*v.y','6.283185*v.y')
 })
 const mesh=node(parent,geo,mat,'极光长鲸')
 mesh.frustumCulled=false
 return {mesh,u:uniforms}
}
