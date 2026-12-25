import * as T from 'three'
import {rng} from './noise.js'

const tau=Math.PI*2
// X-12. The stator, contact rails, contra-rotating turbine and iris share a
// buffer. drive.x is the rotor speed, drive.y the aperture response.
function turbine(uniforms){
 const pos=[],tints=[],motors=[]
 const Ti=[.056,.064,.108],black=[.007,.011,.03],nickel=[.31,.34,.44],
       gold=[.94,.52,.17],brass=[.33,.117,.04],violet=[.13,.051,.36],
       mint=[.014,2.3,2.77],blue=[.078,.39,3.01],rose=[2.82,.035,.61],sun=[2.6,1.25,.33]
 function point(a,[r,z,b=0]){return [Math.cos(a+b)*r,Math.sin(a+b)*r,z]}
 function arc(start,end,n,rows,spin=0,iris=0){
   let a=rows.map(row=>point(start,row))
   for(let i=1;i<=n;i++){
     const b=rows.map(row=>point(start+(end-start)*i/n,row))
     for(let j=0;j<rows.length-1;j++){
       const col=rows[j][3]
       if(!col)continue
       for(const v of [a[j],b[j],a[j+1],a[j+1],b[j],b[j+1]]){
         pos.push(...v);tints.push(...col);motors.push(spin,iris)
       }
     }
     a=b
   }
 }
 function annulus(rows,spin=0){arc(0,tau,72,rows.map(([r,z,c])=>[r,z,0,c]),spin)}
 // Housing and ceramic thermal barrier.
 annulus([[.395,.92,Ti],[.473,.981,nickel],[.482,1.025,black],[.482,1.056,gold],[.49,1.07,Ti],
 [.488,1.21,black],[.47,1.247,blue],[.47,1.31,Ti],[.464,1.442,violet],[.445,1.594,brass],
 [.442,1.696,nickel],[.421,1.712,black],[.385,1.71,brass],[.361,1.526,Ti],[.32,1.47,black],
 [.12,1.44,blue],[.01,1.458,blue],[0,1.46]])
 for(let i=0;i<18;i++){
   const a=tau*i/18,face=i%3?Ti:violet
   // The cowling rolls in over the aft edge, revealing alternating copper heat sinks.
   arc(a+.018,a+.319,3,[[.465,1.078,0,nickel],[.511,1.129,0,face],[.525,1.202,.007,gold],
     [.524,1.229,.01,black],[.5,1.266,.016,face],[.507,1.471,.085,Ti],[.498,1.641,.12,gold],
     [.475,1.69,.13,face],[.455,1.727,.142,brass],[.433,1.74,.149,black],[.411,1.693,.148]])
   arc(a+.128,a+.219,2,[[.503,1.254,.014,black],[.516,1.277,.017,Ti],[.517,1.504,.098,brass],[.5,1.63,.127]])
   arc(a+.142,a+.201,1,[[.516,1.276,.023,i%3?nickel:mint],[.521,1.476,.092,brass],[.51,1.60,.116]])
   // Peripheral cooling slits have bevelled lips and separate floor material.
   for(let k=0;k<4;k++){
     const z=1.291+.048*k,u=a+.025+k*.015
     arc(u+.043,u+.109,1,[[.509,z,0,black],[.515,z+.005,.002,black],[.515,z+.03,.01,k===3?gold:Ti],[.509,z+.034,.011]])
     arc(u+.246,u+.307,1,[[.511,z+.015,0,i%3?brass:nickel],[.513,z+.024,.004]])
   }
   arc(a+.12,a+.23,1,[[.51,1.127,0,black],[.53,1.142,0,Ti],[.53,1.166,0,nickel],[.523,1.174,0]])
   arc(a+.054,a+.286,3,[[.42,1.65,.128,Ti],[.447,1.735,.131,gold],[.443,1.759,.134,brass],
     [.424,1.783,.137,i%3?Ti:gold],[.381,1.803,.15,nickel],[.371,1.782,.148,black],[.372,1.696,.135]])
   for(let p=0;p<3;p++){
     const start=a+.087+.057*p
     arc(start,start+.044,1,[[.416,1.794,.145,i%3?mint:sun],[.397,1.803,.148]])
   }
   arc(a+.064,a+.288,2,[[.443,1.762,.137,i%3?brass:Ti],[.438,1.773,.138,black],[.426,1.784,.139]])
   arc(a-.004,a+.023,1,[[.465,1.262,.011,brass],[.488,1.382,.062,nickel],[.465,1.555,.113,gold],[.424,1.727,.13]])
 }
 annulus([[.37,1.73,Ti],[.362,1.78,gold],[.349,1.78,black],[.341,1.733,rose],[.336,1.732,black],
 [.325,1.709,brass],[.316,1.705,Ti],[.282,1.579,blue],[.28,1.555]])
 for(let i=0;i<42;i++){
   const a=tau*i/42
   arc(a,a+.09,1,[[.35,1.785,0,i%7?gold:mint],[.33,1.776,.02,Ti],[.32,1.715,.042,gold],
     [.30,1.66,.103,brass],[.26,1.58,.21]],-.53)
 }
 // Nine swept iris petals retract radially to uncover a second ring at full throttle.
 for(let i=0;i<9;i++){
   const a=tau*i/9
   arc(a,a+.692,5,[[.29,1.629,0,Ti],[.263,1.673,.08,i%3?nickel:gold],[.25,1.676,.13,Ti],
     [.208,1.654,.31,violet],[.158,1.642,.58,mint],[.147,1.635,.648,brass],[.14,1.597,.65]],.79,1)
   arc(a+.05,a+.18,1,[[.262,1.681,.08,black],[.224,1.671,.24,rose],[.169,1.662,.51]],.79,1)
 }
 annulus([[.276,1.521,blue],[.224,1.565,rose],[.191,1.584,blue],[.151,1.59,black],[.117,1.597,
 mint],[.092,1.621,Ti],[.082,1.62,blue],[.061,1.636,mint],[.038,1.649,[1.73,3.1,3.54]],[0,1.658]])
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('pigment',new T.Float32BufferAttribute(tints,3))
 g.setAttribute('drive',new T.Float32BufferAttribute(motors,2))
 g.computeVertexNormals()
 const m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`
   attribute vec3 pigment;
   attribute vec2 drive;
   uniform float phase,power;
   varying vec3 N,V,C;
   varying vec2 xy;
   void main(){
     float a=phase*drive.x;
     mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
     vec3 p=position;
     float open=drive.y*power;
     p.xy=R*p.xy*(1.+open*.4*clamp((.295-length(p.xy))*6.5,0.,1.));
     p.z-=open*.031;
     vec4 view=modelViewMatrix*vec4(p,1.);
     N=normalMatrix*vec3(R*normal.xy,normal.z);
     V=-view.xyz; C=pigment;xy=p.xy;
     gl_Position=projectionMatrix*view;
   }`,
 fragmentShader:`
   uniform float clockT,power,hyper,heat,frost;
   varying vec2 xy;
   varying vec3 N,V,C;
   void main(){
     vec3 n=normalize(N),v=normalize(V);
     if(dot(n,v)<0.)n=-n;
     vec3 R=reflect(-v,n);
     float radius=length(xy);
     float F=pow(clamp(1.-dot(n,v),0.,1.),3.);
     float strip=exp(-18.*abs(R.y+.29*R.x-.32))+.83*exp(-25.*abs(.7*R.x-R.y-.49));
     float sheen=.141+.47*(R.y+.9)+.29*dot(n,normalize(vec3(-.64,.8,.33)))+1.84*strip;
     float grazing=.5+.5*sin(atan(xy.y,xy.x)*9.+.23);
     float pocket=mix(.51,1.,smoothstep(.30,.41,radius));
     vec3 color=C*max(.121,sheen)*pocket+F*vec3(.055,.11,.28);
     color+=vec3(.021,.046,.096)*grazing*grazing*pow(max(0.,R.x),5.);
     color+=vec3(.001,.139,.32)*pow(1.-smoothstep(.15,.52,radius),1.2)*(.5+power);
     color+=vec3(.027,.019,.095)*max(-n.x,0.);
     if(max(C.r,max(C.g,C.b))>1.){
       float ripple=sin(clockT*6.1-radius*19.+xy.x*9.);
       color=C*(.81+.12*ripple+.17*power);
       if(radius>.09&&radius<.37)color=mix(color,color.brg,.33*hyper);
     }
     color+=heat*vec3(.54,.06,.004);
     color=mix(color,vec3(.13,.86,1.41)*max(color.r,max(color.g,color.b)),frost*.8);
     gl_FragColor=vec4(color,1.);
   }`
 })
 return new T.Mesh(g,m)
}

