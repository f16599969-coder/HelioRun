import * as T from 'three'
import {lunarHeight,pocks} from './moon-profile.js'
import {lunarEdge} from './relief.js'
import moon from '../assets/luna.jpg'
import relief from '../assets/luna-normal.jpg'
import stones from '../assets/luna-rough.jpg'
import reef from '../assets/reef.jpg'
import coral from '../assets/reef-normal.jpg'
import grit from '../assets/reef-rough.jpg'
import {art} from './material-bank.js'
import {add,ray,batch,node,begin,end,tau,solid,bright} from './stagekit.js'
import {rng,clamp,smooth,noise as reliefNoise} from './noise.js'
const {PI,sin,cos,abs,floor,hypot}=Math
// The terrain advances in whole grid intervals. Surface positions, texture
// coordinates and roughness stay anchored to the path even at full throttle.
export function ground(root,map,w){
 const sea=w===10
 const u={t:{value:0},noiseMap:{value:map},shadow:{value:new T.Vector4()},craft:{value:new T.Vector3()},
   albedo:{value:art(w,sea?reef:moon,{repeat:true,color:true,aniso:8})},
   normalTex:{value:art(w,sea?coral:relief,{repeat:true,aniso:8})},
   grit:{value:art(w,sea?grit:stones,{repeat:true,aniso:8})}}
 if(!sea){u.shade={value:null};u.shore={value:0}}
 const g=new T.PlaneGeometry(1408,1008,264,252).rotateX(-PI/2)
 const mesh=node(root,g,new T.ShaderMaterial({uniforms:u,defines:{SEA:+sea},
   vertexShader:`uniform sampler2D noiseMap;
     ${pocks}
     ${lunarHeight}
     varying vec3 P;
     void main(){
        P=(modelMatrix*vec4(position,1.)).xyz;
        vec4 a=texture2D(noiseMap,P.xz*.00111);
        vec4 b=texture2D(noiseMap,P.xz*.0065);
        float ridge=smoothstep(56.,281.,abs(P.x+21.*sin(P.z*.009+3.*a.g)));
        #if SEA
          float height=-26.+18.*a.r+5.*b.a+ridge*(77.*a.a-7.);
        #else
          float height=basin(P.xz,a,b);
        #endif
        #if SEA
          height=mix(height,min(-.11,height),1.-smoothstep(4.,34.,length(P.xz-cameraPosition.xz)));
        #endif
        P.y=height;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
     }`,
   fragmentShader:`uniform sampler2D noiseMap,albedo,normalTex,grit;
     varying vec3 P;uniform vec4 shadow;uniform vec3 craft;uniform float t;
     #if !SEA
       uniform sampler2D shade;
       uniform float shore;
     #endif
     ${pocks}
     void main(){
       vec3 eye=cameraPosition-P;
       float d=length(eye);
       eye/=d;
       vec2 p=P.xz*.034;
       vec3 geo=normalize(cross(dFdx(P),dFdy(P)));
       if(geo.y<0.)geo=-geo;
       float depth=smoothstep(3.,120.,d);
       vec4 base=texture2D(noiseMap,p*.076);
       vec2 st=p+base.gb*.071;
       vec2 u=vec2(p.y,-p.x)*.216+.348;
       vec3 tex=texture2D(albedo,st).rgb;
       vec3 broad=texture2D(albedo,u).rgb;
       vec3 n=texture2D(normalTex,st).rgb*2.-1.;
       vec3 m=texture2D(normalTex,u).rgb*2.-1.;
       float rough=texture2D(grit,p).r;
       vec2 cuts=n.xy*.73+vec2(-m.y,m.x)*.48;
       vec3 N=normalize(geo+vec3(cuts.x,0.,cuts.y));
       vec3 surface=mix(tex,broad,.314+depth*.243);
       vec3 col;
       #if SEA
        vec3 L=normalize(vec3(-.232,.773,-.341));
        float light=max(0.,dot(N,L));
        vec2 ca=p*.481+vec2(t*.038,t*.021);
        vec2 D=texture2D(noiseMap,ca*.326).gb;
        float f=texture2D(noiseMap,ca*.762+(.5-D)*.181).r;
        float h=texture2D(noiseMap,ca.yx*.539+.212*D-t*.036).a;
        float prism=exp(-27.*abs(f-.46-.21*h))+.743*exp(-24.*abs(h-.446+.19*f));
        col=(surface*vec3(.106,.481,.636)+vec3(.003,.044,.075))*(.56+light*1.385);
        col+=prism*vec3(.071,.643,.799)*(.175+.62*light)*smoothstep(.28,.69,base.r)*(1.-.64*depth);
        col+=vec3(.021,.275,.352)*(1.-rough)*smoothstep(.2,.81,light)*.35;
        col=mix(col,vec3(.003,.094,.181),1.-exp(-.0062*d));
       #else
        vec3 L=normalize(vec3(.879,.261,-.551));
        float light=max(0.,dot(N,L)),luma=dot(surface,vec3(.213,.661,.126));
        float glint=pow(max(0.,dot(normalize(eye+L),N)),18.+27.*(1.-rough));
        vec4 dust=texture2D(noiseMap,P.xz*.0065);
        vec3 crater=impact((P.xz+3.6*dust.rg+cuts*.68)*.01431);
        vec3 chip=impact((P.zx+cuts*.29+base.gr*1.85)*.0641+.43);
        float small=1.-smoothstep(42.,137.,d);
        float abyss=.54*crater.x+.47*chip.x*small;
        float rim=crater.y*(.63+.539*crater.z)+.696*chip.y*small*(.73+.53*chip.z);
        float cracks=texture2D(noiseMap,P.xz*.00451+.026*base.gb).a;
        float fissure=exp(-84.*abs(cracks-.269))*smoothstep(.451,.734,base.r);
        float vein=exp(-24.*abs(cracks-.269))*smoothstep(.441,.634,base.r);
        vec3 fill=mix(vec3(.158,.124,.419),vec3(.481,.169,.592),base.a);
        col=(.014+luma*1.06)*(.45+base.r)*(fill+vec3(.97,.476,.445)*light);
        col+=vec3(1.52,.71,.591)*glint*(.26+.63*rough);
        col*=1.-.819*abyss+.47*rim;
        col+=vec3(.267,.134,.254)*rim*(.13+dust.r)*(.362+.54*light);
        col+=vec3(.421,.081,1.084)*(.269*vein+.719*fissure)*(.88+.12*sin(t*2.4+base.g*9.));
        col+=vec3(.041,.017,.128)*pow(1.-max(0.,dot(N,eye)),3.);
        float across=P.x-sign(P.x)*smoothstep(17.,94.,abs(P.x))*shore;
        float occlusion=texture2D(shade,vec2(.5+across/768.,P.z/1280.)).r;
        col*=1.-occlusion*vec3(.682,.744,.497)*(1.-smoothstep(187.,349.,abs(P.x)));
        vec2 q=(P.xz-shadow.xy)/(vec2(23.,30.)*shadow.w);
        col*=1.-.623*shadow.z*exp(-dot(q,q));
        vec2 home=(P.xz-craft.xz)/vec2(4.1,7.);
        col*=1.-.637*exp(-dot(home,home)-.09*craft.y);
        col=mix(col,vec3(.321,.132,.261),1.-exp(-.00172*d));
       #endif
       gl_FragColor=vec4(col,1.);
     }`}))
 mesh.frustumCulled=false
 root.userData.terrain=u
 return (t,r,b)=>{
   mesh.position.z=-4*floor(r.s/4)-388
   u.t.value=t;u.shadow.value.set(b?.x||0,-(b?.s||0),b?1:0,b?.penumbra||1)
   u.craft.value.set(r.x,r.y,-r.s)
 }
}
// Each cluster shares one refractive, internally lit crystal material. A
// second layer of fractured basalt cuts the geometric base off at the floor.
function spire(){
 const pos=[],coord=[],normal=[]
 const ring=(j,y,k)=>[cos(j*tau/6)*k,y,sin(j*tau/6)*k]
 const levels=[[0,.68],[.13,1],[.681,.843],[.828,.616],[1,.021]]
 for(let i=0;i<6;i++)for(let j=0;j<4;j++){
   const A=ring(i,...levels[j]),B=ring(i+1,...levels[j]),C=ring(i,...levels[j+1]),D=ring(i+1,...levels[j+1])
   pos.push(...A,...C,...B,...B,...C,...D)
   coord.push(0,A[1],0,C[1],1,B[1],1,B[1],0,C[1],1,D[1])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(coord,2));g.computeVertexNormals()
 return g
}
// Project fixed contact shadows onto the lunar scan once. This preserves
// the surface relief and does not add transparent polygons across the lane.
function basaltShade(things,crags){
 const w=384,h=640,buffer=new Uint8Array(w*h)
 function imprint(x,z,dx,dz,width,alpha){
    x=x*.5+w/2;z*=.5;dx*=.5;dz*=.5;width*=.5
    const len=Math.max(.001,dx*dx+dz*dz),inv=1/(width*width)
    const x0=Math.max(0,floor(x+Math.min(dx,0)-width)),x1=Math.min(w,x+Math.max(dx,0)+width+.5)
    const z0=floor(z+Math.min(dz,0)-width),z1=z+Math.max(dz,0)+width+.5
    for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
        const a=i+.5-x,b=j+.5-z,t=clamp((a*dx+b*dz)/len)
        const u=a-t*dx,v=b-t*dz,f=1-(u*u+v*v)*inv
        if(f<=0)continue
        const k=((j+h)%h)*w+i
        buffer[k]=Math.max(buffer[k],alpha*smooth(f)*(1-.49*t))
    }
 }
 for(const q of things)for(const p of q.parts){
    const x=q.side*(lunarEdge(false)+q.gap)+p.x,z=231-q.z+p.z
    if(p.mesh===crags)imprint(x,z,-.91*p.l,.77*p.l,1.14*(p.d+p.w),242)
    else imprint(x,z,-p.l*1.36,p.l*.847,p.w*1.42,163)
 }
 const map=new T.DataTexture(buffer,w,h,T.RedFormat)
 map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}
