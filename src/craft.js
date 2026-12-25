import * as THREE from 'three';

// F-07 "Peregrine". Coordinates are in the craft frame, with the nose pointing down -Z.
const ceramic = 0xfff9ef, white = 0xe3edf4, pearl = 0xc9d7e2, red = 0xff391a,
  scarlet = 0xe91d0d, ember = 0xff731b, black = 0x0c121a, graphite = 0x253142,
  iron = 0x46505f, nickel = 0x9faebc;
const skin = [
  [0, 1], [.63, .98], [.96, .38], [1, -.14], [.84, -.69], [.56, -.96],
  [0, -1], [-.56, -.96], [-.84, -.69], [-1, -.14], [-.96, .38], [-.63, .98],
];
const nozzle = [
  [.69, 1], [1, .48], [1, -.48], [.69, -1],
  [-.69, -1], [-1, -.48], [-1, .48], [-.69, 1],
];
const mix = (a, b, t) => a.map((v, i) => v + t * (b[i] - v));
const add = (a, b) => a.map((v, i) => v + b[i]);
const section = ([z, x, y, w, h, d = h], profile = skin) =>
  profile.map(([u, v]) => [x + w * u, y + (v < 0 ? d : h) * v, z]);
const mirror = (side, points) => points.map(([x, y, z]) => [x * side, y, z]);

function polish(geo, threshold) {
  const {position:p,normal:n}=geo.attributes;
  const weld=new Map();
  for(let i=0;i<p.count;i++) {
    const id=p.getX(i)+','+p.getY(i)+','+p.getZ(i);
    if(!weld.has(id)) weld.set(id,[]);
    weld.get(id).push({i,dir:new THREE.Vector3().fromBufferAttribute(n,i)});
  }
  const sum=new THREE.Vector3();
  for(const fan of weld.values()) for(const {i,dir} of fan) {
    sum.set(0,0,0);
    for(const other of fan) if(dir.dot(other.dir)>threshold) sum.add(other.dir);
    sum.normalize();
    n.setXYZ(i,sum.x,sum.y,sum.z);
  }
}

// Build geometry in material batches. Small panel gaps and lips are physical geometry,
// so the markings and grazing specular highlights hold up in the nose and tail views.
function builder() {
  const groups = {};
  const rgb = new THREE.Color();
  function tri(a, b, c, color, mat = 'paint') {
    const bucket = groups[mat] ||= { p: [], c: [] };
    bucket.p.push(...a, ...b, ...c);
    rgb.set(color);
    for (let i = 0; i < 3; i++) bucket.c.push(rgb.r, rgb.g, rgb.b);
  }
  function quad(a, b, c, d, color, mat) {
    tri(a, b, c, color, mat);
    tri(c, d, a, color, mat);
  }
  function face(p, color, mat) {
    for (let i = 1; i < p.length - 1; i++) tri(p[0], p[i], p[i+1], color, mat);
  }
  function join(p, q, color, mat) {
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length;
      quad(p[i], p[j], q[j], q[i], color, mat);
    }
  }
  function loft(rows, color, mat, profile = skin) {
    const sections = rows.map(row => section(row, profile));
    face(sections[0], color, mat);
    for (let i = 1; i < sections.length; i++) join(sections[i-1], sections[i], color, mat);
    face(sections.at(-1), color, mat);
  }
  function plate(p, delta, color, mat, bevel = .055, edge = color) {
    const center = p.reduce((a, b, i) => mix(a, b, 1/(i+1)));
    const cap = p.map(v => mix(v, center, bevel));
    const lip = p.map(v => mix(v, add(v, delta), .27));
    const back = p.map(v => add(v, delta));
    face(cap, color, mat);
    join(cap, lip, color, mat);
    join(lip, back, edge, mat);
    face(back, edge, mat);
  }
  function build(root, materials) {
    for (const [name, {p, c}] of Object.entries(groups)) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      geo.computeVertexNormals();
      if(name==='glass') polish(geo,.645);
      if(name==='paint') polish(geo,.91);
      const mesh = new THREE.Mesh(geo, materials[name]);
      mesh.name = 'F-07 / ' + name;
      root.add(mesh);
    }
  }
  return { quad, face, join, loft, plate, build };
}

// Stencilled race number. Use projected polygons for crisp printing at any distance.
function raceNumber(b, project, ink) {
  const strokes = [
    [[0,.16],[.12,0],[.46,0],[.46,.18],[.17,.18],[.17,.94],[0,.94]],
    [[0,.85],[.17,.82],[.33,.82],[.33,.18],[.5,.04],[.5,.86],[.38,1],[.024,1]],
    [[.58,0],[1.1,0],[1.1,.18],[.58,.18]],
    [[.93,.18],[1.1,.18],[.82,1],[.62,1]],
  ];
  for (const line of strokes) {
    const outline = line.map(([u,v]) => new THREE.Vector2(u,v));
    const points = line.map(([u,v]) => project(u + (1-v)*.17, v));
    for (const ids of THREE.ShapeUtils.triangulateShape(outline, []))
      b.face(ids.map(i => points[i]), ink);
  }
}

