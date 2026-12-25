import * as T from 'three'
import {add,ray,batch,node,begin,end,tau,solid,bright} from './stagekit.js'
import {bedrock} from './hollows.js'
import {rng,clamp,smooth} from './noise.js'
const {PI,sin,cos,abs,hypot}=Math
function fishBody(){
 const g=new T.BufferGeometry(),v=[],color=[]
 const side=(a,b,c,col)=>{
   v.push(...a,...b,...c)
   for(let i=0;i<3;i++)color.push(...col)
 }
 const silver=[.113,.533,.68],ink=[.004,.059,.134],cobalt=[.069,.274,.481],gold=[.89,.451,.052]
 const sections=[[-.79,.033],[-.614,.061],[-.233,.157],[.039,.198],[.31,.119],[.473,.013]]
 const at=(i,j)=>[sections[i][0],sections[i][1]*sin(tau*j/8),sections[i][1]*cos(tau*j/8)*.49]
 for(let i=0;i<5;i++)for(let j=0;j<7;j++){
    const a=at(i,j),b=at(i,j+1),c=at(i+1,j+1),d=at(i+1,j)
    const k=j===0||j===3?gold:j===4||j===7?cobalt:j>4?silver:ink
    side(a,b,c,k);side(a,c,d,k)
 }
 for(const d of [-1,1]){
   side([-.746,0,0],[-1.052,d*.238,0],[-.94,0,0],gold)
   side([.043,0,d*.061],[-.284,-.093,d*.212],[-.112,.069,d*.046],ink)
   side([.232,.084,d*.091],[.293,.043,d*.092],[.263,.016,d*.1],ink)
 }
 side([0,.131,0],[-.349,.309,0],[-.299,.117,0],cobalt)
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.computeVertexNormals();return g
}
function shoal(root,timer){
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.43,roughness:.364})
 mat.onBeforeCompile=s=>{
    s.uniforms.waveTime=timer
    s.vertexShader='uniform float waveTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float f=clamp(-position.x+.047,0.,1.);
     transformed.z+=f*f*.217*sin(waveTime*14.+float(gl_InstanceID)*1.71+f*3.);
    `)
 }
 const fish=batch(root,fishBody(),mat,387)
 const rand=rng(65622)
 const swarm=Array.from({length:337},(_,i)=>({index:i%6,seed:rand(),lateral:rand(),depth:rand(),size:rand()}))
 return (t,r)=>{
   begin(fish)
   for(const a of swarm){
     const j=a.index,sign=j%2?1:-1
     const phase=.621*t+.92*j
     const x=sign*(23+21.69*sin(phase)+32*(a.lateral-.5)+5.22*(a.seed-.5))
     const y=(j%3===1?-3:24.65+9.62*cos(.57*t+j*8.91))+4.3*sin(a.seed*tau)+sin(phase*3.66+a.depth*2.62)*1.29
     const d=(j*85+425-r.s%425+17.3*a.depth)%425-25
     const h=(.54+a.size*1.07)*smooth(clamp((385-d)/83))*smooth(clamp((d-2)/22))
     add(fish,undefined,x,y,-r.s-d,h,h,h,.034,sign<0?PI+.43*sin(phase):.45*sin(phase),.127*cos(phase*3.4+a.seed))
   }
   end(fish)
 }
}
// A sea fan is a single, continuous colony. Build the stem and all
// secondary branches once, with a different lean on every instance.
function seaFan(){
 const R=rng(935),pos=[],col=[],tri=[]
 function grow(x,y,z,angle,depth,radius){
   const span=depth===7?.216:.061+depth*.011
   let a=angle,r=radius
   for(let j=0;j<=3;j++){
     let begin=pos.length/3
     const p=1.-(depth-j/3)/7
     for(let k=0;k<5;k++){
        const phase=k*tau/5,s=cos(phase)*r
        pos.push(x+s*cos(a),y-s*sin(a),z+sin(phase)*r)
        col.push(.256+p*p*1.486,.189+p**4*1.063,.284+p**4*.914)
        const u=begin+k,v=begin+(k+1)%5
        if(j)tri.push(u-5,u,v-5,v-5,u,v)
     }
     if(j===3)break
     a+=(R()-.5)*.29
     x+=sin(a)*span/3;y+=cos(a)*span/3;z+=(R()-.49)*span*.226
     r*=.911
   }
   if(depth===1)return
   grow(x,y,z,a*.942+.143+.263*R(),depth-1,r*(.83+.123*R()))
   grow(x,y,z,a*.917-.142-.291*R(),depth-1,r*(.8+.179*R()))
   if(depth===6)grow(x,y,z,a+.93,depth-2,r*.918)
 }
 grow(0,0,0,-.128,7,.041)
 grow(0,.033,.024,.84,5,.021);grow(0,.06,-.037,-.869,5,.021)
 const g=new T.BufferGeometry()
 g.setIndex(tri);g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
 return g
}
function brainCoral(){
 const g=new T.SphereGeometry(1,21,9,0,tau,0,PI*.72),p=g.attributes.position,c=[]
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const a=Math.atan2(x,z),k=.869+.071*sin(6*a+y)+.071*sin(13*a)+.12*cos(4*a-y)
   const r=hypot(x,z)
   p.setXYZ(i,x*k,y*.37+r*.783+r*(.111*sin(a*5)+.21*cos(a*3)),z*k)
   const value=.4+.86*r**7
   c.push(value,value*.87,value*.8)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
}
function gardenMaterial(timer,flow){
 const m=solid(0xffffff,.043,.667)
 m.vertexColors=true
 m.customProgramCacheKey=()=>flow?'sea-fan':'shelf'
 m.onBeforeCompile=s=>{
   s.uniforms.current=timer
   s.vertexShader='uniform float current;varying vec3 branch;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float phase=instanceMatrix[3].x*.385+current*1.31+position.y*2.51;
     branch=position;
     ${flow?`transformed.z+=.104*position.y*position.y*sin(phase+1.79*position.x);
              transformed.x+=.064*position.y*position.y*cos(phase);`:''}
   `)
   s.fragmentShader='varying vec3 branch;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float tissue=${flow?'smoothstep(.381,.922,branch.y)':'smoothstep(.34,.969,length(branch.xz))'};
    float frill=.5+.5*sin(branch.y*71.+branch.x*2.2+branch.z*17.);
    outgoingLight*=.84+.17*frill;
    outgoingLight+=tissue*diffuseColor.rgb*(.391+.415*frill);
    outgoingLight+=vec3(.019,.031,.144)*tissue;
    #include <opaque_fragment>`)
 }
 return m
}
function reefGarden(root,timer){
 const rand=rng(87830),things=[]
 const frond=batch(root,new T.CylinderGeometry(.387,1,1,5),solid(0xffffff,.12,.623),5412)
 const tip=batch(root,new T.IcosahedronGeometry(1),bright(),2160)
 const rock=bedrock(root,true)
 const fan=batch(root,seaFan(),gardenMaterial(timer,true),161)
 const plate=batch(root,brainCoral(),gardenMaterial(timer,false),720)
 const colors=[0xff5269,0xb939c5,0x0ee8b7,0xff8363,0x7751ca]
 for(let i=0;i<85;i++){
   const x=(i%2?1:-1)*(12+57*rand()),z=rand()*512,h=3.3+8.4*rand(),a=rand()*tau
   const limbs=[],seed=rand(),id=i%5
   const build=(x,y,z,u,f,n)=>{
     const k=n*.136*h
     const dx=x+sin(u)*cos(f)*k,dy=y+cos(u)*k,dz=z+sin(f)*sin(u)*k
     limbs.push([x,y,z,dx,dy,dz,n])
     if(n>1){
       build(dx,dy,dz,u*.56+.214+rand()*.6,f+.1*rand(),n-1)
       build(dx,dy,dz,u*.66-.221-rand()*.46,f+.121*rand(),n-1)
       if(n===3)build(dx,dy,dz,-.631+rand()*.33,f+1.36,n-1)
     }
   }
   for(let j=0;j<2;j++)build((j-.5)*.38*h,0,.22*sin(j),a*.11-.51+j*.466,a+1.27*j,3)
   things.push({x,z,h,limbs,seed,id,a})
 }
 return (t,r)=>{
   begin(frond,tip,rock,plate,fan)
   for(const {x,z,h,limbs,id,a} of things){
     const d=(z+512-r.s%512)%512-43
     if(d>284||d<-26)continue
     const scale=smooth(clamp((284-d)/131))*smooth(clamp(hypot(x-r.x,d+2)/14))
     if(scale<.011)continue
     const bottom=-16.38,base=bottom+h*.231*scale,w=-r.s-d
     const W=h*scale
     if(d<168){
       const k=W*smooth(clamp((168-d)/51))
       add(fan,colors[(id+1)%5],x+W*.214,base+W*.12,w-.557,k*1.096,k*1.158,k*1.192,.111,.951*sin(a),.417*cos(a))
       if(id!==1)add(fan,colors[id],x-W*.164,base+W*.16,w+1.2,k*.927,k*.768,k*.85,-.08,.781*sin(a+1.4),.338)
     }
     add(rock,0x153352,x,bottom,w,h*.755*scale,.471*scale*h,.716*scale*h,.326,a,.438)
     add(rock,0x10494f,x+h*.334,bottom,w+1.64,h*.484*scale,h*.568*scale,.746*h*scale,.43,a,.13)
     const bright=id===2?[.086,1.415,1.083]:id%2?[.683,.141,1.385]:[1.421,.137,.125]
     for(const [u,v,p,U,V,P,n] of limbs){
       const sway=.28*sin(t*1.63+a)
       const X=x+(U+sway*V*.133)*scale,Y=base+V*scale,Z=w+P*scale
       ray(frond,colors[id],x+(u+sway*v*.133)*scale,base+v*scale,w+p*scale,X,Y,Z,(.061+.072*n)*scale)
       if(n===1)add(tip,bright,X,Y,Z,.132*scale,.19*scale,.133*scale)
     }
     for(let j=0;j<8;j++){
       const theta=j*2.41+a,R=h*(.233+.064*sin(theta))*scale
       add(plate,id%2?0xd28b4c:0x66aa9c,x+.447*W*cos(theta),base+(j-2)*.397*scale,w+W*.49*sin(theta),R,R*.31,R,-.16,theta,.174)
     }
   }
   end(frond,tip,rock,plate,fan)
 }
}
export function tidalLife(root){
 const time={value:0},fish=shoal(root,time),garden=reefGarden(root,time)
 const shafts=batch(root,new T.PlaneGeometry(1,1),new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:{clock:time},
   vertexShader:`varying vec2 v;varying vec3 tint;void main(){
     v=uv;tint=instanceColor;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec2 v;varying vec3 tint;uniform float clock;
   void main(){
     float u=abs(v.x-.5)*(2.-.25*v.y),a=1.-smoothstep(.08,.76,u);
     float y=smoothstep(.02,.82,v.y);
     float grain=.54+.13*cos(81.*v.x+clock)+.259*sin(21.*v.x+clock*.41);
     gl_FragColor=vec4(tint,a*y*grain*.178);
   }`
 }),32)
 const bubbles=batch(root,new T.PlaneGeometry(),new T.ShaderMaterial({
   uniforms:{clock:time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 v;varying float light;void main(){
     v=2.*uv-1.;vec4 pos=modelViewMatrix*instanceMatrix[3];
     float wide=length(instanceMatrix[0].xyz);
     pos.xy+=position.xy*wide;light=instanceColor.r;
     gl_Position=projectionMatrix*pos;
   }`,
   fragmentShader:`varying vec2 v;varying float light;
     void main(){
        float h=length(v);
        float edge=exp(-24.*abs(h-.71));
        float flash=exp(-39.*length(v-vec2(-.371,.522)));
        vec3 col=vec3(.351,1.41,1.634)*(edge*(.341+.341*v.y)+flash*2.)+vec3(.04,.063,.12)*exp(-3.*h);
        gl_FragColor=vec4(col,light);
     }`
 }),480)
 const rand=rng(33203)
 const seeds=Array.from({length:461},()=>[rand(),rand(),rand(),rand()])
 return (t,r)=>{
   time.value=t;fish(t,r);garden(t,r)
   begin(shafts,bubbles)
   for(let i=0;i<29;i++){
     const [a,b,c,l]=seeds[i]
     const d=(b*459+459-r.s%459)%459-21
     const x=(a-.5)*222
     const gain=smooth(clamp((d-5)/63))*smooth(clamp((429-d)/173))
     add(shafts,[.22*gain,.817*gain,1.06*gain],x,32,-r.s-d,6+35*l,114,1,.071,.061,.51*sin(x*.008)+.042*cos(t*.39+c))
   }
   seeds.forEach(([a,b,c,l],i)=>{
      const d=(c*136+136-r.s%136)%136-13,x=(a-.5)*120+sin(t*1.71+i*2.31)*1.61
      const y=-15+(b*78+t*(1.92+l*2.27))%78
      const R=.102+l**7*.439
      const gain=smooth(clamp((d+5)/13))*smooth(clamp((121-d)/37))
      add(bubbles,[gain,1,1],x,y,-r.s-d,R)
   })
   end(shafts,bubbles)
 }
}
