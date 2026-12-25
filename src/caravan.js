import * as T from 'three'
import {felucca} from './felucca.js'
import {shadowAtlas,shadowGLSL,dunes,spindrift} from './erg.js'
import {art} from './material-bank.js'
import stoneURL from '../assets/sandstone.jpg'
import {rng,clamp,smooth} from './noise.js'
import {node,begin,end,add,batch,bright,light,solid,tau,ray,pulsePlane} from './stagekit.js'
import {sails,shadow} from './missions.js'
const {sin,cos,abs,floor,PI}=Math
const brass=0xcc852f,teal=0x026264,lapis=0x163e59,slate=0x442737,jade=[.08,2.08,1.62],amber=[3.34,1.32,.163],sun=[3.91,2.31,.72]
const shaderBase=`varying vec3 P,N,base,L;
  void main(){
    L=position;
    mat3 m=mat3(instanceMatrix);
    N=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
    vec4 a=instanceMatrix*vec4(position,1.);P=a.xyz;base=instanceColor;
    gl_Position=projectionMatrix*viewMatrix*a;
  }`
function stoneSurface(map,atlas){
 const texture=art(7,stoneURL,{repeat:true})
 return new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{...atlas,sand:{value:map},stone:{value:texture}},vertexShader:shaderBase,
   fragmentShader:`
    ${shadowGLSL}
    varying vec3 P,N,base,L;
    uniform sampler2D sand,stone;
    void main(){
       if(P.y<0.)discard;
       vec3 n=normalize(N);
       vec2 uv=vec2(abs(n.x)>.5?P.z:P.x,abs(n.y)>.55?P.z:P.y);
       vec4 a=texture2D(sand,uv*.061);
       vec4 b=texture2D(sand,uv*.403+a.aa*.178);
       vec2 st=uv*vec2(.3,.66);
       st.x+=floor(st.y)*.5;
       vec2 lines=abs(fract(st+a.rg*.08)-.5);
       float edge=smoothstep(.463,.5,max(lines.x,lines.y));
       float wind=.21*pow(.5+.48*cos(P.y*3.85+a.a*4.),3.);
       vec3 blocks=texture2D(stone,uv*.071+a.ga*.0018).rgb;
       float dirt=(.51+.83*a.r+.39*b.g-wind-.137*edge)*(.07+1.62*blocks.r);
       float gradient=dFdx(blocks.g)+dFdy(blocks.g);
       vec3 V=normalize(cameraPosition-P);
       vec3 sun=normalize(vec3(.74,.56,-.66));
       n=normalize(n+vec3(b.g-.5,a.a-.42,b.b-.5)*.23+.632*vec3(gradient,-.729*gradient,gradient*.42));
       float light=max(0.,dot(n,sun)),side=max(0.,dot(n,vec3(-.57,.65,.52)));
       float rim=pow(1.-abs(dot(n,V)),3.);
       vec3 rock=base*(.4*vec3(.56,.673,1.)+vec3(.21,.112,.022)*side+vec3(1.5,1.07,.56)*light)*dirt;
       rock+=vec3(.63,.418,.168)*rim*.59*(.63+.6*light);
       rock+=vec3(.147,.083,.012)*smoothstep(.65,.81,blocks.r);
       float edgeMask=smoothstep(.424,.487,min(max(abs(L.x),abs(L.z)),max(min(abs(L.x),abs(L.z)),abs(L.y))));
       rock*=.936+.063*edgeMask;
       rock*=mix(vec3(.432,.479,.69),vec3(1.),occlusion(P,.00058+.00052*(1.-light)));
       rock*=.61+.39*smoothstep(0.,12.,P.y);
       float f=length(cameraPosition-P);
       rock=mix(rock,vec3(1.147,.53,.19),1.-exp(-f*(.00083+.00104*exp(-.057*P.y))));
       gl_FragColor=vec4(rock,1.);
    }`})
}
function temples(root,map,atlas){
 // A repeating path, but a different skyline in every quarter of the race.
 const seed=rng(8485),worn=stoneSurface(map,atlas)
 const brick=batch(root,new T.BoxGeometry(),worn,1260)
 const drum=batch(root,new T.CylinderGeometry(.81,1,1,14),worn,162)
 const cap=batch(root,new T.ConeGeometry(1,1,4),solid(0xffffff,.486,.368),64)
 const gold=batch(root,new T.BoxGeometry(),solid(0xffffff,.746,.238),1730)
 const trim=batch(root,new T.BoxGeometry(),light(),985)
 const astrolabe=batch(root,new T.TorusGeometry(1,.057,7,46),solid(0xe8a845,.725,.253),69)
 const gilded=batch(root,new T.TorusGeometry(1,.021,6,45),light(),54)
 const all=[brick,drum,cap,gold,trim,astrolabe,gilded]
 for(const m of [brick,drum,cap,gold])m.layers.enable(3)
 const blocks=[]
 function tower(side,s,x,h,i){
    const parts=[]
    const axis=side*x
    const place=(target,color,u,y,z,w,b,d,turn=0,bend=0)=>parts.push([target,color,axis+u*side,y,-s+z,w,b,d,0,turn,side*bend])
    const wheat=[0xdc975e,0xc68962,0xa97756,0xeaae79][i%4],shade=0x623b34
    const q=i%4===0,w=q?21:11+(i%3)*2.3
    place(brick,wheat,0,h*.411,0,w,h*.822,w*1.03)
    place(brick,shade,0,h*.48,w*.521,w*.67,h*.698,1)
    place(brick,shade,-w*.521,h*.48,0,1,h*.698,w*.63)
    for(let k=0;k<3;k++){
       place(brick,k===1?shade:wheat,0,4+k*5,0,w*(1.8-.28*k),6.2,w*(1.86-.27*k))
       place(gold,brass,0,5+k*5,0,w*(1.84-.28*k),.68,w*(1.88-.27*k))
    }
    const m=.821*h
    for(let k of [-1,1]){
       place(drum,wheat,k*w*.39,m*.5,w*.53,w*.118,m,w*.119)
       place(drum,wheat,-w*.54,m*.5,k*w*.385,w*.117,m,w*.119)
       place(gold,brass,k*w*.317,m*.54,w*.6,.395,m*.756,.514)
    }
    for(let k=0;k<5;k++){
       const W=w*(1.08+.072*k)
       place(brick,k%2?wheat:shade,0,m+k*1.28,0,W,1.28,W)
       if(k%2===0)place(gold,k?brass:teal,0,m+k*1.28+.46,0,W+.59,.534,W+.59)
    }
    place(brick,wheat,0,h*.937+3.12,0,w*.75,h*.192,w*.81)
    place(cap,q?brass:teal,0,h+7.31,0,w*.869,9.46,w*.869,.785)
    place(gold,brass,0,h+9.65,0,.689,12.6,.689)
    place(trim,jade,0,h+16.17,0,.47,1.63,.47)
    if(q||i%3===1){
       const h2=h*.54,r=w*.369,z=w*.643
       place(astrolabe,undefined,0,h2,z,r,r,r)
       place(gilded,sun,0,h2,z+.17,r*.912,r*.912,r*.914)
       place(gold,brass,0,h2,z-.76,w*.33,w*.33,1,0,PI*.25)
       place(trim,jade,0,h2,z+.04,w*.164,w*.164,.46,0,PI*.25)
       place(astrolabe,undefined,0,h2,z+.116,r*.728,r*.728,r*.728)
       place(gold,brass,0,h2,z+.378,w*.066,w*.066,.56,0,PI*.25)
       for(let k=0;k<16;k++){
          const b=k*tau/16
          place(gold,brass,cos(b)*r*1.22,h2+sin(b)*r*1.22,z,.6,r*(k%4?.251:.644),.67,0,b-PI/2)
       }
    }else{
       for(let k=-1;k<=1;k++){
          place(trim,k?amber:jade,k*w*.187,.49*h,w*.578,.416,.286*h,.37)
          place(gold,brass,-w*.576,.47*h,w*.188*k,.43,h*.428,.57)
       }
    }
    if(q){
       const c=68,version=(i>>2)%4
       for(let k of [-1,1]){
         for(const a of [17.2,19.2,53.9,59.3]){
           place(gold,brass,k*w*.39,a,.53*w,5.86,.93,5.84)
           place(brick,shade,k*w*.39,a+1.01,.53*w,5.61,1.12,5.61)
         }
         if(k===1)place(gold,teal,0,28,w*.579,2.53,12,.538)
         place(trim,sun,k*1.137,28,w*.61,.094,12,.353)
         if(k===1)for(let j=0;j<8;j++){
           const l=(j-3.5)*1.87
           place(gold,brass,l,67.28,14.32,1.37,4.21,.92,0,k*.015)
           place(trim,amber,l,68.43,14.8,.23,1.65,.13)
         }
       }
       // A separate gilded key over each arch, with alternating sun emblems.
       if(side===1){
          const high=c+x-4.99,d=version===2?12.4:9.71
          place(gold,lapis,-x,high,4.5,d*1.44,d*1.44,4.1,0,PI*.25)
          place(astrolabe,undefined,-x,high,7.22,d,d,d)
          place(gilded,version===1?jade:sun,-x,high,7.67,.83*d,.83*d,.83*d)
          place(astrolabe,undefined,-x,high,7.39,.711*d,.711*d,.711*d)
          place(trim,version===1?amber:jade,-x,high,7.61,.59*d,.59*d,1.41,0,.785)
          for(let l=0;l<24;l++){
             const a=l*tau/24,rad=d*1.41
             place(gold,brass,-x+cos(a)*rad,high+sin(a)*rad,7.49,.71,d*(l%2?.47:.82),1.28,0,a+PI*.5)
          }
       }
       for(let j=0;j<7;j++){
          place(brick,j%2?wheat:shade,0,h*.25+7.22*j,-w*.655,w*(1.28-.059*j),9.46,w*.6)
          place(gold,brass,0,h*.25+7.22*j+4.21,-w*.655,w*(1.282-.059*j),.632,w*.656)
       }
       for(let k of [-1,1]){
          for(let j=0;j<8;j++){
             place(gold,brass,0,h*.31+3.61*j,k*w*.608,.75,3.26,.58,0,.472)
             place(trim,amber,-w*.437,h*.31+3.81*j,k*w*.615,.417,2.31,.58,0,.476)
          }
       }
       for(let j=0;j<17;j++){
          const a=(j+.5)*PI/34
          const span=x-3.4
          const broken=version===3&&((side===1&&j>8&&j<12)||(side===-1&&j===12))
          if(broken)continue
          const through=j%4===1
          if(through){
            const R=span+5.46
            place(gold,brass,-x+R*cos(a),c+R*sin(a),0,7.74,5.17,11,0,a)
            place(trim,amber,-x+R*cos(a),c+R*sin(a),5.64,3.1,2.38,.31,0,a+.785)
          }
          place(gold,through?teal:brass,-x+span*cos(a),c+span*sin(a),5.22,6.43,.46,.81,0,a)
          place(gold,brass,-x+(span+3.69)*cos(a),c+(span+3.69)*sin(a),0,.61,span*.112,11.08,0,a)
          place(brick,j%3?wheat:shade,-x+span*cos(a),c+span*sin(a),0,7.4,span*.106,10.23,0,a)
          place(gold,brass,-x+(span-3.65)*cos(a),c+(span-3.65)*sin(a),0,.85,span*.106,11,0,a)
          place(trim,jade,-x+(span-4.12)*cos(a),c+(span-4.12)*sin(a),5.85,.387,span*.071,.42,0,a)
       }
    }
    blocks.push([s,parts])
 }
 for(let i=0;i<56;i++){
    const s=36480+i*118,A=i%4===0
    for(let side of [-1,1]){
       if(!A&&seed()<.38)continue
       const outer=i>=17&&i<31
       const x=A?60:outer?106+25*seed():42+seed()*59
       tower(side,s+(A?0:seed()*29),x,A?76:31+seed()*54+(outer?31:0),i)
    }
 }
 return (t,r)=>{
   begin(...all)
   for(const [s,parts] of blocks){
      const d=s-r.s
      if(d>764||d< -81)continue
      const offset=-147*(1-smooth(clamp((764-d)/171)))
      for(const [m,c,x,y,z,w,h,b,a,e,l] of parts)add(m,c,x,y+offset,z,w,h,b,a,e,l)
   }
   end(...all)
 }
}

