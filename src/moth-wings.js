import * as T from 'three'
import {forge,vec,gilt,lightGold,petrol,umber,ink,jet,pearl} from './moonwork.js'
import {camber,eyeXY} from './moth-flight.js'
const {sin,cos,PI,pow,max}=Math,tau=2*PI
// A scalloped leading edge flows into individual swallowtail tips. Ribs
// meet at the shoulder rather than being painted onto a rectangular quad.
const outlines=[
 [[1,6],[4,10],[8,14],[13,16.8],[19,18.85],[24.7,19.5],[31,21.4],[38.7,24.05],
  [34.18,18.37],[32.29,15.21],[32.82,13.39],[29.3,10.7],[28.94,9.2],[31.31,8.46],
  [27.19,6.14],[26.43,4.27],[27.07,3.09],[23.32,1.5],[21.21,-.21],[20.92,-1.64],
  [16.43,-2.48],[12.36,-3.6],[6.64,-3.4],[2.43,-1.79]],
 [[5,.81],[11,1.8],[19,.32],[25.8,-.42],[30,-1.82],[26.39,-4.2],[25.47,-6.27],[26.58,-8.3],
  [23.77,-9.02],[22.24,-11.04],[22.86,-13.07],[20.21,-13.56],[18.49,-15.71],[18.02,-18.75],
  [16.28,-16.98],[14.25,-16.87],[11.26,-19.87],[9.78,-22.62],[8.1,-19.23],[5.38,-16.7],[2.78,-10.32],[1.08,-7.11]],
 [[.7,7.04],[1.3,11.9],[2.79,17.98],[6.32,23.66],[7.78,28.51],[8.61,24.9],
  [10.82,22.9],[14.18,22.64],[13.36,20.12],[14.4,17.93],[18.77,17.54],[16.27,14.26],
  [16.51,12.3],[13.85,8.98],[10.35,4.52],[6.21,1.4]]
]
function wingShape(j){
 const edge=new T.CatmullRomCurve3(outlines[j].map(p=>vec([...p,0])),false,'centripetal')
 const surface=(u,v,h=0)=>{
   const P=edge.getPoint(Math.max(0,Math.min(1,u))),f=sin(PI*v),w=(j===1?-1:1)*sin(PI*u)
   const x=P.x*v+.27*f*w,y=P.y*v+.68*f*w
   return [x,y,camber(j,x,y)+.128*v*sin(39.2*u)*f+h]
 }
 return surface
}
export function wingMesh(j){
 const f=wingShape(j),N=j===0?156:126,M=38
 const g=new T.BufferGeometry(),p=[],uv=[],indices=[]
 for(let k=0;k<=N;k++)for(let l=0;l<=M;l++){
   const x=k/N,y=l/M,v=k*(M+1)+l
   p.push(...f(x,.001+.999*y));uv.push(x,y)
   if(k<N&&l<M)indices.push(v,v+1,v+M+1,v+1,v+M+2,v+M+1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals()
 const b=forge(),A=forge()
 b.sweep(t=>f(t,1),t=>.125+.134*(1-t),jet,174,8)
 b.sweep(t=>f(t,.992,.088),t=>.066+.116*(1-t),gilt,168,7)
 A.sweep(t=>f(t,.978,.149),.049,[2.73,1.42,.244],173,5)
 b.sweep(t=>f(t,.927,.039),.051,lightGold,147,5)
 b.sweep(t=>f(t,.826+.019*sin(14*t),.097),.059,umber,136,5)
 const tracks=j===0?[0,.095,.219,.307,.431,.567,.689,.814,.936,1]:
    j===1?[0,.197,.332,.476,.622,.808,.926,1]:[0,.162,.266,.461,.685,.877,1]
 for(const [i,q] of tracks.entries()){
    const u=t=>q+.318*sin(PI*t)*q*(1-q)*(q-.4)
    b.sweep(t=>f(u(t),t,.041),t=>.061+(1-t)*.159,ink,34,7)
    b.sweep(t=>f(u(t),t,.151-.085*t),t=>.031+.081*(1-t),i%2?gilt:lightGold,34,6)
    if(i===0)continue
    for(let k=0;k<4;k++){
       const a=.35+.121*k
       b.sweep(t=>f(u(a+(1-a)*t)-(q-tracks[i-1])*.921*t*t,a+(1-a)*t,.029),
           t=>.046-.027*t,k===1?lightGold:petrol,17,4)
    }
    const [x,y,z]=f(q,.987,.154)
    if(i%3!==0)A.oval([x,y,z],[.181,.184,.174],[3.4,2.13,.742],0,8,6)
 }
 // Tiny fields of overlapping, convex scales catch light progressively
 // as the membrane banks. Their tips are raised above the silk.
 for(let row=0;row<4;row++){
    const count=[30,27,19][j]-row*2
    for(let i=0;i<count;i++){
       const u=(i+.5+.32*(row%2))/count,v=.948-.043*row
       const [x,y,z]=f(u,v,.112+.019*row)
       const h=Math.atan2(y,x)+.217
       const size=(.56+.43*sin(i*2.399+row*.971)**2)*(j===0?1:.821)
       b.oval([x,y,z],[size*(row>=2?.481:.719),.119*size,.081*size],row===1&&i%2===0?lightGold:row%2?petrol:ink,h,8,4,0,.09*sin(i*2.73))
    }
 }
 // A plano-convex eyespot sits proud of the membrane. In phase II this is
 // the precise raycast joint, including the rotating inner iris.
 const [x,y]=eyeXY[j],z=camber(j,x,y)+.181
 const R=j===0?3.73:j===1?2.61:2.29,ang=j===0?.481:j===1?-.626:1.11
 function L(u,v,h=0){return [x+R*(u*cos(ang)-v*sin(ang)),y+R*(u*sin(ang)+v*cos(ang)),z+h]}
 b.oval([x,y,z],[1.1*R,.826*R,.617],jet,ang,38,16)
 for(const [r,c,w,h] of [[1.08,gilt,.148,.126],[.95,lightGold,.057,.384],[.786,petrol,.17,.412],[.636,lightGold,.094,.604]]){
   b.ring(x,y,z+h,r*R,.798*r*R,w,c,0,tau,58,ang)
 }
 for(const s of [-1,1]){
   const brow=t=>L(-1.934+4.385*t,s*(.176*sin(t*PI)+.821*pow(max(.0,sin(t*PI)),1.77)),.348+.108*sin(t*PI))
   b.sweep(brow,t=>.024+.146*sin(PI*t),gilt,38,7,.71)
   b.sweep(t=>L(-1.53+t*3.79,s*(.172+1.07*sin(PI*t)**1.177),.219),t=>.132*sin(t*PI)+.013,ink,32,6)
   for(let k=0;k<7;k++){
     const l=k/6
     b.oval(L(-1.012+l*2.28,s*(1.01+.39*sin(l*PI)),.264),[.18,.081,.067],lightGold,ang+.731*s,9,6)
   }
 }
 for(let i=0;i<22;i++){
   const q=i*tau/22
   b.sweep(t=>L((.691+.213*t)*cos(q+.106*t),(.552+.168*t)*sin(q+.106*t),.614-.173*t),t=>.106*(1-t)+.017,i%2?lightGold:gilt,6,5)
 }
 A.ring(x,y,z+.581,.675*R,.523*R,.08,[2.32,.89,.139],0,tau,64,ang)
 return {skin:g,bone:b.geometry(),pollen:A.geometry(),eye:{x,y,z:z+.658,R,ang}}
}
export const palettes=[
 [0x161343,0x0568a6,0x29ffe9,0xffca71],
 [0x260d4b,0xb51d5e,0xff8248,0xffed90],
 [0x210756,0x6440f3,0xa8edff,0xffcd81],
 [0x0a051f,0x342166,0xffc369,0xffda6c]
]
export function wingFabric(lace,j,mixers,copy=false){
 const m=new T.ShaderMaterial({
  name:'Silk of NGC 6302',side:T.DoubleSide,
  transparent:copy,depthWrite:!copy,forceSinglePass:true,
  uniforms:{...mixers,imageAlpha:{value:1},lace:{value:lace},which:{value:j},centre:{value:new T.Vector2(...eyeXY[j])}},
  vertexShader:`varying vec2 C; varying vec3 P,V,N;
   void main(){
    P=position;C=uv;vec4 q=modelViewMatrix*vec4(position,1.);
    V=-q.xyz;N=normalMatrix*normal;
    gl_Position=projectionMatrix*q;
   }`,
  fragmentShader:`varying vec2 C;varying vec3 P,V,N;
   uniform sampler2D lace;
   uniform float phase,T,flare,charging,which,imageAlpha;
   uniform vec3 base,lapis,silk,aurum;
   uniform vec2 centre;
   float cell(vec2 p){
      vec3 h=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);
   }
   void main(){
     float u=C.x,v=C.y;
     vec2 ray=P.xy;
     vec2 D=vec2((ray.x-centre.x),(ray.y-centre.y)*1.08);
     float gaze=length(D),mini=which<.5?1.:which<1.5?.77:.634;
     float az=atan(D.y,D.x+.00001);
     float fold=atan(ray.y,ray.x+.00001);
     vec3 nrm=normalize(N);
     float fres=clamp(1.-abs(dot(normalize(V),nrm)),0.,1.);
     vec3 lamp=normalize(vec3(-.69,.72,.57));
     float polar=abs(dot(nrm,lamp)),spec=pow(abs(dot(normalize(normalize(V)+lamp),nrm)),39.);
     float glancing=abs(dot(normalize(vec3(.68,.32,.51)),nrm));
     vec2 uv=vec2(.497+.396*(v-.204)-.42*(u-.389),.476+.439*(v-.46)+.25*(u-.414));
     vec3 photo=texture2D(lace,uv).rgb;
     vec3 silk2=texture2D(lace,vec2(.535,.416)+vec2(.56,-.77)*(v-.47)+vec2(.32,.22)*(u-.5)).rgb;
     float fog=pow(clamp(dot(photo,vec3(.59,.64,.72)),0.,1.),.51);
     float sheen=.46+.36*cos(fold*11.+v*6.32+1.93*fres+.23*sin(T*2.+u*12.));
     float rib=.5+.5*sin(61.*u+1.38*v+sin(33.*u));
     float river=.48+.27*cos(12.867*u-5.16*v)+.24*sin(9.*v+.91*fres);
     float rad=v+.059*sin(2.*az+7.*u)+.041*sin(39.*u);
     vec3 col=base+lapis*(.218+.52*river+.38*rib);
     col=mix(col,base*.44,smoothstep(.689,.897,rad)*.817);
     col+=silk*pow(clamp(.491*sheen+.611*fog+.23*river,0.,1.),2.2)*(.42+.48*v+.46*charging);
     col+=photo*(vec3(.316,.153,.286)+silk*.597)+silk2*silk*.359;
     col*=.412+.637*polar+.191*glancing;
     col+=aurum*spec*.491+silk*pow(glancing,16.)*.273;
     col+=silk*(.167+.11*charging)*exp(-abs(rad-.766)*49.);
     col+=lapis*.63*exp(-abs(rad-.823)*98.);
     // Folds of overlapping scales with moving thin-film highlights.
     vec2 cells=vec2(51.*u,39.*v);cells.x+=mod(floor(cells.y),2.)*.5;
     vec2 uv2=fract(cells)-.5;
     float z=cell(floor(cells));
     float anti=1.-smoothstep(.39,1.09,max(fwidth(cells.x),fwidth(cells.y)));
     float scale=exp(-abs(uv2.y-.3+.89*uv2.x*uv2.x)*20.);
     col*=1.+anti*(.128*scale+.133*(z-.5));
     col+=silk*anti*smoothstep(.971,.996,z)*exp(-8.*dot(uv2,uv2))*(.27+.32*sin(4.7*T+u*39.+v*31.));
     float scallop=abs(sin(PI_VAL*u*11.));
     float k=abs(v-.917+.045*scallop);
     col*=.98-.846*smoothstep(.84,.937,v);
     col+=silk*(.457+.316*sheen)*exp(-k*118.);
     col+=aurum*(.918*exp(-127.*abs(v-.969))+.71*exp(-167.*abs(v-.851+.023*scallop)));
     vec2 gem=vec2(20.*(v-.901),fract(18.*u)-.5);
     col+=aurum*exp(-7.2*dot(gem,gem))*.82;
     float shell=gaze/(mini*(1.+.097*cos(az*2.-1.1)));
     col=mix(col,base*.419,1.-smoothstep(4.67,5.21,shell));
     col+=silk*(.676+.241*sin(az*17.))*exp(-3.1*abs(shell-5.074));
     col+=aurum*(.787+.213*sin(az*23.))*exp(-8.1*abs(shell-4.66));
     float edge=pow(fres,2.65);
     col+=mix(lapis,silk,edge)*(.349*edge+.051);
     col*=.34+.66*smoothstep(.113,.513,v);
     // Penumbra under the raised scales, dark umber beneath the eye.
     col*=1.-.52*exp(-abs(shell-4.3)*1.9);
     col+=silk*(.04+.093*charging)*exp(-abs(v-.721-.113*cos(3.1*az+T))*41.);
     if(which>.5&&which<1.5)col*=.71+.26*smoothstep(.25,.491,u);
     if(which>1.5)col=mix(col,aurum*vec3(.86,.55,.26)*(.221+.83*fog+spec),.594);
     if(phase>2.5){
        // The final wing is a translucent night sky beneath a raised gold
        // skeleton. Dust follows the folds and recedes at the eye socket.
        vec3 sky=texture2D(lace,vec2(.441,.51)+mat2(.821,.571,-.571,.821)*
             (vec2(u*.948,v*.79)-vec2(.431,.393))+vec2(.012*sin(T*.21),.023*cos(T*.173))).rgb;
        float plume=dot(sky,vec3(.55,.71,.31));
        float channels=abs(sin(76.*u+1.34*sin(12.*v+6.*u)+.217*sin(T*.86+v*8.)));
        float streak=exp(-13.*channels)*(.5+.49*cos(v*11.-3.24*T+22.*u));
        float shield=smoothstep(4.66,5.34,shell)*(1.-smoothstep(.797,.948,v));
        float sunset=smoothstep(.18,.94,v)*(.38+.42*sheen+.17*sin(23.*u));
        vec3 velvet=vec3(.023,.006,.054)+lapis*(.19+.69*sheen);
        velvet+=vec3(.126,.051,.338)*fog*river+sky*vec3(.283,.247,.971);
        velvet+=aurum*(plume*plume*.739+streak*(.12+.32*charging)+
          sunset*(.079+.14*spec+.12*charging)*pow(rib,3.));
        col=mix(col,.142*col+velvet,shield*(.974-.095*sheen));
        col+=aurum*.411*exp(-22.*abs(shell-5.48));
     }
     col+=aurum*flare*.239;
     gl_FragColor=vec4(col,imageAlpha);
   }`.replace('PI_VAL','3.14159265')
 })
 return m
}
