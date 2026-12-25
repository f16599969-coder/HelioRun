import * as T from 'three'
import {rng} from './noise.js'

// Samples come from the real curved wing. The layer is parented below its
// hinge so glints, drifting scales and the eyes move together at all sizes.
// One extra cloud encircles the body, in front of and behind the wings.
export function starSilk(root,parts,shapes,u){
  const rand=rng(791311)
  const values={...u,fall:{value:0},density:{value:1}}
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    forceSinglePass:true,uniforms:values,
    vertexShader:`
     uniform float T,phase,flare,charging,fall,density;
     uniform vec3 aurum,lapis,silk;
     attribute vec4 mote;
     attribute vec4 anchor;
     varying vec2 f;
     varying vec3 paint;
     varying float star;
     const float TAU=6.28318530718;
     void main(){
       f=position.xy;
       float drift=mote.y,seed=mote.z,size=mote.w;
       float pulse=.5+.5*sin(T*(2.1+seed*1.7)+41.92*drift);
       float bright=pow(pulse,9.);
       float phasePower=phase*.33333;
       float cycle=fract(mote.x+T*(.21+.38*drift));
       float angle=TAU*drift+cycle*1.43;
       vec3 p=anchor.xyz;
       float power=1.,diameter=.19;
       float arc=anchor.w;
       if(arc<-.5){
          // A broken galaxy, with a fine leading edge and a dispersed wake.
          float band=floor(5.*drift);
          float a=TAU*mote.x+T*(.114+.037*band)+band*.889;
          float v=seed-.5,w=fract(5.*drift)-.5;
          float trail=cos(a*2.0+T*.197+band*2.34);
          float r=17.8+3.9*band+3.45*sin(a*3.+T*.46+band)+w*w*w*46.;
          float polar=a+.068*v+.31*sin(T*.33+band*3.47);
          p=vec3(cos(a)*r, (.46+.091*band)*r*sin(polar)+v*v*v*36.,
             8.8*cos(a+band)+7.1*sin(2.*a-T*.37)+w*15.);
          p.xy=mat2(.955,.296,-.296,.955)*p.xy;
          p.z+=2.3*sin(1.68*T+drift*29.);
          power=(.27+.73*bright)*(.14+.86*pow(.5+.5*trail,2.))*(.53+.54*phasePower);
          diameter=(.09+.26*size*size+.22*bright)*(.91+.38*phasePower);
       }else{
          // Sparks first follow a rib then leave it in a tiny vortex.
          float w=cycle*cycle;
          float lengthScale=mix(.27,1.,arc);
          float s=sign(p.y);
          p.xy*=1.+lengthScale*(w*(.171+.286*seed)+.029*cycle);
          p.x+=lengthScale*1.48*w*cos(angle+T*.62);
          p.y+=lengthScale*w*(2.84*s*sin(angle+T*.49)+1.34*drift);
          p.z+=.21+lengthScale*cycle*(1.1+5.8*drift)+w*1.36*cos(T+angle);
          diameter=.094+.163*size*size+.228*bright;
          power=sin(cycle*3.14159265)*(.46+1.21*bright)*(.78+.441*arc);
       }
       p*=1.+fall*(.6+drift);
       p+=fall*vec3(9.*sin(angle),-19.*drift,18.*seed);
       vec4 q=modelViewMatrix*vec4(p,1.);
       float ratio=length(modelMatrix[0].xyz);
       star=smoothstep(.949,.994,size)*(.36+.51*bright);
       float width=diameter*(.846+2.21*star)*ratio;
       float minSize=.00202*max(.01,-q.z);
       float intensity=min(1.,width/max(.0001,minSize));
       // Keep an occasional cross glint several pixels wide at distance.
       q.xy+=position.xy*max(minSize,width);
       gl_Position=projectionMatrix*q;
       vec3 tint=mix(silk,aurum,smoothstep(.37,.77,mote.x));
       tint=mix(tint,vec3(1.,.839,.49),star*.59);
       paint=tint*power*intensity*density*(.91+.21*charging+.267*flare+star*1.36);
     }`,
    fragmentShader:`
     varying vec2 f;
     varying vec3 paint;
     varying float star;
     void main(){
       vec2 q=abs(f);
       float h=dot(q,q);
       float core=exp(-h*15.);
       float tails=exp(-37.*min(q.x,q.y))*(1.-max(q.x,q.y));
       float flux=core+.173*exp(-h*4.9)+star*(1.13*tails+.46*exp(-49.*h));
       gl_FragColor=vec4(paint*flux,1.);
     }`
  })
  function cloud(node,n,base){
    const g=new T.InstancedBufferGeometry(),anchors=[],motes=[]
    g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
    g.setIndex([0,1,2,2,1,3])
    for(let i=0;i<n;i++){
      if(base){
        // Use UV edge bias on the existing 39-column fan.
        const p=base.attributes.position,uv=base.attributes.uv
        const h=Math.floor(rand()*(p.count/39))*39+Math.floor(16+22.99*(1-rand()**3))
        anchors.push(p.getX(h),p.getY(h),p.getZ(h),uv.getY(h))
      }else anchors.push(0,0,0,-1)
      motes.push(rand(),rand(),rand(),rand())
    }
    g.setAttribute('mote',new T.InstancedBufferAttribute(new Float32Array(motes),4))
    g.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(anchors),4))
    g.instanceCount=n
    const mesh=new T.Mesh(g,material)
    mesh.name=base?'星鳞 · From the wing':'星带 · Sidereal wake'
    mesh.frustumCulled=false;mesh.renderOrder=2;node.add(mesh)
  }
  for(const [i,part] of parts.entries()){
    const k=Math.floor(i/2)
    cloud(part.joint.parent,[873,569,386][k],shapes[k].skin)
  }
  cloud(root,2672)
  return (d,p)=>{
    const death=d?.dead||0
    values.fall.value=Math.min(1,death*.81)
    values.density.value=(d?1:.84)*(1-Math.min(1,death*.67))*(p===2?.86:1)
  }
}
