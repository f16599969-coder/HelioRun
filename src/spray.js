import {relief} from './relief.js'
import * as T from 'three'
import {rng, clamp, smooth} from './noise.js'

// Cross-sections of the bow wave are stamped in metres of travel. Sampling
// distance rather than frame count keeps turns smooth even at full throttle.
const waterPath = `
uniform vec3 history[17];
uniform float flow,drive,over;
uniform sampler2D waveNoise;
uniform vec3 deep,shallow,rim,milk;
vec3 atDistance(float z) {
 float f=clamp(z,0.,15.999);
 int i=int(f);
 return mix(history[i],history[i+1],fract(f));
}
float rise(float z){
 return smoothstep(-1.42,1.3,z)*(.54+.51*smoothstep(-.26,4.24,z));
}
`
const sheetVertex=waterPath+`
varying vec3 worldP;
varying vec4 detail;
varying vec2 st;
void main() {
 float side=position.x, u=position.y, z=position.z;
 vec3 track=atDistance(z);
 float water=track.y;
 float bank=track.z*side;
 float front=rise(z);
 float d=z-flow;
 vec2 slide=vec2(d*.126,side*.262+u*.084+flow*.014);
 vec4 n=texture2D(waveNoise,slide);
 vec4 f=texture2D(waveNoise,slide*vec2(4.37,3.28)+n.rr*.084);
 float ridge=clamp(.32+n.r*.84+f.r*.47+(f.a-.5)*.28,.45,1.62);
 float head=clamp((z+1.43)*.67,0.,1.);
 float deflect=sin(d*3.42+side*14.71)*.066 + (n.r-.5)*.7;
 float width=head*(.92+.137*max(z,0.))*(.69+.31*water);
 float base=1.15+.52*max(0.,z+.8)+front*deflect;
 float bow=exp(-.29*(z-1.88)*(z-1.88));
 float crest=water*front*ridge*(1.09+.18*drive+.225*over+.18*bank+bow*(.42+.13*bank));
 float x,y;
 #ifdef LIP
   // Thin breaking lip flung off the top of the denser rolling wave.
   float curl=.58*u*u+.23*u;
   float rip=1.+.8*(n.a-.5)+.47*(f.r-.5);
   x=base+width*(.05+curl*rip);
   y=crest*(.83+(.93*u-.54*u*u)*rip+.19*(f.r-.5));
   z+=u*u*.54;
   st=vec2(.17*d+side*.16,u*.34+flow*.013);
 #else
   float v=u*2.-1.;
   float profile=max(0.,1.-v*v);
   float curl=profile*profile;
   x=base+width*(v+.15*curl*ridge+.25*(f.r-.5));
   y=crest*curl*(1.+.31*(f.a-.47))-.055;
   st=vec2(.154*d+side*.43,u*.54+flow*.01);
 #endif
 worldP=(modelMatrix*vec4(track.x+side*x,y,z,1.)).xyz;
 detail=vec4(u,water,front,side);
 gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
}
`
const sheetFragment=waterPath+`
varying vec3 worldP;
varying vec4 detail;
varying vec2 st;
void main() {
 if(worldP.y<=.005)discard;
 float u=detail.x;
 float v=u*2.-1.;
 vec4 a=texture2D(waveNoise,st);
 vec4 b=texture2D(waveNoise,st*vec2(2.47,3.5)+a.r*.21);
 vec4 c=texture2D(waveNoise,st*vec2(8.35,12.7)+b.gb*.13);
 vec4 streak=texture2D(waveNoise,st*vec2(1.45,9.27)+vec2(.1*b.r,.078*a.r+.023*c.r));
 float micro=.27*b.a+.29*c.a+.13*c.r+.31*streak.r;
 float ripple=.47*a.r+.34*b.r+.19*micro;
 vec3 face=normalize(cross(dFdx(worldP),dFdy(worldP)));
 vec3 V=normalize(cameraPosition-worldP);
 float slope=-4.1*v*(1.-v*v)*detail.z;
 vec3 slopeNormal=normalize(vec3(-detail.w*slope,1.,slope*.52));
 if(dot(V,slopeNormal)<0.)slopeNormal=-slopeNormal;
 vec3 N=normalize(mix(slopeNormal,face,.245)+.43*(b.gbr-.5)+.68*(c.brg-.5));
 float edge=1.-abs(dot(N,V));
 float shine=pow(max(0.,dot(reflect(-V,N),normalize(vec3(-.14,.2,-1.)))),18.);
 float fleck=smoothstep(.49,.67,micro)*smoothstep(.34,.58,c.a);
 float alpha=detail.y*detail.z*smoothstep(.005,.087,worldP.y);
 float foam;
 #ifdef LIP
   float hole=ripple+.29*(a.a-.5)+.54*(micro-.5)-u*.22;
   alpha*=smoothstep(.24,.51,hole)*(1.-smoothstep(.68,1.,u))*.81;
   foam=smoothstep(.25,.62,micro+.21*u);
 #else
   foam=smoothstep(.44,.64,micro+.25*ripple-.31*abs(v)+.36*(streak.a-.5));
   foam+=.27*fleck;
   alpha=pow(max(alpha,0.),.63)*(.68+.29*foam);
 #endif
 vec3 skin=mix(deep,shallow,clamp(-.21+.6*ripple+.19*N.y+.48*streak.r,0.,1.));
 skin+=vec3(.13,.3,.44)*edge*edge;
 vec3 col=mix(skin,milk*(.39+micro*.96),foam);
 col+=rim*(shine*.73+fleck*(.24+.83*foam)+.068*edge);
 gl_FragColor=vec4(col,alpha);
}
`