function fuselage(b) {
  b.loft([
    [-2.984,0,-.11,.015,.01], [-2.55,0,-.08,.16,.095], [-1.52,0,-.04,.37,.19,.17],
    [-.84,0,-.01,.56,.27,.25], [.07,0,0,.64,.31,.30], [.86,0,-.02,.51,.24,.26],
    [1.48,0,-.04,.315,.16,.16], [1.64,0,-.015,.21,.08,.11],
  ], graphite, 'metal');
  b.loft([
    [-2.96,0,-.099,.035,.025],[-2.38,0,-.051,.22,.136],[-1.61,0,.019,.377,.215],
    [-.78,0,.049,.532,.269,.19],[.11,0,.075,.545,.247,.18],[.805,0,.065,.376,.14,.125],
  ], ceramic);
  b.loft([
    [-2.97,0,-.091,.018,.023],[-2.38,0,.071,.056,.025],[-1.61,0,.217,.099,.027],
  ], red);

  // Canopy sits on a dark gasket in a white fairing.
  const controls=[
    [-2.074,0,.132,.045,.014],[-1.85,0,.196,.199,.096],[-1.339,0,.243,.324,.258],
    [-.899,0,.257,.373,.378],[-.429,0,.28,.395,.403],[-.058,0,.273,.386,.376],
    [.297,0,.246,.303,.218],[.453,0,.218,.223,.098]
  ];
  const curve=new THREE.CatmullRomCurve3(controls.map(([z,x,y,w,h])=>new THREE.Vector3(z,y,h)));
  const girth=new THREE.CatmullRomCurve3(controls.map(([z,x,y,w,h])=>new THREE.Vector3(z,w,0)));
  const bubble=Array.from({length:30},(_,i)=>{
    const a=curve.getPoint(i/29),w=girth.getPoint(i/29);
    return [a.x,0,a.y,w.y,a.z];
  });
  const glassShape=Array.from({length:23},(_,i)=>[Math.sin(Math.PI*(i-11)/22),Math.cos(Math.PI*(i-11)/22)]);
  glassShape.push([.83,-.45],[-.83,-.45]);
  b.loft(bubble.map(([z,x,y,w,h]) => [z,x,y-.03,w+.035,h+.008,.13]), black, 'metal', glassShape);
  b.loft(bubble, 0x0b1d2d, 'glass', glassShape);
  for(let k of [4,23]) {
    const trims=bubble.slice(k,k+2).map(([z,x,y,w,h],i)=>[z-(i?.034:0),x,y,w+.005,h+.006]);
    b.loft(trims,k===4?graphite:iron,'metal',glassShape);
  }
  b.loft([[-.425,0,.298,.407,.393],[-.391,0,.298,.408,.394]], iron, 'metal', glassShape);
  b.loft([
    [.043,0,.248,.36,.294], [.181,0,.251,.328,.272],
    [.38,0,.216,.303,.25], [.859,0,.158,.242,.174],
  ], graphite, 'metal');
  for (const s of [-1,1]) {
    b.plate(mirror(s, [[.203,.056,-2.117],[.504,.144,-1.302],[.658,.163,-.551],
      [.429,.281,-.778],[.309,.222,-1.482]]), [0,-.147,.051], ceramic);
    b.plate(mirror(s, [[.472,.195,-1.166],[.542,.164,-1.094],[.698,.143,-.417],
      [.606,.224,-.425]]), [0,-.14,.022], red);
    b.plate(mirror(s, [[.421,.24,-.42],[.54,.195,-.516],[.55,.176,.567],
      [.315,.255,1.108],[.367,.325,.284]]), [0,-.16,0], white);
    b.loft([[-.462,s*.531,.234,.017,.018],[.345,s*.48,.252,.027,.021],
      [.615,s*.419,.244,.014,.011]], 0x51faff, 'light');
    b.loft([[-.754,s*.48,.015,.124,.11],[.483,s*.481,.015,.145,.179],
      [1.115,s*.412,.014,.115,.139],[1.41,s*.347,.023,.077,.095]], iron, 'metal');
  }
}

