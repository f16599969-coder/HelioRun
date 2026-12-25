// The occultation shader and the camera pass use one photon radius. The
// plate is moved towards the eye by the same amount in both projections.
import * as T from 'three'
export const photonRadius=.357,frontPlane=.553
const v=new T.Vector3()
export function projectWell(to,tip,camera,power){
  const disk=tip?.children.find(o=>o.userData.horizon)
  to.set(0,0,0,0)
  if(!disk)return
  for(let o=disk;o;o=o.parent)if(!o.visible)return
  const e=disk.matrixWorld.elements,k=Math.hypot(e[0],e[1],e[2])
  v.setFromMatrixPosition(disk.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
  v.z+=frontPlane*k
  if(v.z>=-camera.near)return
  const rad=.5*camera.projectionMatrix.elements[5]*k*photonRadius/-v.z
  v.applyMatrix4(camera.projectionMatrix)
  to.set(.5+.5*v.x,.5+.5*v.y,rad,disk.userData.fold??power)
}

// Two sheets of the same differentially rotating disc. Rays above the
// shadow see its far face bent into an arch. The faint lower image flips
// parity. The nearer, almost edge-on sheet is free to cross the silhouette.
export const eventGLSL=`
float filament(vec2 p,float t){
  float r=p.x*39.,a=p.y;
  float n=whirlNoise(vec2(r+.47*sin(4.*a+t*.34),a*.72-t*.18));
  float f=.54+.32*n+.128*sin(r*5.24+.39*n+sin(a*5.)*.87-.4*t);
  return max(.09,f);
}
vec4 eventHorizon(vec2 p,float t,float aperture,vec3 copper,vec3 white){
  const float R=${photonRadius};
  float r=max(.00001,length(p)),dx=p.x/r,dy=p.y/r;
  float angle=atan(p.y,p.x+.000001),px=clamp(fwidth(r),.0012,.057);
  float outside=smoothstep(-.73*px,.73*px,r-R);
  float rim=max(0.,r-R);
  float approach=.5+.5*dx,above=smoothstep(-.13,.47,dy);
  float doppler=.49+.92*approach+.42*pow(approach,7.);
  // The two images of the back of the accretion flow graze the photon orbit.
  float lift=mix(.019,.068+.028*aperture,above);
  float ring=R+.014+lift*abs(dy)+.045*abs(dx)*abs(dx);
  float band=(r-ring)/(.036+.046*above+.039*dx*dx);
  float az=angle-t*(.56+.062*aperture)/(r+.23);
  float cloud=filament(vec2(r-ring+.006*sin(az*4.)+.004*sin(az*7.),az),t);
  float filamentary=exp(-1.92*abs(band))*(.041+2.26*cloud*cloud);
  vec3 c=(copper*1.32+white*.127)*filamentary*(.68+.63*above);
  c+=copper*(.148+.097*cloud)*exp(-rim*7.6);
  c+=white*.39*exp(-abs(band+.39)*5.7)*(.55+.45*cloud);
  float photon=exp(-abs(r-R-.005)/(.0029+.38*px));
  float echo=exp(-abs(r-R-.023)/(.0011+.27*px));
  c+=white*(photon*(1.27+.39*above)+echo*.36);
  c+=vec3(1.86,.461,.049)*exp(-rim*37.)*(.32+.45*above);
  c*=outside*doppler;
  // The empty interior is fully occulting, including the unrelated bloom
  // that would otherwise wash over a small shadow against a bright sky.
  float x=p.x;
  float u=exp(-6.22*x*x);
  float drop=.027+(.143+.034*aperture)*u;
  float h=.019+.024*u+.009*aperture;
  float row=p.y+drop+.006*sin(t*.56+x*5.);
  float w=abs(row)/(h+.32*px);
  float spiral=1.59*x+row*4.33;
  float strands=filament(vec2(row*1.839+.015*cos(4.*x)-.015*t,2.61*spiral-t),t*.63);
  float gas=exp(-w*1.51)*(.16+1.44*strands*strands);
  float needle=exp(-abs(row-.008)/(.0028+.31*px));
  float fade=1.-smoothstep(.43,1.02,abs(x));
  float nearSide=.45+.75*smoothstep(-.35,.46,x);
  c+=fade*nearSide*((copper*1.42+white*.54)*gas+white*needle*(.31+.42*strands)+
       copper*exp(-.73*w)*.095);
  // Luminous knots on the Einstein arc form an asymmetric pair.
  float knot=length(vec2(x-.386,row*2.7));
  c+=white*(.749+.19*sin(t*2.))*exp(-knot*15.);
  float shade=(1.-outside)+outside*(.46*exp(-rim*8.)+.17*exp(-w*.68)*fade);
  return vec4(c*(1.-smoothstep(.84,1.,r)),shade);
}`

// Applied to the resolved scene before sharpening, never to HUD or reticle.
// The outer caustic contracts towards the shadow instead of stretching a jet.
export const lensGLSL=`
uniform vec4 wellA,wellB;
// A travelling compression wave appears between the two wells during MAX.
// Its inner radius leaves both shadows untouched. Limit the lens to the
// vicinity of the model, so a remote weak point can never move off its mark.
void foldSpace(inout vec2 uv,inout float amber){
   float f=min(wellA.w,wellB.w);
   if(f<=.01)return;
   vec2 scale=vec2(ratio,1.);
   vec2 axis=(wellB.xy-wellA.xy)*scale;
   float gap=length(axis);
   if(gap<.001)return;
   axis/=gap;
   vec2 delta=(U-(wellA.xy+wellB.xy)*.5)*scale;
   float unit=min(.21,2.04*(wellA.z+wellB.z));
   vec2 v=vec2(dot(delta,vec2(axis.y,-axis.x)),dot(delta,axis)*.72)/max(.0001,unit);
   float d=length(v);
   if(d>3.82||d<.81)return;
   float a=atan(v.y,v.x+.0001);
   float m=smoothstep(.81,1.64,d)*(1.-smoothstep(1.98,3.82,d));
   float arc=pow(.5+.5*cos(2.*a+.4*sin(2.*a+time*.74)+.26),2.);
   float h=f*m*(.073+.927*arc);
   float phase=d*6.261+time*6.18+.62*sin(2.*a+.74*time);
   float face=cos(phase),refractBand=exp(-5.*(1.-face));
   vec2 curl=vec2(-delta.y,delta.x)*.021*sin(phase*.5);
   uv+=h*(delta*(.071*refractBand-.021)+curl)/scale;
   float foldDetail=abs(sin(.5*phase));
   float glaze=exp(-6.3*foldDetail);
   float light=exp(-38.*foldDetail);
   float comb=exp(-31.*abs(sin(.5*phase+.117+.028*sin(5.*a-time))));
   float stars=pow(.5+.5*cos(44.*a+7.*sin(5.*a+time)+time),9.);
   float falloff=.34+.6*pow(.5+.5*cos(5.*a-time*.8+d*.68),2.);
   amber+=h*(.087*refractBand+.186*glaze+
              falloff*((1.15+.826*stars)*light+.43*comb));
}
void deflect(vec4 w,float side,inout vec2 uv,inout float shade,inout float blueShift){
  if(w.z<.00002)return;
  vec2 scale=vec2(ratio,1.);
  vec2 q=(U-w.xy)*scale/w.z;
  float d2=dot(q,q);
  if(d2>31.36)return;
  float d=sqrt(d2);
  shade=max(shade,1.-smoothstep(.79,.997,d));
  float outside=smoothstep(1.045,1.72,d);
  float reach=outside*(1.-smoothstep(2.1+w.w,4.04+1.56*w.w,d));
  float grav=reach*(.409+.401*w.w)/(d2+.14);
  vec2 perp=vec2(-q.y,q.x)*side;
  float spin=reach*exp(-.79*max(0.,d-1.63))*(.112+.203*w.w);
  float tide=5.71*d+time*9.61;
  uv+=w.z/scale*(-q*grav+perp*spin+q*w.w*.024*reach*sin(tide));
  blueShift+=reach*w.w*pow(max(0.,cos(tide)),16.)*.083;
}`
