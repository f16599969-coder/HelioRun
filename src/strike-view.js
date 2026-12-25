import {nightEdge,nightFormula,sheetRange} from './night-attacks.js'
import * as T from 'three'
import {clamp,smooth} from './noise.js'
import {node,begin,end,batch,bright,ray,add,tau,pulsePlane} from './stagekit.js'
const {sin,cos,abs,min,max,PI}=Math
// Boundary points in strike-local space. Projectiles use the exact same
// normals, radii and portal centres as the flight HUD and the final impact.
export function edgePoint(a,i,n){
 if(a.shape>6)return nightEdge(a,i,n)
 const u=(i+.5)/n,h=i%2?1:-1,s=(u-.5)*110
 switch(a.shape){
   case 0:case 4:return [a.nx*h*a.size-a.ny*s,a.ny*h*a.size+a.nx*s]
   case 1:case 6:{
     const d=a.shape===6?a.size:a.radius+a.size*h
     return [d*cos(tau*u),d*sin(tau*u)]
   }
   case 2:return [s,abs(s)*a.slope+a.size*h]
   case 3:{
     const p=a.ports[i%2]
     return [p.x-a.x+cos(tau*u)*a.size,p.y-a.y+sin(tau*u)*a.size]
   }
   case 5:{
     const theta=a.angle+PI/6+(i%6)*PI/3,l=7.86+(Math.floor(i/12)+.25)*534/n
     const width=(i%12>=6?1:-1)*a.size
     return [cos(theta)*l-sin(theta)*width,sin(theta)*l+cos(theta)*width]
   }
 }
}
const fragment=`uniform float shape,radius,band,slope,life,rush,fade,spin;
 uniform vec2 normal2D,portA,portB;
 float seam(vec2 q){
    float R=length(p);
    float D=abs(q.x)-band;
    if(shape>.5)D=band-abs(R-radius);
    if(shape>1.5)D=band-abs(p.y-slope*abs(p.x));
    if(shape>2.5)D=band-min(length(p-portA),length(p-portB));
    if(shape>3.5)D=band-abs(q.x);
    if(shape>4.5)D=min(abs(q.x),min(abs(dot(q,vec2(.5,.8660254))),abs(dot(q,vec2(.5,-.8660254)))))-band;
    if(shape>5.5)D=band-R;
    ${nightFormula}
    return D;
 }
 void main(){
    float R=length(p);
    vec2 q=vec2(dot(p,normal2D),dot(p,vec2(-normal2D.y,normal2D.x)));
    float D=seam(q);
    float aa=max(.038,min(.33,fwidth(D)));
    float edge=abs(D),safe=smoothstep(-aa,aa,D);
    float hot=1.-safe;
    // A continuous cyan lip faces safety. Dashed cinders stay on the dangerous side.
    float stroke=exp(-3.48*edge)*.85+exp(-.59*edge)*.17;
    float teal=exp(-2.8*abs(D-.48))*.61+exp(-1.27*abs(D-1.03))*.18;
    float chase=.58+.42*cos(.56*(p.x+1.08*p.y)-5.1*time);
    float dash=smoothstep(.68,.8,sin(2.78*(.63*p.x+p.y)+4.3*time+sin(.37*R)));
    float countdown=-22.*(1.-rush);
    float scan=exp(-1.86*abs(D-countdown))*(.37+.19*chase);
    float flare=pow(life,6.);
    float w=1.-smoothstep(37.,67.,edge);
    float hatch=smoothstep(.89,1.,cos((p.x-p.y)*2.91-time*4.75));
    float danger=.044+.053*chase*chase+.049*hatch+.027*cos(1.56*D-3.2*time);
    if(shape>4.5&&shape<5.5){
       float spokes=cos(6.*(atan(q.y,q.x)+1.15*(1.-rush)));
       danger+=.066*step(.67,-spokes);
    }
    vec3 heat=vec3(2.41,.132,.039);
    vec3 current=vec3(.096,1.57,1.46);
    vec3 c=heat*hot*(w*danger*(.72+flare)+scan+.44*dash*exp(-4.6*abs(D+1.09)));
    if(abs(spin)>.001){
       // The plume of the swinging blade precedes the projectiles. It
       // never changes the committed red/cyan edge or the landing cue.
       float w=1.-smoothstep(.039,.692,life),a=spin*w;
       float pre=abs(seam(mat2(cos(a),-sin(a),sin(a),cos(a))*q));
       c+=vec3(.413,.129,.795)*hot*exp(-pre*2.82)*w*(.49+.51*chase);
    }
    c+=mix(heat,current,safe)*stroke*(.38+chase*.23+.54*flare);
    c+=current*(teal*(.42+.28*chase)+.011*exp(-.063*edge)*safe);
    // A brief ripple after the damage frame, never another hit.
    c+=vec3(1.8,.55,.14)*exp(-3.*abs(edge-fade*22.))*.47*fade;
    // Darken beneath the coloured edge so it stays visible against the sunlit cloud deck.
    float opacity=clamp((.175*hot+.033*safe)*w+.44*exp(-.41*edge)+.16*scan,0.,.84);
    gl_FragColor=vec4(c/max(.013,opacity),power*opacity);
 }`