function wing(b, s, pivot) {
  // A cranked wing with an exposed carbon spar. Map the plating to a swept chord.
  const x0=1.13, dz=.71;
  function at(x,v,h=0) {
    const a=x-x0, lead=-.8+1.36*a, tail=.79+dz*a;
    return [s*x, .051+.082*a+.024*(1-v)+h, lead+(tail-lead)*v];
  }
  b.plate([at(.49,.0,-.05),at(1.12,0,-.05),at(2.41,0,-.05),
    at(2.39,.98,-.05),at(.64,.62,-.05)], [0,-.084,.018], graphite,'metal',.04,black);
  function panel(x0,x1,v0,v1,col,h=0,depth=.069,mat) {
    b.plate([at(x0,v0,h),at(x1,v0,h),at(x1,v1,h),at(x0,v1,h)],
      [0,-depth,0], col,mat,.053);
  }
  panel(1.087,2.37,.003,.046,nickel,.002,.08,'metal');
  panel(1.116,1.57,.057,.674,white);
  panel(1.58,1.816,.057,.69,ceramic);
  panel(1.82,1.892,.057,.69,red);
  panel(1.895,1.936,.057,.69,ceramic);
  panel(1.94,2.204,.057,.708,red);
  panel(2.216,2.37,.057,.956,white);
  panel(2.228,2.35,.545,.938,graphite,.011,.049,'metal');
  panel(2.266,2.322,.62,.959,0xb9ffff,.022,.023,'light');
  for (let i=0;i<4;i++) {
    const x=2.016+i*.037;
    panel(x,x+.019,.09,.31,ceramic,.008,.014);
  }
  if (s>0) {
    raceNumber(b,(u,v) => at(1.383+u*.29,.275+v*.313-u*.107,.013),black);
  } else {
    for (let i=0;i<3;i++) {
      const v=.329+i*.117;
      b.face([at(1.41,v,.008),at(1.69,v-.157,.008),
        at(1.57,v-.037,.008),at(1.406,v+.055,.008)],scarlet);
    }
  }

  // Independent elevon. The pivot is the inboard endpoint of the hinge.
  const flap=builder();
  pivot.position.set(...at(1.15,.71));
  function corners(a,c,v0,v1,h) {
    return [[a,v0],[c,v0],[c,v1],[a,v1]].map(([x,v]) =>
      at(x,v,h).map((n,i) => n-pivot.position.getComponent(i)));
  }
  flap.plate(corners(1.154,2.194,.702,1,.002),[0,-.068,.013],white,'paint',.064,iron);
  flap.plate(corners(1.649,2.191,.742,.933,.014),[0,-.036,0],red,'paint',.04,scarlet);
  flap.plate(corners(1.217,1.575,.742,.869,.012),[0,-.026,0],graphite,'paint',.045);
  flap.face(corners(1.289,1.556,.81,.837,.023),0xabffff,'light');
  b.loft([[.892,2.274*s,.136,.037,.052],[1.187,2.317*s,.165,.079,.088],
    [1.517,2.351*s,.207,.052,.067],[1.652,2.36*s,.219,.033,.036]],graphite,'metal');
  b.loft([[.926,2.294*s,.157,.015,.029],[1.145,2.328*s,.192,.068,.079],
    [1.511,2.357*s,.24,.041,.039]],red);
  b.loft([[1.514,2.35*s,.205,.047,.063],[1.655,2.36*s,.212,.036,.029]],
    0x94feff,'light',nozzle);
  return flap;
}

const tau=2*Math.PI, cyan=0x57ecff, gold=0xe8943b, carbon=0x0f1823;
const ringX=.91,ringY=.064;

// Fasteners and shafts are baked into the existing metal batch. The short
// ring at the base of each shaft is the exposed end cap of the bearing.
function shaft(b,p,q,r,R,color,mat='metal',count=10) {
  const n=new THREE.Vector3(...q).sub(new THREE.Vector3(...p)).normalize();
  const u=new THREE.Vector3().crossVectors(n,Math.abs(n.y)>.87?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0)).normalize();
  const v=new THREE.Vector3().crossVectors(n,u);
  function circle(c,r){
    return Array.from({length:count},(_,i)=>{
      const a=tau*i/count;
      return new THREE.Vector3(...c).addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a)).toArray();
    });
  }
  const a=circle(p,r),d=circle(q,R);
  b.join(a,d,color,mat);b.face(a,color,mat);b.face(d,color,mat);
}
function pin(b,x,y,z,r){
  shaft(b,[x,y-.012,z],[x,y,z],r,r*.82,iron,'metal',8);
  shaft(b,[x,y+.001,z],[x,y+.003,z],r*.49,r*.49,nickel,'metal',6);
}

// A machined lift strut tracking the underside of the rotating wing.
// Both halves telescope around a common axle fixed to the transmission.
function servo(root,outer,s,materials) {
  const arm=new THREE.Group(),x=new THREE.Vector3(1,0,0);
  const c=builder();
  for(const [a,b,r,w,col] of [
    [0,.21,.057,.057,graphite],[.17,.21,.07,.07,iron],
    [.22,.49,.045,.045,nickel],[.495,.51,.066,.066,gold],
    [.511,.887,.066,.066,graphite],[.78,.855,.071,.071,nickel],
    [.856,.996,.08,.052,iron]
  ])shaft(c,[a,0,0],[b,0,0],r,w,col);
  arm.position.set(1.346*s,.084,.735);
  c.build(arm,materials);
  root.add(arm);
  const end=new THREE.Vector3();
  return ()=>{
    end.set(.711*s,.121,.55).applyQuaternion(outer.quaternion).add(outer.position).sub(arm.position);
    arm.scale.x=end.length();arm.quaternion.setFromUnitVectors(x,end.normalize());
  };
}

