// World heights in metres. The centre has a gently rolling floor, and the
// same wind ridges grow into long, asymmetrical dunes on the flanks.
const {sin,cos,sqrt,abs,max,min}=Math
// The full steering range is shared with the generator. Leave space for
// banked wings, the chase camera at full yaw, and the scorpion's pincers.
export const lunarRange=[63,85]
export const lunarEdge=free=>lunarRange[+!!free]+(free?15:28)
export const lunarFloorEdge=Math.max(lunarEdge(true),lunarEdge(false))+5
function ease(a,b,x){let t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
function curl(p){
 p+=.473*(1-cos(p))
 const a=1.167-sqrt(.53-.5*cos(p))
 return a*(.89+.11*a)
}
export function relief(x,s){
 const z=s-36600
 const p=abs(x+6.4*sin(.032*z)+2.72*sin(.061*z+.07*x))
 const bend=1.216*sin(.019*z+.015*x)+.39*cos(.031*z-.013*x)
 const broad=curl(.038*x-.016*z+bend+.464*sin(.041*x+.012*z))
 const fan=curl(.065*x+.03*z+.592*sin(.037*x-.023*z)+.76*bend)
 const skirt=.094*sin(z*.166+x*.13)+.075*sin(x*.37-.061*z)+.095*cos(.055*z-.062*x)
 return skirt-.105+ease(14,56,p)*(.62+fan*6.5+broad*6.2)+ease(35,125,p)*(broad*19+fan*7.85+2.6)+ease(101,214,p)*(11*fan+19*broad)
}
export function sandClearance(x,s){
 const front=relief(x,s+2.61),rear=relief(x,s-2.22)
 return max(.67,front+.56,rear+.76,relief(x-3,s-1.32)+.67,relief(x+3,s-1.32)+.67,relief(x,s-10.8)-1.4)
}
export const reliefGLSL=`
float curl(float p){
  p+=.473*(1.-cos(p));
  float a=1.167-sqrt(.53-.5*cos(p));
  return a*(.89+.11*a);
}
float heightAt(vec2 loc){
  float x=loc.x,z=loc.y;
  float p=abs(x+6.4*sin(.032*z)+2.72*sin(.061*z+.07*x));
  float bend=1.216*sin(.019*z+.015*x)+.39*cos(.031*z-.013*x);
  float broad=curl(.038*x-.016*z+bend+.464*sin(.041*x+.012*z));
  float fan=curl(.065*x+.03*z+.592*sin(.037*x-.023*z)+.76*bend);
  float skirt=.094*sin(z*.166+x*.13)+.075*sin(x*.37-.061*z)+.095*cos(.055*z-.062*x);
  return skirt-.105+smoothstep(14.,56.,p)*(.62+fan*6.5+broad*6.2)+smoothstep(35.,125.,p)*(broad*19.+fan*7.85+2.6)+smoothstep(101.,214.,p)*(11.*fan+19.*broad);
}`
