import * as T from 'three'
import cliffs from '../assets/cliffs.png'
import {launchTexture} from './material-bank.js'
import {noise,rng,clamp,mix,smooth,hazeGLSL} from './noise.js'
const LEN=432
function rockFace(side){
  const offset=side*1187
  return (u,z,P,k)=>{
    const s=z+offset
    const open=noise(s*.0046,3.14)
    const canyon=smooth(clamp((z-890)/320))*smooth(clamp((2600-z)/490))
    const shelf=24+(.16+.73*(1-canyon))*(open*open*127+noise(s*.03,3)*11)
    let r=u*(141+u*u*535)
    let x=r+shelf
    let j=s+19*noise(r*.024,s*.017)+3.6*noise(r*.137,s*.088)
    let i=r+14*noise(s*.039,r*.023)+2.65*noise(s*.107,r*.111)
    let scale=.008
    let peak=0,weight=.72,prev=1
    for(let n=0;n<7;n++){
      let ridge=1-Math.abs(noise(i*scale,j*scale)*2-1)
      ridge*=ridge
      peak+=ridge*weight*prev
      prev=clamp(ridge*1.9,.25,1)
      weight*=.51;scale*=2.08
      let temp=i
      i=.8*i-.6*j+1.445;j=.6*temp+.8*j+19.125
    }
    let ramp=clamp(r*.045)
    let tall=(.38+noise(r*.007,s*.007)*.94+canyon*.56)
    let y=(.29+peak*1.03)*tall*(ramp*21+Math.pow(r,.83)*.78)
    y-=6+(1-ramp)*2+noise(r*.04,s*.039)*6
    y+=Math.min(1,r/5)*(noise(r*.13,s*.09)*4+noise(r*.49,s*.24)*1.7)
    const carve=noise(s*.03,r*.012)
    x+=ramp*((carve-.5)*26-peak*6)
    x+=u*55*(noise(x*.008,s*.012)-.5)
    z+=(2+u*20)*(noise(x*.018,s*.025)-.5)
    y=Math.max(-12,y)
    P[k]=side*(17+Math.max(23,x))
    P[k+1]=y
    P[k+2]=-z
  }
}
function range(side,tile,fac){
  const nu=137,nz=202,P=new Float32Array((nu+1)*(nz+1)*3),I=new Uint16Array(nu*nz*6)
  let k=0,l=0
  for(let row=0;row<=nz;row++){
    let z=(tile+row/nz)*LEN
    for(let col=0;col<=nu;col++){
      let u=col/nu
      fac(u,z,P,k);k+=3
      if(row<nz&&col<nu){
        let a=row*(nu+1)+col,b=a+1,c=a+nu+1,d=c+1
        if(side<0){let swap=b;b=c;c=swap}
        I[l++]=a;I[l++]=b;I[l++]=c
        I[l++]=b;I[l++]=d;I[l++]=c
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(P,3))
  g.setIndex(new T.BufferAttribute(I,1))
  g.computeVertexNormals()
  return g
}

function scree(tile,side){
  const random=rng((tile+72)*79571+side*17)
  const data=new T.IcosahedronGeometry(1,1).attributes.position
  let p=[]
  function stone(x,z,R,h,w,base,lean){
    const angle=random()*3.14,c=Math.cos(angle),s=Math.sin(angle)
    for(let i=0;i<data.count;i++){
      let a=data.getX(i),b=data.getY(i),f=data.getZ(i)
      const r=.76+.54*noise(4*a+z,b*2+3*f)
      let xx=(c*a+s*f)*r*R,zz=(c*f-s*a)*r*w
      let y=base+h*(b+(r-1)*.56)
      p.push(side*(17+Math.max(22.4,x+xx+lean*b)),y,-z+zz+b*h*.2)
    }
  }
  for(let i=0;i<31;i++){
    let z=(tile+random())*LEN,bank=26+noise((z+side*1187)*.0046,3.14)**2*71
    let radius=2+random()*14,tall=radius*(.32+random()**3*.74)
    if(i<4){radius=13+random()*18;tall=radius*(.43+random()*.59)}
    const x=Math.max(25+radius*1.22,bank+random()*20)
    const lean=(random()-.41)*radius
    for(let j=0;j<14;j++){
      let amp=1-j/14,ofs=(random()*2-1)*radius*1.4
      stone(x+ofs*.72,z+(random()-.5)*3*radius,radius*amp,tall*amp*(.5+random()*.65),radius*amp*1.2,-2,lean*amp)
    }
    for(let j=0;j<18;j++){
      stone(Math.max(22.6,x-(.52+random()*.96)*radius),z+(random()-.5)*4*radius,.4+random()*3.1,.31+random()**2*4,random()*4.3,-.42,.5)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.computeVertexNormals()
  return g
}

export async function createRidges(scene,map,quality){
  const texture=scene.userData.minerals=await launchTexture(cliffs)
  texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping
  texture.anisotropy=4
  const rock=new T.ShaderMaterial({
    uniforms:{tex:{value:map},cliff:{value:texture}}, side:T.DoubleSide,
    vertexShader:`
    varying vec3 P,N;
    void main(){
      P=position;N=normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    uniform sampler2D tex,cliff;
    varying vec3 P,N;
    ${hazeGLSL}
    void main(){
      if(P.y<-.09)discard;
      vec3 n=normalize(N);
      vec3 face=normalize(cross(dFdx(P),dFdy(P)));
      n=normalize(mix(n,face,.32));
      vec2 p=vec2(P.x*.71+P.z*.64,P.y*.91-P.z*.16+P.x*.21);
      vec4 a=texture2D(tex,p*.016);
      vec4 b=texture2D(tex,p*vec2(.096,.19)+a.r*.053);
      vec4 c=texture2D(tex,p*vec2(.49,.69));
      vec4 vein=texture2D(tex,p*vec2(.075,.018)+.11*b.rr+.08*a.aa);
      vec3 wt=pow(abs(n),vec3(4.));wt/=dot(vec3(1.),wt);
      vec3 coords=P*.0215;
      float grit=texture2D(cliff,coords.zy).g*wt.x+texture2D(cliff,coords.xy).g*wt.z+texture2D(cliff,coords.xz).g*wt.y;
      grit=grit*.81+.19*texture2D(cliff,p*.094).g;
      float ridge=b.a*.12+a.a*.22+c.r*.06+.6*grit;
      float h=P.y+42.*(a.r-.5)+14.*(b.r-.5);
      float snow=smoothstep(.49,.74,n.y+ridge*.57+.27*smoothstep(20.,94.,h)-.23)*smoothstep(10.,47.,h);
      vec3 norm=normalize(n+(mat3(.8,-.2,.42, .22,1.,-.11, .8,.1,-.49)*((a.gbr-.5)*.97+(b.gbr-.5)*.91+(c.gbr-.5)*.89))*(1.-snow*.55));
      vec3 lightdir=normalize(vec3(-sign(P.x)*.31,.33,-1.));
      float key=dot(norm,lightdir);
      float cloudShadow=smoothstep(.24,.74,texture2D(tex,P.xz*.0018).r);
      float occlusion=clamp(.68+.47*n.y-.36*ridge,.12,1.);
      float bright=smoothstep(.1,.84,key+(a.a-.53)*.5)*smoothstep(1.,69.,h+10.);
      vec3 rock=mix(vec3(.002,.004,.011),vec3(.085,.135,.19),smoothstep(.31,.66,ridge));
      vec3 ice=vec3(.59,.79,.94)*(.73+ridge*.45);
      vec3 base=mix(rock,ice,snow);
      vec3 color=base*(vec3(.18,.41,.62)*occlusion+vec3(3.77,1.77,.72)*bright*(.23+.77*cloudShadow));
      color*=(.28+smoothstep(.32,.74,vein.a+.14*b.a))*pow(1.94*grit,3.);
      color+=vec3(.38,.147,.031)*pow(max(key,0.),5.)*occlusion*pow(1.91*grit,4.);
      color*=.62+.38*smoothstep(0.,6.,P.y);
      color+=vec3(.13,.23,.21)*(1.-smoothstep(.0,.53,P.y))*(.5+b.r);
      gl_FragColor=vec4(air(color,P),1.);
    }`})
  const tiles=[]
  for(let side of [-1,1]){
    const fac=rockFace(side)
    for(let i=-1;i<=10;i++){
      const land=new T.Mesh(range(side,i,fac),rock)
      land.matrixAutoUpdate=false
      land.frustumCulled=false
      scene.add(land);tiles.push({land,i})
      const debris=new T.Mesh(scree(i,side),rock)
      scene.add(debris);tiles.push({land:debris,i,short:true})
    }
  }
  return s=>{for(const {land,i,short} of tiles)land.visible=i*LEN<s+(short?320:quality?805:530)&&(i+1)*LEN>s-65}
}