function surfaceGeometry(rows,cols){
 const xyz=[],idx=[]
 for(let side of [-1,1]){
   let start=xyz.length/3
   for(let j=0;j<=rows;j++){
     for(let i=0;i<=cols;i++){
       xyz.push(side,i/cols,-1.42+17.42*j/rows)
       if(j<rows&&i<cols){
         const a=start+j*(cols+1)+i,b=a+cols+1
         idx.push(a,a+1,b,b,a+1,b+1)
       }
     }
   }
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setIndex(idx)
 return g
}

// The particle sheet is evaluated on the GPU. Individual jets leave the
// pressure front, rise at different angles, stretch with speed and fall back.
const mistVertex=waterPath+`
attribute vec4 seed;
varying vec2 coord;
varying vec3 shade;
varying vec3 info;
void main(){
 float tuft=step(.79,seed.x);
 float id=seed.x+flow*(.087+.036*tuft);
 float age=fract(id);
 float jitter=fract(sin(floor(id)*3.57+seed.w*9.82+seed.x*13.44)*473.35);
 float side=seed.y<.5?-1.:1.;
 float spread=fract(seed.y*2.);
 float f=seed.z;
 float q=seed.w;
 float z=mix(-1.3+11.49*age,.82+age*6.25,tuft)+(.5-q)*.48;
 vec3 track=atDistance(z);
 float wet=track.y;
 float deflect=track.z*side;
 float front=rise(z);
 float arc=age*(1.-age);
 float e=wet*(1.03+.15*drive+.24*over+.23*deflect);
 float x=1.15+.52*max(0.,z+.8)+(.16+age*4.68)*(spread-.33);
 float peak=.42+f*f*(3.43+4.*jitter)+.69*pow(f,5.);
 float bow=exp(-.21*(z-2.)*(z-2.));
 float y=e*((.37+.29*bow)*front+arc*peak)+.04;
 if(tuft>.5){
   float bank=max(0.,deflect);
   x=2.18+.23*jitter+age*(1.79+3.72*spread);
   y=e*(.16+(4.39+2.9*bank)*arc*(.54+.52*f))+.03;
   front*=smoothstep(0.,.12,age)*(.64+.41*bank);
 }
 float radius;
 float lengthScale;
 #ifdef CLOUD
   radius=(.24+q*.64)*(.45+front*.84)*wet;
   y+=.12*e-.09;
   x+=.23*spread;
   lengthScale=radius*1.28;
 #else
   radius=(.0034+.0147*q*q*q)*(.65+.49*wet);
   lengthScale=radius*(1.3+spread*1.1)+(.014+.075*q*q)*(.8+.21*drive+.55*over);
 #endif
 vec3 p=vec3(track.x+side*x,y,z);
 vec3 velocity=vec3(side*(.47+.32*spread),e*peak*(1.-2.*age)/11.49,1.);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 vec3 v=mat3(modelViewMatrix)*velocity;
 vec2 along=normalize(v.xy-v.z*mv.xy/mv.z);
 vec2 perp=vec2(-along.y,along.x);
 mv.xy+=position.x*perp*radius+position.y*along*lengthScale;
 coord=position.xy;
 float alpha=wet*front*(1.-smoothstep(.66,.98,age));
 info=vec3(alpha,q,seed.x*22.);
 shade=mix(shallow,milk,.39+.58*f)+rim*(.08+pow(q,8.)*.67+pow(f,4.)*.36);
 gl_Position=projectionMatrix*mv;
}
`
const mistFragment=`
uniform sampler2D waveNoise;
uniform float flow;
varying vec2 coord;
varying vec3 shade;
varying vec3 info;
void main(){
 float radius2=dot(coord,coord);
 if(radius2>1.)discard;
 float alpha=info.x;
 vec3 c=shade;
 #ifdef CLOUD
   vec4 grain=texture2D(waveNoise,coord*.194+vec2(info.z,.031*flow));
   float billow=grain.r*.66+grain.a*.34;
   alpha*=smoothstep(.19,.73,billow)*pow(1.-radius2,1.84)*.175;
 #else
   float body=(1.-smoothstep(.2,1.,radius2));
   float bead=exp(-6.*dot(coord-vec2(.02,.27),coord-vec2(.02,.27)));
   alpha*=body*(.66+.23*info.y);
   c*=.55+.58*bead+.21*info.y;
 #endif
 gl_FragColor=vec4(c,alpha);
}
`
function particleGeometry(count,random){
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
 g.setIndex([0,1,2,2,1,3])
 g.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},random),4))
 g.instanceCount=count
 return g
}