function engine(b,s) {
  // A nacelle with a tapered intake, an exposed suspension cradle and a
  // porcelain cowl built in separate sections over the insulated core.
  const x=ringX*s;
  const shape = Array.from({length:24},(_,i)=>{
    const a=i/24*tau, q=t=>Math.sign(t)*Math.abs(t)**.766;
    return [q(Math.sin(a)),q(Math.cos(a))];
  });
  function pod(rows,c,material) {
    b.loft(rows.map(([z,y,w,h,d])=>[z,x,y,w,h,d]),c,material,shape);
  }
  pod([[-1.6,-.025,.03,.022],[-1.23,0,.177,.124],[-.68,.036,.336,.213],
    [-.1,.072,.415,.291],[.77,.058,.456,.305],[1.137,.055,.434,.313]],black,'metal');
  pod([[-1.636,-.041,.03,.023],[-1.25,.023,.227,.126],[-.88,.055,.335,.191],
    [-.29,.084,.393,.254,.122],[-.067,.08,.409,.287,.128]],white);
  pod([[-1.598,-.02,.019,.023],[-1.254,.13,.085,.032],[-.883,.216,.148,.048],
    [-.297,.298,.176,.059],[-.067,.321,.167,.059]],scarlet);
  pod([[-1.125,-.025,.265,.05,.118],[-.338,-.069,.397,.058,.145],[.859,-.091,.451,.078,.201],
    [1.204,-.046,.409,.078,.216]],pearl);
  pod([[-.014,.079,.418,.294,.176],[.187,.082,.442,.309,.171],
    [.556,.089,.464,.319,.188],[.915,.069,.467,.327,.191]],ceramic);
  pod([[.917,.067,.465,.322,.19],[1.01,.063,.453,.322,.201]],scarlet);
  pod([[1.037,.064,.45,.32,.204],[1.123,.064,.44,.321,.209],[1.186,.062,.425,.312,.235]],pearl);
  // Thin inspection lip, carbon inlet and visible independent radiator fins.
  const at=(a,z,h)=>[x+s*a,.413-.044*a*a-.018*(z-.45)**2+h,z];
  const chip=(a,c,z,q,y,d,col,mat='metal')=>b.plate([at(a,z,y),at(c,z,y),at(c,q,y),at(a,q,y)],
    [0,-d,0],col,mat,.067,carbon);
  chip(-.229,.189,.006,.872,-.007,.083,graphite);
  chip(-.197,.156,.031,.846,.003,.036,black);
  chip(-.189,-.166,.135,.803,.009,.016,cyan,'light');
  chip(.13,.146,.135,.803,.009,.016,cyan,'light');
  for(let i=0;i<7;i++) {
    const z=.065+.112*i;
    const m=.08*Math.max(i-5,0);
    const p=[at(-.158,z,.038),at(.113,z+.044,.038),at(.11-m,z+.118,.009),at(-.153+m,z+.071,.009)];
    b.plate(p,[0,-.028,0],i===0?nickel:iron,'metal',.084,graphite);
    b.face([p[0],p[1],add(p[1],[0,.001,.009]),add(p[0],[0,.001,.009])],nickel,'metal');
  }
  function streak(a,c,y,col){
    b.plate([at(a,.015,y),at(c,.032,y),at(c,.646,y),at(a,.78,y)],[0,-.08,0],col,'paint',.05,col);
  }
  streak(-.296,-.248,-.039,red);
  streak(.205,.311,-.021,red);
  // Carbide side clamps tie the two anodized rails to the intake.
  for(let m of [-1,1]) {
    const seg=(z,k)=>[s*(ringX+m*.426),.06+k,z];
    b.plate([seg(.32,.062),seg(.95,.089),seg(1.104,.015),seg(.68,-.064)],[s*m*.055,-.027,0],graphite,'metal');
  }

  // Turbine stator rings and recessed fan. Each ring has an actual inner wall.
  const pt=(a,rad,z)=>[x+rad*Math.cos(a),ringY+rad*.828*Math.sin(a),z];
  const band=(r,z,R,Z,col,mat='metal',f=0,span=tau,n=36)=>{
    for(let i=0;i<n;i++){
      const a=f+span*i/n,h=a+span/n;
      b.quad(pt(a,r,z),pt(h,r,z),pt(h,R,Z),pt(a,R,Z),col,mat);
    }
  };
  const stack=[
    [.37,1.055],[.448,1.208,graphite],[.458,1.224,nickel],[.459,1.253,iron],
    [.427,1.27,graphite],[.428,1.287,cyan,'light'],[.465,1.317,black],[.464,1.368,iron],
    [.398,1.41,graphite],[.318,1.65,carbon],[.296,1.66,0x11527f],[.288,1.66,cyan,'light'],
    [.267,1.631,0x234658],[.213,1.603,0x008ed5,'light'],[.178,1.612,0x4defff,'light'],
    [.165,1.632,0x134267],[.142,1.646,0x82ffff,'light'],[.118,1.648,0x007aa5,'light'],
    [0,1.657,0xacfbff,'light']
  ];
  for(let i=1;i<stack.length;i++)band(...stack[i-1].slice(0,2),...stack[i]);
  for(let i=0;i<24;i++){
    const a=i*tau/24,D=tau/24;
    band(.456,1.305,.463,1.375,i%3===0?nickel:graphite,'metal',a+.026,D-.052,2);
    band(.427,1.277,.432,1.299,i%3===0?0x59edff:0x215878,'light',a+.034,D-.068,2);
    b.quad(pt(a,.158,1.646),pt(a+.103,.162,1.646),pt(a+.297,.257,1.637),
      pt(a+.256,.277,1.636),0x0d3e59,'metal');
    band(.189,1.653,.244,1.653,cyan,'light',a+.101,.048,1);
  }
}

