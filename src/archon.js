import {riftField} from './rift.js'
import * as T from 'three'
import {node,batch,begin,end,add,ray,bright,solid,light,pulsePlane,tau,gateGlow} from './stagekit.js'
import {clamp,rng,smooth} from './noise.js'
import {strikeView} from './strike-view.js'
import {toWorld} from './rahu.js'
import {gildedMask,irisCrown} from './visage.js'
import {handAxes,elbow,brokenPose,rahuPose} from './mudra.js'
const {sin,cos,abs,max,min,PI}=Math
const gold=0xe7a446,bronze=0x99532d,dark=0x252339,star=0xffdb87,jade=0x22747b,ferric=0x552822
const flame=[3.05,.842,.099],glaze=[.14,2.16,2.84],golden=[2.96,1.43,.28],ruby=[3.57,.096,.043]
function sacred(root,mat){
 // The mask halves part along the central ridge, exposing the eclipse.
 const rings=[],crest=node(root),face=node(root)
 const box=new T.BoxGeometry(),disc=new T.SphereGeometry(1,24,14)
 function petals(parent,pts,depth,radius){
    const shape=new T.Shape()
    pts.forEach(([x,y],j)=>j?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath()
    const g=new T.ExtrudeGeometry(shape,{depth,bevelThickness:radius,bevelSize:radius,bevelSegments:2})
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.12,uv.getY(i)*.12)
    return batch(parent,g,mat,78)
 }
 const spikes=petals(crest,[[-.26,0],[-1.48,2.2],[-.72,3.8],[0,9.36],[.72,3.8],[1.48,2.2],[.26,0]],.61,.13)
 const head=batch(crest,disc,mat,57),shell=batch(crest,box,mat,206)
 const line=batch(crest,box,bright(),257)
 const path=batch(crest,new T.TorusGeometry(1,.038,7,80),mat,71)
 const eye=batch(crest,disc,bright(),16)
 add(head,dark,0,5,0,10,12.74,8.1)
 add(head,0x213237,0,8.47,.7,9.8,9,7.8)
 add(head,dark,0,-3,0,11,8.4,6)
 add(head,bronze,0,-6,-1,13.23,4.6,6)
 for(const s of [-1,1]){
    for(let i=0;i<6;i++){
       const a=.162+i*.28
       add(spikes,i%2?bronze:gold,s*8.52*sin(a),9+8.22*cos(a),1,1.04,1.29+.23*cos(4*a),1,0,0,-a*s)
       add(spikes,i%2?star:gold,s*8.78*sin(a+.14),9+8.93*cos(a+.14),1.93,.51,.83,1,0,0,-(a+.14)*s)
    }
    add(head,gold,s*9.64,3.52,2,1.53,4,2.76)
    add(path,gold,s*10,0,2.83,2.5,3.94,2.63,0,s*.56)
    for(let j=0;j<6;j++){
      add(shell,bronze,s*(10-.55*j),-5.13-j*1.36,-.5,7.2,2.47,8.8,-.24,.23*s,s*.27)
      add(shell,gold,s*(10-.55*j),-5.73-j*1.36,3.92,7.39,.424,.84,0,.23*s,s*.27)
      for(let k=-2;k<=2;k++)add(line,golden,s*(10-.55*j+k),-5.17-j*1.36+k*.275,4.137-k*.23,.195,.39,.15,0,0,.32*s)
    }
    for(let i=0;i<10;i++){
       add(head,i%2?gold:jade,s*(.5+i*1.15),-7.1+i*i*.038,5.52-.019*i*i,.826,.859,.84)
    }
 }
 add(path,gold,0,5.85,6.82,5.42)
 add(path,star,0,5.85,6.99,4.97)
 add(eye,flame,0,5.85,7.12,4.7,4.7,1.12)
 add(spikes,gold,0,15.2,3.8,1.97,1.81,1.5)
 add(spikes,star,0,16.3,5.07,1,1.44,.72)
 end(head,spikes,shell,path,line,eye)
 const animateMask=gildedMask(face,mat)
 for(let j=0;j<3;j++){
    const group=node(root),r=[30,25,20][j],n=[48,24,12][j]
    const metal=batch(group,box,mat,n*5),signs=batch(group,box,bright(),n*4)
    const wire=batch(group,new T.TorusGeometry(1,.014,8,144),mat,8)
    const fire=batch(group,new T.TorusGeometry(1,.003,5,144),bright(),6)
    add(wire,gold,0,0,0,r);add(wire,bronze,0,0,-.57,r+.94);add(wire,star,0,0,.13,r-1.762)
    add(fire,golden,0,0,.57,r+.43);add(fire,j===1?glaze:flame,0,0,.62,r-1.08)
    for(let i=0;i<n;i++){
       const a=tau*i/n,X=sin(a),Y=cos(a),q=i%4===0
       add(metal,bronze,X*r,Y*r,0,q?1.42:.84,q?5.78:2.91,1.51,0,0,-a)
       add(metal,gold,X*(r+.19),Y*(r+.19),1,.55,q?6.61:2.41,.55,0,0,-a)
       add(signs,q?glaze:golden,X*r,Y*r,1.38,.31,q?2.93:1.18,.17,0,0,-a)
       if(!j){
          add(metal,q?gold:bronze,X*(r+3),Y*(r+3),.04,2,2,.76,0,0,.785-a)
          add(signs,flame,X*(r+3),Y*(r+3),.62,.857,.857,.12,0,0,.785-a)
       }
    }
    end(wire,fire,metal,signs)
    rings.push(group)
 }
 return (t,b,d,down)=>{
    const u=b.opened,v=b.rebirth,k=1-down
    face.rotation.set(-.06+.049*sin(t*1.6)+b.wind*.066+.074*b.strike+.27*down,.075*cos(t*1.33)-b.yaw*.135,.032*cos(t*1.97)-.14*b.roll)
    animateMask(t,b,down)
    rings.forEach((m,j)=>{
      m.position.set(0,4,-9-1.61*j+sin(t*1.06+j)*2.4)
      m.rotation.set(sin(.84*t+j)*.083+v*(j===2?1.18:.29),sin(.492*t+j)*.12+u*(j===1?.89:.093),t*(j%2?-.147:.109)+v*(j-1)*2.142+4*down)
      m.scale.setScalar(max(.001,(1+j*.069*u+.164*v)*k))
    })
 }
}
function hands(root,mat){
 const sphere=new T.SphereGeometry(1,16,10)
 const joint=batch(root,sphere,mat,236),bone=batch(root,new T.CylinderGeometry(1,1,1,12),mat,448)
 const claw=batch(root,new T.BoxGeometry(),mat,220),gem=batch(root,sphere,bright(),190)
 const cuff=batch(root,new T.TorusGeometry(1,.115,8,32),mat,109)
 const hot=batch(root,new T.CylinderGeometry(1,1,1,7),bright(),310)
 const sigil=batch(root,new T.TorusGeometry(1,.029,6,34),bright(),66)
 const list=[joint,bone,claw,gem,cuff,hot,sigil]
 const link=(m,c,p,q,r)=>ray(m,c,p.x,p.y,p.z,q.x,q.y,q.z,r)
 const bead=(m,c,p,l,w=l,h=l)=>add(m,c,p.x,p.y,p.z,l,w,h)
 const along=(p,q,h)=>({x:p.x+(q.x-p.x)*h,y:p.y+(q.y-p.y)*h,z:p.z+(q.z-p.z)*h})
 return (t,b,d,down)=>{
   begin(...list)
   for(let i=0;i<6;i++){
     const q=b.arms[i],j=i>>1,s=q.sign,w=.93+.15*q.attack+(i<2?.18*(1-q.fracture):0)
     const alive=i>=2||!q.hit||b.opened>.58
     const hue=i<2&&!b.opened?golden:b.rebirth>.38?ruby:glaze
     const h=q.charge*(1-down),fire=hue.map(c=>c*(.78+.38*h))
     const frame=handAxes(q)
     const pt=(x,y,z)=>frame(x*w,y*w,z*w)
     const hinge=(m,c,x,y,z,l,H=l,r=l)=> {
        const p=pt(x,y,z)
        add(m,c,p.x,p.y,p.z,l*w,H*w,r*w,q.pitch,q.yaw,q.roll)
     }
     const wrist=pt(0,-2.55,-1.742),S={x:s*(8.86+.746*j),y:-3+4.27*j,z:-2.4*j}
     const E=elbow(S,wrist,s,j)
     bead(joint,bronze,S,3.23,3.07,3.54)
     bead(joint,gold,E,2.64,2.52,2.71)
     bead(joint,dark,wrist,2.16*w)
     link(bone,dark,S,E,1.99)
     link(bone,bronze,E,wrist,1.87*w)
     // Segmented lacquer vambraces with sliding gold cuffs. Each plate is
     // placed on the exact shoulder/elbow/wrist line, including recoil.
     for(let l=0;l<7;l++){
       const z=l/7,k=l===0||l===6
       link(bone,k?star:l%2?gold:dark,along(E,wrist,z),along(E,wrist,z+.102),(k?2.51:2.12)*w)
       link(bone,k?bronze:l%2?bronze:gold,along(S,E,z),along(S,E,z+.081),k?2.4:2.14)
       if(alive)link(hot,fire,along(E,wrist,z+.098),along(E,wrist,z+.111),1.993*w)
     }
     hinge(joint,q.hit?dark:bronze,0,0,-1.68,3.07,3.35,1.68)
     hinge(joint,dark,0,0,-.81,2.64,2.831,.784)
     hinge(cuff,gold,0,0,-.485,2.31,2.34,1.85)
     hinge(cuff,alive?star:bronze,0,0,-.22,1.623,1.623,1.83)
     hinge(joint,dark,0,0,-.21,1.42,1.42,.49)
     if(alive){
       hinge(gem,fire,0,0,.111,1.04+.161*h,1.04+.161*h,.45)
       hinge(sigil,fire,0,0,.221,1.41)
       if(h>.4)hinge(sigil,fire,0,0,.34,2.58+.53*sin(4.1*t+j*1.9)*h)
     }
     for(let k=0;k<5;k++){
       const thumb=k===0,side=k-2.5
       const ang=s*(thumb?-1.43-.24*q.curl:side*.253+.031*sin(1.68*t+k))
       const a0=thumb?-2.25:side*1.29
       let x=s*a0,y=thumb?.09:2.28-.26*side**2,z=-1.37
       let p=pt(x,y,z)
       bead(joint,bronze,p,thumb?.836*w:.748*w)
       for(let l=0;l<3;l++){
          const variation=.037*sin(2.42*t+.31*k+1.04*l+.68*i)
          const bend=[-.088,.178,.443][l]+q.curl*[.54,1.27,2.03][l]+variation
          const length=(l===0?1.994:l===1?1.56:1.25)*(thumb?.804:1.04-.088*abs(k-2))
          x+=sin(ang)*length*cos(bend);y+=cos(ang)*length*cos(bend);z+=length*sin(bend)
          const next=pt(x,y,z),weight=(.648-.094*l)*w
          link(bone,dark,p,next,weight*.86)
          link(bone,l===2?star:gold,along(p,next,.13),along(p,next,.887),weight)
          link(claw,l===2?gold:bronze,along(p,next,.26),along(p,next,.8),weight*1.36)
          bead(joint,l===2?bronze:dark,next,weight*.824)
          if(alive){
             link(hot,fire,along(p,next,.755),along(p,next,.804),weight*1.019)
             if(l===2)bead(gem,fire,pt(x,y,z+.272),.211*w,.212*w,.172*w)
          }
          p=next
       }
     }
   }
   end(...list)
 }
}
function field(root,map,mat){
 const core=node(root),well=node(core,new T.SphereGeometry(1,54,36),light([.002,.001,.006]))
 const crown=irisCrown(core,mat)
 const sun=pulsePlane(core,3.78,3.78,`uniform sampler2D tex;uniform float veil,stage;
 void main(){
   float d=length(p),a=atan(p.y,p.x),s=sin(a*5.-time*1.64);
   float n=texture2D(tex,vec2(.15*a,.72*d)+vec2(.08*time,-.31*time)).r;
   float rim=exp(-42.*abs(d-.942))+.26*exp(-9.*abs(d-1.05+.05*s));
    float fibres=.53+.22*sin(a*43.+n*4.6+1.26*time)+.22*cos(a*67.+n*3.1-time*2.);
    float iris=smoothstep(.296,.45,d)*(1.-smoothstep(.72,.91,d))*(.183+fibres*.83);
    float ringlet=exp(-52.*abs(d-.453+.019*sin(a*13.+time*1.26)));
    float shiver=exp(-22.*abs(d-.756+.062*sin(3.*a+time*1.62)+.096*n));
   float ring=exp(-85.*abs(d-1.29))*step(.5,sin(22.*a-1.85*time));
   float cross=exp(-26.*abs(p.y+.13*p.x+.052*s))*exp(-1.9*abs(p.x));
   vec3 c=mix(vec3(3.67,1.28,.14),vec3(.05,1.16,2.3),veil);
   float pupil=smoothstep(.282,.364,d);
    float light=rim*(.72+1.02*n)+.137*ring+cross*.71*pupil;
    light+=(.79*iris+.36*ringlet)*(1.-stage)+stage*.43*shiver;
    gl_FragColor=vec4(c,power*light);
 }`,{tex:{value:map},veil:{value:0},stage:{value:0}})
 sun.mesh.position.z=.97
 const chain=batch(core,new T.TorusGeometry(1,.039,6,68),bright(),7)
 return (t,b,d,r,down)=>{
    const q=b.heart,v=b.rebirth,o=b.opened
    crown(t,b)
    core.position.set(q.x,q.y,q.z);core.scale.setScalar(max(.001,(1.4+o*2.71+v*2.32)*(1-down)))
    core.visible=o>.016
    sun.u.time.value=t;sun.u.veil.value=r.barrier?1:0;sun.u.stage.value=v;sun.u.power.value=1+(d?.flash||0)
    begin(chain)
    if(r.barrier)for(let j=0;j<4;j++)add(chain,glaze,0,0,0,1.41,1.4,1.4,j*.718+t*1.21,j*.89+t*.73,t)
    if(v>0)add(chain,ruby,0,0,-.69,1.78,1.56,1,.74,.53,.384+.72*sin(t*.34))
    end(chain)
 }
}
function omen(root){
 const drawStrike=strikeView(root,14)
 const wall=pulsePlane(root,213,144,`uniform float mode,rush;
 void main(){
   float v=abs(p.x)-11.;
   if(mode>.5)v=p.y;
   if(mode>1.5)v=-p.y;
   if(mode>2.5)v=length(p)-13.;
   if(mode>3.5)v=10.-length(p);
   if(mode>4.5)v=7.8-abs(p.y);
   float d=abs(v),u=mode>3.5?1.:0.;
   float edge=(.42+1.21*rush)*exp(-d*2.61)+.31*exp(-d*.41);
   float lines=step(.942,fract(.21*v-time*1.3));
   float scan=exp(-1.78*abs(d-24.+rush*24.));
   float hatch=step(.91,fract((p.x+p.y)*.251+time*.72));
   vec3 c=v>0.?vec3(.065,1.84,1.67):vec3(2.56,.137,.044);
   float a=(v>0.?.014*u+.4*edge:edge+.063+.096*hatch+.084*lines+.077*rush+.41*scan);
   gl_FragColor=vec4(c,(1.-smoothstep(28.,63.,d))*power*a);
 }`,{mode:{value:0},rush:{value:0}})
 const seal=gateGlow(root),key=node(root),blocks=batch(key,new T.BoxGeometry(),bright(),56)
 for(let j=0;j<4;j++){
    const a=PI*.5*j+PI*.25,x=cos(a),y=sin(a)
    add(blocks,golden,x*3.4,y*3.4,0, .179,6.8,.21,0,0,a)
    add(blocks,golden,x*2.42,y*2.42,.11,.32,3.71,.19,0,0,a)
    add(blocks,[3.7,2.8,1.37],x*1.21,y*1.21,.145,.292,2.37,.19,0,0,a+.79)
 }
 end(blocks)
 const spears=batch(root,new T.CylinderGeometry(.62,1,1,6),bright(),192)
 return (t,d,r,b)=>{
   const a=d?.attack||d?.ghost,s=d?.seal
   seal.mesh.visible=key.visible=!!s;wall.mesh.visible=!!a&&a.shape==null
   const palms=a?.shape!=null?b.arms.map(q=>{
      const p=toWorld(b,q)
      return {x:p.x,y:p.y,z:r.s-p.s+1.42}
   }):null
   drawStrike(t,r,a,palms)
   begin(spears)
   if(s){
     key.rotation.z=t*.87;key.position.set(s.x,s.y,-r.s-36)
     key.scale.setScalar(.66+.077*sin(4*t)+s.progress*.3)
     seal.mesh.position.copy(key.position);seal.mesh.scale.setScalar(9.64/.76)
     seal.u.time.value=t;seal.u.tint.value.setRGB(2.93,1.57,.137)
   }
   if(wall.mesh.visible){
      const k=['cleave','floor','rain','shock','well','split'].indexOf(a.kind)
      const f=clamp(a.age/a.span),past=a.past||0
      const z=-r.s-34+24*f*f+past*24
      wall.mesh.position.set(a.x,a.y,z)
      wall.u.mode.value=k;wall.u.rush.value=f;wall.u.time.value=t;wall.u.power.value=clamp(f*5)*clamp(1-past*3.3)
      if(past<.32)for(let j=0;j<56;j++){
         const u=j/56,angle=u*tau,h=j%2?1:-1
         let x=a.x,y=a.y
         if(k===0){x+=11*h;y+=u*79-32}
         else if(k===1||k===2||k===5){x+=u*149-75;if(k===5)y+=h*7.8}
         else{x+=cos(angle)*(k===4?10:13);y+=sin(angle)*(k===4?10:13)}
         const zz=z-8-((u*719-t*32)%19)
         ray(spears,k>3?glaze:ruby,x,y,zz,x,y,zz-6-f*14,(.014+.111*f)*clamp(1-past*3.14))
      }
   }
   if(d?.trace&&d.target){
      const p=d.target,w=d.fire*1.86
      for(let j=0;j<7;j++){
        const a=tau*j/7+t*13
        ray(spears,j?golden:[3,4,4],r.x+2.76*sin(a),r.y+2.76*cos(a),-r.s-3,p.x,p.y,-p.s,(j?.144:.59)*w)
      }
   }
   end(spears)
 }
}
export function archon(scene,map,sky){
 const root=node(scene),idol=node(root),mat=solid(0xffffff,.71,.321)
 mat.roughnessMap=scene.userData.panels.patina
 mat.bumpMap=scene.userData.panels.scuff;mat.bumpScale=.114
 const mask=sacred(idol,mat),lotus=hands(idol,mat),eye=field(idol,map,mat),action=omen(root)
 const debris=batch(root,new T.OctahedronGeometry(),bright(),834)
 const terrain=batch(root,new T.BoxGeometry(),mat,416),braid=batch(root,new T.BoxGeometry(),bright(),308)
 const disc=pulsePlane(root,460,256,`void main(){
   float d=length(p);float q=abs(d-42.-19.*time);
   float beam=pow(max(0.,1.-abs(p.y)*.08),4.);
   gl_FragColor=vec4(2.,1.03,.43,power*(.49*exp(-q*.36)+.99*exp(-d*.036)+beam*.5));
 }`)
 const light0=new T.PointLight(0xff9f45,664,43,1.78);idol.add(light0)
 return (t,r,menu,cam)=>{
   root.visible=r.world===14
   if(!root.visible)return
   const d=r.mini,T=d?.t??(t+6),dead=d?.dead||0
   const b=dead?brokenPose(d,r.s):d?.body||rahuPose(T,r.s,r.x,r.y,0,null)
   const down=b.down,z=-b.s
   idol.visible=b.scale>.011
   idol.position.set(b.x,b.y,z)
   idol.rotation.set(b.pitch,b.yaw,b.roll,'YXZ')
   idol.scale.setScalar(b.scale)
   if(cam){
      const depth=85,ar=cam.aspect,wide=ar>1,f=depth*Math.tan(cam.fov*PI/360)
      idol.position.set(f*ar*((wide?.356:0)+.019*sin(t*.55)),f*((wide?.391:.55)+.022*cos(t*.84)),-depth)
      idol.position.applyQuaternion(cam.quaternion).add(cam.position)
      idol.rotation.set(.19+.039*cos(t*.79),-.088+.132*cos(.68*t),.038*sin(t*.74),'YXZ')
      idol.scale.setScalar(f*(wide?min(.01291,.00895*ar):.0106*ar))
   }
   light0.position.set(b.heart.x,b.heart.y+4.25,b.heart.z+10.84)
   light0.intensity=(238+191*b.wind+621*(d?.flash||0))*idol.scale.x**1.78
   if(idol.visible){mask(T,b,d,down);lotus(T,b,d,down);eye(T,b,d,r,down)}
   action(t,d,r,b)
   disc.mesh.position.set(b.x,b.y,-r.s-149);disc.u.time.value=dead
   disc.u.power.value=dead?clamp(dead*2)*(1-clamp((dead-3.5)/2)):0
   begin(debris,terrain,braid)
   const rand=rng(253)
   for(let i=0;i<28;i++){
      const side=i%2?1:-1,x=side*(121+rand()*46),Z=-r.s+(r.s+i*59)%809-715,H=45+rand()*124
      add(terrain,dark,x,0,Z,8,H*2,8,0,.785)
      for(const h of [-1,1]){
        for(let j=0;j<5;j++){
          const k=H-6+j*1.89,L=14.6-abs(j-2)*2.63
          add(terrain,j%2?bronze:gold,x,h*k,Z,L,1.76,L,0,.785)
        }
        add(terrain,bronze,x,H*h*.57,Z,8.61,H*.31,8.61,0,.785)
        add(braid,golden,x-side*5.81,H*h*.47,Z,.373,H*.88,.416)
        add(braid,golden,x,h*(H+7),Z,3.6,3.6,3.6,0,.61,.785)
      }
   }
   for(let i=0;i<544;i++){
      const X=rand()*242-121,Y=rand()*145-53,Z=-r.s+(r.s+rand()*556)%556-482,w=.01+rand()*.124
      add(debris,i%5===0?golden:[.4,.73,1.51],X,Y+3*sin(i*3+t),Z,w,w,w*1.59)
   }
   for(let i=0;i<167;i++){
      const h=i*tau/167,c=cos(3.09*i),o=dead?clamp(dead/3.3):0
      const f=(1-o)*(29+12*c)+o*86,X=b.x+f*sin(h+t*.194),Y=b.y+f*cos(h+t*.194)
      const w=dead?.072+.95*sin(PI*o):.121
      add(debris,i%3?golden:glaze,X,Y,z+9*sin(38*h+t*1.46)+44*o*c,w,w*(dead?2.53:1.63),w,.43,i*.25,-h-t)
   }
   end(debris,terrain,braid)
   if(riftField(r)>.63)terrain.visible=braid.visible=false
 }
}
