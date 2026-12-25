import * as T from 'three'
import {starSilk} from './moth-dust.js'
import {forge,jet,gilt,ink,pearl,lightGold,petrol,umber} from './moonwork.js'
import {wingMesh,wingFabric,palettes} from './moth-wings.js'
import {node,solid,bright} from './stagekit.js'
import {clamp,rng,smooth} from './noise.js'
import {socketAt} from './moth-flight.js'
const {sin,cos,PI,exp,abs,pow,min,max}=Math,tau=2*PI
const led=[2.43,1.37,.388],spark=[4.13,2.34,.617],glacier=[.141,1.92,2.61]
const swell=(s,r=.13)=>t=>s*pow(max(.001,sin(t*PI)),.67)+r
function body(){
 const b=forge(),g=forge(),c=forge(),dust=forge()
 // Armoured abdomen with paired overlapping scales.
 b.oval([0,-.36,.31],[3.06,5.49,2.21],ink,0,34,22)
 b.oval([0,2.26,1.17],[2.94,3.17,1.79],petrol,0,26,14)
 for(let i=0;i<8;i++){
    const f=i/7,k=1.02-f*.66,y=-3.16-1.391*i,z=.731*cos(i*.561)
    b.oval([0,y,z],[2.03*k,1.75*k+.61,1.89*k],i%2?ink:petrol,0,21,12)
    for(const s of [-1,1]){
       b.spline([[0,y-1.63*k,z+1.89*k],[s*1.63*k,y-.23*k,z+1.17*k],[s*2.1*k,y+.671*k,z-.11],[s*1.38*k,y+.91*k,z-.94*k]],
          t=>.046+.22*(1-t)*k,gilt,15,7)
       b.oval([s*1.67*k,y+.118,z+.743*k],[.517*k,1.65*k,.792*k],i%2?petrol:ink,-.236*s,12,8)
    }
    g.oval([0,y-.54*k,z+1.96*k],[.176*k,.52*k,.172*k],i%3?glacier:led,0,11,7)
 }
 b.spline([[0,-11.12,0],[0,-13.54,.35],[0,-16.16,.82]],t=>.72*(1-t)+.013,gilt,18,8)
 for(const s of [-1,1]){
   // Six folded legs terminate in paired talons, visible from the rear too.
   for(let j=0;j<3;j++){
     const pts=[[1.64,.91-j*1.55,.43],[3.41,-1-j*1.21,2.21],[4.74+j*.85,-2.17-j*1.26,2.86],
       [5.96+j*1.87,-5.47-j*1.64,2.46],[8.36+j*1.69,-8.12-j*1.61,1.25],[9.53+j*1.03,-8.79-j*1.81,2.13]]
       .map(([x,y,z])=>[s*x,y,z])
     b.spline(pts,t=>.377*(1-t)+.046,jet,31,7)
     b.spline(pts.map(([x,y,z])=>[x+.18*s,y,z+.086]),t=>.177*(1-t)+.046,gilt,31,6)
     b.oval(pts[2],[.416,.562,.443],lightGold,s*.52,13,7)
     b.oval(pts[4],[.153,.337,.3],gilt,s*.717,11,6)
   }
   for(let j=0;j<6;j++){
     const z=1.17-j*.391
     b.spline([[s*1.49,1.66-j*.364,z],[s*(3.45+j*.206),3.44-j*.335,z+1.02],[s*(5.57+j*.674),5.67-j*1.04,z],[s*(6.98+j*.766),7.141-j*1.11,z-.83]],
        swell(.417,.042),j%3?petrol:gilt,24,7,.536)
   }
   // Curved sides of the mask. A fan of black enamel fins protects the eyes.
   b.oval([s*1.02,5.84,.61],[1.62,2.81,1.92],ink,-s*.35,26,17)
   b.oval([s*1.16,5.96,2.22],[.871,1.09,.619],gilt,-s*.61,19,13)
   b.oval([s*1.14,5.97,2.53],[.699,.951,.562],jet,-s*.722,19,13)
   g.oval([s*1.11,5.877,2.94],[.459,.69,.291],spark,-s*.837,24,11)
   b.oval([s*1.1,5.909,3.175],[.103,.407,.089],jet,s*.154,13,7)
   g.oval([s*.946,6.203,3.203],[.115,.113,.074],[5.81,5.03,3.09],0,9,6)
   for(let j=0;j<4;j++){
     b.spline([[s*.27,5.69+j*.56,2.864-j*.15],[s*1.78,6.99+j*.474,2.46-j*.25],[s*(3.1+.49*j),7.32+j*.524,.94-j*.51],[s*(3.794+.53*j),8.96+1.17*j,-.52-j*.39]],
        t=>.038+.42*(1-t*t),j%2?ink:lightGold,19,8,.584)
   }
   b.spline([[s*1.69,5.13,2.16],[s*1.32,4.33,2.67],[s*.431,3.99,2.95],[s*.144,3.172,2.391]],t=>.422*(1-t)+.021,gilt,16,7)
   const ant=[[1.14,7.43,1.17],[2.71,10.6,2.31],[5.84,13.27,2.49],[10.56,14.7,1.77],[13.482,18.04,1.092],[12.826,20.091,.661],[11.72,19.54,.911]]
   const H=ant.map(([x,y,z])=>[s*x,y,z])
   b.spline(H,t=>.253-.159*t,gilt,51,7)
   g.spline(H.map(([x,y,z])=>[x,y,z+.142]),t=>.086-.038*t,led,44,5)
   g.oval(H[6],[.289,.403,.313],spark,0,13,8)
   for(let j=0;j<11;j++){
      const u=j*.099
      const q=new T.CatmullRomCurve3(H.map(v=>new T.Vector3(...v))).getPoint(.149+u*.443)
      b.spline([q.toArray(),[q.x+s*.157,q.y+.58,q.z-.071],[q.x+s*.59,q.y+1.1+1.649*sin(u*PI),q.z-.16]],t=>.13*(1-t)+.016,gilt,10,4,.47)
   }
   // A separately lit crescent crown, absent from both mirror images.
   const petal=(offset=0)=>[[.039,7.11,2.16],[2.17,8.71,2.03],[4.02,10.62,1.28],[4.27,13.38,.729],[3.33,15.73,.182]].map(([x,y,z])=>[s*(x+offset),y,z])
   c.spline(petal(),swell(.519,.016),gilt,32,8,.633)
   dust.spline(petal(.224),t=>.219*sin(t*PI)+.027,led,37,6,.61)
   for(let j=0;j<4;j++){
      const t=j/4
      c.spline([[s*.38,7.64,1.78],[s*(1.13+t),9.33+t,1.861],[s*(.532+t*2.214),13.24-t*1.9,1.269]],swell(.321,.021),j%2?lightGold:gilt,17,7)
   }
 }
 c.ring(0,10.41,2.572,1.14,2.11,.166,gilt)
 dust.oval([0,10.26,2.62],[.742,1.61,.389],spark,0,21,12)
 b.spline([[0,8.42,1.72],[0,6.53,2.69],[0,5.32,3.26],[0,4.01,2.92]],swell(.354,.06),gilt,21,8)
 g.oval([0,7.733,2.26],[.239,.544,.271],glacier,0,13,7)
 // Concentric, individually notched pectoral, centred on the hit socket.
 b.oval([0,0,1.667],[3.216,3.342,1.67],jet,0,37,21)
 for(const [r,h,k,tint] of [[3.03,1.917,.187,gilt],[2.786,2.138,.093,lightGold],[2.491,2.54,.179,petrol],[2.072,2.76,.136,lightGold]]){
    b.ring(0,0,h,r,r,k,tint,0,tau,62)
 }
 for(let i=0;i<21;i++){
   const a=tau*i/21,s=i%3===0
   b.sweep(t=>[(2.131+t*(s?1.92:1.112))*cos(a+t*.174),(2.131+t*(s?1.92:1.112))*sin(a+t*.174),2.847-.69*t],swell(.201,.017),s?lightGold:gilt,12,6)
   g.oval([2.57*cos(a),2.57*sin(a),2.931],[.119,.119,.104],s?spark:glacier,0,8,6)
 }
 return [b,g,c,dust].map(x=>x.geometry())
}