const tones=[[3.2,.472,.084],[3.86,1.45,.135],[2.91,.174,.103],[3.28,.077,.451]]
const fine=[[3.65,1.86,.53],[3.67,2.78,.99],[3.8,1.28,.28],[3.56,1.55,1.24]]
export function strikeView(parent,realm){
 const root=node(parent,null,null,'Impact lanes')
 const sheet=pulsePlane(root,248,172,fragment,{
    spin:{value:0},shape:{value:0},radius:{value:0},band:{value:0},slope:{value:0},life:{value:0},rush:{value:0},fade:{value:0},
    normal2D:{value:new T.Vector2()},portA:{value:new T.Vector2()},portB:{value:new T.Vector2()}
 },false)
 sheet.mesh.frustumCulled=false;sheet.mesh.renderOrder=3
 const m=bright(),rod=new T.CylinderGeometry(.036,1,1,5)
 const shots=batch(root,rod,m,272),flares=batch(root,new T.OctahedronGeometry(),m,151)
 const halo=batch(root,new T.TorusGeometry(1,.016,5,56),m,21)
 const theme=realm===15?3:realm===8?0:realm===11?1:2
 root.visible=false
 return (t,r,a,sources)=>{
    root.visible=a?.shape!=null
    if(!root.visible)return
    const after=realm===8?a.age||0:a.past||0
    const f=clamp(realm===8?1-a.ttl/a.duration:a.age/a.span)
    const dissolve=realm===15?.184:.41
    const power=smooth(clamp(f*(realm===15?9:6)))*(1-smooth(clamp(after/dissolve)))
    if(power<=0){root.visible=false;return}
    const Z=realm===8?0:-r.s
    root.position.set(a.x,a.y,Z)
    const z=-sheetRange(f)+min(7,after*28)
    const {mesh,u}=sheet
    mesh.position.z=z
    u.time.value=t;u.spin.value=a.spin||0;u.shape.value=a.shape;u.radius.value=a.radius
    u.band.value=a.size;u.slope.value=a.slope||0;u.life.value=f
    u.normal2D.value.set(a.nx,a.ny);u.fade.value=clamp(after/dissolve)
    if(a.ports){
       u.portA.value.set(a.ports[0].x-a.x,a.ports[0].y-a.y)
       u.portB.value.set(a.ports[1].x-a.x,a.ports[1].y-a.y)
    }
    u.rush.value=smooth(clamp(f*1.48));u.power.value=power
    begin(shots,flares,halo)
    const count=a.shape>=13?132:a.shape>=7?116:a.shape===5?96:a.shape===6?44:84
    const hue=tones[theme],white=fine[theme]
    for(let j=0;j<sources.length;j++){
       const p=sources[j],R=(.87+1.64*f)*power
       const x=p.x-a.x,y=p.y-a.y,z=p.z
       add(halo,hue,x,y,z,R,R,R,.06,.13,t)
       add(halo,white,x,y,z+.12,R*1.23,R*1.26,R*1.56,.34*sin(3*t+j),.39*cos(3*t+j),t*1.57)
    }
    for(let i=0;i<count;i++){
       const [X,Y]=edgePoint(a,i,count),p=sources[theme===1?+(X>0):i%sources.length]
       const s=i%2?1:-1,h=sin(i*47.78)*.5+.5,k=realm===15?.581-.26*h:.735-.23*h
       const A=p.x-a.x,B=p.y-a.y,D=p.z
       const pos=v=>{
          const arc=sin(PI*clamp(v)),x=A+v*(X-A),y=B+v*(Y-B)
          if(a.spin){
             const theta=(1.-smooth(clamp(v)))*a.spin
             const C=cos(theta),S=sin(theta),twist=sin(v*PI*2)
             const dx=X*C-Y*S-X,dy=X*S+Y*C-Y
             return [x+v*dx+3.1*s*twist,y+v*dy+arc*7.8,D+v*(z-D)]
          }
          return [x+s*arc*(3.06+6.9*h),y+arc*(5.6+4.1*h),D+v*(z-D)]
       }
       const fly=clamp((f-k)/(1-k)),q=fly*fly*(2-fly)+after*1.37
       const P=pos(q),Q=pos(max(0,q-.052-.123*fly))
       const size=(.048+.093*f)*power
       const side=realm===11?(X>0?1:-1):s
       // Vectors originate at jaw, wrists, or wing sockets and only bloom at the lip.
       if(f>k){
          ray(shots,hue,...P,...Q,size*1.22)
          ray(shots,white,...P,...pos(max(0,q-.044)),size*.64)
          if(realm===11)ray(shots,hue,...P,Q[0]+side*1.07,Q[1]+.64,Q[2],size*.92)
       }
       const H=-1.5-(1-f)*(h*24+6)
       add(flares,i%4?hue:white,X,Y,z+H,size*.76,size*(theme===1?4.26:1.6),size*(2.6+f*14),.09*side,.05,.44*side)
    }
    end(shots,flares,halo)
 }
}
