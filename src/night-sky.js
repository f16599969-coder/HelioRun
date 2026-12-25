// A spherical occultation constructed from the camera ray. The Hubble veil
// is sampled separately for the glowing edge and the far filament field.
export const nocturne=`
 uniform float eclipseStep;
 vec3 emberNight(vec3 rayN,vec2 angle0){
   vec2 q=angle0;
   float wind=time*.006;
   float phaseGlow=smoothstep(1.57,3.,eclipseStep);
   vec3 axis=normalize(vec3(-.325,.287,-1.));
   vec3 e=normalize(cross(axis,vec3(0.,1.,.001)));
   vec3 f=cross(e,axis);
   vec2 local=vec2(dot(rayN,e),dot(rayN,f));
   float dist=length(local),radius=.232+.008*phaseGlow;
   float side=dot(rayN,axis),rim=dist-radius;
   float angle0m=atan(local.y,local.x+.00001);
   vec2 a=vec2(q.y*.637-q.x*.137+.527,q.x*.624+q.y*.238+.567);
   vec2 b=vec2(q.y*.891-q.x*.27+.472,.657-q.x*.497-q.y*.35);
   a.x+=.078*sin(q.x*3.5+q.y+wind);
   b.y+=.137*cos(3.41*q.y+wind);
   vec3 haze=panorama(a);
   vec3 veil=texture2D(sky,b).rgb;
   float cloud0=texture2D(cloud,q*.269+vec2(.253+wind*.167,.32)).r;
   float v=pow(max(.0,dot(haze,vec3(.4,.53,.32))),.736);
   float w=pow(max(.0,dot(veil,vec3(.4,.53,.32))),.696);
   vec3 base=mix(vec3(.006,.003,.023),vec3(.034,.023,.118),cloud0);
   vec3 cyan=mix(vec3(.021,.36,.543),vec3(.359,.064,.41),phaseGlow);
   vec3 rose=mix(vec3(.573,.136,.334),vec3(.853,.209,.117),phaseGlow);
   vec3 col=base+vec3(.036,.018,.106)*cloud0*cloud0;
   col+=(haze*vec3(.69,.37,.93)+v*mix(cyan,rose,smoothstep(-.72,.14,q.x-.57*q.y)))*.93;
   col+=w*vec3(.102,.087,.367)+veil.bgr*vec3(.144,.116,.326);
   float shade=exp(-2.394*length(q-vec2(.093,.104)));
   col*=.737-.482*shade;
   vec3 st=vec3(.67,.849,1.69)*starlight(q*73.,8.33)+vec3(.94,1.23,1.77)*starlight(q*141.,3.74);
   col+=st*1.44+vec3(1.69,1.184,.818)*starlight(q*32.,.474)*2.3;
   if(side>.0){
     float y=local.y+.267*local.x;
     float d=length(vec2(local.x,y*4.836));
     float ink=texture2D(cloud,vec2(d*.91,.749+.16*sin(angle0m))).g;
     float trail=pow(.5+.5*sin(d*563.+2.1*ink),4.)*.24+.11*ink;
     float gate=smoothstep(.31,.333,d)*(1.-smoothstep(.389,.541,d));
     vec3 glowOrb=mix(vec3(1.13,.697,.299),vec3(1.39,.256,.073),phaseGlow);
     vec3 disc=glowOrb*(trail*gate*.58+1.06*exp(-abs(d-.352)*689.)+.46*exp(-abs(d-.412)*430.));
     disc*=.311+.81*ink;
     vec3 mist=(cyan+vec3(.173,.086,.291))*exp(-abs(rim)*12.3);
     vec3 dir=normalize(vec3(-.783,.672,-.42));
     float lit=clamp(.23+dot(local/radius,dir.xy)*.832,0.,1.);
     vec2 lamp=local-radius*vec2(-.762,.648);
     vec3 sun=glowOrb*(exp(-13.1*length(lamp))*.71+exp(-67.*length(lamp))*2.9+
         .315*exp(-abs(lamp.y-.126*lamp.x)*581.-9.3*abs(lamp.x)));
     col+=mist*.28+glowOrb*exp(-abs(rim)*22.)*lit*lit*.763;
     float surface=1.-smoothstep(radius-.00073,radius+.00073,dist);
     float z=sqrt(max(.0,1.-dist*dist/(radius*radius)));
     vec3 n=vec3(local/radius,z);
     float v1=texture2D(cloud,n.xy*.357+.095*wind+.249).r;
     float v2=texture2D(cloud,n.xy*.953+.147*v1+.141*wind).g;
     float v3=texture2D(cloud,n.xy*2.83+.05*v1).b;
     float erosion=v1*.68+.36*v2+.176*v3;
     vec3 rock=mix(vec3(.003,.002,.013),vec3(.041,.023,.103),erosion*.704);
     rock+=glowOrb*(.346+.277*erosion)*pow(clamp(dot(dir,n)-.293+.219*(erosion-.53),0.,1.),1.32);
     rock+=vec3(.13,.115,.227)*pow(1.-z,4.)*(.38+.8*v1);
     col=mix(col+disc*step(.0,y),rock,surface);
     col+=disc*(1.-step(.0,y))*(.68+.32*lit);
     col+=glowOrb*(.074+lit*lit*1.94)*exp(-abs(rim)*282.)+sun;
     col+=vec3(.317,.376,.93)*exp(-abs(rim)*904.);
   }
   return col;
 }`
