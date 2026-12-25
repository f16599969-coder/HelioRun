import * as T from 'three'
import ivory from '../assets/ivory.jpg'
import polish from '../assets/ivory-rough.jpg'
import {art} from './material-bank.js'
import {add,ray,batch,node,begin,end,tau,solid,bright} from './stagekit.js'
import {rng,clamp,smooth} from './noise.js'
const {PI,sin,cos,abs,hypot,floor}=Math
function column(){
 // Twenty flutes, a taper and a profiled capital. The fluting terminates
 // under the upper collar so the circular trim seats against the column.
 const rows=[[1.45,0],[1.45,.027],[1.19,.038],[1.19,.054],[1.287,.058],[1.25,.073],[1.06,.084],
   [1.012,.099],[.99,.172],[.856,.856],[.86,.898],[.989,.903],[.987,.919],[1.28,.939],[1.28,.953],[1.41,.963],[1.41,.99],[1.51,.996],[1.51,1]]
 const g=new T.LatheGeometry(rows.map(([x,y])=>new T.Vector2(x,y)),60)
 const p=g.attributes.position,uv=g.attributes.uv
 for(let j=0;j<p.count;j++){
   const a=floor(j/rows.length),h=p.getY(j)
   const cut=h>.095&&h<.899&&a%3===1?.911:1
   p.setXYZ(j,p.getX(j)*cut,h,p.getZ(j)*cut)
   uv.setXY(j,a/60,h*3.4)
 }
 g.computeVertexNormals()
 return g
}
// A stratified overhang. Each ring shares the outcrop's fractures, with a
// shorter second noise scale for fractures in individual sediment layers.
function spur(){
 const count=31,levels=[[0,.816],[-.081,.872],[-.218,.935],[-.251,.81],[-.49,.795],[-.56,.653],
     [-.78,.618],[-.844,.512],[-1.01,.41],[-1.24,.301],[-1.33,.214],[-1.63,.148],[-1.86,.021]]
 const V=[],U=[],idx=[]
 for(let j=0;j<levels.length;j++){
   const [y,r]=levels[j]
   for(let i=0;i<=count;i++){
     const a=i*tau/count
     const cliff=.131*sin(5*a)+.117*cos(9*a+1.12)+.092*cos(16*a-1.)+.041*sin(a*8.+y*11.)
     const ledge=.058*sin(a*4.-y*3.)+.04*cos(a*11.)+.145*Math.sin(a*3.-1.74)
     const R=r*(1+cliff)
     V.push(R*cos(a)+.107*y,y+ledge*Math.min(1,-y*1.51),R*sin(a)+.062*y)
     U.push(i/count*3,1.43*y)
     if(j&&i){
       const v=j*(count+1)+i,k=v-count-1
       idx.push(k-1,k,v-1,k,v,v-1)
     }
   }
 }
 const g=new T.BufferGeometry()
 g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(V,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.computeVertexNormals()
 return g
}
function skyMist(mat,map,timer,rock=false){
 mat.customProgramCacheKey=()=>'skyMist'+rock
 mat.onBeforeCompile=s=>{
   s.uniforms.skyVapor={value:map};s.uniforms.skyClock=timer
   s.vertexShader='varying vec3 vStone;\n'+s.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\nvStone=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;')
   s.fragmentShader='uniform sampler2D skyVapor;uniform float skyClock;varying vec3 vStone;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 uvMist=vStone.xz*.00418+skyClock*vec2(.0018,-.00146);
      vec4 a=texture2D(skyVapor,uvMist);
      vec4 b=texture2D(skyVapor,uvMist*3.82+a.gb*.087);
      float height=vStone.y-5.2*a.r-4.2*b.a;
      float fogbank=1.-smoothstep(-9.38,4.21,height);
      float dist=length(cameraPosition-vStone);
      vec3 mist=mix(vec3(.428,.226,.315),vec3(1.142,.587,.312),clamp(.72*a.g+.49*b.b+.126,0.,1.));
      mist+=vec3(.218,.157,.161)*smoothstep(35.,196.,dist);
      ${rock?`float cut=texture2D(skyVapor,(vStone.xz+vStone.y*.34)*.081).a;
      float trace=smoothstep(.31,.79,a.r+b.a*.51)*smoothstep(.47,.72,cut);
      outgoingLight*=.487+.414*trace+.118*sin(vStone.y*.943+a.g);
      outgoingLight+=vec3(.047,.015,.035);`:''}
      outgoingLight=mix(outgoingLight,mist,fogbank);
      #include <opaque_fragment>`)
 }
}
function falls(root,timer,map){
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:{clock:timer,cascade:{value:map}},
   vertexShader:`varying vec2 q;varying vec3 c;
     void main(){
       q=uv;c=instanceColor;
       vec3 P=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
       P.x-=8.32*pow(1.-q.y,2.);
       gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
     }`,
   fragmentShader:`uniform sampler2D cascade;uniform float clock;
     varying vec2 q;varying vec3 c;
     void main(){
       float y=q.y;
       vec2 uv=vec2(q.x*.524+c.x,y*.224+clock*.286);
       float v=texture2D(cascade,uv*vec2(6.,.31)).r;
       float w=texture2D(cascade,uv*vec2(1.5,1.34)).g;
       float crossfall=abs(q.x-.5+.062*sin(7.*y+clock));
       float cover=1.-smoothstep(.21,.48,crossfall+.091*v);
       float a=(.174+.741*smoothstep(.193,.716,.28*w+v))*cover;
       vec3 col=mix(vec3(.46,.298,.458),vec3(1.82,1.337,.976),v*.49+w*.51);
       gl_FragColor=vec4(col,c.y*a*smoothstep(.046,.612,y));
     }`
 })
 const b=batch(root,new T.PlaneGeometry(1,1,2,16),material,80)
 b.renderOrder=1
 return b
}
function capitalMasonry(w,map,root,timer){
 const aquatic=w===10,u=root.userData.terrain
 const props=aquatic?{map:u.albedo.value,roughnessMap:u.grit.value,normalMap:u.normalTex.value,normalScale:new T.Vector2(.51,.51)}:
       {map:art(11,ivory,{color:true,repeat:true,aniso:8}),roughnessMap:art(11,polish,{repeat:true,aniso:8})}
 const mat=new T.MeshStandardMaterial({metalness:aquatic?.04:.105,roughness:aquatic?.846:.591,...props})
 if(aquatic)mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{flowTime:timer,clouds:{value:map}})
   s.vertexShader='varying vec3 marble;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmarble=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;')
   s.fragmentShader='uniform sampler2D clouds;uniform float flowTime;varying vec3 marble;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 st=(marble.xz+marble.yy*.31)*.016;
    vec2 v=texture2D(clouds,st*.57+flowTime*.027).gb;
    float cut=texture2D(clouds,st*1.822+v*.06-vec2(.017,.01)*flowTime).a;
    float band=exp(-39.*abs(cut-.426))*smoothstep(.21,.73,v.x);
    outgoingLight*=vec3(.429,.782,.981);
    outgoingLight+=vec3(.047,.651,.69)*band*(.57+.28*normal.y);
    #include <opaque_fragment>`)
 }
 return mat
}
export function portico(root,map,w){
 const sea=w===10,timer={value:0},stone=capitalMasonry(w,map,root,timer)
 const gilt=solid(0xffffff,.81,.254),glow=bright(),air=solid(0xffffff,.116,.719)
 air.map=stone.map;air.roughnessMap=stone.roughnessMap
 if(!sea){skyMist(stone,map,timer);skyMist(gilt,map,timer);skyMist(air,map,timer,true)}
 const shaft=batch(root,column(),stone,224)
 const blocks=batch(root,new T.BoxGeometry(),stone,840)
 const bronze=batch(root,new T.BoxGeometry(),gilt,720)
 const band=batch(root,new T.CylinderGeometry(1,1,1,24),gilt,720)
 const dome=batch(root,new T.SphereGeometry(1,24,12,0,tau,0,PI*.5),gilt,56)
 const hoops=batch(root,new T.TorusGeometry(1,.041,5,49),gilt,176)
 const light=batch(root,new T.TorusGeometry(1,.0123,5,59),glow,196)
 const jewel=batch(root,new T.OctahedronGeometry(),glow,146)
 const wall=batch(root,spur(),sea?stone:air,256)
 const streams=sea?null:falls(root,timer,map)
 const group=[shaft,blocks,bronze,band,dome,hoops,light,jewel,wall]
 if(streams)group.push(streams)
 const gold=sea?0x769184:0xffb254,stucco=sea?0x97d3db:0xffe6ce,stain=sea?0x5891a9:0xcfa794
 const flame=sea?[.041,1.93,1.52]:[3.533,1.39,.153]
 const blue=sea?0x2e5e71:0x996577
 function pier(x,h,z,r,s,t,facing){
   const y=h-s
   add(shaft,stucco,x,y,z,r,s,r,0,facing)
   add(blocks,stain,x,y,z,r*3,.12*s,r*3,0,facing)
   add(blocks,stucco,x,h,z,r*3.2,.046*s,r*3.2,0,facing)
   for(const [a,b,l] of [[.027,1.38,.019],[.089,1.13,.01],[.879,.926,.012],[.906,1.079,.028],[.954,1.365,.013],[.997,1.536,.012]]){
      add(band,gold,x,y+a*s,z,b*r,s*l,b*r)
   }
   add(light,flame,x,y+.884*s,z,.953*r,.953*r,.953*r,PI/2)
   if(sea){
     add(hoops,gold,x,h+r*.952,z,r*.958,r*1.217,r*.991,0,PI*.5)
     add(jewel,flame,x,h+r*1.117,z,.31*r,.743*r,.31*r,0,t*.48)
   }
 }
 function span(x,y,z,size,orient,broken,t){
   // Keystone, voussoirs, inner brass inlay and lantern.
   const R=size*.5,b=orient?1:0
   for(let i=0;i<15;i++){
      if(broken&&i>5&&i<11)continue
      const a=PI*(i+.5)/15,c=cos(a),s=sin(a),X=x+b*c*R,Z=z+(1-b)*c*R
      const key=i===7,f=key?1.21:1
      add(blocks,i%2?stucco:stain,X,y+s*R,Z,R*.171*f,R*.211,R*.178*f,0,b?0:-PI/2,a)
      if(i%3===1)add(bronze,gold,X,y+s*R,Z,R*.199*f,R*.066,R*.204,0,b?0:-PI/2,a)
   }
   if(!broken){
      add(hoops,gold,x,y+R*.877,z,R*.13,R*.13,R*.13,0,b?0:PI/2)
      add(jewel,flame,x,y+R*.862,z,.047*R,.109*R,.047*R,0,.85*t)
      add(blocks,stucco,x,y+1.166*R,z,2.27*R,.154*R,.283*R,0,b?0:-PI/2)
      add(bronze,gold,x,y+1.255*R,z,2.332*R,.04*R,.299*R,0,b?0:-PI/2)
      if(!sea)for(let l=-5;l<=5;l++)add(bronze,gold,x+b*R*l*.197,y+1.345*R,z+(1-b)*R*l*.197,.042*R,.16*R,.042*R)
   }
 }
 const sites=[]
 for(let j=0;j<2;j++){
   const count=sea?15:14,stride=sea?64:79
   for(let i=0;i<count;i++){
     const sign=j?1:-1
     sites.push({count,stride,i,sign,x:(sea?52:63)*sign,offset:i*stride+26*j,
        tall:sea?13+7*j:14+4*j,broken:(i+3*j)%5===2})
   }
 }
 const rand=rng(42857)
 const clouds=Array.from({length:31},(_,i)=>({x:(i%2?1:-1)*(119+198*rand()),z:rand()*1100,
      y:(sea?27:3)+(sea?43:106)*rand(),R:11+rand()*26,spin:rand()*tau}))
 return (t,r)=>{
    timer.value=t;begin(...group)
    for(const q of sites){
      const {i,sign,offset,stride,tall,broken,count}=q
      const x=sea?q.x:sign*(r.free?123:90)
      const spanLength=stride*count,d=(offset+spanLength-r.s%spanLength)%spanLength-108
      const scale=smooth(clamp((spanLength-111-d)/135))*smooth(clamp(hypot(x-r.x,d+3)/(sea?22:28)))
      if(d<=-75||scale<.006)continue
      const z=-r.s-d,H=tall*scale,y=H-(sea?38:33)*scale
      pier(x,H,z,(sea?3.14:3.69)*scale,H-y,t,0)
      if(d<641)span(x,H,z-stride*.5,stride*scale,0,broken,t)
      if((i+(sign>0?1:0))%4===2){
        const tx=x+sign*13
        add(shaft,stain,tx,y-4,z+3,3.88*scale,H-y+26,3.88*scale)
        add(dome,gold,tx,H+23,z+3,5.72*scale,6.62*scale,5.72*scale)
        add(bronze,gold,tx,H+31,z+3,.4,9,.41)
        add(jewel,flame,tx,H+36.6,z+3,.83,1.76,.83,0,.88*t)
      }
      // Broken bases, inlaid waystones, then a low retaining wall.
      if(sea&&i%2===1){
        add(shaft,stain,x-sign*16,-23,z+14,1.879,21,1.879,-.364,.41,.308*sign)
        add(blocks,stain,x-sign*11,-6.59,z+10,6.,1.893,6.,-.304,.41,.231*sign)
      }
    }
    for(const q of clouds){
      const d=(q.z+1100-r.s%1100)%1100-75
      const R=q.R*smooth(clamp((1025-d)/272))
      if(R<.01)continue
      const {y,spin}=q,x=sea?q.x:q.x+Math.sign(q.x)*(r.free?61:24),z=-r.s-d,h=y+(sea?0:.965*sin(t*.418+spin))
      const scale=sea?h+37:R
      add(wall,blue,x,h,z,R,scale,R,0,spin)
      if(sea){
        // The sunken towers rest on underwater shelves that reach the floor.
        add(wall,0x357b83,x,h*.374,z,1.32*R,scale,R*1.31,0,-spin*.52)
      }else{
        for(let k=0;k<5;k++){
          const a=spin+2.19*k,H=.381+.39*sin(k*2.226+spin)**2
          add(wall,k%2?0x8f5f72:0x745876,x+R*.546*cos(a),h-.22*R,z+R*.523*sin(a),
          R*.337,R*H,R*.29,.071*cos(a),a,-.175*sin(a))
        }
        if(h>22&&spin>1.52){
          const gain=.713*smooth(clamp((810-d)/507))*smooth(clamp((h-22)/31))
          const L=h+17
          for(let side of [-1,1]){
            const a=side*.714
            add(streams,[spin*.328,gain,0],x+R*Math.sin(a)*.94,h-L*.5,z+R*Math.cos(a)*.94,
                 R*(side===1?.147:.276),L,1,0,.43*side)
          }
        }
      }
      add(band,gold,x,h,z,R*.892,R*.097,R*.892)
      add(blocks,stucco,x,h-.11*R,z,1.17*R,.121*R,1.109*R,0,spin)
      if(!sea||spin>3.4){
        for(let i=0;i<6;i++){
          const a=tau*i/6+spin
          add(shaft,stucco,x+cos(a)*R*.61,h,z+sin(a)*R*.61,.064*R,.77*R,.064*R)
        }
        add(band,gold,x,h+.782*R,z,.79*R,.102*R,.79*R)
        add(dome,gold,x,h+.82*R,z,.711*R,.424*R,.711*R)
        add(bronze,gold,x,h+R*1.291,z,.024*R,.354*R,.024*R)
      }
    }
    end(...group)
 }
}
