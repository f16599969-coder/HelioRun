import * as T from 'three'
import {add,ray,batch,node,begin,end,tau,solid,bright} from './stagekit.js'
import {rng,clamp,smooth} from './noise.js'
const {sin,cos,PI,hypot}=Math
export function cirrus(root,map){
 const u={clock:{value:0},mist:{value:map},shadow:{value:0},inferno:{value:0},wing:{value:Array.from({length:5},()=>new T.Vector3())}}
 const sheet=node(root,new T.PlaneGeometry(2760,1870).rotateX(-PI*.5),new T.ShaderMaterial({
   uniforms:u,transparent:true,depthWrite:true,vertexShader:`
    varying vec3 P;
    void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}
   `,fragmentShader:`
   uniform float clock;uniform sampler2D mist;varying vec3 P;
   uniform vec3 wing[5];
   uniform float shadow,inferno;
   float penumbra(vec2 p,vec3 a,vec3 b,float w){
      vec2 d=b.xz-a.xz,r=p-a.xz;
      float h=clamp(dot(r,d)/max(.01,dot(d,d)),0.,1.);
      float y=max(0.,mix(a.y,b.y,h));
      float width=w*(1.-.361*h)+.196*y;
      vec2 delta=r-h*d;
      return exp(-dot(delta,delta)/(width*width)-.023*y);
   }
   // Integrate a stack of drifting isodensity layers below the colonnade.
   // Travelling down the ray gives real motion parallax when banking.
   void main(){
     vec3 R=normalize(P-cameraPosition);
     vec2 dir=R.xz/max(.012,-R.y);
     float vista=length(P-cameraPosition);
     vec3 c=vec3(0.);float rem=1.;
     vec2 wind=vec2(.00187,-.00146)*clock;
     for(int i=0;i<7;i++){
       float h=float(i)/6.;
       vec2 p=(P.xz+dir*h*28.)*.00215;
       vec4 a=texture2D(mist,p+wind);
       vec4 b=texture2D(mist,p*3.59+wind*.27+a.gb*.095);
       float n=a.r*.81+b.r*.363+a.a*.192;
       float absorb=smoothstep(.728,.896,n+h*.579-.109);
       float backlight=smoothstep(.19,.77,a.g*.246+a.b*.57+b.b*.38);
       float rim=(1.-smoothstep(.667,.928,n))*(1.-h);
       vec3 col=mix(vec3(.187,.112,.246),vec3(.746,.415,.348),.35+.65*backlight);
       col=mix(col,vec3(1.415,.816,.43),rim*.73+backlight*.31);
       col+=vec3(.427,.327,.19)*rim*rim;
       col*=1.-.273*h;
       c+=rem*absorb*col;
       rem*=1.-absorb;
     }
     c+=vec3(.497,.357,.494)*rem;
     c=mix(c,vec3(.947,.514,.266),smoothstep(54.,428.,vista));
     float sun=pow(max(0.,-R.z),9.);
     c+=vec3(.498,.274,.071)*sun*smoothstep(31.,293.,vista);
     if(shadow>.001){
        vec2 x=P.xz+dir*.74;
        float grain=texture2D(mist,x*.017+wind).r;
        x+=vec2(.81,-.72)*(grain-.5);
        float w=max(penumbra(x,wing[0],wing[1],11.),penumbra(x,wing[0],wing[2],11.));
        float body=max(penumbra(x,wing[0],wing[3],11.),penumbra(x,wing[0],wing[4],9.));
        float shade=max(body,w)*(.92+.12*grain);
        float under=length(x-wing[0].xz);
        float fire=exp(-under*.044)*inferno;
        c*=1.-vec3(.59,.702,.652)*shade*shadow;
        c+=vec3(.757,.13,.027)*fire*(.637+.363*grain);
     }
     gl_FragColor=vec4(c,1.-smoothstep(197.,921.,vista));
   }`}))
 sheet.frustumCulled=false;sheet.renderOrder=0
 // Lace-edged banks at different heights break up the horizon and occlude
 // the marble footings in short, soft-edged intervals.
 const banks=batch(root,new T.PlaneGeometry(1,1),new T.ShaderMaterial({
   uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`
     varying vec2 q;varying vec3 tint;varying float phase,alt;
     void main(){
       q=uv;tint=instanceColor;phase=float(gl_InstanceID)*.131;
       vec4 a=modelMatrix*instanceMatrix*vec4(position,1.);alt=a.y;
       gl_Position=projectionMatrix*viewMatrix*a;
     }`,
   fragmentShader:`uniform float clock;uniform sampler2D mist;
     varying vec2 q;varying vec3 tint;varying float phase,alt;
     void main(){
       vec2 p=(q-.5)*2.;
       vec2 tc=vec2(.59,.39)*q+vec2(phase+clock*.007,phase-.0021*clock);
       vec4 a=texture2D(mist,tc);
       vec4 b=texture2D(mist,tc*3.7+a.gb*.042);
       float f=1.-dot(p,p)-.611+(.37*a.a+.54*a.r+.17*b.r);
       float cloud=smoothstep(.124,.645,f)*smoothstep(-4.65,4.41,alt);
       float shine=smoothstep(-.32,.93,p.y-.26*a.b);
       vec3 c=mix(vec3(.312,.192,.41),vec3(1.275,.724,.529),.18+.59*shine+.346*a.b);
       gl_FragColor=vec4(c+tint.g*.128,cloud*tint.r);
     }`
 }),134)
 banks.renderOrder=1
 const wind=batch(root,new T.CylinderGeometry(.039,.32,1,5),bright(),111)
 const rand=rng(52323)
 const seeds=Array.from({length:124},()=>[rand(),rand(),rand(),rand(),rand()])
 const pins=['spine','left','right','lead','tail']
 return (t,r,b)=>{
    const points=b?.outline
    u.shadow.value=points?(1.-b.shell)*(1.-smooth(clamp((b.descent-.784)*2.69))):0
    if(points){
       for(let i=0;i<5;i++){
          const p=points[pins[i]]
          const h=Math.max(0,p.y+4.)
          u.wing.value[i].set(p.x+.387*h,h,p.z-b.s+.683*h)
       }
       u.inferno.value=(.224+.53*b.plunge+.56*b.flare+.13*b.heat)*Math.exp(-.041*Math.max(0,b.y))+Math.exp(-25.*(b.descent-1.)**2)*1.89
    }
    sheet.position.set(r.x,-4.7,-r.s-575);u.clock.value=t
    begin(banks,wind)
    seeds.forEach(([a,b,c,e,f],i)=>{
       const d=(b*745+745-r.s%745)%745-55
       const x=(i%2?1:-1)*(32+166*a)+11*cos(.16*t+f*42)
       const y=-23+15*c+(a>.523?16*e:0)
       const gain=smooth(clamp((d+35)/59))*smooth(clamp((681-d)/128))*smooth(clamp(hypot(x-r.x,d)/47))
       add(banks,[.601*gain,f,1],x,y,-r.s-d,55+118*e,24+49*f,1,-.061,0,.137*(e-.5))
       if(i>100)return
       const phase=(a+.43*t)%1
       const X=(e-.5)*163,Y=66*c,Z=-r.s-142*phase
       ray(wind,[1.961,.915,.139],X,Y,Z,X+.33,Y+.5,Z+.763+f*1.486, (.041+.18*b)*sin(phase*PI))
    })
    end(banks,wind)
 }
}