export function makeSpray(scene,map){
 const group=new T.Group()
 group.name='Hydrofoil / breakwater'
 group.visible=false
 scene.add(group)
 const random=rng(1733437)
 const history=Array.from({length:17},()=>new T.Vector3())
 const u={history:{value:history},flow:{value:0},drive:{value:0},over:{value:0},waveNoise:{value:map},
  deep:{value:new T.Color()},shallow:{value:new T.Color()},milk:{value:new T.Color()},rim:{value:new T.Color()}}
 const colors=[
   [0x03344f,0x44bfdd,0xe6fcff,0xffc379],
   [0x332d60,0x8399f7,0xffecf5,0xffbe8d],
   [0x141344,0x4495f9,0xc5fcff,0xc593ff],
   [0x61122b,0xe05818,0xffecd9,0xffac34],
   [0x0c3675,0x2fe1ff,0xdff9ff,0xa3c7ff],
   [0x310950,0x7257ce,0xf4d7ff,0xffb882],[0x0b6780,0x65cddd,0xe8fffe,0xd6ffe6],
   [0x9e4819,0xd68a38,0xffde99,0xffbd63]
 ]
 function layer(g,vertexShader,fragmentShader,defines,renderOrder){
   const mat=new T.ShaderMaterial({vertexShader,fragmentShader,defines,uniforms:u,
     side:T.DoubleSide,depthWrite:false,transparent:true})
   mat.forceSinglePass=true
   const mesh=new T.Mesh(g,mat)
   mesh.renderOrder=renderOrder;mesh.frustumCulled=false
   group.add(mesh)
 }
 const small=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches
 layer(surfaceGeometry(small?88:145,small?9:15),sheetVertex,sheetFragment,{},2)
 layer(surfaceGeometry(small?72:115,small?6:9),sheetVertex,sheetFragment,{LIP:1},2.1)
 layer(particleGeometry(small?100:168,random),mistVertex,mistFragment,{CLOUD:1},2.2)
 layer(particleGeometry(small?2180:4700,random),mistVertex,mistFragment,{},2.3)

 const count=96
 const path=Array.from({length:count},()=>({s:0,x:0,w:0,tilt:0}))
 let index=0,lastS=-1,world=-1
 return (t,dt,r,enabled=true)=>{
   if(!enabled||r.world>=8){group.visible=false;lastS=-1;return}
   const level=r.world===7?relief(r.x,r.s):0
   const s=r.s,vel=r.velocity||0,wet=smooth(clamp((4.3-r.y+level)/3.63))*clamp(vel/28)
   const tilt=clamp((r.vx||0)/21,-1,1)
   const stage=r.world||0
   if(lastS<0||s<lastS||s-lastS>20||stage!==world||Math.abs(path[index].x-r.x)>8){
     world=stage
     const palette=colors[stage]||colors[0]
     for(let [i,key] of ['deep','shallow','milk','rim'].entries())u[key].value.setHex(palette[i])
     for(let j=0;j<count;j++)Object.assign(path[(index-j+count)%count],{s:s-j,x:r.x,w:wet,tilt})
   }
   if(s-path[(index+count-1)%count].s>.48)index=(index+1)%count
   const point=path[index]
   point.s=s;point.w=wet;point.x=r.x;point.tilt=tilt
   lastS=s
   let q=index,top=0
   for(let j=0;j<history.length;j++){
     let prev=(q+count-1)%count
     while(path[prev].s>s-j&&prev!==index){q=prev;prev=(prev+count-1)%count}
     const a=path[q],b=path[prev],f=clamp((a.s-s+j)/Math.max(.001,a.s-b.s))
     const w=a.w+(b.w-a.w)*f
     const shift=(a.x+(b.x-a.x)*f-r.x)*.75
     history[j].set(shift,w,a.tilt+(b.tilt-a.tilt)*f)
     top=Math.max(top,w)
   }
   group.visible=top>.003
   group.children[0].visible=group.children[1].visible=stage!==7
   group.position.set(r.x,level,-s)
   u.flow.value+=dt*Math.min(28,8+vel*.155)
   u.drive.value=clamp((vel-29)/43)
   u.over.value=clamp(r.max||0)
 }
}
