import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {occlusion} from './occlusion.js'
import {eclipseAO} from './eclipse-ao.js'

// Keep the 2-sided access field in assembly order. Normalized bytes interpolate
// on the GPU. A mesh edit invalidates the stream until the next authoring bake.
export function mountShadows(root,jade){
 const stream=+jade>=2?eclipseAO[+jade-2]:occlusion[+jade],parts=[]
 root.traverse(o=>{if(o.isMesh&&!o.userData.fx)parts.push(o)})
 const ready=stream&&parts.length===stream.names.length&&parts.every((o,i)=>
     stream.names[i][0]===o.name&&stream.names[i][1]===o.geometry.attributes.position.count)
 let pos=0
 const bytes=ready?unzlibSync(Uint8Array.from(atob(stream.data),s=>s.charCodeAt(0))):null
 for(const part of parts){
    const count=part.geometry.attributes.position.count*2
    const raw=ready?bytes.subarray(pos,pos+count):new Uint8Array(count).fill(255)
    part.geometry.setAttribute('access',new T.BufferAttribute(raw,2,true))
    pos+=count
 }
 root.userData.ambientBake=!!ready
}

// Painted and unpainted surfaces share a draw call per articulated assembly.
// Plate kind is constant over each triangle, even across a hard edge.
export function trim(maps,jade){
 const poke={value:0},power={value:0}
 const mat=new T.MeshPhysicalMaterial({
   side:T.DoubleSide,vertexColors:true,metalness:1,roughness:1,clearcoat:.7,
   clearcoatRoughness:.139,envMapIntensity:1.28,
   ...(maps&&{roughnessMap:maps.alloy,normalMap:maps.patina,normalScale:new T.Vector2(.18,.18)})
 })
 mat.name=jade?'Celadon, mother of pearl & gilt':'Vermilion lacquer & hot titanium'
 Object.assign(mat.userData,{poke,power,rework:true,jade})
 mat.customProgramCacheKey=()=>jade?'equinox-nacre-v3':'draconis-titanium-v3'
 if(!maps)return mat
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{uHit:poke,uPower:power,uNacre:{value:maps.stone},uMilling:{value:maps.brush},uScratches:{value:maps.scuff}})
   s.vertexShader=`attribute vec3 plate;
    attribute float finishId;
    attribute vec2 access;
    varying vec4 vProfile;
    varying vec2 vOcc;
    varying vec3 vHull;
   `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vOcc=access;vHull=position;vProfile=vec4(plate,finishId);`)
   s.fragmentShader=`varying vec4 vProfile;
    varying vec2 vOcc;
    varying vec3 vHull;
    uniform float uHit,uPower;
    uniform sampler2D uNacre,uMilling,uScratches;
    const float JADE=${jade?'1.0':'0.0'};
    float tag(float n){return 1.-step(.34,abs(vProfile.w-n));}
    // A small bank of long studio highlights to articulate a moving surface.
    float card(vec3 R,vec3 D,float aspect,float blur){
       vec3 H=normalize(vec3(-D.z,0.,D.x));
       vec3 V=cross(D,H);
       vec2 h=abs(vec2(dot(R,H),dot(R,V)));
       return (1.-smoothstep(.4,.65+blur,h.x))*(1.-smoothstep(aspect,aspect+blur,h.y))*max(dot(D,R),0.);
    }
   `+s.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    float ao=gl_FrontFacing?vOcc.x:vOcc.y;
    float glass=tag(2.),lamp=tag(3.)+tag(4.)+tag(6.);
    float gem=tag(10.)+tag(16.),pearl=tag(12.),gilt=tag(11.);
    float carmine=tag(13.),lip=tag(15.),stealth=tag(8.);
    vec2 tc=vRoughnessMapUv;
    vec4 armor=texture2D(roughnessMap,tc*1.563);
    float hair=texture2D(uMilling,vec2(tc.y*.96,tc.x*1.73)).r;
    float nick=texture2D(uScratches,tc*1.61+vec2(.31,.17)+vProfile.w*vec2(.193,.243)).r;
    float score=smoothstep(.307,.771,nick);
    float grain=clamp(armor.g*.86+hair*.52,0.,1.);
    float bare=max(0.,1.-glass-lamp-pearl-gem-carmine-gilt);
    float stone=(JADE>.5)?texture2D(uNacre,tc*.807).g:.87;
    float vein=1.-smoothstep(.696,.92,stone);
    float mark=smoothstep(.095,.608,grain);
    float burn=tag(9.);
    float wear=(hair-.393)*.586+.124*(mark-.46)+nick*.26;
    float roughnessFactor=clamp(vProfile.y+wear*(.915*bare+.536*carmine+.39*gilt)
       +.085*vein*(pearl+.57*gem)+.065*stealth,.062,.68);
    vec3 albedo=diffuseColor.rgb;
    albedo*=1.-.146*mark*bare+.093*hair;
    float mill=clamp(hair*2.57,.54,1.67);
    albedo*=1.+(mill-1.)*(.492*bare+.264*carmine+.132*gilt);
    albedo=mix(albedo,vec3(.37,.346,.311),min(.702,score*(.229*bare+.197*carmine+.047*gilt+.013*pearl)));
    albedo+=vec3(.031,.039,.055)*nick*bare;
    // Cold-forged body, blue oxide on the exhaust, glazed jade with inclusions.
    albedo+=vec3(.027,.033,.042)*bare*(1.-stealth)*(.386+.62*mark);
    albedo*=mix(vec3(1.),mix(vec3(.42,.88,1.03),vec3(1.52,.71,.28),smoothstep(-.71,.57,sin(vHull.z*13.2+grain*1.9))),burn*.56);
    albedo=mix(albedo,albedo*vec3(1.24,.664,.57)*(.915+.24*mark),carmine);
    albedo=mix(albedo,albedo*mix(vec3(.985,1.,1.02),vec3(.728,.857,.888),vein),pearl);
    albedo=mix(albedo,albedo*mix(vec3(.35,.57,.67),vec3(1.6,1.65,1.36),vein)+vec3(.021,.116,.066)*vein*vein,gem);
    albedo=mix(albedo,vec3(.979,.578,.193)*(.85+.15*mark),gilt);
    diffuseColor.rgb=mix(albedo,vec3(.005,.012,.024),glass);
    diffuseColor.rgb*=1.-lamp*.69;
   `)
   .replace('#include <metalnessmap_fragment>',`float metalnessFactor=vProfile.x;`)
   .replace('#include <normal_fragment_maps>',`
    vec3 scuff=texture2D(normalMap,tc*1.563).xyz*2.-1.;
    vec3 brushed=texture2D(normalMap,tc*vec2(2.3,16.4)).xyz*2.-1.;
    vec2 nxy=(scuff.xy*.239+brushed.xy*.126+vec2(.044*(hair-.36),.08*(nick-.213)))*(bare+.591*carmine+.41*gilt+.063*pearl);
    normal=normalize(tbn*vec3(nxy,1.));`)
   .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
     material.clearcoat=clamp(.117+.876*glass+.49*pearl+.654*gem+.51*carmine+.12*gilt-.116*lamp,0.,1.);
     material.clearcoatRoughness=clamp(.22-.16*glass-.09*pearl-.067*gem-.055*carmine+.04*mark+.13*score*carmine, .067,.314);
   `)
   .replace('#include <opaque_fragment>',`
    vec3 eyeDir=normalize(vViewPosition);
    float nDotV=clamp(dot(normal,eyeDir),0.,1.);
    float grazing=pow(1.-nDotV,2.72);
    vec3 reflected=reflect(-eyeDir,normal);
    float b=.036+.42*roughnessFactor;
    float key=card(reflected,normalize(vec3(-.71,.8,-.25)),.084,b);
    float rim=card(reflected,normalize(vec3(.51,.47,.59)),.046,b);
    float horizon=card(reflected,normalize(vec3(.096,.175,-.85)),.009,b*.52);
    vec3 softbox=vec3(.79,.914,1.)*key+vec3(1.,.76,.49)*rim+vec3(.93,.975,1.)*horizon*.83;
    vec3 tint=mix(vec3(1.),clamp(diffuseColor.rgb*1.2+.14,0.,1.),metalnessFactor);
    outgoingLight+=softbox*tint*(.082+.219*metalnessFactor+.62*grazing+.14*gem+.22*lip);
    outgoingLight+=vec3(.085,.114,.16)*grazing*(bare+lip);
    outgoingLight+=pearl*(vec3(.049,.068,.135)*grazing+vec3(.104,.061,.006)*pow(nDotV,6.));
    outgoingLight+=gem*(vec3(.027,.153,.122)*pow(1.-nDotV,1.31)+vec3(.011,.065,.047)*vein);
    // Synthetic light transport from the girdle into the pavilion. Facet
    // orientation bends the caustic toward the viewer and changes as we bank.
    if(tag(16.)>.5){
       vec3 ray=refract(-eyeDir,normal,.619);
       float band=pow(.5+.5*cos(12.82*ray.x+18.64*ray.y+7.61*reflected.z+vein*.92),3.);
       float caustic=pow(1.-clamp(abs(dot(ray,vec3(.63,.69,.362))),0.,1.),3.);
       vec3 inside=vec3(.007,.165,.096)*(.35+.85*band)+vec3(.26,1.27,.788)*caustic;
       outgoingLight=outgoingLight*.816+inside*(.68+.51*uPower)+softbox*(.32+.89*grazing)+vec3(.045,.341,.162)*grazing;
    }
    outgoingLight+=vec3(.105,.067,.013)*gilt*(.36+grazing);
    // A layered dichroic visor, with a horizon reflected across the curved glass.
    if(glass>.5){
       vec3 glassHue=mix(vec3(.023,.072,.151),vec3(.008,.134,.138),JADE);
       vec3 coat=mix(vec3(.98,.33,.083),vec3(.67,1.,.86),JADE);
       vec3 worldR=inverseTransformDirection(reflected,viewMatrix);
       float glint=exp(-abs(worldR.y+.049)*27.);
       float roll=pow(clamp(1.-nDotV,0.,1.),1.6);
       float sky=smoothstep(-.16,.28,worldR.y);
       outgoingLight=outgoingLight*.412+glassHue*(.14+.451*sky)
           +coat*(roll*(.29+.48*sky)+glint*.193)+softbox*(.182+1.08*grazing);
    }
    // Attenuate incident light only. Emissive strips stay readable in sockets.
    diffuseColor.a=mix(diffuseColor.a,clamp(.425+.464*grazing+.621*softbox.b,.425,.923),glass);
    float shade=mix(.095,1.,pow(ao,1.39));
    outgoingLight*=mix(shade,sqrt(shade),glass+lip*.49);
    vec3 tube=vColor.rgb;
    float watt=1.24*tag(3.)+3.79*tag(4.)+.497*tag(6.)+.165*tag(16.);
    outgoingLight+=tube*watt*(1.+1.45*uPower);
    outgoingLight+=vec3(.62,.035,.002)*uHit;
    #include <opaque_fragment>`)
 }
 return mat
}
