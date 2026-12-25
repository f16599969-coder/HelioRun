import * as T from 'three'

export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const mix=(a,b,x)=>a+(b-a)*x
export const smooth=x=>x*x*(3-2*x)
export function rng(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
const rnd=rng(19770822)
const v=Float32Array.from({length:256*256},rnd)
export function noise(x,y,mask=255){
  let i=Math.floor(x),j=Math.floor(y)
  let a=smooth(x-i),b=smooth(y-j),ii=(i+1)&mask,jj=((j+1)&mask)<<8
  i&=mask;j=(j&mask)<<8
  return mix(mix(v[i+j],v[ii+j],a),mix(v[i+jj],v[ii+jj],a),b)
}
// Seamless noise octaves. The green and blue channels hold the surface gradient.
export function noiseMap(){
  const size=512,N=size*size,heights=new Float32Array(N),data=new Uint8Array(N*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=y*size+x
    let r=0,a=0,weight=.44
    for(let j=4;j<=256;j*=2){
      const n=noise(x*j/size,y*j/size,j-1)
      r+=n*weight
      a+=Math.abs(n*2-1)*weight
      weight*=.57
    }
    heights[k]=r
    data[k*4]=255*clamp(r)
    data[k*4+3]=255*clamp(a)
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=y*size+x
    data[k*4+1]=255*clamp(.5+8*(heights[y*size+((x+1)&511)]-heights[y*size+((x+511)&511)]))
    data[k*4+2]=255*clamp(.5+8*(heights[(k+size)%N]-heights[(k+N-size)%N]))
  }
  const map=new T.DataTexture(data,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipMapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
export const hazeGLSL=`
vec3 air(vec3 col,vec3 p){
 vec3 ray=p-cameraPosition;
 float d=length(ray);
 float h=max(0.,p.y);
 float amount=1.-exp(-d*(.00115+.00166*exp(-.057*h)));
 float sun=pow(max(0.,-normalize(ray).z),16.);
 vec3 fog=mix(vec3(.056,.157,.236),vec3(.81,.349,.125),sun);
 fog+=vec3(.55,.42,.27)*exp(-.065*h)*(.063+.937*sun);
 fog=mix(fog,vec3(.48,.29,.193),smoothstep(50.,220.,h)*.4);
 return mix(col,fog,amount);
}`
