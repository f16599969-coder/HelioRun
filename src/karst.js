import * as T from 'three'
import {projectionGLSL} from './orbital-sky.js'
import {node,add,batch,end,ray,bright,solid,pulsePlane,tau} from './stagekit.js'
import {rng,noise,smooth,clamp} from './noise.js'
import {art} from './material-bank.js'
import mossURL from '../assets/moss.jpg'
import normalURL from '../assets/moss-normal.jpg'
const {cos,sin,PI,abs,pow,min,max}=Math

// Eroded limestone columns. Flutes run the height of the column while
// bedding planes cut across them. Use a single welded seam for round edges.
function pillar(seed,N=54,H=42){
 const g=new T.BufferGeometry(),points=[],tint=[],idx=[]
 const z=seed*.721
 for(let h=0;h<=H;h++){
   const t=h/H
   for(let j=0;j<N;j++){
      const a=tau*j/N,x=cos(a),y=sin(a)
      const slope=noise(5*x+z+.65*t,5*y+z-.31*t)
      const flute=noise(x*2.8+z,y*2.8+z+1.42*t)
      const f=sin(31*t+z+.58*flute+1.77*y)
      const terrace=clamp(.45+1.83*f)
      const chips=noise(z+12.1*x+5*t,12.1*y+2.4*t)
      const crevice=pow(abs(sin(11*a+z+sin(3*a+z)+1.24*t)),7)
      const fold=noise(z+14.4*x-1.01*t,z+13.7*y+1.64*t)
      const slot=pow(clamp(1-abs(fold-.475)*4.64),2)
      const ledge=smooth(clamp((terrace-.22)*2.57))
      const fracture=noise(x*5.74+z+t*7.8,8.7*y+z+t*9)
      const erosion=.372*(flute-.5)+.31*(slope-.5)+.178*(chips-.5)-.156*crevice+.087*ledge-.128*slot+.112*(fracture-.5)
      const width=(1.0+erosion)*(1.041-.373*t-.174*smooth(clamp((t-.814)*8.3))-.438*smooth(clamp((t-.933)*15.2))+.235*expFoot(t))
      const level=t+.036*t*(flute-.5)+.022*(chips-.5)+.022*sin(t*13+z)*x
      const dx=.156*sin(3.8*t+z)+.064*cos(t*12.3+z)
      points.push(x*width+dx,level,y*width+.11*cos(3*t+z))
      const k=h*N+j,n=h*N+(j+1)%N
      if(h)idx.push(k-N,k,n-N,n-N,k,n)
      const ao=clamp(.58+.39*(slope-.33)+.171*ledge-.29*crevice+.37*(flute-.5)-.231*slot,.12,1)
      tint.push(ao,t,.5*chips+.5*flute)
   }
 }
 const tip=points.length/3
 points.push(.156*sin(3.8+z)+.064*cos(12.3+z),1.013,.11*cos(3+z));tint.push(.89,1,.38)
 for(let j=0;j<N;j++)idx.push(H*N+j,tip,H*N+(j+1)%N)
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('tone',new T.Float32BufferAttribute(tint,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
function expFoot(t){return Math.exp(-t*11.4)}
const vertex=`
 attribute vec3 tone;
 varying vec3 p,n,v;
 void main(){
    mat4 world=modelMatrix*instanceMatrix;
    vec4 P=world*vec4(position,1.);
    mat3 m=mat3(world);
    n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
    p=P.xyz;v=tone;
    gl_Position=projectionMatrix*viewMatrix*P;
 }`
const air=`
 ${projectionGLSL}
 uniform sampler2D horizon;
 vec3 air(vec3 col,vec3 p){
    vec3 d=p-cameraPosition;float dist=length(d);
    float haze=1.-exp(-.00039*dist-.57*pow(.00169*dist,2.13));
    float floorMist=exp(-max(p.y,0.)*.062);
    float a=pow(max(0.,dot(normalize(d),normalize(vec3(.177,.294,-1.)))),14.);
    vec3 fog=mix(vec3(.017,.174,.222),vec3(.103,.425,.449),haze);
    fog+=vec3(.125,.195,.186)*a;
    float weight=1.-(1.-haze)*(1.-floorMist*.55*smoothstep(15.,290.,dist));
    vec3 result=mix(col,fog*(.926+.26*floorMist),weight);
    if(dist>438.){
       vec2 uv=vec2(atan(d.x,-d.z),asin(d.y/dist));
       vec2 q=projectedOrb(vec2(.5,.423)+uv*vec2(.516,1.49),d/dist,true);
       vec3 sky=textureLod(horizon,clamp(q,vec2(-1.,.001),vec2(2.,.999)),1.7).rgb;
       sky+=vec3(.086,.216,.234)*exp(-22.*abs(uv.y-.014))*.68;
       result=mix(result,sky,smoothstep(438.,814.,dist));
    }
    return result;
 }`
const stone=`
 uniform sampler2D rock,relief,field;
 varying vec3 p,n,v;
 ${air}
 void main(){
    vec3 N=normalize(n);
    vec3 face=normalize(cross(dFdx(p),dFdy(p)));
    N=normalize(mix(N,face,.27));
    vec3 P=p+vec3(0.,0.,65536.);
    vec3 W=pow(abs(N),vec3(4.));W/=max(.0001,dot(W,vec3(1.)));
    vec3 C=P*.060;
    vec3 qx=texture2D(rock,C.zy).rgb,qy=texture2D(rock,C.xz).rgb,qz=texture2D(rock,C.xy).rgb;
    vec3 Q=W.x*qx+W.y*qy+W.z*qz;
    vec2 nx=texture2D(relief,C.zy).rg*2.-1.;
    vec2 ny=texture2D(relief,C.xz).rg*2.-1.;
    vec2 nz=texture2D(relief,C.xy).rg*2.-1.;
    vec3 m=normalize(N+1.14*(W.x*vec3(0.,nx.y,nx.x)+W.y*vec3(ny.x,0.,ny.y)+W.z*vec3(nz,0.)));
    vec2 xy=vec2(P.z*.69+P.x*.77,P.y);
    vec4 broad=texture2D(field,xy*vec2(.009,.0049));
    vec4 small=texture2D(field,xy*vec2(.021,.05));
    // Bedding fractures, mineral seams, wet runnels and moss weather at
    // independent scales. Rock tint varies slowly between the ravines.
    vec4 crack=texture2D(field,xy*vec2(.043,.007)+.007*(small.gb-.5));
    float seam=abs(fract(P.y*.215+.98*broad.r+.049*small.r+.11*crack.r)-.5);
    float bedding=1.-smoothstep(.004,.037+min(.088,fwidth(seam)),seam);
    float ravine=1.-smoothstep(.009,.069,abs(crack.x-.372)+.091*small.x);
    float grain=clamp(dot(Q,vec3(1.82,2.57,.98)),.069,1.8);
    m=normalize(m+N*.142+vec3(crack.g-.5,(small.b-.5)*.54,crack.b-.5)*.78);
    float d=.34*broad.x+.26*v.b+.22*small.x+.34*m.y+.07*v.g;
    float moss=smoothstep(.484,.692,d+.86*(Q.g-Q.b)-.041*ravine);
    float strata=smoothstep(.61,.86,small.a+.41*v.r);
    vec3 basalt=mix(vec3(.009,.023,.043),vec3(.37,.394,.387),smoothstep(.184,.78,broad.x*.75+strata*.24));
    basalt*=mix(vec3(.942,.99,1.),vec3(.38,.47,.498),ravine);
    basalt*=1.-.381*bedding*(1.-max(0.,N.y));
    vec3 plant=mix(vec3(.009,.074,.063),vec3(.176,.401,.085),smoothstep(.527,.862,d));
    vec3 col=mix(basalt,plant,moss)*(.147+grain*1.533)*mix(vec3(.74,1.,1.07),vec3(1.),moss);
    vec3 L=normalize(vec3(.37,.76,-.52)),V=normalize(cameraPosition-p);
    float lit=max(dot(m,L),0.);
    float crest=smoothstep(.57,.82,v.r);
    float wet=1.-smoothstep(.32,.68,broad.x*.78+small.r*.28);
    vec3 ambient=vec3(.103,.268,.36)*(1.17+.63*m.y)+vec3(.057,.21,.13)*max(0.,-m.y);
    float fres=pow(1.-max(0.,dot(m,V)),4.);
    col*=ambient+vec3(1.12,1.34,1.13)*lit+vec3(.28,.332,.257)*max(dot(m,normalize(vec3(-.44,.36,.79))),0.);
    col*=clamp(v.r*1.52,.103,1.17)*(.406+1.14*broad.x);
    col+=vec3(.089,.212,.253)*ravine*wet*pow(max(0.,m.y),.7);
    col*=.559+.441*smoothstep(.05,3.65,P.y+small.a*1.3);
    col+=vec3(.014,.241,.187)*moss*pow(max(0.,1.-abs(P.y-.19)*1.6),2.);
    col+=vec3(.22,.65,.88)*(fres*.114+pow(max(0.,dot(m,normalize(V+L))),18.)*(.14+.35*wet))*crest;
    float glint=pow(max(0.,dot(N,normalize(vec3(.31,.47,-.81)))),3.)*.46+.45*fres;
    col+=vec3(.071,.246,.194)*glint*(.31+moss*.62+strata*.46);
    col+=vec3(.36,.49,.29)*glint*pow(max(0.,N.y),3.);
    col+=vec3(.026,.24,.197)*moss*pow(max(0.,1.-abs(m.y)),3.)*max(0.,small.a-.42);
    gl_FragColor=vec4(air(col,p),1.);
 }`
// Tiered crowns have a leaning trunk, drooping shelves and irregular edges.
// Each tree is an instance, including its bark and all of its branches.
function pine(seed){
 const g=new T.BufferGeometry(),pos=[],attr=[],ix=[],rand=rng(seed)
 function branch(ax,ay,az,bx,by,bz,r,h){
    for(let j=0;j<5;j++){
       const a=tau*j/5,k=pos.length/3
       pos.push(ax+r*cos(a),ay,az+r*sin(a),bx+h*cos(a),by,bz+h*sin(a))
       attr.push(.3,0,.1,.27,0,.18)
       const l=j===4?k-8:k+2
       ix.push(k,k+1,l,l,k+1,l+1)
    }
 }
 const lean=.153*(rand()-.5)
 branch(0,0,0,lean,.96,0,.031,.003)
 for(let i=0;i<10;i++){
    const t=i/10,y=.39+t*.61,rad=.127*(1.68-t)*(.77+.39*rand()),a=i*2.4
    const x=lean*y+rad*.75*cos(a),z=rad*.81*sin(a)
    branch(lean*(y-.19),y-.19,0,x,y,z,.013,.0052)
    const k=pos.length/3
    pos.push(x,y+.058+rad*.21,z,x,y-.034,z)
    attr.push(1,1,rand(),.13,1,rand())
    for(let j=0;j<11;j++){
       const f=tau*j/11,r=rad*(.64+.62*rand()),l=k+j+2,o=j===10?k+2:l+1
       pos.push(x+cos(f)*r,y+(rand()-.61)*.074,z+sin(f)*r)
       attr.push(.43+.37*rand(),1,rand())
       ix.push(k,o,l,k+1,l,o)
    }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('tone',new T.Float32BufferAttribute(attr,3))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}
const leaves=`varying vec3 p,n,v;
 ${air}
 void main(){
   vec3 N=normalize(n);
   vec3 L=normalize(vec3(.31,.73,-.46));
   vec3 c=mix(vec3(.024,.024,.026),mix(vec3(.006,.083,.057),vec3(.16,.377,.102),v.z*v.z),v.y);
   c*=v.x*(.39+max(dot(N,L),0.)*1.31);
   c+=vec3(.019,.079,.056)*v.x;
   gl_FragColor=vec4(air(c,p),1.);
 }`
function capGeo(){
 const g=new T.SphereGeometry(1,36,9,0,tau,.0,PI*.473)
 const P=g.attributes.position
 for(let i=0;i<P.count;i++){
    const x=P.getX(i),z=P.getZ(i),a=Math.atan2(z,x),q=sin(a*13.)*.069+sin(a*6.)*.13
    P.setY(i,P.getY(i)+q*(x*x+z*z))
    P.setX(i,x*(1+q*.22));P.setZ(i,z*(1+q*.22))
 }
 return g
}
const capVertex=`varying vec2 q;varying vec3 p;
 void main(){
    vec4 P=modelMatrix*instanceMatrix*vec4(position,1.);
    p=P.xyz;q=uv;gl_Position=projectionMatrix*viewMatrix*P;
 }`
const capFragment=`varying vec2 q;varying vec3 p;uniform sampler2D field;
 ${air}
 void main(){
    float x=q.x*6.283185,y=q.y;
    float noise=texture2D(field,vec2(q.x*13.,y*2.3)).r;
    float rib=x*17.+.39*sin(y*6.+x*9.)+.071*sin(x*24.+noise*5.);
    float vein=pow(abs(cos(rib)),26.);
    float filament=pow(max(0.,cos(rib*4.+sin(x*27.)+y*19.)),29.);
    float cells=pow(max(0.,sin(rib*7.)*cos(3.1*noise+x*31.)*.51+.49),16.);
    float line=exp(-32.*y)+.31*vein*(.33+y)+.091*pow(abs(sin(x*79.+6.*y)),7.);
    vec3 c=vec3(.009,.131,.081)*(.4+noise)+vec3(.24,1.124,.692)*(.04+line*1.32+2.*step(.72,noise));
    c+=vec3(.25,.76,.58)*filament*.469+vec3(1.73,2.42,1.54)*cells;
    c+=vec3(.887,.643,.181)*vein*smoothstep(.37,1.,y);
    gl_FragColor=vec4(air(c,p),1.);
 }`
// A continuous ribbon bends over its lip and breaks into striated sheets.
function falls(root,map,sky){
 const group=node(root)
 const u={t:{value:0},field:{value:map},horizon:{value:sky}}
 const f=node(group,new T.PlaneGeometry(1,1,16,21),new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:u,
   vertexShader:`varying vec2 q;varying vec3 p;
    void main(){
       q=uv;
       vec3 a=position;
       a.z=-.61*pow(q.y,11.)+.085*(1.-q.y)*sin(q.x*18.)+.28*(1.-q.y);
       a.x*=1.-.32*q.y;
       vec4 W=modelMatrix*vec4(a,1.);
       p=W.xyz;gl_Position=projectionMatrix*viewMatrix*W;
    }`,
   fragmentShader:`uniform float t;uniform sampler2D field;
    varying vec2 q;varying vec3 p;
    ${air}
    void main(){
       vec2 c=vec2(q.x*q.x+.31*q.x,1.-sqrt(1.023-q.y)+t*.44);
       float a=texture2D(field,c*vec2(.56,.42)).r;
       float b=texture2D(field,c*vec2(3.8,1.081)).r;
       float d=texture2D(field,c*vec2(11.1,.754)).a;
       float strands=smoothstep(.23,.72,a*.39+b*.53+d*.35);
       float edge=smoothstep(0.,.14,min(q.x,1.-q.x)+.055*sin(q.y*8.+3.*t)-.046);
       float mist=exp(-9.*q.y);
       vec3 C=mix(vec3(.057,.221,.341),vec3(.593,1.24,1.47),.82*strands+.29*mist);
       gl_FragColor=vec4(air(C,p),edge*min(1.,.18+.78*strands+.52*mist)*smoothstep(0.,.06,1.-q.y));
    }`
 }))
 const mist=pulsePlane(group,1,1,`uniform sampler2D cloud;
 void main(){
    float a=texture2D(cloud,vec2(abs(p.x)*.57-.071*time,p.y*.37-.093*time)).r;
    float rim=exp(-2.37*length(p*vec2(2.7,3.7)));
    gl_FragColor=vec4(.218,.74,.72,rim*(.41+1.5*a)*power);
 }`,{cloud:{value:map}})
 return {group,set(x,y,z,ang,width){
    group.rotation.y=ang
    group.position.set(x,0,z)
    f.scale.set(width,y+.82,width);f.position.y=y*.49
    mist.mesh.position.set(0,.61,width*.57);mist.mesh.scale.set(width*3,width*1.62,1)
 },tick(t,gain){u.t.value=t;mist.u.time.value=t;mist.u.power.value=gain}}
}
export function karst(root,field,sky){
 const rock=art(12,mossURL,{repeat:true,color:true,aniso:6})
 const relief=art(12,normalURL,{repeat:true,aniso:6})
 const uniforms={horizon:{value:sky},rock:{value:rock},relief:{value:relief},field:{value:field}}
 const rockMat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:stone,uniforms})
 const treeMat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:leaves,uniforms,side:T.DoubleSide})
 const fungus=new T.ShaderMaterial({vertexShader:capVertex,fragmentShader:capFragment,uniforms,side:T.DoubleSide})
 const wood=solid(0xffffff,.163,.702)
 const columns=[23,71,43,58,96].map(seed=>pillar(seed)),trees=[13,711,1323].map(pine)
 const hats=capGeo(),stalk=new T.CylinderGeometry(.651,1,1,7),scree=pillar(171,22,17)
 const rand=rng(17229),sign=()=>rand()-.5
 const stretch=1575,patches=[]
 for(let i=0;i<20;i++){
    const group=node(root),side=i%2?-1:1,X=side*(109+rand()*30),height=50+rand()*102
    const cols=batch(group,columns[i%5],rockMat,13),copse=batch(group,trees[i%3],treeMat,144)
    const roots=batch(group,stalk,wood,276),caps=batch(group,hats,fungus,7),shelves=batch(group,scree,rockMat,17)
    const rnd=rng(i*381+9071)
    const start=i*stretch/20+rand()*31
    function sapling(x,y,z,H){
       const w=H*(.74+rand()*.61)
       add(copse,undefined,x,y,z,w,H,w,.153*sign(),rand()*tau,.153*sign())
    }
    const cascade=i%3!==1?falls(group,field,sky):null
    for(let j=0;j<11;j++){
       const front=j===0,R=front?16+rand()*7:6+rand()*15
       const x=front?side*(108+rand()*9):X+side*(rand()*58-4)
       const raw=front?29+rand()*29:height*(.25+rand()*.85)
       // Low eastern saddles leave the sky open above the moonlit strait.
       const h=side>0?min(raw,12+(abs(x)-45)*(.63+.17*sin(i*7+j))):raw
       const z=front?0:sign()*113
       // Guarantee an unobstructed free-flight lane, including the outer wing.
       const r=min(R,(abs(x)-78)*(front?.57:.66))
       const yaw=front?0:sin(i*46.3+j*1.6)*3.03
       // Compute the inward support of this exact rotated rock. The ridged
       // base can be much wider than the radius of its canopy.
       const positions=cols.geometry.attributes.position
       const sampleX=k=>r*cos(yaw)*positions.getX(k)+1.24*R*sin(yaw)*positions.getZ(k)
       const sampleZ=k=>-r*sin(yaw)*positions.getX(k)+1.24*R*cos(yaw)*positions.getZ(k)
       let reach=1
       for(let k=0;k<positions.count;k++)reach=max(reach,-side*sampleX(k))
       const fit=min(1,(abs(x)-77)/reach)
       add(cols,undefined,x,-4.61,z,fit*r,h+4.3,fit*R*1.24,0,yaw,0)
       if(j<=3){
          // Select real overhang vertices for side woods and pendant roots.
          for(let l=0;l<4;l++){
             let pick,rank=-Infinity
             const row=11+Math.floor(rnd()*26)
             for(let k=row*54;k<(row+1)*54;k++){
                const merit=-side*sampleX(k)+sampleZ(k)*(rnd()*1.44-.72)+rnd()*r*.13
                if(merit>rank){rank=merit;pick=k}
             }
             const X=x+fit*sampleX(pick),Y=(h+4.3)*positions.getY(pick)-4.61,Z=z+fit*sampleZ(pick)
             const G=1.91+2.76*rnd()
             add(shelves,undefined,X+side*G*.87,Y-2.45*G,Z,G*1.13,G*2.67,G*1.293,.06,rnd()*.21,side*.068)
             const B=1.68+3.71*rnd()
             add(copse,undefined,X+side*G*.88,Y-.58*G,Z,B*1.621,B,B*1.395,.108,rnd()*tau,side*.186)
             if(l%2===0)for(let v=0;v<3;v++){
                let px=X+side*G*.49,py=Y-.32*G,pz=Z+(.51-rnd())*G
                const L=G*(.94+rnd()*2.8)
                for(let u=1;u<=4;u++){
                   const U=X-side*G*(.21+.19*sin(u*1.29)),V=Y-L*u*.25,W=pz+.2*cos(u*3.4+v)
                   ray(roots,u%2?0x19705b:0x317953,px,py,pz,U,V,W,.073+.034*(4-u))
                   px=U;py=V;pz=W
                }
             }
          }
       }
       if(front&&cascade){
          const w=8+rand()*9
          cascade.set(x-side*(r*1.45+.22*w),h+.89,z+.41*R,-side*1.421,w)
          add(cols,undefined,x-side*r*.705,-2.26,z+.41*R,r*.501,h+1.89,R*.53)
          for(let l=0;l<16;l++){
            const X=x-side*r*(.56+rand()*.25),Y=h+sign()*.86,Z=z+.41*R+sign()*w*.61
            sapling(X,Y-2.37,Z,3+rand()*6)
          }
       }
       for(let k=0;k<8;k++){
         const a=tau*rand(),len=rand()*.47,b=3+rand()*11
         sapling(x+cos(a)*r*len,h-3.1,z+sin(a)*R*len,b)
       }
       if((j===1||front&&!cascade)&&i%3!==0){
         const y=h*(.564+rand()*.225)
         const cx=x-side*r*.87,cy=y+9+rand()*4,cz=z+R*.75
         const size=min(8+rand()*9,(abs(cx)-75)*.931)
         const trunkX=x-side*r*.33,trunkY=y-12,trunkZ=z+R*.4
          for(let j=0;j<4;j++){
             let X=trunkX,Y=trunkY,Z=trunkZ
             for(let l=1;l<=5;l++){
                const f=l/5,A=j*1.57+f*3.98
                const u=trunkX+(cx-trunkX)*f+cos(A)*.684,v=trunkY+(cy+.14*size-trunkY)*f,w=trunkZ+(cz-trunkZ)*f+.6*sin(A)
                ray(roots,j===3?0x63954c:0x164734,X,Y,Z,u,v,w,.294+.448*abs(f-.62));X=u;Y=v;Z=w
             }
          }
         add(caps,undefined,cx,cy,cz,size,.24*size,size*.88,sign()*.11,rand()*2,side*.083)
         for(let k=0;k<9;k++){
           const a=k*tau/9,S=size*(.59+rand()*.28)
           ray(roots,0x215445,cx+side*.59,cy-3,cz,cx+cos(a)*S,cy+size*.155,cz+sin(a)*S*.88,.133)
         }
       }
       if(front||j%3===0){
          for(let l=0;l<19;l++){
             const a=rand()*1.31+.11
             const X=x-side*r*.84*cos(a),Z=z+R*.926*sin(a),Y=h*(.35+rand()*.141)
             ray(roots,0x155544,X,Y,Z,X+side*r*.48,Y+h*.33,Z-.31*R,.078+rand()*.093)
          }
       }
    }
    end(cols,copse,caps,roots,shelves)
    patches.push({group,start,cascade})
 }
 return (t,r)=>{
    for(const a of patches){
       const d=(a.start-(r.s-64800)%stretch+stretch+174)%stretch-174
       a.group.visible=d> -159&&d<984
       if(!a.group.visible)continue
       a.group.position.z=-r.s-d
       a.cascade?.tick(t+a.start*.51,clamp(1-d/495))
    }
 }
}
