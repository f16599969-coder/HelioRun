import {lunarFloorEdge} from './relief.js'
// A field of worn basins. Each rim fades before its cell boundary, so it
// remains stationary across long runs including the free-flight wrap.
export const pocks=`
 vec3 impact(vec2 p){
   vec2 cell=floor(p);
   vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
   seed+=dot(seed,seed.zxy+21.763);
   vec3 k=fract((seed.xxy+seed.yzz)*seed.zyx);
   vec2 f=(fract(p)-.272-.456*k.xy);
   f.x+=.119*f.y;
   float r=length(f)/( .078+.12*k.z );
   float worn=smoothstep(.06,.26,k.z);
   float inside=(1.-smoothstep(.54,1.,r))*worn;
   float bank=max(0.,1.-abs(r-1.)*3.67);
   float ejecta=bank*bank*worn;
   vec2 u=f/max(.003,length(f));
   return vec3(inside,ejecta,dot(u,vec2(.846,-.533)));
 }`

export const lunarHeight=`
float basin(vec2 coord,vec4 a,vec4 b){
  float height=-4.35+3.51*a.r+1.01*b.a+.33*b.g;
  float shoulder=smoothstep(${lunarFloorEdge.toFixed(1)},293.+42.*sin(coord.y*.009+3.*a.g),abs(coord.x));
  vec3 crater=impact((coord+3.6*b.rg)*.01431);
  height+=.36*crater.y-1.96*crater.x;
  height=min(-1.08,height)+shoulder*(14.+max(0.,a.r-.31)*86.+22.*b.a);
  return height;
}
`
// Ground positions advance by multiples of four metres. Its three
// neighbouring vertices interpolate in exactly the same triangle as the scan.
export const footContact=`
uniform sampler2D noiseMap;
${pocks}
${lunarHeight}
float gridSample(vec2 p){
   return basin(p,texture2D(noiseMap,p*.00111),texture2D(noiseMap,p*.0065));
}
float footprint(vec2 p){
   vec2 stride=vec2(1408./264.,4.);
   vec2 t=p/stride,o=stride*floor(t),uv=fract(t);
   if(uv.x+uv.y>1.){o+=stride;stride=-stride;uv=1.-uv;}
   return gridSample(o)*(1.-uv.x-uv.y)+gridSample(o+vec2(stride.x,0.))*uv.x+gridSample(o+vec2(0.,stride.y))*uv.y;
}`