// Physical iris. Each of the eighteen curved petals has its own facet, raised
// ceramic heat shield, hinge collar, glowing throat and a phosphor tick.
function iris(s,materials,root) {
  const x=ringX*s;
  const shape=aperture=>{
    const b=builder(),n=18;
    const pt=(a,r,z)=>[x+Math.cos(a)*r,ringY+Math.sin(a)*r*.828,z];
    const outer=.345+.112*aperture, tip=1.817-.106*aperture;
    for(let i=0;i<n;i++){
      let a=i*tau/n,d=tau/n,step=.093*s;
      const at=(u,v,layer=0)=>pt(a+d*(u+.032*(.5-u))+step*v,
        .46*(1-v)+outer*v+.022*Math.sin(v*Math.PI)+layer,1.337+v*(tip-1.337));
      const panel=(a,c,v,f,dy,col,mat='metal')=>
        b.quad(at(a,v,dy),at(c,v,dy),at(c,f,dy),at(a,f,dy),col,mat);
      for(let j=0;j<3;j++){
        const f=j/3,u=(j+1)/3;
        panel(0,1,f,u,-.021,carbon);
        panel(.037,.96,f,u,0,i%3?iron:0x617782);
        panel(.02,.086,f,u,.001,nickel);
        panel(.143,.842,f,u,.003,i%3?graphite:iron);
        panel(.36,.66,f,u,.004,i%3?iron:nickel);
      }
      panel(.114,.88,.039,.152,.008,i%3?nickel:gold);
      panel(.216,.782,.769,.878,.011,i%3?0x2b425e:cyan,i%3?'metal':'light');
      panel(.076,.917,.913,.991,.006,nickel);
      b.quad(at(.01,1,.004),at(.99,1,.004),at(.99,1,-.035),at(.01,1,-.035),iron,'metal');
      b.quad(at(.01,1,-.036),at(.99,1,-.036),
        pt(a+d+step,.259,1.658),pt(a+step,.259,1.658),0x134c67,'light');
      b.quad(at(.104,1,-.022),at(.896,1,-.022),
        at(.896,1,-.033),at(.104,1,-.033),0x81fbff,'light');
    }
    const group=new THREE.Group();b.build(group,materials);return group;
  };
  const closed=shape(0),open=shape(1);
  for(let i=0;i<closed.children.length;i++){
    const obj=closed.children[i],q=open.children[i].geometry;
    obj.geometry.morphAttributes.position=[q.attributes.position];
    obj.geometry.morphAttributes.normal=[q.attributes.normal];
    obj.updateMorphTargets();
  }
  root.add(closed);
  return k=>{for(const mesh of closed.children)mesh.morphTargetInfluences[0]=k};
}
function spine(b) {
  // A continuous dorsal spine from the canopy to the V-shaped thermal separator.
  const keel=[
    [.031,0,.249,.326,.334,.136],[.161,0,.271,.369,.312,.145],
    [.51,0,.249,.352,.283,.136],[.812,0,.229,.321,.232,.168],
    [1.245,0,.183,.266,.193,.18],[1.514,0,.122,.234,.127,.184],
    [1.728,0,.089,.176,.093,.122],[1.828,0,.086,.121,.069,.054]
  ];
  b.loft(keel,graphite,'metal');
  const s1=keel.slice(1).map(([z,x,y,w,h])=>[z+.002,x,y+.01,w*.99,h,.063]);
  b.loft(s1,pearl);
  b.loft(s1.map(([z,x,y,w,h])=>[z+.004,x,y+h-.029,w*.47,.049,.06]),ceramic);
  b.loft(s1.map(([z,x,y,w,h])=>[z+.006,x,y+h-.006,w*.268,.049,.04]),scarlet);
  const at=(x,z,y)=>[x,y,z];
  for(const s of [-1,1]){
    // Forward chines, low-profile canards and raised wing-root hydraulic rails.
    const tab=(p,d,col,mat='paint',trim=iron)=>b.plate(mirror(s,p),[0,-d,0],col,mat,.05,trim);
    tab([[.214,-.051,-2.36],[.344,.046,-2.14],[1.387,.083,-.912],
      [1.281,.041,-.752],[.512,.053,-1.146]],.068,graphite,'metal',black);
    tab([[.342,.051,-2.112],[.492,.076,-2.003],[1.526,.114,-.937],[1.395,.082,-.842],
      [.826,.088,-1.344]],.065,white);
    tab([[1.219,.116,-1.233],[1.473,.127,-.972],[1.337,.109,-.887],
      [1.105,.091,-1.112]],.038,scarlet,'paint',red);
    tab([[.465,.273,-.413],[.523,.261,-.367],[.557,.177,.109],
      [.448,.303,.592],[.417,.33,.304]],.081,scarlet,'paint',carbon);
    tab([[.428,.334,.299],[.552,.232,.066],[.513,.225,1.156],[.369,.28,1.376],
      [.33,.394,.76]],.068,iron,'metal',graphite);
    tab([[.411,.358,.327],[.464,.31,.325],[.441,.308,1.2],[.381,.288,1.386],
      [.307,.36,1.192],[.34,.414,.69]],.047,white);
    tab([[.387,.363,.373],[.412,.36,.414],[.398,.341,1.083],[.377,.332,1.14]],.026,cyan,'light');
    // Long bright rail folds into the base of each nacelle.
    shaft(b,[.456*s,.279,.494],[.396*s,.226,1.204],.042,.037,nickel);
    shaft(b,[.415*s,.237,.92],[.395*s,.223,1.211],.061,.045,graphite);
    for(let j=0;j<3;j++)pin(b,s*(.428-.019*j),.376-j*.021,.453+.21*j,.022);
    // A longitudinal heat sink between the nacelles.
    for(let i=0;i<6;i++){
      let z=.657+.087*i,y=.419-i*.025,x=.284-i*.013;
      tab([[x-.084,y+.038,z],[x+.042,y+.005,z],[x+.046,y-.014,z+.062],[x-.07,y+.027,z+.061]],
        .045,graphite,'metal',black);
    }
    tab([[.12,.29,1.202],[.35,.198,1.061],[.398,.174,1.264],[.149,.089,1.82]],.089,graphite,'metal');
    tab([[.12,.288,1.205],[.31,.241,1.144],[.329,.182,1.298],[.118,.129,1.784]],.047,white);
    tab([[.11,.186,1.481],[.279,.185,1.311],[.213,.163,1.525],[.117,.14,1.753]],
      .042,red,'paint',graphite);
  }
  // Inspection panel at the tail with a recessed vent and 4 curved blades.
  const pp=(d,z,h)=>[d,.616-(z-.41)*.215-.042*Math.max(0,z-.99)-.16*d*d+h,z];
  b.plate([pp(-.124,.41,.007),pp(.124,.41,.007),pp(.16,.99,.003),pp(-.16,.99,.003)],
    [0,-.051,.02],graphite,'metal',.046,black);
  b.plate([pp(-.113,.425,.013),pp(.113,.425,.013),pp(.146,.975,.014),pp(-.146,.975,.014)],
    [0,-.016,.012],scarlet,'paint',.062,red);
  b.plate([pp(-.161,1.027,.004),pp(.161,1.027,.004),pp(.151,1.391,.002),pp(-.151,1.391,.002)],
    [0,-.087,0],carbon,'metal');
  for(let j=0;j<4;j++){
    const w=.139-j*.006,z=1.069+.077*j;
    b.plate([pp(-w,z,.038),pp(w,z,.038),pp(w-.018,z+.061,.016),pp(-w+.018,z+.061,.016)],
      [0,-.042,-.01],j===0?nickel:iron,'metal',.053,graphite);
  }
  for(let m of [-1,1]){
    for(let z of [.451,.916])pin(b,...pp(.099*m,z,.019),.015);
  }
  // Tapering split amber rear running light, fins below.
  const tail=[ [1.30,0,.019,.287,.188,.192],[1.628,0,.011,.224,.138,.169],
    [1.837,0,.027,.202,.107,.159],[1.921,0,.054,.142,.06,.073]];
  b.loft(tail,carbon,'metal',nozzle);
  b.loft([[1.904,0,.074,.176,.02],[1.94,0,.066,.156,.02]],0xff490b,'light',nozzle);
  b.loft([[1.892,0,.001,.126,.011],[1.943,0,.012,.111,.012]],red,'light',nozzle);
  for(let i=-2;i<=2;i++){
    const x=i*.066;
    b.plate([at(x,1.392,-.137),at(x,1.556,-.224),at(x,1.775,-.193),at(x,1.839,-.07)],
      [.025,0,0],iron,'metal',.066,graphite);
  }
}

