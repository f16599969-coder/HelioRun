// A pair of continuous, camera-facing cuts. Their opaque centres need
// transmittance, unlike the additive sparks shared by the other ships.
import * as T from 'three'
export function darkLance(parent){
  const N=56,cap=4,index=[],g=new T.BufferGeometry()
  const data=new T.InterleavedBuffer(new Float32Array((N+1)*2*cap*11),11)
  data.setUsage(T.DynamicDrawUsage)
  for(const [key,offset,count] of [['position',0,3],['along',3,3],['edge',6,3],['charge',9,2]])
     g.setAttribute(key,new T.InterleavedBufferAttribute(data,count,offset))
  for(let j=0;j<cap;j++)for(let i=0;i<N;i++){
    const k=(j*(N+1)+i)*2
    index.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  g.setIndex(index)
  const mat=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:`
     attribute vec3 along,edge;
     attribute vec2 charge;
     varying vec3 cut;
     varying vec2 energy;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       vec4 q=modelViewMatrix*vec4(along,1.);
       vec2 v=q.xy*p.z-p.xy*q.z;
       vec2 axis=length(v)>.00001?normalize(v):vec2(1.,0.);
       float shape=.29+.79*pow(edge.y,.84);
       float width=min(2.06,-p.z*.0186)*shape*charge.y;
       p.xy+=vec2(-axis.y,axis.x)*edge.x*width;
       gl_Position=projectionMatrix*p;
       cut=edge;
       energy=vec2(charge.x,position.y);
     }`,
    fragmentShader:`
     varying vec3 cut;
     varying vec2 energy;
     void main(){
       if(energy.y<.0)discard;
       float h=cut.y,warp=sin(13.*h-cut.z);
       float x=cut.x+.078*warp,d=abs(x);
       float mask=smoothstep(.0,.157,h)*(1.-smoothstep(.94,1.,h));
       float w=energy.x*mask;
       // A submerged filament sweeps from one bright rim to the other.
       float band=.277+.061*warp;
       float edge=exp(-11.*abs(d-band));
       float fringe=exp(-12.*abs(d-.57-.083*cos(h*19.+cut.z)));
       float bright=exp(-21.*abs(x-.317*cos(h*13.-cut.z)));
       float pen=pow(max(0.,1.-d),2.);
       vec3 amber=vec3(3.41,1.374,.213),ivory=vec3(2.71,1.99,.859);
       float core=1.-smoothstep(.075,.229,d);
       float alpha=min(1.,w*1.49)*(.51*exp(-3.67*d)+.47*core);
       vec3 light=(amber*(edge+.143*fringe+.19*pen*(1.-core))+ivory*(.59*bright+.66*edge*edge));
       gl_FragColor=vec4(light*w,alpha);
     }`
  })
  const mesh=new T.Mesh(g,mat)
  mesh.frustumCulled=false;mesh.renderOrder=8;mesh.visible=false
  mesh.name='引力双弦 · Lensed edges';parent.add(mesh)
  let k=0
  const vertices=data.array
  function project(fn,a,b,strength,width,phase){
    if(k>=vertices.length||b-a<.0001)return
    const step=(b-a)/N
    let p=fn(a)
    for(let i=0;i<=N;i++){
      const q=fn(a+step*(i+1))
      for(let side=-1;side<=1;side+=2){
        vertices[k++]=p[0];vertices[k++]=p[1];vertices[k++]=p[2]
        vertices[k++]=q[0];vertices[k++]=q[1];vertices[k++]=q[2]
        vertices[k++]=side;vertices[k++]=i/N;vertices[k++]=phase
        vertices[k++]=strength;vertices[k++]=width
      }
      p=q
    }
  }
  function flush(){
    mesh.visible=k>0
    g.setDrawRange(0,k/(22*(N+1))*6*N)
    if(k){data.clearUpdateRanges();data.addUpdateRange(0,k);data.needsUpdate=true}
    k=0
  }
  return {project,flush}
}
