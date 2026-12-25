import * as T from 'three'
import {node,batch,add,ray,begin,end,gateGlow,solid,light,bright,fading,tau} from './stagekit.js'
import {clamp,smooth} from './noise.js'
import {trains} from './missions.js'
const {sin,cos,PI}=Math
const cyan=[.044,1.214,3.31],pink=[3.63,.044,.472],mint=[.048,3.05,1.36],ivory=[1.55,1.62,2.27]
const signs=[['绯 雨','RAIN   /   01'],['深 蓝','BLUE HOUR'],['夜 航','NIGHT RAIL'],['浮 光','FIREFLY'],['天 街','SKYLINE'],['星 港','STARPORT']]
function signsByTheRail(root){
 // A single, mipmapped sign atlas, redrawn at load to use the system CJK face.
 const c=document.createElement('canvas');c.width=1536;c.height=1024
 const g=c.getContext('2d')
 signs.forEach(([text,small],i)=>{
    g.save();g.translate(256*i,0);g.fillStyle='#03071a';g.fillRect(0,0,256,1024)
    const accent=i%2?'#10eaff':'#ff1960'
    g.strokeStyle=accent;g.shadowColor=accent;g.lineWidth=5;g.shadowBlur=13
    for(const d of [12,24])g.strokeRect(d,d,256-d*2,1024-d*2)
    for(let j=0;j<14;j++){g.fillStyle=accent;g.fillRect(44+j*12,94,5,j%3?28:49)}
    g.textAlign='center';g.textBaseline='middle'
    g.font='italic 900 162px "STKaiti","Kaiti SC","KaiTi","Microsoft YaHei",sans-serif'
    text.split(' ').forEach((a,k)=>{
       g.save();g.translate(122,317+k*235);g.scale(1,1.21)
       g.shadowBlur=32;g.strokeText(a,0,0,177);g.shadowBlur=10;g.fillStyle='#f4fbff';g.fillText(a,0,0,177);g.restore()
    })
    g.lineWidth=6
    for(let k=0;k<3;k++){
       const h=715+k*29
       g.beginPath();g.moveTo(65,h+24);g.lineTo(128,h);g.lineTo(191,h+24);g.stroke()
    }
    g.font='bold 28px Arial';g.fillStyle=accent;g.fillText(small,128,880,176)
    g.lineWidth=3;g.strokeRect(57,927,142,5)
    g.restore()
 })
 const atlas=new T.CanvasTexture(c);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
 const mat=new T.ShaderMaterial({
   uniforms:{art:{value:atlas},time:{value:0}},
   vertexShader:`varying vec2 v; varying float d;
     void main(){
       vec4 p=instanceMatrix*vec4(position,1.);d=length(cameraPosition-p.xyz);
       v=vec2((.006+uv.x*.988+instanceColor.x)/6.,uv.y);
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
   fragmentShader:`varying vec2 v;varying float d;uniform sampler2D art;uniform float time;
    void main(){
       vec3 c=texture2D(art,v).rgb;
       float scan=pow(max(.0,cos(v.y*9.42-time*2.65)),13.);
       gl_FragColor=vec4(mix(c*(1.82+scan*1.31),vec3(.031,.033,.126),smoothstep(110.,490.,d)),1.);
    }`
 })
 const panels=batch(root,new T.PlaneGeometry(),mat,7)
 const frames=batch(root,new T.BoxGeometry(),solid(0x293650),22)
 return (t,r)=>{
   mat.uniforms.time.value=t;begin(panels,frames)
   const id=Math.floor(r.s/125)
   for(let i=id;i<=id+4;i++){
      const s=i*125+53,d=s-r.s
      if(d< -21||d>512)continue
      const side=i%2?1:-1,x=side*(43.6+sin(i*9.7)*3.5),y=26+sin(i*3.326)*6
      const h=clamp((516-d)/110),yaw=-side*.433
      const index=(i+2*Math.floor((r.s+d-6950)/1620)+6)%6
      add(panels,[index,0,0],x,y,-s,10.2*h,39.6*h,1,0,yaw)
      add(frames,undefined,x+side*.44,y,-s-.89,10.6*h,40.1*h,1.74,0,yaw)
      for(const k of [-1,1])add(frames,undefined,x+side*10,y+k*15.48*h,-s,22*h,1.45*h,1.49,0,0,k*side*.137)
   }
   end(panels,frames)
 }
}
export function metro(scene){
 const root=node(scene,null,null,'夜航 · 霓光天街')
 const ads=signsByTheRail(root)
 const car=node(root),body=batch(car,new T.BoxGeometry(),solid(0xffffff,.77,.268),126)
 const strip=batch(car,new T.BoxGeometry(),light(),474),wire=batch(car,new T.CylinderGeometry(1,1,1,6),light(),100)
 const air=batch(car,new T.OctahedronGeometry(),bright(),210)
 const drum=batch(car,new T.CylinderGeometry(1,1,1,14),solid(0xffffff,.56,.34),64)
 const halo=gateGlow(car),sets=[body,strip,wire,drum,air]
 return (t,r,menu)=>{
    root.visible=r.world===2
    if(!root.visible)return
    ads(t,r)
    const a=trains.find(a=>a.s>r.s-455&&a.s<r.s+957)
    car.visible=!!a
    if(!a)return
    const side=Math.sign(a.x),x=side*33.24,y=a.y+2.49+.46*sin(3*t),d=a.s-r.s
    const m=r.mission,hack=!!m.hacks[a.i],col=hack?mint:cyan
    const scale=clamp((960-d)/200)*clamp((455+d)/120)
    const signal=clamp((544-d)/86)*clamp((d+10)/40)
    const z=-r.s-Math.max(-104,d*.29+26),f=5.67*scale
    begin(...sets)
    for(let i=0;i<8;i++){
        const p=z+25.85*i,dy=y+.24*sin(t*3.8-.52*i)
        if(p> -r.s+34)break
        add(body,0x38466a,x,dy,p,6.95*scale,5.86*scale,24.4)
        add(body,0x111934,x,dy+.26,p,7.18*scale,3.82*scale,24.1)
        add(body,0xd1ccda,x,dy-2.51*scale,p,7.35*scale,1.14*scale,23.89)
        add(body,0x7b85a8,x,dy+2.54*scale,p,7.39*scale,1.18*scale,23.89)
        add(body,0x171b32,x,dy+3.41*scale,p,4.68*scale,.64*scale,13.3)
        add(body,0x101428,x,dy-3.26*scale,p,4.96*scale,1.04*scale,18.94)
        add(body,0x111927,x,dy,p+12.4,5.28*scale,4.23*scale,2.5)
        for(let k of [-1,1]){
           add(strip,k>0?col:hack?mint:pink,x-side*3.74*scale,dy+k*2.34*scale,p,.121*scale,.227*scale,23.76)
           add(drum,0x152845,x,dy-3.3*scale,p+k*8.46,1.52*scale,7.17*scale,1.52*scale,0,0,1.571)
           add(drum,0x43e3ff,x-side*3.6*scale,dy-3.36*scale,p+k*8.46,.89*scale,.23*scale,.89*scale,0,0,1.571)
           add(strip,col,x+side*k*3.01*scale,dy+2.92*scale,p,.242*scale,.216*scale,22.4)
        }
        for(let j=0;j<8;j++){
           const u=p+(j-3.5)*2.886
           add(strip,(i+j)%5?col:ivory,x-side*3.605*scale,dy+.35*scale,u,.124*scale,1.74*scale,2.43)
           add(body,0x162038,x-side*3.72*scale,dy-.18*scale,u-.39,.16*scale,1.06*scale,.866,0,0,.184*sin(j))
           add(strip,hack?mint:pink,x-side*3.73*scale,dy-2.88*scale,u,.13*scale,.109*scale,2.5)
        }
    }
    for(let k of [-1,1]){
       add(body,0x222645,x+k*2.4*scale,y-5.16*scale,-r.s-276,.896*scale,1.15*scale,693)
       add(strip,col,x+k*2.36*scale,y-4.69*scale,-r.s-276,.983*scale,.246*scale,693)
    }
    const show=!menu&&!r.free&&!hack&&d>0&&signal>0
    halo.mesh.visible=show
    if(show){
       const anchor=-r.s-Math.min(47,d*.49+5)
       const charge=m.railCharge,sz=signal*(11.4+charge*.92)
       halo.mesh.position.set(a.x,a.y,anchor);halo.mesh.scale.setScalar(sz)
       halo.u.time.value=t;halo.u.power.value=signal*(.42+.48*charge)
       halo.u.tint.value.setRGB(.091,1.9,1.66)
       for(let k=0;k<7;k++){
          const angle=k*tau/7+1.5*t
          ray(wire,k%2?cyan:mint,x-side*3.71,y-2+4*charge,Math.min(z+39,anchor-19),a.x+7.64*cos(angle),a.y+7.64*sin(angle),anchor,.041*signal)
       }
       if(charge>0)ray(wire,ivory,r.x,r.y,-r.s-2,x-side*3.9,y,Math.min(z+39,anchor-19),charge*.119)
    }
    for(let k=0;k<152;k++){
       const u=(k*.618+t*.77)%1
       add(air,k%3?col:ivory,x+side*(2.4*sin(32.83*k)-3.1),y+4.61*sin(56.17*k),-r.s-u*210,.066*scale,.067*scale,(1-u)*f)
    }
    end(...sets)
 }
}
