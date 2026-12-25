import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export const milledBlock=()=>new RoundedBoxGeometry(1,1,1,1,.061)
import {add,ray,batch,node,solid,bright,end,tau} from './stagekit.js'
import {rng} from './noise.js'
const {sin,cos,PI,min,max}=Math
const ink=0x1d263e,alloy=0x606979,ivory=0xefdfc8,brass=0xcf8b3b,steel=0x98aebd,navy=0x314359
const amber=[3.54,1.28,.216],blue=[.117,1.69,3.61],white=[1.34,1.92,2.13]

// Closed annular plates, with an actual bevel at the front, rear and
// inner edges. Arc-length UVs keep the panel/abrasion scale in metres.
function annuli(group,material){
 const pos=[],tex=[],colors=[],idx=[],c=new T.Color()
 function vertex(angle,r,z,u,v,shade){
    pos.push(r*cos(angle),r*sin(angle),z)
    tex.push(u*.041,v*.041)
    colors.push(c.r*shade,c.g*shade,c.b*shade)
 }
 function strip(color,angle,span,radius,z,width,depth,bevel=.31,brightness=1){
   if(Array.isArray(color))c.setRGB(...color)
   else c.setHex(color)
   const a=width*.5,h=depth*.5,b=min(bevel,h*.75,a*.75)
   const rim=[[-a+b,h],[a-b,h],[a,h-b],[a,-h+b],[a-b,-h],[-a+b,-h],[-a,-h+b],[-a,h-b]]
   const count=Math.ceil(span*radius/6.11),offset=.123*radius+angle
   for(let j=0;j<8;j++){
      const [x,y]=rim[j],[u,v]=rim[(j+1)%8]
      const thick=Math.hypot(x-u,y-v)
      for(let i=0;i<=count;i++){
        const f=i/count,t=angle+span*(f-.5),distance=offset+span*radius*f
        const shade=brightness*(j%2?1.14:j===0?1:j===4?.42:.77)*(i===0||i===count?.796:1)
        const k=pos.length/3
        vertex(t,radius+x,z+y,distance,z,shade)
        vertex(t,radius+u,z+v,distance,z+thick,shade)
        if(i)idx.push(k-2,k-1,k,k,k-1,k+1)
      }
   }
   for(const s of [-1,1]){
      const k=pos.length/3,an=angle+span*.5*s
      vertex(an,radius,z,0,0,.34)
      for(const [x,y] of rim)vertex(an,radius+x,z+y,x,y,.63)
      for(let j=0;j<8;j++){
         const m=k+j+1,n=k+1+(j+1)%8
         if(s===1)idx.push(k,m,n)
         else idx.push(k,n,m)
      }
   }
 }
 function mount(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.setIndex(idx);g.computeVertexNormals()
   return node(group,g,material)
 }
 return {strip,mount}
}
export function stationMaterial(panels,vertexColors=false){
 const m=solid(0xffffff,.638,.495)
 m.roughnessMap=panels.alloy
 m.normalMap=panels.patina;m.normalScale.setScalar(1.23)
 m.envMapIntensity=1.292;m.vertexColors=vertexColors
 m.customProgramCacheKey=()=>vertexColors?'meridian-plates-3':'meridian-beams-3'
 m.onBeforeCompile=shader=>{
   shader.uniforms.fibre={value:panels.brush}
   shader.uniforms.oxide={value:panels.scuff}
   const vars='varying vec3 stationP,stationN,panelSize;\n'
   shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      stationP=position;
      stationN=normal;
      #ifdef USE_INSTANCING
        panelSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      #else
        panelSize=vec3(1.);
      #endif
   `)
   shader.fragmentShader=vars+'uniform sampler2D fibre,oxide;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float abrasion=texture2D(oxide,vRoughnessMapUv*.69).g;
     float brush=texture2D(fibre,vRoughnessMapUv*vec2(1.2,2.14)).g;
     float weld=texture2D(roughnessMap,vRoughnessMapUv).g;
     roughnessFactor=clamp(.182+.26*abrasion+.188*brush+.13*weld,.21,.661);
     float polished=0.,vent=0.,joint=0.,rivet=0.,groove=0.,ledge=1.;
     #ifdef USE_INSTANCING
        vec3 w=abs(stationN),o=stationP*panelSize;
        vec2 plane=w.x>w.y&&w.x>w.z?o.zy:w.y>w.z?o.xz:o.xy;
        vec2 size=w.x>w.y&&w.x>w.z?panelSize.zy:w.y>w.z?panelSize.xz:panelSize.xy;
        vec2 inset=size*.5-abs(plane);
        vec2 uv=plane/max(size,vec2(.01));
        float d=min(inset.x,inset.y),pixel=max(.011,length(fwidth(plane)));
        float big=smoothstep(1.3,5.,min(size.x,size.y));
        float trim=smoothstep(.0,.037,d/max(.41,min(size.x,size.y)));
        float pylon=smoothstep(3.,8.,max(size.x,size.y));
        float span=max(size.x,size.y);
        vec2 loc=size.x>size.y?uv:uv.yx;
        float fine=1.-smoothstep(.6,2.8,pixel);
        float key=fract(dot(floor(panelSize*8.),vec3(.4357,.0384,.0991)));
        polished=(1.-trim)*big;
        float a=abs(fract((loc.x+.5)*max(1.,floor(span/7.6+.5)))-.5);
        joint=(1.-smoothstep(.02,.023+pixel*.043,a))*pylon*big*fine;
        float scribe=1.-smoothstep(.032,.036+pixel*.69,abs(d-.31));
        groove=max(scribe*big*fine,joint);
        vec2 l=vec2(fract(loc.x*floor(span/2.42)+.5)-.5,(abs(loc.y)-.368)*min(size.x,size.y)*.45);
        rivet=(1.-smoothstep(.037,.053+pixel*.062,length(l)))*fine*big;
        float notch=step(.41,key)*(1.-smoothstep(.128,.142,abs(loc.y+.21)))*(1.-smoothstep(.15,.165,abs(loc.x-.113)));
        vent=notch*big*pylon*(.461+.539*smoothstep(.0,.71,sin(plane.x*3.53+plane.y*4.72)))*fine;
        ledge=.71+.29*smoothstep(.06,.813,d);
     #else
        float R=length(stationP.xy);
        float gap=abs(length(vec2(R-197.4,stationP.z-15.8)));
        ledge=.69+.31*smoothstep(1.,4.41,gap);
        polished=smoothstep(.24,.79,abs(stationN.z))*(1.-smoothstep(.81,.985,abs(stationN.z)));
        groove=.66*(1.-smoothstep(.0,.289,abs(R-193.42)))+.58*(1.-smoothstep(.0,.287,abs(R-204.55)));
        float seam=fract(atan(stationP.y,stationP.x)*7.639437+.5);
        ledge*=.56+.44*smoothstep(.007,.083,min(seam,1.-seam));
     #endif
     roughnessFactor=mix(roughnessFactor,.187,polished*.76);
     diffuseColor.rgb*=clamp(.99-.34*weld+.25*brush+.32*abrasion,.61,1.13);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.394,.319),smoothstep(.67,.93,abrasion)*.41);
     diffuseColor.rgb*=ledge*(1.-.614*groove)*(1.-.754*vent);
     diffuseColor.rgb+=vec3(.133,.151,.163)*polished+.191*rivet;
   `).replace('#include <opaque_fragment>',`
     vec3 eye=normalize(vViewPosition),spec=reflect(-eye,normal);
     float edge=pow(1.-clamp(dot(eye,normal),0.,1.),3.3);
     vec3 specularR=normalize(inverseTransformDirection(spec,viewMatrix));
     float hot=pow(max(0.,dot(specularR,normalize(vec3(-.51,.38,-.69)))),17.);
     float cool=pow(max(0.,dot(specularR,normalize(vec3(.57,-.92,-.23)))),14.);
     vec3 glint=hot*vec3(1.39,.717,.329)+cool*vec3(.122,.476,.873);
     outgoingLight+=glint*(.074+.31*edge+.33*polished)*(.84+.4*brush);
     outgoingLight+=vec3(.097,.157,.206)*edge*(.29+polished*.511);
     outgoingLight+=vec3(.174,.159,.105)*rivet;
     #include <opaque_fragment>
   `)
 }
 return m
}
function loom(group,mat,name){
 const frames=node(group,null,null,name)
 const shell=annuli(frames,mat)
 const glow=bright();glow.vertexColors=true
 const neon=annuli(frames,glow)
 return {frames,armor:shell.strip,glow:neon.strip,finish(){shell.mount();neon.mount()}}
}
function polar(a,r,z){return [r*cos(a),r*sin(a),z]}
function bay(mesh,c,a,r,z,x,y,h,angle=0){
  add(mesh,c,r*cos(a),r*sin(a),z,x,y,h,0,0,a+angle)
}
export function crownRail(root,panels,metal){
 const frame=node(root,null,null,'天衡 · 赤道星港')
 const casing=stationMaterial(panels,true),rand=rng(7083)
 const hull=loom(frame,casing,'主环 · 外部泊位')
 const rotor=loom(frame,casing,'磁约束环 · 内轨')
 const transit=node(frame)
 const ferries=batch(transit,milledBlock(),metal,32)
 const signals=batch(transit,new T.BoxGeometry(),bright(),168)
 for(let j=0;j<5;j++){
   const a=tau*j/5
   for(let k=0;k<5;k++){
      const u=a-.031*k
      bay(ferries,k===0?brass:k%2?navy:ivory,u,178.51,9.8,2.24,4.94,3.68)
      bay(signals,k===0?white:blue,u,178.4,11.77,1.08,3.18,.32)
   }
   for(let k=0;k<19;k++){
     bay(signals,[.11*(1-k/22),1.89*(1-k/22),3.06*(1-k/22)],a-.141-k*.009,178.36,11.72,.68-k*.026,1.3,.22)
   }
 }
 end(ferries,signals)
 const wheel=loom(frame,casing,'光帆 · 供能环')
 const guard=batch(hull.frames,milledBlock(),metal,3800)
 const arm=batch(hull.frames,new T.CylinderGeometry(1,1,1,8),metal,2370)
 const beacons=batch(hull.frames,new T.BoxGeometry(),bright(),2950)
 const window=batch(hull.frames,new T.SphereGeometry(1,7,4),bright(),1090)
 // An unbroken shadowed structural spine and exposed bus cables can be
 // seen through inspection gaps in the porcelain outer skin.
 hull.armor(ink,0,tau,201,-2,19,26,2)
 for(const side of [-1,1]){
   hull.armor(alloy,0,tau,201+side*12,-5,4.3,24,1)
   hull.armor(brass,0,tau,201+side*16,-2,2.04,21,.54)
   hull.armor(steel,0,tau,201+side*8.45,13.21,1.83,3.32,.51)
   hull.glow(side===1?amber:blue,0,tau,201+side*11.745,7.37,.432,.471,.145)
 }
 const total=48
 for(let j=0;j<total;j++){
    const d=tau/total,a=d*j,x=j%6===0,o=j%3===0
    const pale=(j+1)%4!==0,paint=pale?ivory:navy
    const rim=o?brass:paint
    hull.armor(x?ink:alloy,a,d*.985,201,11,21,5.34,.72)
    hull.armor(paint,a,d*.936,197.25,14.4,10,4.24,.71)
    hull.armor(x?brass:steel,a,d*.924,206.14,14.92,5.63,3.2,.61)
    hull.armor(ink,a,d*.76,197.42,16.64,5.69,1.22,.28)
    hull.armor(brass,a-.032,d*.117,197.42,17.51,5.18,.816,.12)
    hull.armor(ink,a,d*.84,206.36,16.58,2.31,.63,.15)
    hull.glow(x?blue:amber,a,d*.76,206.36,16.974,.686,.37,.13)
    for(let k=0;k<5;k++){
       const ab=a-.022+k*.0154
       bay(guard,k===4?alloy:steel,ab,197.42,17.33,4.79,1.24,1.08,-.34)
       if(k===2||k===3)bay(beacons,white,ab,197.9,17.99,.52,.69,.26)
    }
    hull.armor(rim,a,d*.88,215,0,9.4,33,1.67)
    hull.armor(ink,a,d*.72,215,16.11,5.55,1.93,.5)
    hull.armor(j%2?steel:navy,a,d*.94,185,-.44,7.25,25,1.08)
    hull.armor(paint,a,d*.848,184,9,8,7.1,.84)
    hull.glow(blue,a-.019,d*.495,183.51,12.66,.64,.348,.102)
    for(let k=0;k<7;k++){
       const ab=a-.039+.013*k
       bay(beacons,(j+k)%6===0?amber:white,ab,215,17.12,.91,.52,.16)
       bay(beacons,k%3===0?blue:white,ab,213.06,17.12,.67,1.21,.16)
       if(k%2)bay(guard,navy,ab,185,13.1,4.97,.9,1.5,-.13)
    }
    // Cantilevered rear radiator masts with stiffeners and warm running lights.
    for(const s of [-1,1]){
       const a1=a+d*s*.461
       ray(arm,steel,...polar(a1,216,13.7),...polar(a1+s*.025,229,-21.6),1.51)
       ray(arm,brass,...polar(a1,191,11),...polar(a1-s*.025,181,-16.1),.92)
       bay(guard,ink,a1,183.6,0,11.47,1.23,33.25)
       bay(beacons,x?amber:blue,a1,182.9,16.94,1.94,1.29,1.31)
       if(o){
          const h=x?39:23
          const A=a+d*s*.19
          bay(guard,navy,A,220+h*.5,-.841,h+2,6.77,14.51)
          bay(guard,rim,A,220+h*.5,5.52,h,5.62,3.24)
          bay(guard,steel,A,220+h*.5,-11.74,h+11,2.53,3.36)
          bay(beacons,x?amber:blue,A,220+h+1.57,-.33,1.83,3.53,12.7)
          ray(arm,brass,...polar(A,229,4.83),...polar(a+s*.075,h+215,-11),1.04)
          for(let k=0;k<3;k++)bay(guard,navy,A,219+h-k*4.78,7.67,1.09,5.78,.761)
       }
    }
    if(o){
       hull.armor(ink,a,.082,217,13,17.31,16.42,1.18)
       hull.armor(steel,a,.067,217,21,15.49,3.46,1.12)
       bay(guard,ink,a,216,23.2,11.9,9.71,2.57)
       for(let k=0;k<3;k++)bay(beacons,k===0?blue:amber,a,213.11+k*3,24.65,1.1,7.3,.72)
       for(let k=0;k<4;k++){
          const aa=a+(.5-rand())*.09,h=rand()*31
          bay(guard,steel,aa,222+h*.5,-19.63,h,1.02,1.02)
          bay(window,amber,aa,222+h,-19.63,.82,.82,.85)
       }
    }
    // Rear-facing city blocks at a smaller scale, threaded with light wells.
    for(let k=0;k<7;k++){
       const A=a+(rand()-.5)*d,H=4+rand()**2*(x?45:24),Y=-6-rand()*23
       bay(guard,rand()>.5?navy:alloy,A,216+H*.5,Y,H,2.22+rand()*4,6.31)
       if(k%2)bay(beacons,rand()>.5?blue:amber,A,216.3+H,Y,.524,1.38,4.55)
    }
 }

 rotor.armor(ink,0,tau,170,0,5.35,8.1,.86)
 rotor.armor(brass,0,tau,166,0,1.39,6,.32)
 rotor.glow(blue,0,tau,166,3.17,.54,.51,.142)
 rotor.glow(amber,0,tau,171,-4.48,2.34,.63,.14)
 for(let j=0;j<16;j++){
    const a=tau*j/16
    rotor.armor(alloy,a,.338,173,3.92,7.2,8.33,1.1)
    rotor.armor(ivory,a,.253,173,7.63,5.31,3.17,.75)
    rotor.glow(blue,a+.039,.16,172.92,9.4,1.02,.71,.21)
    rotor.armor(ink,a-.165,.036,169.84,7,11.46,14.6,1.08)
    rotor.glow(amber,a-.165,.021,170.24,14.43,5,.86,.42)
 }
 wheel.armor(steel,0,tau,241,-24,2.21,3.16,.54)
 wheel.armor(brass,0,tau,238,-24,1.42,2.71,.38)
 for(let j=0;j<24;j++){
    const a=tau*j/24
    wheel.armor(j%3===0?ivory:navy,a,.217,240,-21,6.21,6.01,1.1)
    wheel.glow(j%3===0?amber:blue,a-.041,.125,240,-17.93,.92,.62,.17)
 }
 end(guard,arm,beacons,window)
 hull.finish();rotor.finish();wheel.finish()
 // The station keeps a stable rotation centre. The approach changes with
 // course distance, but no acceleration can whip the ring across the view.
 return (t,r,s)=>{
   frame.position.set(-48+43*cos(s*.00169),43+13*sin(.0026*s),-r.s-476+72*sin(.00211*s))
   frame.rotation.set(.281+.131*cos(.00191*s),-.27+.37*sin(.00126*s),.127*sin(.00082*s),'YXZ')
   hull.frames.rotation.z=t*.044
   rotor.frames.rotation.z=-t*.082
   transit.rotation.z=t*.322
   wheel.frames.rotation.z=.027*t
   wheel.frames.position.z=-11
 }
}
