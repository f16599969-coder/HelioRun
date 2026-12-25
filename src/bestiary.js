import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
// See qa/skin.cjs. Delta-coded triangle indices, quantized positions,
// normalized UVs and original vertex normals are stored in separate streams.
export function unpack(encoded){
 const packed=atob(encoded),src=new Uint8Array(packed.length)
 for(let i=0;i<src.length;i++)src[i]=packed.charCodeAt(i)
 return unzlibSync(src)
}
export function sculpture(encoded){
 const raw=unpack(encoded),head=new DataView(raw.buffer,raw.byteOffset,8)
 const n=head.getUint32(0,true),k=head.getUint32(4,true)
 const pos=new Float32Array(n*3),norm=new Int8Array(n*3),uv=new Uint16Array(n*2)
 const index=n>65535?new Uint32Array(k):new Uint16Array(k)
 for(let i=0;i<n;i++){
    const base=i+8
    for(let j=0;j<3;j++){
       const h=base+2*j*n
       pos[3*i+j]=((raw[h]|(raw[h+n]<<8))<<16>>16)/4096
       norm[3*i+j]=raw[base+(6+j)*n]
    }
    for(let j=0;j<2;j++){
       const h=base+(9+2*j)*n
       uv[2*i+j]=raw[h]|raw[h+n]<<8
    }
 }
 let off=8+13*n,last=0
 for(let i=0;i<k;i++){
    let delta=0,shift=0,byte
    do{byte=raw[off++];delta|=(byte&127)<<shift;shift+=7}while(byte&128)
    last+=(delta>>>1)^-(delta&1);index[i]=last
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(new T.BufferAttribute(index,1))
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 geo.setAttribute('normal',new T.BufferAttribute(norm,3,true))
 geo.setAttribute('uv',new T.BufferAttribute(uv,2,true))
 return geo
}
// Tangent space is reconstructed after deformation, so the light follows
// both the flex of the flukes and the twist of the dragon's spine.
export const surfaceFrame=`
 vec3 relief(vec3 N,vec3 P,vec2 U,vec3 texel,float strength){
   vec3 dx=dFdx(P),dy=dFdy(P);
   vec2 tx=dFdx(U),ty=dFdy(U);
   vec3 t0=cross(dy,N),t1=cross(N,dx);
   vec3 T=t0*tx.x+t1*ty.x,B=t0*tx.y+t1*ty.y;
   float scale=inversesqrt(max(1e-21,max(dot(T,T),dot(B,B))));
   vec3 n=texel*2.-1.;
   return normalize(N*n.z+strength*scale*(T*n.x+B*n.y));
 }
`
