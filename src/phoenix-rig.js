import * as T from 'three'
import {unpack} from './bestiary.js'
import {clamp,smooth,mix} from './noise.js'
const {cos,sin,max,min}=Math
export const flightJoints=25
const C=cos(.29),S=sin(.29)

// Rest positions are in the bird's own anatomical frame. Each welded UV
// seam has a single set of four influences, computed in qa/phoenix-bind.cjs.
export function bindRaptor(g,data){
 const raw=unpack(data),p=g.attributes.position,n=g.attributes.normal
 const count=p.count
 if(raw.length!==count*9)throw Error('Phoenix skin does not match the flight mesh')
 const joint=new Uint8Array(count*4),weight=new Uint8Array(count*4),occlusion=new Uint8Array(count)
 for(let i=0;i<count;i++){
    const x=p.getX(i)+.416,z=p.getZ(i)-.91
    p.setXYZ(i,C*x+S*z,p.getY(i)-2.45,-S*x+C*z)
    const u=n.getX(i),v=n.getZ(i)
    n.setXYZ(i,C*u+S*v,n.getY(i),-S*u+C*v)
    for(let j=0;j<4;j++){
       joint[4*i+j]=raw[i+j*count]
       weight[4*i+j]=raw[i+(j+4)*count]
    }
    occlusion[i]=raw[i+8*count]
 }
 g.setAttribute('hinge',new T.BufferAttribute(joint,4))
 g.setAttribute('load',new T.BufferAttribute(weight,4,true))
 g.setAttribute('occlusion',new T.BufferAttribute(occlusion,1,true))
 return g
}
export function raptorRig(){
 const palette=Array.from({length:flightJoints},()=>new T.Matrix4())
 const gazeWorld=new T.Matrix4(),upright=new T.Matrix4()
 const axis=new T.Euler(),A=new T.Vector3(),B=new T.Vector3(),R=new T.Matrix4()
 function hinge(i,parent,x,y,z,pitch,yaw,roll,scale=1,ox=0,oy=0,oz=0,tip=0){
   const dst=palette[i]
   A.set(x,y,z).applyMatrix4(palette[parent])
   dst.makeRotationFromEuler(axis.set(pitch,yaw,roll,tip?'ZYX':'YXZ'))
   if(tip)dst.multiply(R.makeRotationZ(tip))
   if(i===3||i===4||i===24)dst.premultiply(upright)
   if(scale!==1)dst.scale(B.setScalar(scale))
   B.set(x,y,z).applyMatrix4(dst)
   dst.setPosition(A.sub(B).add(B.set(ox,oy,oz)))
 }
 function set(b,t){
    const {stroke,glide,chest,fold,look,nod,roll,recoil,rush,heat,shell,plunge,thrust,flare,rake}=b
    const crouch=smooth(clamp(shell*1.24))
    const slack=smooth(clamp(b.descent*1.48))
    const pitch=chest
    palette[0].makeRotationX(pitch).setPosition(-.101,0,0)
    const {strike,scoop,throwWing,unveil,cleave}=b
    const gaze=look*.868-.043*sin(t*2.72)-.076*recoil
    const steady=-.838*roll
    const brace=clamp(.63*b.gather+.63*flare+.91*recoil+.3*unveil+.28*strike)
    // The neck is extended in level flight. Retract the cervical chain
    // slightly into the shoulders when braking or absorbing a hit.
    const bob=.068*cos(stroke+.28)-.227*brace+.047*plunge+.043*glide
    const peck=.075*strike+.034*sin(t*2.42)-.149*brace
    hinge(1,0,0,.393,.026,1.149+bob,.205*gaze,steady*.22,1.083,0,0,.035)
    hinge(2,1,.01,.793,-.071,.932+peck-.093*plunge,.51*gaze-.259,steady*.64,1.202,0,.042,.116-.058*recoil)
    // A bird counter-rotates the head in world space. Correct for bank
    // before turning the bill, otherwise the eyes turn skyward in a dive.
    const stabilize=1-.714*slack
    upright.makeRotationFromEuler(axis.set(b.pitch,b.yaw,b.roll,'YXZ')).transpose()
    gazeWorld.makeRotationFromEuler(axis.set(b.pitch+nod*.948*stabilize,
         b.yaw+.861*gaze,roll*(1.-.893*stabilize),'YXZ'))
    upright.multiply(gazeWorld)
    const headPitch=.179*bob-.053+.74*crouch+.72*slack+.019*strike
    const headYaw=-.65
    hinge(3,2,.008,1.16,-.097,headPitch,headYaw,0,1.273,0,.048,.082)
    hinge(4,3,-.132,1.568,-.209,headPitch-.176+.111*sin(stroke-.91)+.184*brace-.223*plunge,
       headYaw-.097*sin(t*2.31)-.128*roll,-.026*roll,1.306)
    hinge(24,3,.177,1.249,.244,headPitch+.031+.247*strike+.302*flare+.178*unveil,headYaw,0,1.273)
    // Mirror the world-up row of the YXZ flight frame. Before the bottom
    // stroke the carpus lifts to avoid clipping the upper cloud surface.
    const upX=cos(b.pitch)*sin(roll),upY=cos(b.pitch)*cos(roll),upZ=-sin(b.pitch)
    const clear=(1.-slack)*(1.-crouch)
    const skim=smooth(clamp((23.-b.y)/11.5))*clear
    for(const sign of [-1,1]){
       const i=sign<0?5:10
       // A long, open power stroke. On recovery the humerus first lifts
       // the elbow, the wrist bends back, then the primaries roll edge-on
       // and catch up with the hand at the top of the stroke.
       const asym=sign*(-.116*roll-.172*b.side*cleave+.083*recoil)
       const f=stroke+sign*(.11*roll+.119*rake*b.side+.037*sin(t*1.09))
       const power=(1-.921*glide)*(1-.819*fold)*(1-.86*slack)*
          (1-.821*cleave)*(1-.575*flare)*(1-.795*unveil)*(1-.537*throwWing)
       const brake=.127*b.gather+.189*b.pullout+.061*heat+.196*unveil-.156*flare
       const recovery=.5+.5*cos(f-.23)
       const wristWind=power*recovery*recovery
       const leading=sign*b.side
       // On a turn advance the high wing slightly; a tighter fold in the
       // dive sweeps both wrists back along the spine before the flare.
       const losing=sign*roll<0
       const buckle=smooth(clamp((b.descent-(losing?.013:.174))/.544))
       const yielding=losing?-.436*buckle:.249*slack-.403*buckle
       const advancing=smooth(clamp(.992*sign*(b.yaw+.633*roll)))*(1.-.78*scoop)
       let ground=0
       function wing(k,x,y,z,base,angle,dip,twist,sweep,scale){
          const outer=k*.25
          const a=f-k*(.193+.024*outer)-.168*sin(f+.116)
          const force=power*(sin(a)-.055*sin(2*a-.21))
          const flareOut=throwWing*(.173-.38*outer)
          const cut=cleave*leading*(.059-.203*outer)
          const lift=angle+force*dip+brake+asym+cut+yielding+ground*(.759+.091*k)
             +.092*unveil*outer+flareOut-.248*wristWind*outer*outer-.219*advancing-.278*scoop
          const pull=fold*(.701+.096*k)+wristWind*(.82*outer-.119)+.158*cleave*leading
             -.268*throwWing-.124*unveil-.431*advancing+scoop*(.153+.463*outer)+.327*buckle*outer
          const close=k<2?.293:-.295-.141*k
          const pitch=twist+power*cos(a)*(.119-.544*outer)-.17*b.gather+
             .166*scoop-.141*flare+.087*unveil+.087*recoil*(1-outer)+.173*buckle
          hinge(i+k,k?i+k-1:0,sign*x,y,z,
            mix(pitch,.71,crouch),
            sign*mix(sweep+pull-.093*power*cos(a+.59),1.03+.044*k,crouch),
            sign*mix(lift-.097*fold,close,crouch),scale,
            k?0:sign*.052,k?0:.026,k?0:.044,-sign*base)
       }
       function spanHeight(k,x,y,z){
          A.set(sign*x,y,z).applyMatrix4(palette[i+k])
          return b.y+b.scale*(A.x*upX+A.y*upY+A.z*upZ)
       }
       for(let solve=0;solve<4;solve++){
          wing(0,.402,.062,-.092,.353,.079,.493,.638,-.169,1.051)
          wing(1,1.07,.176,-.433,.729,.194,.733,.696,-.31,1.167)
          wing(2,1.612,.819,-.811,1.043,.132,.861,.738,-.269,1.241)
          wing(3,1.937,1.542,-1.113,1.292,.087,.977,.639,-.038,1.291)
          wing(4,1.927,2.027,-1.343,1.567,.054,.991,.546,.094,1.272)
          if(b.y>44||clear<.001||solve===3)break
          const low=min(spanHeight(4,1.571,2.473,-1.472),spanHeight(4,1.951,2.203,-1.51),
             spanHeight(4,2.374,1.736,-1.401),spanHeight(3,2.59,1.164,-1.286),
             spanHeight(3,2.43,.71,-1.105),spanHeight(2,1.856,.023,-.98))
          const h=5.4-low
          if(h<=0)break
          // A rounded onset keeps the wrist from changing speed at the limit.
          ground+=clear*(h<5?h*h*.1:h-2.5)/(b.scale*3.66)
       }
       const j=sign<0?15:17,foot=sign<0?22:23
       // Bend the hock towards the belly before extending the toes. One
       // talon reaches a little before the other on a diagonal pass.
       const reach=clamp((.97*plunge+.46*cleave*(1+.33*leading))*(.58+.42*strike))*(1.-.413*skim)
       const grip=.041*sin(stroke-.417+sign*.59)+.075*b.gather+.15*slack
       hinge(j,0,sign*.34,-.638,-.092,1.149-reach*.548,.233*sign,sign*.037,.912)
       hinge(j+1,j,sign*.407,-1.348,-.11-sign*.134,1.908-1.163*reach-grip,-.036*sign,sign*.05,.759)
       hinge(foot,j+1,sign*.589,-2.161,-.074-sign*.226,2.321-2.145*reach-1.5*grip,-.187*sign,sign*.084,.724)
    }
    // Rectrices steer against a bank; the tip responds after the rump.
    const drift=.516*roll-.181*sin(.772*t)+.088*look+.647*(b.rumpYaw-b.yaw)
    const tail=.421-.114*b.gather+.193*b.pullout+.083*cos(stroke-.772)+skim*(.219+.52*max(0,-b.pitch))
    hinge(19,0,-.099,-.626,-.32,tail+.301,-.381+drift*.221,-(.213+.336*skim)*roll)
    hinge(20,19,-.342,-1.217,-1.07,tail+.094*cos(stroke-1.49),-.496+drift*.522,-(.23+.506*skim)*roll,1.06)
    hinge(21,20,-.56,-1.617,-1.734,tail+.141*sin(stroke-1.683),-.433+drift*.746,-(.332+.481*skim)*roll,1.165)
    return palette
 }
 return {set,palette}
}