// Upper scissor wing on the aft pylon. The dark hinge and the root actuator
// stay in the nacelle while the pair fold inward above the main flight plane.
function sweep(s,b,root,materials) {
  const anchor=[s*1.175,.166,.108],part=new THREE.Group(),c=builder();
  part.position.set(...anchor);

  const at=(x,f,h=0)=>{
    const z=-.68+1.064*x+f*(1.007-.41*x);
    return [s*x,.075+.164*x+.078*(1-f)+h,z];
  };
  const quad=(p,col,edge,d=.047,mat='paint')=> c.plate(p.map(v=>at(...v)),[0,-d,.024],col,mat,.044,edge);
  quad([[-.13,0],[1.518,0],[1.574,.66],[1.418,.926],[.318,1.025],[-.16,.727]],
    graphite,black,.097,'metal');
  quad([[-.05,.006,.014],[1.623,.019,.032],[1.595,.151,.033],[-.023,.174,.034]],
    iron,graphite,.081,'metal');
  quad([[.019,.066,.043],[.693,.064,.05],[.817,.535,.045],[.042,.795,.043]],ceramic,pearl,.058);
  quad([[.744,.067,.048],[1.324,.079,.046],[1.484,.445,.053],[.912,.52,.052]],white,graphite);
  quad([[1.111,.072,.052],[1.205,.07,.054],[1.376,.467,.067],[1.273,.464,.061]],red,scarlet);
  quad([[1.27,.059,.067],[1.603,.048,.082],[1.614,.241,.085],[1.486,.678,.048],
    [1.448,.412,.054]],red,scarlet);
  quad([[.055,.794,.024],[.8,.616,.02],[1.375,.572,.026],[1.254,.862,.015],
    [.387,.913,.041],[.014,.991,.034]],graphite,iron,.075,'metal');
  quad([[.278,.835,.049],[.779,.723,.047],[1.27,.729,.041],[1.218,.805,.034],
    [.63,.842,.046]],red,scarlet,.05);
  quad([[.594,.939,.036],[1.458,.88,.017],[1.253,1.123,.033],[.482,1.233,.024]],
    white,carbon,.046);
  quad([[.36,.938,.042],[.926,.902,.036],[.73,.994,.044],[.302,1.045,.04]],cyan,cyan,.025,'light');
  for(let k=0;k<4;k++){
    const x=.14+.093*k;
    quad([[x,.23,.07],[x+.052,.232,.067],[x+.203,.607,.05],[x+.144,.613,.06]],graphite,carbon,.054,'metal');
  }
  for(const i of [.72,.913,1.04])pin(c,...at(i,.173,.07),.018);
  shaft(c,...[at(.711,1.077,-.034),at(.711,1.077,-.124)],.078,.048,graphite);
  // Arrowhead wing insignia.
  const mark=[[.861,.222],[.912,.221],[.995,.356],[1.057,.209],[1.112,.203],[1.019,.455],[.972,.455]];
  for(let k=0;k<2;k++)c.face((k?[2,3,4,5]:[0,1,2,5,6]).map(n=>at(...mark[n],.074)),scarlet);
  const q=at(1.563,.41,.029);
  c.loft([[q[2]-.16,q[0]-.025*s,q[1],.037,.028],[q[2]+.09,q[0],q[1],.072,.055],
    [q[2]+.322,q[0]-.005*s,q[1],.024,.027]],carbon,'metal');
  c.loft([[q[2]+.143,q[0],q[1]+.014,.058,.038],[q[2]+.334,q[0]-.003*s,q[1]+.007,.021,.021]],cyan,'light');
  part.name='F-07 / articulated upper wing';c.build(part,materials);root.add(part);
  b.plate(mirror(s,[[.947,.221,-.579],[1.262,.167,-.471],[1.429,.237,.123],
    [1.264,.181,.455],[.949,.134,.154]]),[0,-.13,0],graphite,'metal',.06,iron);
  return part;
}