export function moonField(root,noise,sky){
 const rand=rng(9231)
 const u={clock:{value:0},sky:{value:sky},grain:{value:noise}}
 const shards=batch(root,spire(),new T.ShaderMaterial({uniforms:u,vertexShader:`
    varying vec3 P,N,Tint;varying vec2 facet;
    void main(){
      P=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      N=normalize(mat3(modelMatrix)*transpose(inverse(mat3(instanceMatrix)))*normal);
      Tint=instanceColor;facet=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,fragmentShader:`
    varying vec3 P,N,Tint;varying vec2 facet;
    uniform sampler2D grain,sky;uniform float clock;
    void main(){
       vec3 V=normalize(cameraPosition-P);
       vec3 R=reflect(-V,normalize(N));
       float f=pow(clamp(1.-abs(dot(V,N)),0.,1.),2.66);
       vec2 p=(P.xz*.373+P.yy*vec2(.44,.72))*.0115;
       vec4 n=texture2D(grain,p);
       vec3 env=texture2D(sky,vec2(.46+.64*R.x,.13+.71*abs(R.y)+.052*n.a)).rgb;
       float layer=smoothstep(.47,.56,texture2D(grain,p*vec2(1.1,3.18)).r);
       float veins=pow(max(.0,.69*n.r+.68*n.a),6.);
       float k=pow(clamp(facet.y,0.,1.),2.7);
       float cut=exp(-74.*min(facet.x,1.-facet.x));
       float gleam=pow(max(0.,dot(R,normalize(vec3(1.,.34,-.253)))),53.);
       vec3 c=Tint*(.076+.48*f+.186*k+.427*veins+.087*layer);
       c+=vec3(.426,.282,.956)*f*k;
       c+=env*(.53+1.78*f)+vec3(1.23,.712,.419)*gleam*1.86;
       c+=cut*k*vec3(.514,.296,.994);
       vec3 T=refract(-V,normalize(N),.631);
       vec2 g=T.xz+T.yy*.217;
       vec2 crack=p*2.743+.44*g;
       float r=texture2D(grain,crack).a;
       float fs=exp(-77.*abs(r-.295))*smoothstep(.46,.743,n.r);
       float melt=.24+.755*pow(1.-abs(sin(facet.y*3.14159)),3.);
       float streaks=texture2D(grain,vec2(facet.x*.347,facet.y*.127)+.723*g).r;
       vec3 trapped=texture2D(sky,vec2(.384,.497)+T.xy*.345+(.29*n.gb-.135)).rgb;
       vec3 ink=mix(Tint*vec3(.11,.153,.42),vec3(.032,.021,.081),melt);
       vec3 inner=ink*(.15+.86*r+.72*layer)+.713*trapped;
       inner+=vec3(.183,.067,.643)*(smoothstep(.481,.977,streaks)*3.1+.239*fs);
       c=mix(c,inner,.647)+vec3(.189,1.073,2.78)*fs*1.721;
       float thin=.163+.84*k+.816*f;
       c+=thin*(vec3(.64,.299,1.327)*cut+vec3(.713,.63,2.37)*exp(-76.*abs(.769-facet.y-.13*n.r)));
       c*=.32+.68*smoothstep(.011,.39,facet.y);
       c=mix(c,vec3(.291,.103,.316),1.-exp(-length(cameraPosition-P)*.001423));
       gl_FragColor=vec4(c,1.);
    }`}),492)
 const crags=bedrock(root,false)
 const streak=batch(root,new T.CylinderGeometry(.08,1,1,4),bright(),72)
 // Lay out rigid clusters once, using the true oriented support of every
 // primitive. Offset the entire group by its innermost vertex. No proximity
 // scaling, sinking through a wing, or collisions with the camera on turns.
 const things=[],placement=new T.Object3D(),period=1280
 for(let i=0;i<80;i++){
    const side=i%2?1:-1,near=i<56
    const gap=near?.81+27*rand()**2:39+151*rand()
    const h=near?12+32*rand()**1.38:44+97*rand()
    const depth=(near?floor(i/2)+rand()*.87:floor((i-56)/2)+rand())*period/(near?28:12)
    const seed=rand()*tau,parts=[]
    let inside=0
    function piece(mesh,col,x,y,z,w,l,d,rx,ry,rz){
       placement.position.set(x,y,z);placement.scale.set(w,l,d)
       placement.rotation.set(rx,ry,rz,'YXZ');placement.updateMatrix()
       const m=placement.matrix.elements,p=mesh.geometry.attributes.position
       for(let k=0;k<p.count;k++){
          const edge=side*(m[0]*p.getX(k)+m[4]*p.getY(k)+m[8]*p.getZ(k)+x)
          if(edge<inside)inside=edge
       }
       parts.push({mesh,col,x,y,z,w,l,d,rx,ry,rz})
    }
    piece(crags,0x28203e,0,-h*.132-2.3,0,h*.534,h*.411,h*.649,.157,seed,.133)
    for(let j=0;j<6;j++){
       const a=rand(),b=rand(),c=rand(),l=rand(),m=rand()
       const length=(j===0?1:.29+.63*c)*h,R=(.089+.082*b)*length
       const X=(a-.5)*h*.77,Z=(l-.5)*h*.67
       piece(shards,j%4===0?[.251,.214,.892]:j%2?[.63,.116,.719]:[.178,.088,.412],
          X,-4.5,Z,R,length,R,(l-.48)*1.02,seed+b*.776,(a-.51)*1.217)
       if(j<4)piece(crags,j%2?0x413054:0x201a32,X+h*(a-.5)*.79,-3.6,Z+(l-.5)*h,h*.31,h*(.18+.22*b),h*.45,b,a,.4*m)
    }
    things.push({gap:gap-inside,side,z:depth,h,parts})
 }
 return (t,r)=>{
   u.clock.value=t
   begin(shards,crags,streak)
   const edge=lunarEdge(r.free)
   const field=root.userData.terrain
   if(field.shade){
      if(!field.shade.value)field.shade.value=basaltShade(things,crags)
      field.shore.value=edge-lunarEdge(false)
   }
   for(const q of things){
     const d=(q.z+period-r.s%period)%period-231
     if(d>1047||d< -78-1.03*q.h)continue
     const x=q.side*(edge+q.gap),z=-r.s-d
     const below=smooth(clamp((d-842)/204))*(q.h*1.47+12)
     for(const p of q.parts)
        add(p.mesh,p.col,x+p.x,p.y-below,z+p.z,p.w,p.l,p.d,p.rx,p.ry,p.rz)
   }
   for(let i=0;i<45;i++){
     const p=(i*.618+t*.131)%1
     const x=sin(71.66*i)*267+321*(.5-p),y=30+(i*11%13)*6.1-84*p,z=-r.s-168-(i*34%311)
     const tail=(i%5===0?26:8)*sin(PI*p)
     ray(streak,[.911,.321,.742],x,y,z,x+tail,y+.262*tail,z-2,.111*(tail/19))
   }
   end(shards,crags,streak)
 }
}

// Both low-gravity breccia and carbonate outcrops use the local scans.
// A fine displacement field interrupts the silhouettes. Surface projection
// blends across three axes so the layers continue over the ridges.
export function bedrock(root,sea){
 const g=new T.IcosahedronGeometry(1,sea?4:6)
 const p=g.attributes.position,n=g.attributes.normal
 const v=new T.Vector3()
 for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i)
   const a=reliefNoise(v.y*2.531+v.z*2.87,v.x*3.87+v.z*.72)
   const b=reliefNoise(v.x*7.86-v.z*3.46,v.y*6.17+v.z*1.11)
   const ridge=.041*sin(14.6*v.y+.87*v.x+3.16*v.z)+.041*sin(22.619*v.y+3.77*v.z)
   const k=.718+.361*a+.217*b+ridge
   p.setXYZ(i,v.x*k,v.y*(k*.72+.28),v.z*k)
   n.setXYZ(i,v.x,v.y,v.z)
 }
 return batch(root,g,new T.ShaderMaterial({uniforms:root.userData.terrain,defines:{SEA:+sea},
   vertexShader:`varying vec3 P,VN;void main(){
     P=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
     VN=normalize(transpose(inverse(mat3(modelMatrix*instanceMatrix)))*normal);
     gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,fragmentShader:`varying vec3 P,VN;uniform sampler2D albedo,noiseMap,normalTex,grit;uniform float t;
   void main(){
     vec3 face=normalize(cross(dFdx(P),dFdy(P)));
     vec3 N=normalize(mix(face,normalize(VN),.593));
     vec3 w=pow(abs(N),vec3(3.));w/=dot(w,vec3(1.));
     vec3 uv=P*.073;
     vec3 a=texture2D(albedo,uv.zy).rgb*w.x+texture2D(albedo,uv.xz).rgb*w.y+texture2D(albedo,uv.xy).rgb*w.z;
     vec4 n=texture2D(noiseMap,uv.xz*.351+uv.yy*.171);
     vec3 m=(texture2D(normalTex,uv.zy).rgb*w.x+texture2D(normalTex,uv.xz).rgb*w.y+texture2D(normalTex,uv.xy).rgb*w.z)*2.-1.;
     N=normalize(N+.798*vec3(m.x,m.y,m.y*.477+m.x*.23)+.431*(n.gbr-.5));
     vec3 V=normalize(cameraPosition-P);
     float rim=pow(clamp(1.-dot(V,N),0.,1.),4.);
     float k=dot(a,vec3(.279,.616,.105));
     float h=texture2D(noiseMap,P.xz*.284+P.yy*.354).a;
     float r=texture2D(grit,uv.xy+uv.zz).r;
     vec3 c;
     #if SEA
       float light=max(0.,dot(N,normalize(vec3(-.273,.843,-.314))));
       c=(vec3(.008,.029,.053)+a*vec3(.104,.428,.459))*(.507+light*1.26)*(.52+h);
       c+=vec3(.027,.256,.243)*rim*(.18+.76*(1.-r));
       float ca=texture2D(noiseMap,uv.xz*.38+uv.yy*.174+n.gb*.067+t*.026).a;
       c+=vec3(.013,.383,.391)*exp(-41.*abs(ca-.451))*(.2+.8*light);
       c=mix(c,vec3(.002,.107,.174),1.-exp(-length(cameraPosition-P)*.0087));
     #else
       vec3 L=normalize(vec3(.611,.31,-.51));
       float l=max(0.,dot(N,L)),spec=pow(max(0.,dot(N,normalize(L+V))),19.);
       float g=clamp(k*8.67,.052,1.21);
       c=mix(vec3(.043,.021,.077),vec3(.173,.109,.216),n.r);
       c+=vec3(.482,.256,.413)*l+vec3(.215,.091,.319)*rim;
       c*=g*(.531+.926*n.a)*(.647+.627*h)*(.564+.43*smoothstep(-1.,3.,P.y));
       c+=vec3(.985,.401,.38)*spec*(1.-r);
       float fault=exp(-69.*abs(n.a-.471+.021*h))*smoothstep(.482,.783,n.g);
       c+=vec3(.56,.193,1.32)*fault*(.51+.34*sin(P.x*.384+t*1.51));
       c=mix(c,vec3(.312,.114,.264),1.-exp(-length(cameraPosition-P)*.00185));
     #endif
     gl_FragColor=vec4(c,1.);
   }`}),sea?224:420)
}
