import {riftField} from './rift.js'
import * as T from 'three'
import {clamp,rng,smooth,mix} from './noise.js'
import {long} from './long.js'
import {dragonPortrait} from './exhibit.js'
import {art} from './material-bank.js'
import meteorURL from '../assets/meteor.jpg'
import fractureURL from '../assets/fracture.jpg'
import {pull} from './missions.js'
import {unravelAt,unravelTime} from './dragon.js'
import {corona} from './corona.js'
import {node,batch,add,begin,end,ray,light,bright,solid,pulsePlane,gateGlow,tau} from './stagekit.js'
const {sin,cos,PI,pow,abs,floor}=Math
const spark=[.148,2.71,1.39],fire=[3.41,1.13,.186],violet=[1.67,.177,4.263],core=[2.6,1.261,4.162],day=[3.74,2.326,.839]
function stardust(root,map,rockMap,rough){
 const mat=new T.ShaderMaterial({uniforms:{tex:{value:map},rockMap:{value:rockMap},rough:{value:rough}},
    vertexShader:`varying vec3 P,n,L;
     void main(){
       vec4 a=modelMatrix*instanceMatrix*vec4(position,1.);
       P=a.xyz;n=normalize(mat3(instanceMatrix)*normal);L=position;
       gl_Position=projectionMatrix*viewMatrix*a;
     }`,
    fragmentShader:`varying vec3 P,n,L;uniform sampler2D tex,rockMap,rough;
     void main(){
       vec3 V=normalize(cameraPosition-P),N=normalize(n);
       vec2 q=L.zy*.477+L.x*.38;
       vec3 surface=texture2D(rockMap,q).rgb;
       vec3 tiny=texture2D(rough,q).rgb-.5;
       N=normalize(N+vec3(tiny.xy,-tiny.x*.32)*.966);
       float spec=dot(N,normalize(vec3(.492,.718,-.536)));
       vec4 grains=texture2D(tex,L.zy*.35+L.x*.21);
       float rim=pow(1.-abs(dot(N,V)),3.1);
       vec3 rock=vec3(.009,.037,.032)*(.54+grains.r);
       rock+=vec3(.021,.136,.119)*max(0.,-spec)*grains.g;
       rock+=vec3(.631,.319,.099)*pow(max(0.,spec),4.7)*(.221+grains.a*.58);
       rock*=vec3(.039)+surface*surface*3.41;
       rock+=vec3(.14,.079,.038)*rim;
       gl_FragColor=vec4(mix(rock,vec3(.018,.039,.042),smoothstep(122.,696.,length(cameraPosition-P))),1.);
     }`
 })
 const geom=new T.IcosahedronGeometry(1,3),p=geom.attributes.position
 for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+sin(x*5.321+y*2.24)*.22+.08*sin(z*13)
    p.setXYZ(i,x*k,y*k,z*k)
 }
 // Keep the continuous icosphere normals under the detail normal.
 const stone=batch(root,geom,mat,344)
 const flash=batch(root,new T.OctahedronGeometry(),bright(),960)
 const seed=rng(81362)
 const list=Array.from({length:202},(_,i)=>{
   const w=.612+12.68*seed()**3.6
   return [(i%2?1:-1)*(49+seed()**2*223+w*2.7),-117+seed()*228,seed()*804,w,seed()*tau,seed()]
 })
 const dust=Array.from({length:960},()=>[seed()*159-80,seed()*146-66,seed()*261,seed()])
 return (t,r)=>{
    begin(stone,flash)
    for(const [x,y,z,w,a,b] of list){
       const d=(z-r.s%804+804)%804
       const size=w*clamp((804-d)/116)*clamp(d/58)
       const margin=(r.free?73:46)*(1-smooth(clamp((d-92)/162)))
       const shift=x<0?-margin:margin
       add(stone,undefined,x+shift+6.29*sin(t*.43+a),y+3.81*sin(t*.73+a),-d+86,size,size*.536,size*(1.26+b),a+.061*t,b+.082*t,a)
    }
    const G=pull(r)
    for(const [x,y,z,k] of dust){
       const d=(z-r.s%261+261)%261
       const sz=(.036+.088*k*k)*clamp((261-d)/43)
       add(flash,k>.65?spark:day,x+cos(t*.27+y)*5+G,.83*y+sin(x+t*.626),-d+6,sz*.672,sz,sz*(2.1+14*r.max),.056,.044*G,.2)
    }
    end(stone,flash)
 }
}