// Outward-canted vertical tails. Ceramic leading edge with a cut-back
// trailing plane and the airframe number printed on both sides.
function rudder(b,s) {
  const p=(u,v,d=0)=>[s*(.987+.625*v+d),.268+.87*v,-.531+1.36*v+u*(1.439-.864*v)];
  function blade(u0,u1,v0,v1,bias,depth,c,mat,edge){
    b.plate([p(u0,v0,bias),p(u1,v0,bias),p(u1,v1,bias),p(u0,v1,bias)],[s*depth,0,0],c,mat,.047,edge);
  }
  blade(.022,.976,.015,.989,-.023,.067,graphite,'metal',carbon);
  blade(.012,.712,.017,.98,-.044,.116,ceramic,'paint',pearl);
  blade(.738,.996,.07,.58,-.048,.104,iron,'metal');
  blade(.75,.971,.614,.948,-.055,.106,graphite,'metal',carbon);
  blade(.83,.963,.707,.914,-.062,.134,red,'paint',scarlet);
  blade(.0,.721,.778,1.024,-.057,.129,red,'paint',scarlet);
  blade(.0,.698,.703,.741,-.059,.128,red);
  blade(-.036,.066,.327,.965,-.085,.161,iron,'metal',black);
  blade(.076,.704,.989,1.022,-.067,.145,carbon,'metal');
  blade(.266,.604,1.019,1.029,-.063,.115,0x69f4ff,'light');
  for(const d of [-.052,.084]){
    const flip=d*s<0;
    raceNumber(b,(x,v)=>p(.139+(flip?x:1.2-x)*.304,.644-v*.292,d),graphite);
    for(let i=0;i<4;i++){
      const y=.206+.022*i;
      b.face([p(.14,y,d),p(.585,y+.057,d),p(.599,y+.071,d),p(.152,y+.023,d)],scarlet);
    }
  }
}

