// One view-space angular metric for the dome, cliff haze and reflected camera.
// The lunar arc in sylvan.png is about 251 px across. A low-order radial
// correction removes the small azimuthal error of its painted silhouette.
export const projectionGLSL=`
vec2 projectedOrb(vec2 pano,vec3 rd,bool forest){
   vec3 origin=forest?vec3(.177,.294,-1.):vec3(.16,.275,-1.);
   vec2 center=forest?vec2(1083.5/1672.,1.-149.5/941.):vec2(.589,.750);
   vec3 a=mat3(viewMatrix)*origin,b=mat3(viewMatrix)*rd;
   vec2 u=normalize((mat3(viewMatrix)*vec3(0.,1.,0.)).xy);
   vec2 v=b.xy/max(.05,-b.z)-a.xy/max(.05,-a.z);
   vec2 r=vec2(dot(v,vec2(u.y,-u.x)),dot(v,u));
   float rho=length(r);
   vec2 n=r/max(.0001,rho);
   float c=n.x*n.x-n.y*n.y,s=2.*n.x*n.y;
   float delta=2.116*c+1.507*s+.761*(c*c-s*s)+.54*s*c;
   float f=forest?1.132*(1.+delta/125.548*smoothstep(.01,.087,rho)):1.05;
   vec2 local=center+r*vec2(941./1672.,1.)*f;
   float w=forest?1.-smoothstep(.145,.411,rho):1.-smoothstep(.149,.318,rho);
   return mix(pano,local,w);
}
`