function celestial(parent){
 const root=node(parent)
 const field=batch(root,new T.TorusGeometry(1,.0081,6,94),light(),46)
 const flow=batch(root,new T.CylinderGeometry(1,1,1,6),bright(),256)
 const sparks=batch(root,new T.OctahedronGeometry(),bright(),926)
 const set=[field,flow,sparks]
 const pearl=node(root,new T.SphereGeometry(1,36,28),new T.ShaderMaterial({uniforms:{tick:{value:0},returned:{value:0}},
   vertexShader:`varying vec3 v;void main(){v=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 v;uniform float tick,returned;
      void main(){
        float r=length(v.xy),a=atan(v.y,v.x);
        float u=cos(a*6.-tick*4.+r*22.+sin(11.*a+tick*1.7)*.986);
        float h=cos(a*17.+tick*2.1+sin(8.*r+tick)*3.);
        vec3 c=mix(vec3(.038,.001,.13),vec3(1.24,.072,2.33),(.5+.5*u)*r);
        c+=vec3(1.372,.46,3.471)*pow(r,9.)*(1.+h);
        c+=vec3(3.74,1.251,3.681)*exp(-r*7.);
        c=mix(c,vec3(.236,1.179,.689)*(.32+c.r+c.g)+vec3(1.97,1.77,.87)*pow(r,4.),returned);
        gl_FragColor=vec4(c,1.);
      }`}))
 const fog=pulsePlane(root,3,3,`
    uniform vec3 tint;
    void main(){
       float r=length(p),a=atan(p.y,p.x);
       float swirl=cos(a*4.-time*8.+r*14.)+.2*cos(a*22.-time*2.);
       float streak=.5+.5*cos(a*32.+time*2.+sin(r*4.1)*4.);
       float haze=pow(max(0.,1.-r*.688),3.6);
       float line=exp(-38.*abs(p.y))*clamp(1.-abs(p.x)/1.5,.0,1.);
       gl_FragColor=vec4(tint,power*(haze*(.77+.83*streak+.41*swirl)+line*.51));
    }`,{tint:{value:new T.Color()}})
 const shield=pulsePlane(root,2.1,2.1,`
    void main(){
       float r=length(p),a=atan(p.y,p.x);
       vec2 q=vec2(p.x*9.5,p.y*11.);
       q.x+=.5*mod(floor(q.y),2.);
       vec2 cell=abs(fract(q)-.5);
       float grid=smoothstep(.435,.49,max(dot(cell,vec2(.519,.73)),cell.x));
       float ring=exp(-76.*abs(.887-r))*(1.-.934*smoothstep(.3,.77,p.y));
       float arc=pow(.5+.5*cos(a*6.-time*3.),3.);
       gl_FragColor=vec4(vec3(.081,1.74,1.87),power*(.087*grid*pow(r,2.2)*(1.-smoothstep(.802,.88,r))+.054*pow(r,3.)*step(r,.87)+ring*(.233+.773*arc)));
    }`)
 // The torn scales open a second solar limb in front of the pilot. The
 // umbra gives way to warm light as the ship actually crosses its plane.
 const escape=pulsePlane(root,2.8,2.8,`
    uniform float entry;
    void main(){
      float a=atan(p.y,p.x),r=length(p);
      float swirl=sin(6.*a+1.85*time+13.*r)+.66*sin(13.*a-2.7*time-28.*r)+.23*sin(33.*a+time*3.4);
      float inner=1.-smoothstep(.684,.707,r);
      float ring=exp(-77.*abs(r-.694+.004*swirl));
      float arc=exp(-16.*abs(r-.723+swirl*.025));
      float beam=pow(.5+.5*cos(31.*a+sin(5.*a)*3.+.82*time+r*1.44),5.);
      float tongue=pow(.5+.5*cos(14.*a+2.2*swirl+1.21*time),3.);
      float glow=exp(-7.2*abs(r-.72));
      float flare=pow(max(0.,cos(a-1.02-time*.372)),32.)*exp(-11.*abs(r-.72));
      float light=smoothstep(.683,.998,entry);
      vec3 amber=vec3(1.92,.582,.068);
      vec3 color=mix(vec3(.016,.026,.052)+.041*amber*beam,vec3(1.13,.64,.24),light);
      color+=amber*(.47*arc+.418*glow+.28*tongue*glow+.31*glow*beam);
      color+=vec3(3.21,2.28,1.1)*(ring+flare);
      color+=vec3(.671,.183,.036)*exp(-9.*abs(r-.727))*(1.+swirl*.34);
      float alpha=inner*.914+ring+flare+1.36*glow*(1.+beam*.47+tongue*.35);
      gl_FragColor=vec4(color,power*min(1.,alpha)*(1.-smoothstep(1.08,1.37,r)));
    }`,{entry:{value:0}},false)
 return (t,r,menu,x,y,z,retreat,impact)=>{
   const m=r.mission,e=m.echo?.kind===8?m.echo:null
   const a=r.dragon?.attack,p=a?.kind==='star'?a:null,d=p?514*clamp(p.ttl/p.duration):Infinity
   const attack=!!p&&!menu&&!r.free&&d<514&&d>0
   begin(...set)
   const guarding=m.plasma>.02||r.nova>0
   shield.mesh.visible=attack&&guarding
   if(shield.mesh.visible){
      shield.mesh.position.set(r.x,r.y,-5.899)
      shield.mesh.scale.setScalar(6.97)
      shield.u.power.value=m.shielded?.91:.3*m.plasma
      shield.u.time.value=t
      for(let j=0;j<16;j++){
        let a=j*tau/16+t*1.5
        add(sparks,spark,r.x+6.18*cos(a),r.y+6.18*sin(a),-5.81,.063,.35,.071,0,0,a-PI*.5)
      }
   }
   const reflected=e&&e.age<.535
   pearl.visible=fog.mesh.visible=!!(reflected||attack)
   const X0=impact.x,Y0=impact.y,Z0=impact.z
   if(pearl.visible){
      // Build the star in the moving palm first. It leaves the talons
      // along a short arch, then travels down the marked lane.
      const elapsed=p?p.duration-p.ttl:0
      const charge=smooth(clamp(elapsed/.46))
      const k=reflected?smooth(clamp(e.age/.508)):smooth(clamp((elapsed-.423)/1.192))
      const arc=sin(k*PI)
      const X=reflected?mix(e.x,X0,k):mix(x,p.x,k)+.463*arc*(x-p.x)
      const Y=reflected?mix(e.y,Y0,k)+arc*3.1:mix(y,p.y,k)+arc*7.416
      const Z=reflected?mix(-6.1,Z0,k):mix(z,-Math.max(5,d*.159),k)+arc*4.32
      const R=reflected?2.075+1.618*k:(2.31+1.286*charge+.557*k)*(.268+.732*clamp(d/111))
      pearl.position.set(X,Y,Z);pearl.scale.setScalar(R)
      pearl.material.uniforms.tick.value=t;pearl.material.uniforms.returned.value=+!!reflected
      if(reflected)fog.u.tint.value.setRGB(.091,1.51,1.085)
      else fog.u.tint.value.setRGB(1.28,.262,2.94)
      fog.mesh.position.set(X,Y,Z+R*.724);fog.mesh.scale.setScalar(R*2.7)
      fog.u.power.value=reflected?.756:.451*charge;fog.u.time.value=t
      for(let j=0;j<5;j++){
        const w=R*(1.06+.169*j)
        add(field,reflected?spark:j%2?core:violet,X,Y,Z,w,w,w,j*1.27+t,t*.95,j+t*1.11)
      }
      const target=reflected?[r.x,r.y,-5.4]:[mix(x,p.x,k*k),mix(y,p.y,k*k)+arc*7.416,mix(z,Z-36,k*k)]
      for(let j=0;j<173;j++){
         const f=(j*.0631+t*.796)%1,angle=f*11.731+t*4.55+j%3*tau/3,rad=R*(1.2+sin(j*1.7)*.326)*(1-f)
         const k=clamp(1-f)
         add(sparks,reflected?spark:j%4?violet:core,mix(X,target[0],f)+rad*cos(angle),mix(Y,target[1],f)+rad*sin(angle),mix(Z,target[2],f),
           .244*k,.263*k,.842*k,.4*rad,t*2.2,t*2.2)
      }
      if(reflected){
        for(let i=0;i<3;i++){
          let ax=X,ay=Y,az=Z
          for(let j=1;j<=26;j++){
             const h=j/26,f=h*(.71-.14*k),theta=t*8+f*14.307+i*tau/3
             const radius=(i===0?0:1.69)*sin(h*PI)*k
             const px=mix(X,r.x,f)+radius*cos(theta)
             const py=mix(Y,r.y,f)+radius*sin(theta)
             const pz=mix(Z,-6.1,f)
             ray(flow,i===2?day:spark,ax,ay,az,px,py,pz,(i?.104:.324)*(1-h*.897))
             ax=px;ay=py;az=pz
          }
        }
      }
   }
   if(e&&e.age>.478){
      const x=X0,y=Y0,z=Z0
      const a=clamp((e.age-.478)*1.537),f=1-a
      for(let j=0;j<2;j++){
          const R=(a*28+4)*(1-j*.163)
          add(field,j%2?fire:spark,x,y,z-j,R,R,R,j*.2,a*.4,j*.3)
      }
      for(let j=0;j<339;j++){
          const b=j*2.399,R=(4+a*57)*(.5+.48*cos(j*9.13)),w=f*.411
          add(sparks,j%3?spark:day,x+cos(b)*R,y+sin(b)*R,z+sin(j)*R*.39,w,w*4,w,0,0,b-1.57)
      }
   }
   escape.mesh.visible=retreat>0&&!menu
   if(escape.mesh.visible){
      const remain=293*(1-retreat)+2.1
      escape.mesh.position.set(r.x,r.y+3,-remain)
      escape.mesh.scale.setScalar(37+44*(1-retreat))
      escape.u.power.value=smooth(clamp(retreat*2.81))
      escape.u.entry.value=retreat
      escape.u.time.value=t
      for(let j=0;j<401;j++){
         const k=(j*.033124+t*.884)%1,a=j*2.399+t*.76
         const u=(4+sin(j*33)*2.3)+k*46
         add(sparks,j%4?day:fire,r.x+cos(a)*u,r.y+3+sin(a)*u,-116+k*119,.139,.151,3.11*retreat,0,0,a)
      }
   }
   end(...set)
 }
}
export function wyrm(scene,map,sky){
 const root=node(scene,null,null,'星渊回响')
 const [meteor,fracture]=[meteorURL,fractureURL].map(src=>art(8,src,{repeat:true,aniso:3}))
 const field=node(root),space=stardust(field,map,meteor,fracture),creature=node(root)
 const dragon=long(creature,map,sky),magic=celestial(root)
 const origin=new T.Vector3(),impact=new T.Vector3(),regalia=corona(root,dragon)
 return (t,r,menu)=>{
   root.visible=r.world===8&&!r.gallery
   if(!root.visible)return
   root.position.z=-r.s;field.visible=riftField(r)<.63;space(t,r)
   const d=menu?null:r.dragon,b=d?.body,a=d?.attack
   const dead=d?.dead||0,run=clamp((dead-unravelAt)/unravelTime)
   creature.visible=run<.999
   const portrait=smooth(clamp((1-innerWidth/innerHeight)*2.442))
   const card=menu?dragonPortrait(t,innerWidth/innerHeight):null
   const x=b?b.x:card?card.x:mix(18,9,portrait)*sin(t*.448-1.01)-4+.73*r.x
   const y=b?b.y:card?card.y:13.7+r.y*.84+3.62*sin(t*.717+.48)
   const depth=b?b.depth:card?card.depth:111+11*cos(t*.544)+portrait*12.6
   const hold=a?.kind==='star'?clamp(1-abs(a.ttl-a.duration+.58)/.75):d?.breath||0
   if(creature.visible){
      origin.copy(dragon.pose(t,r,x,y,depth,hold,d?.hit||0,menu,run,card))
      impact.set(x,y,-depth)
   }
   magic(t,r,menu,origin.x,origin.y,origin.z+1.42,smooth(clamp((dead-3.18)/2.94)),impact)
   regalia(t,r,d,run)
 }
}