function sunlight(root){
 const fabric=new T.ShaderMaterial({
    uniforms:{clock:{value:0}},side:T.DoubleSide,vertexShader:`
       varying vec2 U; varying vec3 col; varying float d;
       uniform float clock;
       void main(){
          vec3 p=position;
          float side=sign(instanceMatrix[0].x);
          p.x+=.518*uv.y+.146*sin(uv.y*5.)+.18*uv.x*uv.y;
          p.z+=.254*sin(clock*2.8-uv.x*3.-uv.y*2.7+instanceMatrix[3].x)*sin(uv.x*3.14);
          p.z+=.181*sin(uv.y*8.-clock*3.5)*pow(uv.x,3.);
          p.x-=uv.x*pow(uv.y,2.)*.71;
          p.y+=.071*sin(uv.x*5.78+clock*2.5)*uv.x;
          U=uv;col=instanceColor;
          vec4 a=instanceMatrix*vec4(p,1.);d=length(cameraPosition-a.xyz);
          gl_Position=projectionMatrix*viewMatrix*a;
       }`,
    fragmentShader:`
       varying vec2 U;varying vec3 col; varying float d;
       void main(){
          float x=U.x,y=U.y;
          vec2 p=U-.5;
          float r=length(p*vec2(.796,1.));
          float a=atan(p.y,p.x);
          float mask=step(.435,max(abs(p.x),abs(p.y)))+step(.57,fract(a*3.8197))*exp(-66.*abs(r-.257));
          mask+=exp(-225.*abs(r-.215))+step(r,.134)+exp(-294.*abs(max(abs(p.x),abs(p.y))-.38));
          vec3 shade=mix(col*(.65+.35*sin(x*6.28+y*1.64)),vec3(3.84,2.17,.529),clamp(mask,0.,1.));
          shade*=.88+.12*cos(x*31.4+y*9.43);
          gl_FragColor=vec4(mix(shade,vec3(.955,.53,.249),smoothstep(61.,737.,d)),1.);
       }`
 })
 const flags=batch(root,new T.PlaneGeometry(1,1,15,20),fabric,42)
 const floats=batch(root,new T.OctahedronGeometry(),solid(0xffffff,.68,.237),124)
 const sticks=batch(root,new T.CylinderGeometry(1,1,1,7),solid(0xffffff,.61,.32),108)
 const line=batch(root,new T.CylinderGeometry(1,1,1,6),light(),186)
 const beads=batch(root,new T.OctahedronGeometry(),bright(),514)
 const sunWheel=batch(root,new T.TorusGeometry(1,.023,6,42),light(),36)
 const draft=pulsePlane(root,38,26,`
     void main(){
       vec2 a=abs(p)/vec2(12.,6.1);
       float h=abs(a.y-.928+.045*cos(9.*a.x-time*3.));
       float stripe=exp(-39.*h)*smoothstep(1.16,.62,a.x);
       float side=exp(-14.*abs(a.x-.963+.246*pow(a.y,3.)))*(1.-smoothstep(.64,.93,a.y));
       float wave=abs(fract(a.y*5.+time*.77)-.5);
       float lift=exp(-26.*wave)*max(0.,1.-length(a));
       gl_FragColor=vec4(vec3(3.19,1.61,.24),power*(.927*stripe+.23*side+.33*lift+.044*max(0.,1.-a.y)*(1.-smoothstep(.85,1.,a.x))));
     }`.replace("smoothstep(1.16,.62,a.x)","(1.-smoothstep(.62,1.16,a.x))"))
 for(const m of [flags,floats,sticks])m.layers.enable(3)
 const set=[flags,floats,sticks,line,beads,sunWheel]
 const boats=felucca(root)
 return (t,r,menu)=>{
   boats.open()
   begin(...set);fabric.uniforms.clock.value=t
   for(let i=0;i<17;i++){
      const s=36578+i*382+37*sin(i),d=s-r.s
      if(d< -129||d>756)continue
      const side=i%2?1:-1
      const x=side*(40+sin(t*.21+i*2)*33)-side*(d-160)*.174
      const size=(2.24+.96*sin(i))*clamp((d+129)/143)*clamp((756-d)/200)
      boats.draw(t,x,31+6.89*sin(i*11+t*.77),-s,size,side,false,flags)
   }
   const a=sails.find(a=>a.s>r.s-28&&a.s<r.s+666),race=!menu&&!r.free
   draft.mesh.visible=!!a&&race
   if(a&&race){
      const f=clamp((666-a.s+r.s)/155)*clamp((a.s-r.s+28)/27)
      const {x,y,s}=a
      draft.mesh.position.set(x,y,-s)
      draft.u.time.value=t;draft.u.power.value=f
      for(const d of [-1,1]){
         const px=x+d*12.62
         ray(sticks,brass,px,y-6.92*f,-s,px+d*1.16,y+8.42*f,-s,.284*f)
         ray(line,sun,px-d*.165,y-6.9*f,-s+.16,px+d*.91,y+8.81*f,-s+.16,.081*f)
         add(floats,brass,px,y-6.9*f,-s,2.06*f,2.158*f,2.09*f)
         add(floats,teal,px+d*1.169,y+8.692*f,-s,.795*f,1.832*f,.798*f,t,0,0)
         add(sunWheel,sun,px+d*.724,y+7.71*f,-s,2.43*f,2.43*f,2.43*f,0,.16*sin(t),0)
         add(flags,[1.41,.432,.011],px+d*3.34*f,y+1.242,-s,d*6.72*f,13.318*f,6.38*f,0,d*.25,d*.211)
         for(let j=0;j<6;j++){
            const k=(j/6+t*.79)%1,X=px-d*2.43,Y=y,Z=-s+63*k
            if(-Z<r.s-2)continue
            for(let u of [-1,1]){
               ray(line,amber,X,Y+u*2.8,Z-2,X-d*2.11,Y,Z-5,.111*f)
            }
         }
         for(let i=0;i<112;i++){
            const k=(i*.618+t*.65)%1,az=i*2.3099+2*k
            const rad=(1-k)*.061*f
            add(beads,i%2?sun:amber,px+d*(-2.19+1.6*sin(az)+4*k),y+6.885*cos(az),-s+72*k,rad,rad,rad*34)
         }
      }
   }
   if(race){
     const o=shadow(r),d=o-r.s
     if(d>-26&&d<462){
       const f=clamp((26+d)/20)*clamp((462-d)/96)
       const x=21.431*cos(o*.0048),y=12.742+6.3*sin(o*.00364)
       boats.draw(t,x,y,-o,.579*f,1,true,flags)
       for(let i=0;i<42;i++){
           add(beads,amber,x+sin(i*13.8)*2,y+sin(i*27.31)*1.21,-o+(i*1.124+t*49)%35,.066,.061,1.3)
       }
     }
   }
   boats.close();end(...set)
 }
}
export function caravan(scene,map){
 const root=node(scene,null,null,'流沙古国')
 const atlas=shadowAtlas(scene),land=dunes(root,map,atlas),city=temples(root,map,atlas),fleet=sunlight(root),dust=spindrift(root,map)
 return (t,r,m)=>{
    root.visible=r.world===7
    if(!root.visible)return
    land(t,r);city(t,r);fleet(t,r,m);dust(t,r)
 }
}
