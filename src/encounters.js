import * as T from 'three'
import {node,batch,add,ray,begin,end,gateGlow,pulsePlane,solid,light,bright,fading,tau} from './stagekit.js'
import {procession} from './cranes.js'
import {lanterns,eruptions,objective,clearWall,inVent} from './missions.js'
import {clamp,mix,smooth,rng} from './noise.js'
import {corePos} from './course.js'
const {sin,cos,abs,PI}=Math
const aqua=[.074,2.76,1.94],ice=[.24,1.47,2.81],rose=[3.4,.129,.481],amber=[3.75,1.144,.147],milk=[2.61,2.12,1.35]
// The center of the firefly swarm is the drop-off target. A released
// bouquet flies to that same point while the frame continues to move.
// Curled, translucent silk panels. The crease follows each petal in UV space.
function silk(){
 const shape=new T.PlaneGeometry(2,2,18,28)
 const p=shape.attributes.position
 for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),u=.5+.5*y
    const h=.12+.97*Math.pow(Math.max(0,sin(u*PI)),.561)*(.43+.83*u)
    const tip=.26*Math.exp(-17*x*x)*u**6
    const edge=(.018*sin(6.471*x+8*y)+.013*sin(x*11-y*8))*u
    p.setXYZ(i,x*h,y-tip+edge,.79*sin(y*2.66)+x*x*(.84+.416*y)+.44*sin(3.14*x)*u*u)
 }
 shape.computeVertexNormals()
 const material=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
   vertexShader:`varying vec2 v; varying vec3 color,N,P;
      void main(){
        mat3 m=mat3(instanceMatrix);
        N=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
        color=instanceColor;v=uv;
        vec4 a=modelMatrix*instanceMatrix*vec4(position,1.);
        P=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;
      }`,
   fragmentShader:`
     varying vec2 v; varying vec3 color,N,P;
     void main(){
       vec3 V=normalize(cameraPosition-P),n=normalize(N);
       float facing=abs(dot(V,n));
       float x=v.x*2.-1.,y=v.y;
       float q=x*(1.266-.496*y)+.029*sin(11.13*y+7.16*x);
       float branches=pow(max(0.,.5+.5*cos(42.6*q+sin(q*17.)*.54)),8.);
       float silk=.513+.271*sin(q*269.+sin(q*98.3)+sin(y*7.81))+.162*cos(q*143.14-y*8.);
       float center=exp(-46.*abs(x));
       float edge=pow(abs(x),5.)+pow(y,7.);
       float back=pow(1.-facing,1.4);
       float fiber=branches*(.58+.42*silk);
       vec3 c=mix(vec3(.462,.01,.038),color,smoothstep(.04,.82,y));
       c*=.566+.447*y+.22*silk+.24*facing;
       c+=vec3(.89,.278,.112)*(fiber*.46+.68*center+.67*back);
       c+=vec3(1.461,.791,.481)*edge*.629;
       c+=vec3(.22,.029,.082)*exp(-10.*abs(y-.71));
       gl_FragColor=vec4(c,.85+.121*facing);
     }
   `})
 return [shape,material]
}
function orchard(group){
 const root=node(group)
 root.userData.arrival=1
 const rib=batch(root,new T.CylinderGeometry(1,1,1,6),solid(0xffffff,.62,.23),122)
 const lines=batch(root,new T.CylinderGeometry(1,1,1,7),light(),160)
 const petals=batch(root,...silk(),110)
 petals.setColorAt(0,new T.Color())
 const motes=batch(root,new T.OctahedronGeometry(),bright(),390)
 const wreath=batch(root,new T.TorusGeometry(1,.019,5,42),light(),26)
 const lamp=node(root,new T.SphereGeometry(1,40,28),new T.ShaderMaterial({
   uniforms:{time:{value:0},on:{value:0}},
   vertexShader:`varying vec2 v;varying vec3 n;
    void main(){v=uv;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;varying vec3 n;uniform float time,on;
   void main(){
     float y=v.y,x=v.x*32.;
     float rib=smoothstep(.27,.48,abs(fract(x)-.5));
     float h=pow(max(.0,1.-abs(y-.5)*1.42),2.);
     float dotwork=cos(v.x*125.664+sin(y*25.)+time*2.);
     vec3 c=mix(vec3(.29,.009,.064),vec3(2.22,.104,.18),h);
     c+=vec3(1.2,.44,.141)*on*pow(.76+.2*dotwork,3.);
     c=mix(c,vec3(.27,.058,.017),rib*.69);
     c+=vec3(2.2,.72,.18)*(exp(-72.*abs(y-.24))+exp(-72.*abs(y-.76)));
     c+=vec3(2.42,.913,.12)*exp(-36.*abs(length(n.xy)-.37));
     c+=vec3(1.2,.43,.061)*exp(-32.*abs(abs(n.x)+abs(n.y)-.235));
     gl_FragColor=vec4(c,1.);
   }`
 }))
 const halo=gateGlow(root),set=[rib,lines,petals,motes,wreath]
 return (t,r,menu)=>{
   root.visible=r.world===1&&!menu&&!r.free
   if(!root.visible)return
   const e=r.mission.echo
   const bloom=e?.kind===1?e:null
   const target=lanterns.find(p=>p.s>r.s-14&&p.s<r.s+474)
   if(!target){root.visible=false;return}
   const {x,y,s,i}=target,d=s-r.s
   const age=bloom?.i===i?bloom.age:-1
   const open=r.mission.sends[i]?smooth(clamp((age<0?1:age-.13)*2.54)):0
   const f=fading(d,478,-14),q=f*(1-open*.62)
   begin(...set)
   root.position.set(x,y,-s)
   lamp.position.y=open*3
   lamp.scale.set(4.63*q,3.92*q,4.41*q)
   lamp.material.uniforms.on.value=open;lamp.material.uniforms.time.value=t
   halo.mesh.position.set(0,0,-1.5);halo.u.time.value=t
   halo.u.power.value=.78*f
   halo.mesh.scale.setScalar(10.4+2.2*open)
   halo.u.tint.value.setRGB(...(open?aqua:r.mission.oil>=4?amber:rose))
   for(const side of [-1,1]){
      add(wreath,amber,0,side*3.37*q+3*open,0,2.62*q,2.62*q,2.62*q,PI/2)
      add(rib,0xcb7723,0,side*3.71*q+3*open,0,2.04*q,.573*q,2.03*q,0,.45*t)
      add(rib,0x4f1126,0,side*4.12*q+3*open,0,1.49*q,.48*q,1.47*q,0,.45*t)
   }
   for(let k=0;k<12;k++){
      const a=k*tau/12+t*.326,cs=cos(a),sn=sin(a)
      ray(rib,0xffb255,cs*2.76*q,3*open+3.17*q,sn*2.76*q,cs*4.744*q,3*open,sn*4.744*q,.099*q)
      ray(rib,0xecd09a,cs*2.76*q,3*open-3.17*q,sn*2.76*q,cs*4.744*q,3*open,sn*4.744*q,.108*q)
      const tip=3*open-(6.13+.61*sin(a*3+t))*q
      ray(rib,0xd00f35,cs*1.84*q,3*open-4.08*q,sn*1.84*q,cs*2.22*q,tip,sn*2.22*q,.042)
      add(motes,amber,cs*2.22*q,tip,sn*2.22*q,.17,.49,.17)
      // Satin petals unfurl, from a curled bud to an illuminated chrysanthemum.
      for(let h=0;h<3;h++){
        const a=k*tau/12+h*.224+t*(.115-.095*h)
        const R=f*(4.63+1.51*h+open*(2.91+1.42*h)),length=f*(.98+.39*h+open*(2.77+.46*h))
        add(petals,h===0?0xffd9ad:h===1?0xff6583:0xe62067,cos(a)*R,sin(a)*R,1.87-h*1.73,R*.193+f*.32,length,.32+open*.76,.24+.158*open+.136*sin(a*3.2+t),.08*cos(t+a),a-PI/2)
        ray(lines,h===1?amber:rose,cos(a)*(R-length),sin(a)*(R-length),1.76-h*1.73,cos(a)*(R+length*.27),sin(a)*(R+length*.27),2.16-h*1.73,.029+.019*open)
      }
   }
   for(let k=0;k<264;k++){
      const a=(k*1.61804+t*.194)*(k%2?1:-1)
      const u=(t*.61+k*.7598)%1,R=f*(4.2+u*(5.3+open*24))
      const size=f*(.068+.079*sin(k)**2)*(1-.5*u)
      add(motes,k%3?amber:rose,cos(a)*R,sin(a)*R,(sin(k)*4.75+open*11.32*u),size,size*(1+open*3),size,t,a,a)
   }
   if(age>=0&&age<.38){
      const p=clamp(age/.38)
      for(let i=0;i<7;i++){
        const angle=i*tau/7+age*12
        let v
        for(let j=0;j<16;j++){
          const u=clamp(p-j*.016),rad=sin(u*PI)*10.37
          const a=angle+u*2.
          const next=[(r.x-x)*(1-u)+rad*cos(a),(r.y-y)*(1-u)+rad*sin(a),(d-2.1)*(1-u)]
          if(v)ray(lines,i%2?milk:rose,...v,...next,.13*(1-j/17))
          v=next
        }
      }
   }
   end(...set)
 }
}
function magma(group,map){
 const root=node(group)
 root.userData.arrival=3
 const sheet=pulsePlane(root,119,69,`uniform sampler2D ash;uniform vec3 gap;
 void main(){
   if(P.y<0.)discard;
   float dx=p.x-gap.x,y=(gap.z>0.?15.5-P.y:P.y-10.5);
   float rim=length(vec2(dx,P.y-gap.y))-6.5;
   float glow=exp(-1.19*abs(rim));
   vec2 q=vec2(p.x,y);
   q.y+=sin(q.x*.293-time*2.87)*1.39+.524*cos(q.x*1.323+time*4.135);
   q=q*vec2(.019,.0168)+vec2(time*.0063,-time*.093);
   vec4 warp=texture2D(ash,q*1.343);
   vec4 ash1=texture2D(ash,q*2.8+vec2(warp.a*.216,warp.r*.24));
   vec4 ash2=texture2D(ash,q*7.+vec2(ash1.r*.148,-time*.046));
   float heat=.73*warp.r+.39*ash1.r+.19*ash2.a+.086*ash2.r;
   float low=smoothstep(.48,.63,heat);
   float high=smoothstep(.666,.856,heat);
   vec3 lava=mix(vec3(.057,.004,.008),vec3(.746,.044,.002),low);
   lava+=vec3(1.65,.31,.023)*high;
   float vein=exp(-66.*abs(heat-.624))+.71*exp(-97.*abs(ash1.a+.193*warp.g-.572));
   float edge=y+.62*sin(p.x*.581-time*2.46)+.21*sin(p.x*2.813+time*3.21)+.44*cos(p.x*.18+time*4.)+1.86*(ash1.r-.49);
   float ridge=exp(-abs(.944*edge));
   lava+=vec3(2.91,1.129,.082)*(ridge+.634*vein+.276*ash2.g*low);
   float spray=smoothstep(.33,.61,ash2.r)*smoothstep(.4,.73,warp.r);
   float alpha=(1.-smoothstep(.0,.93,-edge))*smoothstep(-.46,.17,rim);
   alpha=max(alpha,.729*spray*smoothstep(-3.,-1.,edge)*smoothstep(.0,1.,rim));
   float fade=(1.-smoothstep(42.,59.,abs(p.x)))*(1.-smoothstep(positiveY(),60.,P.y));
   lava+=vec3(1.727,.15,.002)*spray;
   lava=mix(lava,vec3(.035,2.16,3.1),min(1.,glow*1.623));
   gl_FragColor=vec4(lava,max(glow,alpha*(.923+.058*high))*power*fade);
 }`.replace('positiveY()','37.+14.*warp.a'),{ash:{value:map},gap:{value:new T.Vector3()}},false)
 sheet.mesh.geometry.dispose()
 sheet.mesh.geometry=new T.PlaneGeometry(119,69,121,55)
 sheet.mesh.material.vertexShader=`
    uniform vec3 gap;uniform float time; varying vec3 P;varying vec2 p,U;
    void main(){
       p=position.xy;U=uv;vec3 pos=position;
       float y=gap.z>0.?15.5-(p.y+32.):(p.y+32.)-10.5;
       float edge=exp(-.125*abs(y));
       float arch=sin(p.x*.27+.571*y+2.33*time)+.47*sin(.76*p.x-y*.22-time*4.);
       float rim=length(vec2(p.x-gap.x,p.y+32.-gap.y));
       pos.z-=smoothstep(6.42,11.,rim)*(2.91+1.841*sin(.128*p.x+time*1.87)+1.22*arch-2.35*edge);
       vec4 a=modelMatrix*vec4(pos,1.);P=a.xyz;
       gl_Position=projectionMatrix*viewMatrix*a;
    }`
 sheet.mesh.position.y=32
 const halo=gateGlow(root),stones=batch(root,new T.IcosahedronGeometry(1,1),solid(0xffffff,.38,.48),198)
 const shafts=batch(root,new T.CylinderGeometry(.17,1,1,6),light(),204)
 const sparks=batch(root,new T.OctahedronGeometry(),bright(),535)
 const set=[stones,shafts,sparks]
 const seed=rng(773),list=Array.from({length:487},()=>[seed(),seed(),seed(),seed()])
 return (t,r,menu)=>{
    const a=eruptions.find(a=>a.s>r.s-17&&a.s-r.s<526)
    root.visible=r.world===3&&!!a&&!r.free&&!menu
    if(!root.visible)return
    const f=fading(a.s-r.s,526,-16),sign=a.kind,edge=sign>0?15.5:10.5
    root.position.z=-a.s
    begin(...set)
    sheet.u.time.value=t;sheet.u.power.value=f
    sheet.u.gap.value.set(a.x,a.y,sign)
    halo.mesh.position.set(a.x,a.y,1.2)
    halo.u.time.value=t;halo.u.power.value=f
    halo.u.tint.value.setRGB(...(inVent(a,r)?aqua:ice))
    halo.mesh.scale.setScalar(8.36)
    for(let k=-48;k<=48;k++){
       const x=k*1.053+.341*sin(k*3.45),phase=k*31+t*2.41
       const rise=(t*.57+k*.379%1+2)%1
       const h=(1.865+2.289*sin(k*1.57)**2)*sin(rise*PI)
       const y=edge+sign*(h-1.3)
       if(abs(x-a.x)<7.93)continue
       const z=-1.89+1.388*cos(k*7.79)+sin(phase)*.79
       const size=(.132+.631*cos(k*.413)**2)*f
       add(stones,k%2?0x511410:0x2d0e13,x+.632*cos(phase),y,z,size*.946,size*1.266,size*.89,phase,phase*.26,.782*sin(phase))
       ray(shafts,k%2?amber:rose,x,edge-sign*1.96,z-.121,x+.721*sin(phase),y-sign*.561,z+.341,.093*size)
       for(let j=0;j<4;j++){
         const x1=x+1.12*j,y1=edge-sign*(j*.431+2.01)+.61*sin(phase-j*.3)
         add(sparks,amber,x1,y1,z+.7,.276*size,size*.53,size*.527,t,j,t*1.238)
       }
    }
    for(const [u,v,j,k] of list){
       const x=u*100-50,p=(v+t*(.341+1.37*k))%1,y=edge+sign*(sin(p*PI)*(2.4+4.*j)-3.277)
       if(Math.hypot(x-a.x,y-a.y)<6.5)continue
       const size=f*(.045+.174*j)*(1-p*.58)
       add(sparks,j>.41?amber:rose,x,y,k*6.19-1.32,size,size*(1.41+v*3.6),size,.14,0,.1*sin(x+t))
    }
    end(...set)
 }
}
export function encounters(scene,map){
 const root=node(scene)
 const birds=procession(root),petals=orchard(root),fire=magma(root,map)
 const hit=batch(root,new T.TorusGeometry(1,.018,6,58),bright(),18)
 const scatter=batch(root,new T.OctahedronGeometry(),bright(),210)
 const wires=batch(root,new T.CylinderGeometry(1,1,1,6),bright(),28)
 return (t,r,menu)=>{
    root.visible=!menu&&!r.free
    if(!root.visible)return
    birds(t,r,menu);petals(t,r,menu);fire(t,r,menu);begin(hit,scatter,wires)
    const m=r.mission,p=m.pulse
    if(p&&p.w===r.world&&p.w!==1&&p.w!==8&&p.w!==6){
       const age=p.age,k=clamp(1.-age/.83),c=r.world===7?amber:aqua
       for(let j=0;j<4;j++)add(hit,c,p.x,p.y,-r.s-11-age*25-j*5,1+age*36+j,1+age*36+j,2,.34*sin(j*1.6+t),0,j)
       for(let j=0;j<182;j++){
         const a=j*2.399,R=3+age*(4+26*sin(j)**2)
         add(scatter,j%3?c:milk,p.x+cos(a)*R,p.y+sin(a)*R,-r.s-12-13*sin(j*7)-age*5,k*.127,k*.51,k*.133,t,a,a-1.571)
       }
    }
    if(r.world===0&&m.lift>0&&!r.wet){
       for(let k=0;k<12;k++){
         const phase=(t*.89+k*.341)%1
         const z=-r.s-12-phase*61,y=1+phase*14
         for(const s of [-1,1])ray(wires,aqua,r.x+s*4,y,z,r.x+s*4,y+1.23,z-4,.047)
       }
    }
    if(m.echo?.kind===4){
      const a=corePos(r.s,r)
      ray(wires,milk,r.x,r.y,-r.s-2,a.x,a.y,-a.s,.32*clamp(1-m.echo.age*2.4))
    }
    end(hit,scatter,wires)
 }
}
