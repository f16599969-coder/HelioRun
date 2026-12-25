import * as T from 'three'
import {lensGLSL,projectWell} from './well-optics.js'
export function film(renderer,hdr,high) {
 const opts={type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false}
 const beauty=new T.WebGLRenderTarget(4,4,{...opts,depthBuffer:true,samples:high?2:0})
 const buffers=Array.from({length:4},()=>new T.WebGLRenderTarget(4,4,opts))
 const screen=new T.Scene(),cam=new T.Camera()
 const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false
 screen.add(quad)
 const u={wellA:{value:new T.Vector4()},wellB:{value:new T.Vector4()},frame:{value:beauty.texture},src:{value:null},stepUV:{value:new T.Vector2()},gain:{value:1},
   small:{value:buffers[1].texture},large:{value:buffers[3].texture},outro:{value:0},boost:{value:0},impact:{value:0},heat:{value:0},
   chill:{value:0},realm:{value:0},warp:{value:0},hyper:{value:0},time:{value:0},flash:{value:0},sun:{value:new T.Vector2()},ratio:{value:1}}
 const pass=frag=>new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,
   vertexShader:`varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 U;uniform sampler2D src;uniform vec2 stepUV;
   ${frag}`})
 const blur=pass(`
 uniform float gain;
 void main(){
   vec3 c=texture2D(src,U).rgb*.227027;
   c+=(texture2D(src,U+stepUV*1.384615).rgb+texture2D(src,U-stepUV*1.384615).rgb)*.316216;
   c+=(texture2D(src,U+stepUV*3.230769).rgb+texture2D(src,U-stepUV*3.230769).rgb)*.07027;
   float bright=max(max(c.r,c.g),c.b);
   c*=mix(1.,smoothstep(.64,1.51,bright),gain);
   gl_FragColor=vec4(min(c,vec3(5.)),1.);
 }`)
 const grade=pass(`
 uniform sampler2D frame,small,large;
 uniform float boost,impact,flash,heat,ratio,time,outro,realm,warp,hyper,chill;
 uniform vec2 sun;
 ${lensGLSL}
 vec3 finish(vec3 x){
   vec3 over=max(x-.58,vec3(0.));
   return min(x,vec3(.58))+.42*(1.-exp(-over*2.38));
 }
 void main(){
   vec2 p=U-.5;
   float r=dot(p,p);
   vec2 pixel=1./vec2(textureSize(frame,0));
   vec2 V=U;
   float loss=0.,caustic=0.;
   if(wellA.z>0.||wellB.z>0.){
     foldSpace(V,caustic);
     deflect(wellA,-1.,V,loss,caustic);
     deflect(wellB, 1.,V,loss,caustic);
   }
   vec3 base=texture2D(frame,V).rgb;
   // Local contrast in linear light. Bound the correction near emissive and silhouette edges.
   vec3 dx=texture2D(frame,V+vec2(pixel.x,0.)).rgb+texture2D(frame,V-vec2(pixel.x,0.)).rgb;
   vec3 dy=texture2D(frame,V+vec2(0.,pixel.y)).rgb+texture2D(frame,V-vec2(0.,pixel.y)).rgb;
   vec3 detail=base-(dx+dy)*.25;
   vec3 limit=min(vec3(.068),.008+base*.19);
   base+=clamp(.36*detail,-limit,limit);
   float edge=smoothstep(.074,.258,r);
   if(warp+impact+edge*boost>.02){
      vec2 shift=p*edge*(boost*.00061+impact*.0039+warp*.023);
      vec3 trail=texture2D(frame,U).rgb;
      trail.r=texture2D(frame,U+shift).r;
      trail.b=texture2D(frame,U-shift).b;
      vec2 d=r*p*(boost*.0046+hyper*.0081+warp*.07);
      vec3 accum=(texture2D(frame,U-d).rgb+texture2D(frame,U-d*2.).rgb+texture2D(frame,U-d*3.).rgb)/3.;
      base=mix(base,mix(trail,accum,.62),edge*min(.82,.36*boost+warp*.57+impact*.12));
   }
   vec3 halo=texture2D(large,V).rgb;
   vec3 glow=texture2D(small,V).rgb*.135+halo*.148;
   vec3 col=base+glow;
   vec2 D=(U-sun)*vec2(ratio,1.);
   float light=clamp(texture2D(large,sun).r,0.,1.);
   vec3 flare=realm<.5?vec3(.98,.501,.2):realm<1.5?vec3(.99,.44,.62):realm<2.5?vec3(.34,.54,1.):realm<3.5?vec3(1.,.421,.084):realm<4.5?vec3(.52,.87,1.):vec3(1.,.71,.32);
   if(realm>14.5)flare=vec3(.931,.556,.148);
   else if(realm>8.5)flare=realm<9.5?vec3(.617,.171,.572):realm<10.5?vec3(.141,.814,1.23):vec3(1.,.638,.273);
   // Occlusion weighted shafts in the camera-facing air above the horizon.
   vec2 ring=sun-U;
   vec3 shaft=vec3(0.);
   for(int i=0;i<8;i++){
     float f=(float(i)+.3)*.079;
     shaft+=min(vec3(1.65),texture2D(large,U+ring*f).rgb)*(.95-f);
   }
   col+=shaft*flare*.026*smoothstep(.26,.7,U.y)*exp(-1.85*length(D));
   col+=flare*light*(.105*exp(-8.*length(D))+.19*exp(-5.6*abs(D.x)-478.*abs(D.y)));
   vec2 dir=(sun-.5);
   vec2 d=(p+dir*.77)*vec2(ratio,1.);
   col+=light*vec3(.012,.047,.063)*max(0.,1.-length(d)*22.);
   col+=light*vec3(.074,.033,.014)*exp(-32.*length((p+dir*1.37)*vec2(ratio,1.)));
   col*=vec3(1.01,.993,1.0);
   col*=vec3(1.+heat*.33,1.-heat*.135,1.-heat*.21);
   float phase=smoothstep(.0,.39,-heat);
   col=mix(col,vec3(col.r*.69,col.g*.85,col.b*1.19+min(col.r,.75)*.117),phase);
   col+=vec3(1.,.66,.32)*outro*outro*(1.2+exp(-r*11.)*3.);
   col=mix(col,vec3(.016,.32,.7)+col*vec3(.7,1.,1.3),r*boost*.33);
   col=col*(1.025-.94*r);
   col+=impact*vec3(1.65,.029,.005)*r*2.6;
   col+=flash*(.105+r)*vec3(.43,.83,1.);
   if(hyper+warp>.001){
     vec2 q=p*vec2(ratio,1.);
     float a=atan(q.y,q.x);
     float streak=pow(.5+.5*sin(113.*a+4.*sin(a*45.)+time*.74),15.);
     float fade=smoothstep(.357,.96,length(q));
     col+=vec3(.046,.157,.386)*hyper*fade*(.05+streak*.465);
     col+=vec3(.46,.26,1.)*warp*(streak*.74+fade)*1.4+vec3(.95,.86,1.16)*pow(warp,4.)*2.;
   }
   if(chill>.01){
     float env=dot(col,vec3(.22,.66,.12));
     float mask=chill*(1.-smoothstep(.0,.45,col.b-col.r)*smoothstep(.27,1.,col.g));
     col=mix(col,col*vec3(.42,.58,.79)+env*vec3(.15,.12,.1),mask*.79);
   }
   col+=caustic*vec3(1.,.473,.074);
   if(loss>0.){
     float shade=loss*(1.-smoothstep(.002,.117,max(base.r,max(base.g,base.b))));
     col=mix(col,base*.38,shade);
   }
   col=finish(max(vec3(0.),col*1.01-.0016));
   vec3 display=sRGBTransferOETF(vec4(col,1.)).rgb;
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(time*24.),vec2(.06711056,.00583715))))-.5;
   display+=grain*.006;
   gl_FragColor=vec4(display,1.);
 }`)
 const v=new T.Vector3()
 return {
   size(w,h){
     beauty.setSize(w,h)
     buffers.forEach((b,i)=>{let n=i<2?3:10;b.setSize(Math.ceil(w/n),Math.ceil(h/n))})
     u.ratio.value=w/h
   },
   draw(scene,camera,time,boost,impact,flash,heat,outro,r,craft){
     const fold=craft?.userData.ship===10&&!craft.userData.swapping
     u.chill.value=r.ship===1&&r.nova?Math.min(1,(2.55-r.nova)*3.5,r.nova*3.2):0
     u.realm.value=r.world;u.hyper.value=fold?0:r.max*(r.autoMax?.51:1);u.warp.value=r.warp
     renderer.setRenderTarget(beauty);renderer.render(scene,camera)
     const tips=fold?craft.userData.tips:null
     const power=Math.max(boost,r.max||0)
     projectWell(u.wellA.value,tips?.[0],camera,power)
     projectWell(u.wellB.value,tips?.[1],camera,power)
     u.outro.value=outro
     const zoom=1/(1-.228*Math.max(0,heat))
     v.set([-.14*zoom,.0,.05,.0,-.22,-.541,-.24,.886,0,.175,.006,-.284,.177,-.475,.16,-.56][r.world],[.15*zoom,.235,.246,.082,.315,.285,.058,.502,.354,.166,.419,.291,.294, .124,.275,.49][r.world],-1).add(camera.position).project(camera)
     u.sun.value.set(.5+.5*v.x,.5+.5*v.y)
     u.heat.value=heat;u.time.value=time;u.boost.value=fold?0:boost*(r.autoMax?.52:1);u.impact.value=impact;u.flash.value=flash
     quad.material=blur
     buffers.forEach((b,i)=>{
       u.src.value=i?buffers[i-1].texture:beauty.texture
       u.stepUV.value.set(i%2?0:1/b.width,i%2?1/b.height:0)
       u.gain.value=!i?1:0
       renderer.setRenderTarget(b);renderer.render(screen,cam)
     })
     quad.material=grade
     renderer.setRenderTarget(null);renderer.render(screen,cam)
   }
 }
}