function pupil(uniforms,j){
 return new T.ShaderMaterial({uniforms:{...uniforms,region:{value:j},lost:{value:0}},
    vertexShader:`varying vec3 P,N,V;void main(){
       vec4 mv=modelViewMatrix*vec4(position,1.);
       V=-mv.xyz;N=normalMatrix*normal;P=position;
       gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`uniform float T,charging,phase,flare,region,lost;
      uniform vec3 silk,lapis,aurum,base;
      varying vec3 P,V,N;
      void main(){
         vec2 p=P.xy;
         float heart=1.-step(-.5,region);
         float blink=pow(max(.0,sin(1.46*T+region*1.59)),196.);
         float turn=T*(.097+.081*heart);
         p-=vec2(.103*sin(T*.87),.083*cos(T*1.24))*(1.-heart);
         float a=atan(p.y,p.x+.00001)-turn,d=length(p);
         float h=pow(.5+.5*cos(a*37.+2.*sin(a*11.+3.04*d)),4.);
         float ridge=.62+.32*h+.121*cos(58.*a+5.*d)+.061*sin(79.*a-1.34*T);
         float pupil=mix(length(p*vec2(2.81,1.1)),d,heart);
         float lid=mix(1.-smoothstep(.083,.34,abs(p.y)),1.,1.-blink*(1.-heart));
         float aperture=mix(.47,.381,heart)+.087*charging;
         float iris=smoothstep(aperture-.07,aperture,pupil);
         vec3 col=mix(lapis,aurum,pow(clamp(1.24-d,0.,1.),1.8))*ridge;
         col+=aurum*1.8*exp(-abs(d-.736)*31.);
         col+=mix(aurum,silk,heart)*(.77+charging)*exp(-abs(pupil-aperture)*8.);
         col=col*iris*lid+vec3(.016,.004,.023);
         col+=silk*.718*pow(1.-max(0.,dot(normalize(N),normalize(V))),3.);
         col+=vec3(1.9,1.72,1.16)*exp(-118.*dot(p+vec2(.27,-.39),p+vec2(.27,-.39)));
         col+=aurum*flare*.872;
         if(heart>.5){
            float throat=1.-smoothstep(.17,.31,d);
            col+=aurum*throat*(1.8+charging*2.65);
            col+=aurum*.51*exp(-abs(p.y-.107*p.x)*69.);
         }
         col=mix(col,vec3(.025,.006,.031)+vec3(1.,.25,.019)*exp(-abs(sin(3.*a+.47*sin(8.*d)))*44.)*.524,lost);
         gl_FragColor=vec4(col,1.);
      }`})
}
// Forked satin tails. The root rides the hindwing joint, and the wave reaches
// the end almost a second later. The tail remains in 3D at grazing angles.
function swallow(seam,s){
 const N=55,g=new T.BufferGeometry(),p=[],uv=[],idx=[]
 for(let i=0;i<=N;i++)for(let j=0;j<=4;j++){
    const k=i*5+j;p.push(0,0,0);uv.push(i/N,j/4)
    if(i<N&&j<4)idx.push(k,k+1,k+5,k+1,k+6,k+5)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
 const a=new T.Float32BufferAttribute(p,3);g.setAttribute('position',a);a.setUsage(T.DynamicDrawUsage)
 const mesh=node(seam,g,new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{T:{value:0},hue:{value:new T.Color()}},
    vertexShader:`varying vec2 V;void main(){V=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 V;uniform float T;uniform vec3 hue;void main(){
       float d=abs(V.y-.5)*2.;
       vec3 color=mix(vec3(.032,.014,.084),hue,.07+.3*pow(1.-d,4.)+.137*sin(8.*V.x-T));
       color+=vec3(1.59,.927,.228)*(exp(-abs(d-.89)*26.)+.74*exp(-d*27.));
       float eye=length(vec2((V.x-.795)*16.,(V.y-.5)*2.));
       color+=hue*(.12+.16*sin(V.x*8.4+T)+.28*exp(-abs(d-.74)*16.));
       color+=vec3(1.97,.977,.229)*exp(-abs(eye-.49)*19.);
       color+=hue*.818*exp(-abs(eye-.753)*12.);
       color=mix(color,vec3(.016,.013,.043),1.-smoothstep(.24,.331,eye));
       color+=vec3(1.7,.69,.16)*exp(-28.*eye);
       gl_FragColor=vec4(color,1.);
    }`
 }))
 mesh.frustumCulled=false
 return (t,b,hue)=>{
    mesh.material.uniforms.T.value=t;mesh.material.uniforms.hue.value.copy(hue)
    for(let i=0;i<=N;i++){
       const u=i/N,r=b.beat-3.42*u+.17*s
       const w=(1.219*(1-u)+1.41*exp(-((u-.79)**2)*124))*1.37
       const x=9.68+5.43*sin(u*3.441)+u*(4.19*cos(r*.56)+1.56*sin(7.9*u+t))
       const y=-16.849-17.3*u+3.8*u*sin(r)
       const z=.116-8.91*u+4.36*u*cos(r+1.32)
       for(let j=0;j<5;j++){
          const v=j*.5-1
          a.setXYZ(i*5+j,x+w*v*cos(r*.59),y+w*.24*v,z+w*v*sin(r*.59)+.361*(1-v*v))
       }
    }
    a.needsUpdate=true
 }
}
export function mothMaker(lace,patina){
 const shapes=[0,1,2].map(wingMesh),abdomen=body(),sphere=new T.SphereGeometry(1,36,19)
 const metal=solid(0xffffff,.636,.344);metal.vertexColors=true;metal.roughnessMap=patina
 const enamel=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
 function make(scene,copy=false){
   const root=node(scene,null,null,copy?'Echo of a crown':'蚀星蝶皇')
   const u={T:{value:0},phase:{value:0},flare:{value:0},charging:{value:0},
      base:{value:new T.Color()},lapis:{value:new T.Color()},silk:{value:new T.Color()},aurum:{value:new T.Color()}}
   const shadow=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...u,alpha:{value:1}},transparent:true,depthWrite:false,forceSinglePass:true,
      vertexShader:`varying vec3 normal0,V,P;
         void main(){vec4 mv=modelViewMatrix*vec4(position,1.);V=-mv.xyz;P=position;normal0=normalMatrix*normal;gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform vec3 silk,lapis;uniform float alpha,T;varying vec3 V,P,normal0;
        void main(){
           float w=pow(max(.0,1.-abs(dot(normalize(normal0),normalize(V)))),2.);
           float q=.3+.18*cos(P.x*1.76+P.y*2.83+T*4.7);
           gl_FragColor=vec4(lapis*.58+silk*(.35+w)+vec3(.155,.044,.193)*q,alpha*(.409+.41*w));
        }`})
   const mat=copy?shadow:metal
   const corona=node(root),trunk=node(root)
   abdomen.forEach((g,i)=>node(i>=2?corona:trunk,g,copy?shadow:i%2?enamel:metal))
   corona.visible=!copy
   const ruby=node(trunk,sphere,copy?shadow:pupil(u,-1))
   ruby.position.set(0,0,3.03);ruby.scale.set(2.04,2.04,1.32)
   const wing=[]
   for(let j=0;j<3;j++){
      const F=wingFabric(lace,j,u,copy)
      for(const s of [-1,1]){
         const hinge=node(root),limb=node(hinge),g=shapes[j]
         limb.scale.x=s
         node(limb,g.skin,F)
         node(limb,g.bone,mat)
         node(limb,g.pollen,copy?shadow:enamel)
         const joint=node(limb,sphere,copy?shadow:pupil(u,j)),e=g.eye
         joint.position.set(e.x,e.y,e.z)
         joint.scale.set(.684*e.R,.531*e.R,.782);joint.rotation.z=e.ang
         const tail=j===1&&!copy?swallow(limb,s):null
         wing.push({hinge,joint,tail,F})
      }
   }
   const dust=!copy&&starSilk(root,wing,shapes,u)
   const shades=palettes.map(row=>row.map(x=>new T.Color(x)))
   return (t,b,d,p,fade=1)=>{
      root.visible=!!b&&fade>.001&&b.scale>.002
      if(!root.visible)return
      root.position.set(b.x,b.y,-b.s)
      root.rotation.set(b.pitch,b.yaw,b.roll,'YXZ')
      root.scale.setScalar(b.scale*fade)
      const mix=p&&d&&!d.dead?smooth(clamp(d.phaseTime/1.28)):1
      for(const [i,key] of ['base','lapis','silk','aurum'].entries()){
         u[key].value.copy(shades[max(0,p-1)][i]).lerp(shades[p][i],mix)
      }
      u.phase.value=p;u.T.value=t;u.flare.value=d?.flash||0;u.charging.value=b.wind
      if(dust)dust(d,p)
      if(copy){
         for(const part of wing)part.F.uniforms.imageAlpha.value=b.opacity
         shadow.uniforms.alpha.value=b.opacity
         u.silk.value.multiplyScalar(.58*b.opacity+.21);u.lapis.value.multiplyScalar(.78)
      }
      const lift=1+(p===2?.85:0)+.052*sin(t*2.617)
      corona.scale.set(lift,lift,lift)
      ruby.scale.x=ruby.scale.y=1.91+b.wind*.191+.046*cos(t*3.6)
      for(let i=0;i<wing.length;i++){
        const w=b.wings[i],part=wing[i]
        part.hinge.visible=w.k>.011
        if(!part.hinge.visible)continue
        part.hinge.position.set(w.x,w.y,w.z)
        part.hinge.rotation.set(w.pitch,w.yaw,w.roll,'YXZ')
        part.hinge.scale.setScalar(w.k)
        if(!copy)part.joint.material.uniforms.lost.value=Number(!!(p===1&&i<2&&d&&(i===0?d.wingL:d.wingR)===0))
        if(part.tail)part.tail(t,b,u.silk.value)
      }
   }
 }
 return make
}
