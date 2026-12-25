import {nightRealm} from './night.js'
import {riftField} from './rift.js'
import * as T from 'three'
import {sylvan} from './sylvan.js'
import {meridian} from './meridian.js'
import {archon} from './archon.js'
import {afterglow} from './afterglow.js'
import {rng,clamp} from './noise.js'
import {zenith} from './zenith.js'
import {borders,doorDistance} from './course.js'
import {wyrm} from './wyrm.js'
import {caravan} from './caravan.js'
import {whaleBay} from './whaling.js'
import {metro} from './metro.js'
import {encounters} from './encounters.js'
import {createStorm} from './storm.js'
import {createCaldera} from './caldera.js'
import {createIsles} from './isles.js'
import cliffURL from '../assets/cliffs.png'
const tau=2*Math.PI
const v=new T.Vector3(),dummy=new T.Object3D()
function put(m,i,x,y,z,w,h,d,a,b,c){
 dummy.position.set(x,y,z);dummy.rotation.set(a,b,c)
 dummy.scale.set(w,h,d);dummy.updateMatrix()
 m.setMatrixAt(i,dummy.matrix)
}
function batch(root,g,mat,n){
 const m=new T.InstancedMesh(g,mat,n)
 m.frustumCulled=false;root.add(m);return m
}
function light(color){return new T.MeshBasicMaterial({color:new T.Color(...color)})}
function portal(scene,skies,map){
 const root=new T.Group();scene.add(root)
 const hue=new T.Color()
 const uni={t:{value:0},sky:{value:skies[1]},next:{value:1},power:{value:0},tex:{value:map}}
 const disc=new T.Mesh(new T.PlaneGeometry(3.35,3.35),new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,uniforms:uni,
   vertexShader:`varying vec2 q;varying vec3 P;
    void main(){q=position.xy;vec4 a=modelMatrix*vec4(position,1.);P=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}`,
   fragmentShader:`
   varying vec2 q;varying vec3 P;
   uniform float t,next,power;
   uniform sampler2D tex,sky;
   void main(){
     float r=length(q),a=atan(q.y,q.x);
     if(P.y<.0||r>1.6)discard;
     vec3 hue=next<.5?vec3(1.4,.64,.1):next<1.5?vec3(1.2,.077,.44):next<2.5?vec3(.16,.29,2.25):next<3.5?vec3(1.87,.187,.015):next<4.5?vec3(.022,.75,1.55):next<5.5?vec3(.87,.27,2.16):next<6.5?vec3(.08,2.,1.48):next<7.5?vec3(2.1,.943,.22):next<8.5?vec3(.93,2.1,.74):next<9.5?vec3(1.09,.306,2.8):next<10.5?vec3(.06,1.8,2.71):next<11.5?vec3(2.69,1.42,.29):next<12.5?vec3(.12,2.,1.5):next<13.5?vec3(2.6,.871,.162):vec3(1.92,1.22,.49);
     float d=abs(r-1.);
     vec2 uv=vec2(.5,.431)+vec2(.177,.48)*q*(.93+.14*r);
     float ang=a+.77*t-4.2*r;
     float noise=texture2D(tex,vec2(cos(ang),sin(ang))*.32+vec2(r*.62,r*1.7-t*.22)).r;
     float f=sin(a*7.+t*2.6-28.*r)+sin(12.*a-1.11*t+27.*r)+sin(17.*a-4.*t-44.*r);
     vec3 world=texture2D(sky,uv+.05*noise*vec2(cos(ang),sin(ang))).rgb;
     world+=.12*hue*noise;
     vec3 rim=hue*(.37+.96*pow(noise,1.2)+.27*f);
     world*=1.-smoothstep(.98,1.01,r);
     world+=rim*exp(-4.4*d)+hue*2.*exp(-17.*d);
     float fiber=exp(-124.*abs(1.-r+.033*f));
     world+=vec3(.88,1.,1.1)*(4.*exp(-90.*d)+fiber*2.2);
     world+=vec3(1.,.64,.26)*exp(-80.*abs(1.16-r-.014*f));
     gl_FragColor=vec4(world,(1.-smoothstep(1.05,1.49,r))*power);
   }`
 }))
 disc.renderOrder=2;root.add(disc)
 const wheel=new T.Group();root.add(wheel)
 const metal=new T.MeshStandardMaterial({color:0x7a4164,metalness:.73,roughness:.33})
 const rails=batch(wheel,new T.BoxGeometry(),metal,80)
 const pins=batch(wheel,new T.BoxGeometry(),light([3.1,1.55,.27]),80)
 for(let i=0;i<80;i++){
   const a=i/80*tau,R=i%5?1.102:1.126
   put(rails,i,R*Math.cos(a),R*Math.sin(a),-.013,i%5?.053:.137,.068,.114,0,0,a)
   put(pins,i,R*Math.cos(a),R*Math.sin(a),.048,i%5?.029:.11,.012,.015,0,0,a)
 }
 const spark=batch(root,new T.OctahedronGeometry(),light([1.72,1.78,1.93]),160)
 root.scale.setScalar(18.5)
 return (t,r,m)=>{
   const after=!!(r.dragon||r.mini)
   const delta=doorDistance(r)
   root.visible=!m&&(r.world<14||r.loop)&&delta<(after?352:539)
   if(!root.visible)return
   const z=r.s+delta
   uni.power.value=clamp(((after?352:530)-delta)/124)
   root.position.set(0,9,-z)
   root.scale.setScalar(18.5*(.02+.98*uni.power.value))
   uni.sky.value=skies[(r.world+1)%15];uni.next.value=(r.world+1)%15;uni.t.value=t
   wheel.rotation.z=t*.17
   for(let i=0;i<spark.count;i++){
     let a=i*5.352+t*(.73+Math.sin(i)*.22),R=1.022+.28*(.5+.5*Math.sin(i*17.13+.6*t))
     put(spark,i,R*Math.cos(a),R*Math.sin(a),Math.sin(i*.26+t)*.12,.002,.044,.002,0,0,a)
   }
   spark.instanceMatrix.needsUpdate=true
 }
}
function blossoms(scene){
 const group=new T.Group();scene.add(group)
 const rand=rng(9305), count=880
 const part=batch(group,new T.SphereGeometry(1,5,3),new T.MeshBasicMaterial({color:0xff97b8}),count)
 const lightMat=light([2.9,.72,.17])
 const shade=batch(group,new T.CylinderGeometry(.72,.5,1.5,8),lightMat,87)
 const rim=batch(group,new T.CylinderGeometry(.53,.44,.112,8),new T.MeshBasicMaterial({color:0x6e2117}),87)
 const core=batch(group,new T.OctahedronGeometry(),light([4.,2.7,.66]),87)
 const petals=[]
 for(let i=0;i<count;i++){
   petals.push([rand()*108-54,rand()*47,rand()*124,rand()])
   part.setColorAt(i,new T.Color().setRGB(.9+rand()*.85,.36+rand()*.7,.61+rand()*.66))
 }
 return (t,r)=>{
   group.visible=r.world===1
   if(!group.visible)return
   for(let i=0;i<count;i++){
     const [x,y,z,k]=petals[i],d=(z-r.s%124+124)%124
     let h=(y-t*(.63+k*.28)%47+47)%47,s=.055+.094*k
     const a=t*(1.8+k)+i
     put(part,i,x+Math.sin(t+i)*1.86,h,-r.s-d+17,s*.57,s*.127,s,a,Math.sin(a*.52),a*1.34)
   }
   part.instanceMatrix.needsUpdate=true
   for(let i=0;i<87;i++){
     let [x,y,z,k]=petals[i],d=(z*3-r.s%372+372)%372
     const a=(i%2?1:-1)*(23+Math.abs(x)*.84)+Math.sin(t*.51+i)*1.8,h=y+5+Math.sin(t+i)
     const w=(.46+k*.69)*clamp((372-d)/34)
     put(shade,i,a,h,-r.s-d+21,w,w,w,.0,t*.31,.05)
     put(rim,i,a,h-w*.74,-r.s-d+21,w,w,w,0,t*.31,.05)
     put(core,i,a,h-w*.86,-r.s-d+21,w*.13,w*.37,w*.13,0,t,.05)
   }
   for(const m of [shade,rim,core])m.instanceMatrix.needsUpdate=true
 }
}
function belt(scene,tex){
 const group=new T.Group();scene.add(group)
 const rnd=rng(405)
 const stone=new T.IcosahedronGeometry(1,2)
 const pos=stone.attributes.position
 for(let i=0;i<pos.count;i++){
   v.fromBufferAttribute(pos,i)
   v.multiplyScalar(.84+.147*Math.sin(v.x*6+v.z*3)*Math.cos(v.y*4+v.z)+.092*Math.cos(9*v.z+5*v.y))
   pos.setXYZ(i,v.x,v.y,v.z)
 }
 stone.computeVertexNormals()
 const mat=new T.ShaderMaterial({
   uniforms:{tex:{value:tex}},vertexShader:`
     varying vec3 P,N,L;
     void main(){
       vec4 p=instanceMatrix*vec4(position,1.);
       N=normalize(mat3(instanceMatrix)*normal);P=p.xyz;L=position;
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
   fragmentShader:`uniform sampler2D tex;
     varying vec3 P,N,L;
     void main(){
       if(P.y<0.)discard;
       vec3 V=normalize(cameraPosition-P);
       vec3 n=normalize(N);
       float rock=texture2D(tex,L.zy*.79+L.xy*.38).g;
       float l=dot(normalize(vec3(-.53,.54,-.43)),n);
       float rim=pow(1.-abs(dot(n,V)),3.7);
       vec3 col=(vec3(.013,.028,.063)*(.66+n.y*.41)+vec3(.08,.88,1.45)*pow(max(0.,l),2.))*pow(rock*1.97,2.8);
       col+=vec3(.035,.65,.91)*rim*(.6+.77*max(0.,l))*rock;
       col+=vec3(.32,.045,.52)*pow(max(0.,dot(n,normalize(vec3(.94,-.4,-.47)))),5.)*rock;
       float d=length(cameraPosition-P);
       col=mix(col,vec3(.026,.15,.224),1.-exp(-d*.00127));
       gl_FragColor=vec4(col,1.);
     }`})
 const rocks=batch(group,stone,mat,294)
 const boulders=[]
 for(let i=0;i<rocks.count;i++){
   const near=i<240
   const R=near?(.24+Math.pow(rnd(),4)*9):2+Math.pow(rnd(),4)*23
   let h=near?rnd()**1.6*92:rnd()*187-11
   const x=(i%2?1:-1)*(near?88+R*3.15+rnd()*79:133+R*3.25+rnd()*225)
   boulders.push([x,h,rnd()*804,R,rnd()*6.28])
 }
 // A curved procession of broken solar collectors with lit seams.
 const dark=new T.MeshStandardMaterial({color:0x213d5d,metalness:.76,roughness:.31})
 const plates=batch(group,new T.BoxGeometry(),dark,340)
 const pipes=batch(group,new T.BoxGeometry(),light([.08,1.72,2.36]),340)
 const tiles=[]
 for(let i=0;i<9;i++){
   let side=i%2?1:-1
   const z=borders[4]+150+i*441,R=135+rnd()*65
   for(let j=0;j<35;j++){
     const a=j*.075-.06
     if(j>22&&j<28||rnd()<.165)continue
     let x=side*(R*Math.cos(a)-R+167),y=R*Math.sin(a)
     if(Math.abs(x)<101&&y<105)continue
     tiles.push([x,y,z+side*x*.23,R*.069,(side===1?a:-a),rnd()])
   }
 }
 return (t,r)=>{
   group.visible=r.world===4&&riftField(r)<.63
   if(!group.visible)return
   const travel=r.s+(r.coreDrift||0)
   for(let i=0;i<rocks.count;i++){
     const [x,y,z,R,a]=boulders[i],d=(z-travel%804+804)%804
     const scale=R*clamp((804-d)/155)*clamp(d/57)
     put(rocks,i,x,y+Math.sin(.23*t+a)*2.7,-r.s-d+67,scale,scale*(1+a*.163),scale*.79,a+t*.044,t*.056+a,a)
   }
   let k=0
   for(const [x,y,s,radius,angle,seed] of tiles){
     const delta=s-travel
     if(delta>779||delta< -88)continue
     let w=radius*clamp((790-delta)/99)
     put(plates,k,x,y,-r.s-delta,w*(1.56+seed),w,15,.17,.34,angle)
     put(pipes,k,x+2.8,y-1.26,-r.s-delta+7.41,w*(1.55+seed),.61,1.07,.17,.34,angle);k++
   }
   plates.count=pipes.count=k
   for(const m of [rocks,plates,pipes])m.instanceMatrix.needsUpdate=true
 }
}
export function realms(scene,map,skies){
 // Stage tags let the renderer find the real, still hidden meshes without
 // advancing the simulation or making a second copy of the level.
 function stage(w,build,...args){
   const first=scene.children.length
   const update=build(scene,...args)
   for(let i=first;i<scene.children.length;i++)scene.children[i].userData.arrival=w
   return update
 }
 const midnight=nightRealm(scene,map,skies[15])
 const last=afterglow(scene,map,skies),enclave=stage(12,sylvan,map,skies[12]),equator=stage(13,meridian),eclipse=stage(14,archon,map,skies[14])
 const garden=stage(1,createIsles,map,skies[1]),petals=stage(1,blossoms)
 const texture=scene.userData.minerals||new T.TextureLoader().load(cliffURL)
 texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping
 const dragon=stage(8,wyrm,map,skies[8]),desert=stage(7,caravan,map),north=stage(6,whaleBay,map),trains=stage(2,metro),quests=encounters(scene,map)
 const city=stage(2,createStorm,map),lava=stage(3,createCaldera,map)
 const skyRing=stage(5,zenith),orbit=stage(4,belt,texture),door=stage(-1,portal,skies,map)
 return (t,r,m,cam)=>{
   midnight(t,r,m,cam);last(t,r,m,cam);enclave(t,r,m);equator(t,r,m);eclipse(t,r,m,cam)
   skyRing(t,r);city(t,r,r.world===2);lava(t,r,r.world===3)
   garden(t,r,r.world===1);petals(t,r);orbit(t,r);door(t,r,m)
   trains(t,r,m);quests(t,r,m);north(t,r,m);desert(t,r,m);dragon(t,r,m)
 }
}