function jets(root) {
  // The two jets share both the geometry and shader. A rounded cross-section
  // gives the plume volume even in a bank, where crossed billboards would pop.
  const g = new THREE.PlaneGeometry(1,1,36,28);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,0,.5), .65);
  const uniforms = { elapsed:{ value:0 }, thrust:{ value:0 }, heat:{ value:0 } };
  const nozzleMat = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide,
    uniforms,
    vertexShader:`
      uniform float elapsed, thrust;
      varying vec2 jetUV;
      void main() {
        jetUV=uv;
        float a = uv.x * 6.283185307;
        float z = clamp(uv.y,.0001,.9999);
        float shock = sin(27.*z-elapsed*3.);
        float sw = (1.-.104*shock*sqrt(z)) * pow(1.-z, .72);
        vec2 p = vec2(cos(a),sin(a));
        p = sign(p)*pow(abs(p),vec2(.94))*sw*vec2(.278,.225);
        p *= 1.+(.33+.043*sin(elapsed*62.+15.*z))*thrust;
        p*=1.+.083*cos(10.*z+9.*a+elapsed*6.)*z;
        p.x += z*z*.021*sin(8.*z+elapsed*20.);
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p,z,1.);
      }
    `,
    fragmentShader:`
      uniform float elapsed, thrust, heat;
      varying vec2 jetUV;
      void main() {
        float a = jetUV.x * 6.283185307;
        float z = clamp(jetUV.y,.0001,.9999);
        float swirl=sin(9.*a-27.*z+elapsed*8.);
        float streak=pow(max(.001,.5+.5*cos(16.*a+swirl*.78+z*4.)),7.);
        float pulses=pow(.5+.5*sin(z*27.-elapsed*9.),3.);
        float strut=pow(abs(cos(3.*a+swirl*.079)),24.);
        float filament=pow(abs(sin(5.*a)),19.);
        vec3 cold=mix(vec3(.29,1.44,1.51),vec3(.005,.32,1.54),smoothstep(.0,.67,z));
        cold+=vec3(.01,.68,.75)*strut;
        cold=mix(cold,vec3(1.6,2.6,3.72),thrust*(1.-smoothstep(.03,.54,z))*.85);
        vec3 fire=mix(cold,vec3(1.6,.35,.02),heat*.83);
        float alpha=(.151+.121*streak+.157*pulses+.044*swirl+.27*strut+.12*filament);
        alpha*=pow(1.-z,1.13)*(.11+.89*smoothstep(.022,.18,z));
        gl_FragColor=vec4(fire,alpha*(.92+.59*thrust));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  nozzleMat.forceSinglePass=true;
  const w=128, data=new Uint8Array(w*w*4);
  for(let i=0;i<w*w;i++) {
    const u=((i%w)+.5)/w*2-1, v=(Math.floor(i/w)+.5)/w*2-1;
    const a = Math.exp(-5.8*(u*u+v*v)) + .8*Math.exp(-2.8*u*u-505*v*v);
    data.set([255,255,255,Math.min(255,a*255)],i*4);
  }
  const map=new THREE.DataTexture(data,w,w);
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const haloMat=new THREE.SpriteMaterial({map,transparent:true,blending:THREE.AdditiveBlending,
    depthWrite:false,color:0x41caff,fog:false,opacity:.57});
  const emitters=[-1,1].map(s=>{
    const plume=new THREE.Mesh(g,nozzleMat);
    plume.name='F-07 / vector jet';
    plume.position.set(ringX*s,ringY,1.689);
    plume.renderOrder=3;
    const halo=new THREE.Sprite(haloMat);
    halo.position.set(ringX*s,ringY,1.83);
    halo.renderOrder=4;
    root.add(plume,halo);
    return {s,plume,halo};
  });
  return (t,thrust,turn,pitch,heat)=>{
    uniforms.elapsed.value=t;
    uniforms.thrust.value=thrust;
    uniforms.heat.value=heat;
    haloMat.color.setRGB(.055+heat*.94,.62-.44*heat,1.-.94*heat);
    haloMat.opacity=.194+thrust*.235+.025*Math.sin(t*98);
    for(const {s,plume,halo} of emitters) {
      plume.scale.z=(3.15+1.56*thrust)*(1+.025*Math.sin(68*t+s*9)+.046*s*turn);
      plume.rotation.set(.078*pitch,.019*s-.07*turn,0);
      halo.scale.set(1.66+.67*thrust,1.05+.42*thrust,1);
    }
  };
}

export function createCraft() {
  const root = new THREE.Group();
  root.name='F-07 / Peregrine';
  const standard=(metalness,roughness,envMapIntensity) => new THREE.MeshStandardMaterial({
    vertexColors:true,side:THREE.DoubleSide,metalness,roughness,envMapIntensity,
  });
  const materials={
    paint: standard(.28,.237,.73),
    metal: standard(.66,.324,.8),
    glass: standard(.57,.09,1.43),
    light:new THREE.MeshBasicMaterial({
      color:new THREE.Color(1.63,1.63,1.63),vertexColors:true,side:THREE.DoubleSide,fog:false,
    }),
  };
  const body=builder();
  fuselage(body);
  spine(body);
  const elevons=[-1,1].map(s=>{
    const pivot=new THREE.Group();
    pivot.name='F-07 / elevon';
    const geometry=wing(body,s,pivot);
    geometry.build(pivot,materials);
    rudder(body,s);
    engine(body,s);
    const aperture=iris(s,materials,root),blade=sweep(s,body,root,materials);
    const actuator=servo(root,blade,s,materials);
    root.add(pivot);
    return {s,pivot,actuator,aperture,blade,axis:new THREE.Vector3(1,.082*s,.90*s).normalize(),angle:0};
  });
  body.build(root,materials);
  const burn=jets(root);
  let thrust=0,fold=0;
  function update(t,dt,boost=0,turn=0,pitch=0,damage=0,overdrive=0) {
    const smooth=1-Math.exp(-18*dt);
    thrust+=smooth*(boost-thrust);
    fold+=(1-Math.exp(-6.6*dt))*(.37*boost+.63*overdrive-fold);
    for(const e of elevons) {
      e.aperture(.036+.026*Math.cos(3*t)+.93*thrust);
      e.blade.rotation.y=e.s*(-fold*.417+.015*Math.cos(1.7*t));
      e.blade.rotation.z=e.s*(.047-.069*fold+.034*e.s*turn);
      e.actuator();
      const angle=.037+.39*turn*e.s+.22*pitch-.115*thrust;
      e.angle+=smooth*(angle-e.angle);
      e.pivot.quaternion.setFromAxisAngle(e.axis,e.angle);
    }
    materials.paint.emissive.setRGB(.031+.44*damage,.027+.047*damage,.024);
    burn(t,thrust,turn,pitch,damage);
  }
  update(0,1);
  return {root,update};
}