// Concentric exhaust shells, helices and streamers. All are world-space
// surfaces, so they remain attached to the nozzle through a full hangar orbit.
function exhaust(uniforms){
 const pos=[],kind=[],idx=[]
 const rnd=rng(49107)
 function grid(n,m,layer){
   const base=pos.length/3
   for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
     pos.push(j/n,i/m,0);kind.push(layer)
     const a=base+i*(n+1)+j,b=a+n+1
     if(i<m&&j<n)idx.push(a,b,a+1,a+1,b,b+1)
   }
 }
 grid(24,32,0);grid(18,38,1)
 for(let j=0;j<4;j++)grid(1,62,j+2)
 for(let j=0;j<109;j++){
   const base=pos.length/3,seed=rnd()
   for(let [x,y] of [[-1,0],[0,1],[1,0],[0,-1]]){pos.push(x,y,seed);kind.push(6)}
   idx.push(base,base+1,base+2,base,base+2,base+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('layer',new T.Float32BufferAttribute(kind,1))
 g.setIndex(idx)
 const m=new T.ShaderMaterial({uniforms,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
 vertexShader:`
   attribute float layer;
   uniform float clockT,power,hyper;
   varying vec4 uvL;
   void main(){
     float x=position.x, z=position.y;
     float seed=position.z;
     float a=x*6.2831853;
     float axis=1.78;
     float span=2.48+1.47*power+.93*hyper;
     float radius;
     if(layer<1.5){
       float shock=sin(26.*z-clockT*4.)*(.08+.05*power);
       float lens=1.+.12*sin(z*19.-clockT*2.+a*3.);
       float width=.116+.044*power;
       radius=(layer<.5?width*1.37:width*.61)*(1.-shock)*pow(max(.0,1.-z),.74)*lens;
       if(layer>.5)span*=.82;
     }else if(layer<5.5){
       float spin=layer<3.5?-1.:1.;
       float fade=1.-z;
       a=layer*3.1415926+spin*(1.16+z*5.65-clockT*3.1);
       radius=(.18+.073*power+sin(z*3.14159)*(.092+.16*hyper))*(.36+.64*fade)+(x-.5)*(.016+.012*power);
       span*=layer<3.5?.92:1.08;
     }else{
       float drift=fract(seed*316.19);
       z=fract(seed*93.2+clockT*(.48+.86*drift+.96*power));
       a=seed*371.1+z*1.22;
       radius=.125+.217*drift+(.15+power*.29)*z+x*(.002+.004*power+.003*drift);
       z+=position.y*(.006+.019*drift+.017*hyper);
     }
     uvL=vec4(x,z,layer,seed);
     vec3 p=vec3(vec2(cos(a),sin(a))*radius,axis+span*z);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
 fragmentShader:`
   varying vec4 uvL;
   uniform float clockT,power,hyper,heat,frost;
   void main(){
     float x=uvL.x,z=clamp(uvL.y,.0,1.),layer=uvL.z;
     float fade=1.-z;
     vec3 col;
     float alpha;
     if(layer<1.5){
       float a=x*6.2831853;
       float shock=pow(.5+.5*sin(27.*z-clockT*4.-1.57),5.);
       float wave=sin(3.*a+42.*z-clockT*10.);
       float streak=pow(max(0.,.5+.5*cos(11.*a+wave*.58+z*1.6)),7.);
       float flow=smoothstep(.015,.165,z);
       if(layer<.5){
         col=mix(vec3(.025,.85,2.31),vec3(1.54,.047,2.56),smoothstep(0.,.68,z)+.11*hyper);
         alpha=(.107+.067*wave+.141*streak+.12*shock)*(.81+.43*power);
       }else{
         col=mix(vec3(.08,1.36,1.94),vec3(.23,.09,2.31),smoothstep(.015,.73,z));
         alpha=(.124+.27*shock+.084*streak)*(.82+.54*power);
       }
       alpha*=pow(fade,1.82-.5*power)*(.042+.958*flow);
     }else if(layer<5.5){
       float arc=.44+.56*pow(.5+.5*sin(z*11.-clockT*5.+layer),3.);
       col=layer<3.5?vec3(.014,1.18,1.8):vec3(1.93,.028,.874);
       alpha=(.27+.45*power)*arc*fade*fade*smoothstep(.04,.19,z);
     }else{
       col=uvL.w<.5?vec3(.1,1.05,1.91):vec3(1.73,.091,.67);
       alpha=max(0.,1.-abs(x))*fade*(.055+power*.54+hyper*.42)*smoothstep(.0,.09,z);
     }
     col=mix(col,vec3(.08,.86,1.54)*max(col.r,col.b)*.73,frost);gl_FragColor=vec4(mix(col,vec3(2.22,.32,.01),heat*.85),alpha);
   }`
 })
 m.forceSinglePass=true
 const mesh=new T.Mesh(g,m)
 mesh.frustumCulled=false;mesh.renderOrder=3
 return mesh
}
export function flux(root){
 const unit=new T.Group()
 unit.position.y=.04;unit.name='X-12 / annular field drive';root.add(unit)
 const uniforms={frost:{value:0},clockT:{value:0},power:{value:0},hyper:{value:0},phase:{value:0},heat:{value:0}}
 const stator=turbine(uniforms),plume=exhaust(uniforms)
 stator.name='X-12 / nine-leaf diaphragm'
 plume.name='X-12 / binary ion wake'
 unit.add(stator,plume)
 function update(t,dt,boost=0,turn=0,pitch=0,damage=0,overdrive=0,frost=0){
   uniforms.frost.value=frost
   uniforms.clockT.value=t
   uniforms.power.value+=(boost-uniforms.power.value)*(1-Math.exp(-dt*12))
   uniforms.hyper.value=overdrive
   uniforms.heat.value=damage
   uniforms.phase.value+=dt*(1.19+uniforms.power.value*3.03+overdrive*1.26)
   plume.rotation.set(.015*pitch,-.016*turn,0)
 }
 return update
}
