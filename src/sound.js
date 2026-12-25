// HELIO RUN · Original score in D minor. All instruments are made in memory.
// Each realm has a separate tempo and arrangement.
const B = 60 / 128;
const hz = m => 440 * 2 ** ((m - 69) / 12);
const unit = x => Math.min(1, Math.max(0, Number(x) || 0));
const chords = [
  // Sub, sustained voicing and the four pitches of the moving ostinato.
  [38, [50, 57, 65, 76], [57, 64, 65, 72]],
  [34, [46, 53, 62, 69], [53, 60, 62, 69]],
  [29, [53, 60, 67, 69], [57, 60, 67, 69]],
  [36, [48, 55, 64, 74], [55, 60, 64, 74]],
  [31, [43, 53, 58, 65], [55, 58, 62, 69]],
  [33, [45, 52, 60, 67], [52, 57, 60, 67]],
];
const score = [
  0, 1, 2, 3,   0, 1, 2, 3,  0, 1, 2, 3,  4, 1, 0, 3,
  1, 3, 0, 5,   1, 3, 0, 0,  4, 1, 2, 3,  0, 1, 2, 3,
  0, 1, 2, 3,   1, 3, 0, 0,
];
// Notes are [eighth within the bar, MIDI pitch, length in eighths].
const theme = [
  [[0,69,2.7], [3,74,2.6], [6,76,.8], [7,77,1.5]],
  [[1,74,3], [5,72,1.4], [7,69,1.1]],
  [[1,67,1.5], [3,69,1], [4,72,2.7], [7,77,1.8]],
  [[1,76,2.2], [4,74,1.7], [6,72,1.5]],
  [[0,69,2], [2,74,1.4], [4,76,1], [5,77,3]],
  [[0,81,3.6], [4,77,1.8], [6,74,1.6]],
  [[0,72,3.2], [4,69,1.9], [6,67,1.6]],
  [[0,64,3.1], [4,67,1.8], [6,69,1.5]],
];
const answer = [
  [[0,65,2.2], [3,69,1.6], [5,74,3.6]],
  [[1,76,2.6], [4,74,1.7], [6,72,1.8]],
  [[0,69,3.6], [4,65,1.5], [6,64,1.6]],
  [[0,60,3], [4,64,1.8], [6,67,1.6]],
  [[0,69,2.3], [3,72,1.1], [4,74,3.5]],
  [[0,76,3.2], [4,79,2.3], [7,77,1]],
  [[0,76,2.5], [3,74,5.4]],
  [],
];

// Realm two: two 8-bar answers in D / F / G / A / C. A sparse zither pattern
// leaves the melody enough space to breathe between the long, bent flute notes.
const palaceChords = [
  [38,[50,57,65,72],[50,57,62,65,69]],
  [34,[50,57,62,65],[53,57,62,65,69]],
  [29,[48,57,65,67],[53,60,65,67,69]],
  [36,[48,55,62,67],[48,55,60,62,67]],
  [31,[50,55,65,69],[50,55,62,65,67]],
];
const palacePlan = [0,0,1,2, 4,3,1,0, 1,3,0,2, 4,1,3,0];
const fluteSong = [
  [[4,69,2.5,-45],[7,72,.72]],
  [[0,74,4.5,-93],[5,72,1.35],[7,69,.79]],
  [[0,65,2.3],[3,67,.82],[4,69,2.6,-32]],
  [[0,72,3.5,-61],[4,69,1.63],[6,65,1.5]],
  [[0,67,3.75,-81],[5,65,.79],[6,62,1.5]],
  [[0,60,2.5],[3,62,.82],[4,67,2.1,-34],[7,69,1.35]],
  [[1,65,1.7],[3,69,.8],[4,72,1.6,-44],[6,69,1.15]],
  [[0,62,5.6,-128]],
  [[0,74,3.3,-55],[4,77,1.56],[6,74,1.1]],
  [[0,72,2.5],[3,69,.9],[4,67,2.6,-35],[7,69,.73]],
  [[0,74,4.4,-107],[5,77,1.1],[7,79,.72]],
  [[0,81,3.4,-54],[4,79,1.33],[6,77,1.27]],
  [[0,74,2.9],[3,72,.63],[4,69,2.7,-48]],
  [[0,65,1.81],[2,69,1.4],[4,74,3.28,-75]],
  [[0,72,3.2,-64],[4,67,1.75],[6,69,1.07]],
  [[0,74,5.64,-124]],
];

// Realm three: staggered accents over a 150 BPM breakbeat, then a four-on-the-floor coda.
const ionPlan = [0,1,3,5, 0,1,2,3, 4,1,0,3, 1,3,5,0];
const ionHook = [
  [[0,74,2.44],[3,69,.87],[4,77,2.44],[7,76,.88]],
  [[0,74,3.32],[4,72,1.43],[6,69,1.82]],
  [[0,67,1.33],[2,72,2.38],[5,76,2.39]],
  [[0,69,2.13],[3,72,1.28],[5,69,1.44]],
  [[0,74,2.81],[3,76,.86],[4,77,1.64],[6,81,1.63]],
  [[0,82,2.08],[3,81,1.03],[5,77,2.49]],
  [[0,81,2.15],[3,79,.88],[4,77,2.81]],
  [[0,76,3.25],[4,72,1.58],[6,64,1.34]],
];
const beats=[B,60/108,60/136,60/104,60/150,60/160,60/89,60/142,60/126,60/144,60/96,60/154,60/115,60/158,60/148,60/156];
// The city speaks in displaced sixteenths. Each phrase answers on a
// different inversion, leaving a hole on beat four for the rain.
const neonPlan=[0,5,1,3, 0,2,4,3, 1,3,5,0, 4,1,3,5];
const neonHook=[
  [[0,69,2],[3,72,1],[4,76,2],[7,77,1]],
  [[0,76,3],[4,72,1],[6,69,1.5]],
  [[0,65,1],[2,69,1],[3,74,2],[6,72,1]],
  [[1,67,1],[3,72,1.5],[5,76,2]],
  [[0,77,1],[2,76,1],[3,74,1.5],[6,69,1.4]],
  [[0,72,2],[3,77,1],[5,81,2.3]],
  [[0,79,1],[2,77,1],[3,74,2.5],[6,70,1]],
  [[0,72,2.7],[4,67,1],[5,72,1.8]],
];
// The volcanic ruins use a slower, rolling 12/8 feel. Horn calls in sixths
// and fifths over a low string ostinato and alternating deep skin drums.
const emberPlan=[0,0,1,3, 4,1,5,0, 1,3,0,2, 4,3,5,0];
const hornCalls=[
  [[0,50,3],[3,57,6],[10,60,1.8]],
  [[0,62,7],[8,60,2],[10,57,1.75]],
  [[0,53,4],[5,57,2],[8,62,3.6]],
  [[0,60,7],[9,55,2.7]],
  [[0,55,3.3],[4,58,2],[6,62,5]],
  [[0,65,6],[7,62,2],[10,60,1.75]],
  [[0,57,4.5],[6,60,2],[8,64,3.45]],
  [[0,62,9]],
];

// Crown of Ash. The ninth over the opening D minor and the C# on the
// dominant tie the three orchestrations together, even on a mid-bar change.
// Each tuple is [bass, upper orchestration, four notes of the string motor].
const solarChanges=[
  [38,[50,57,65,76],[50,57,62,65]], // Dm(add9)
  [34,[46,53,62,69],[46,53,62,65]], // Bbmaj7
  [29,[48,53,60,69],[53,57,60,65]], // F
  [36,[48,55,64,74],[48,55,62,64]], // C(add9)
  [31,[43,53,58,69],[43,50,58,62]], // Gm9
  [33,[45,52,61,67],[45,52,61,64]], // A7
  [39,[51,58,63,67],[51,58,63,67]], // Eb
  [33,[45,52,62,67],[45,52,59,62]], // A7sus4
];
const crownPlan=[0,1,4,5, 0,3,1,5, 4,0,6,1, 4,1,7,5];
// Entries are eighth, pitch, length in eighths. Each pair poses and resolves
// a question; bars 9–12 move to a much wider register for the eye reveal.
const crownCall=[
 [[0,62,2.5],[3,69,2.25],[6,65,1],[7,64,1]],
 [[0,62,3.75],[4,57,1.65],[6,65,1.55]],
 [[0,67,3.25],[4,70,1.74],[6,69,1.5]],
 [[0,64,2.8],[3,61,2],[6,57,1.55]],
 [[0,62,2.8],[3,69,1.8],[5,72,.8],[6,74,1.77]],
 [[0,76,3.54],[4,74,1.77],[6,72,1.64]],
 [[0,69,2.62],[3,65,1.45],[5,62,2.46]],
 [[0,64,2.35],[3,67,1.9],[5,64,1],[6,61,1.64]],
 [[0,67,2.36],[3,74,3.17],[7,72,.72]],
 [[0,69,4.42],[5,65,1.13],[7,62,.92]],
 [[0,63,2.34],[3,67,2.13],[6,70,1.69]],
 [[0,74,3.89],[4,72,1.85],[6,69,1.58]],
 [[0,70,3.25],[4,69,1.82],[6,67,1.8]],
 [[0,65,2.27],[3,69,1.82],[5,70,1],[6,74,1.79]],
 [[0,76,3.29],[4,74,1.84],[6,69,1.33]],
 [[0,73,4.53],[5,69,1.07]],
];

function instruments(ctx) {
  let seed = 18731;
  const rand = () => ((seed = Math.imul(seed, 16807) >>> 0) / 2147483648 - 1);
  const tau = 2 * Math.PI;
  // Each partial fits an integer number of cycles for click-free, slowly
  // beating stereo loops. The recurrence avoids millions of trig calls.
  function wave(seconds, spread, spectrum) {
    const buf = ctx.createBuffer(2, seconds * 24000, 24000);
    for (let ch = 0; ch < 2; ++ch) {
      const data = buf.getChannelData(ch);
      for (const [offset, level] of spread) {
        for (let j = 0; j < spectrum.length; ++j) {
          const freq = Math.round((220 + offset * (ch ? -1 : 1)) * (j + 1) * seconds);
          const angle = tau * freq / data.length;
          const phase = offset ? rand() * Math.PI : .41 * j;
          const r = 2 * Math.cos(angle), amp = level * spectrum[j];
          let a = Math.sin(phase) * amp, b = Math.sin(phase - angle) * amp;
          for (let i = 0; i < data.length; ++i) {
            data[i] += a;
            const v = r * a - b;
            b = a;
            a = v;
          }
        }
      }
      let power = 0;
      for (const v of data) power += v * v;
      const gain = .45 * Math.sqrt(data.length / power);
      for (let i = 0; i < data.length; ++i) data[i] *= gain;
    }
    return buf;
  }
  const pad = wave(3, [[0,.52],[-1.65,.45],[-.64,.75],[.37,.68],[1.33,.58]],
    [1,.61,.4,.31,.19,.15,.12,.10,.073,.062,.048,.037,.025,.02,.015]);
  const lead = wave(2, [[0,1],[-.53,.45],[1.04,.33]], [1,.45,.25,.2,.13,.08,.04,.02]);
  const bass = wave(1, [[0,1]], [1,.49,.32,.15,.13,.1,.07,.05,.035,.026,.022,.012]);
  const keys = wave(2, [[0,1],[.51,.24]], [1,.26,.07,.14,.02,.04,.02]);
  function sample(seconds, compute, rate = 32000) {
    const buf = ctx.createBuffer(2, Math.floor(seconds * rate), rate);
    for (let ch = 0; ch < 2; ++ch) {
      const a = buf.getChannelData(ch);
      let slow = 0, fast = 0;
      for (let i = 0; i < a.length; ++i) {
        const t = i / rate, n = rand();
        slow += .18 * (n - slow);
        fast += .68 * (n - fast);
        a[i] = compute(t, n, slow, fast, ch);
      }
    }
    return buf;
  }
  const kick = sample(.54, (t,n) => {
    const p = tau * (47*t + 2.1*(1-Math.exp(-43*t)) + .42*(1-Math.exp(-370*t)));
    return .93*Math.tanh(1.52*Math.sin(p))*Math.exp(-10*t) + .27*n*Math.exp(-460*t);
  });
  const clap = sample(.62, (t,n,s,f) => {
    const body = .55*Math.sin(tau*(174*t+.71*(1-Math.exp(-84*t))))*Math.exp(-27*t);
    const snap = (t < .026 ? Math.exp(-(t % .009)*180) : 0) + .5*Math.exp(-14*t);
    return body + (1.55*s + .35*(n-f))*snap;
  });
  const hat = sample(.24, (t,n,s,f) => 2.2*(n-f)*Math.exp(-29*t));
  const air = sample(2.3, (t,n) => n);
  const hall = sample(2.28, (t,n,s,f,ch) => {
    if (t < .019) return 0;
    const early = Math.abs(t - (.038 + .014*ch)) < .5 / ctx.sampleRate ? .17 : 0;
    return early + (.82*s + .18*f)*.025*Math.exp(-3.13*t);
  }, ctx.sampleRate);
  // The stopped strings have a short noisy fingertip transient, small
  // bridge detuning and stiff overtones that die away faster at the top.
  const zither = sample(2.65,(t,n,s,f) =>
    .21*(f-s)*Math.exp(-149*t) + .026*n*Math.exp(-230*t), 24000);
  for (let ch=0;ch<2;ch++) {
    const data=zither.getChannelData(ch);
    for(let k=1;k<=14;k++){
      const phase=.31*k;
      const a=tau*220*k*(1+.00009*k*k+(ch?-.00065:.00065))/24000;
      const decay=Math.exp(-(1.55+.57*k+.084*k*k)/24000);
      const w=2*Math.cos(a)*decay, q=decay*decay;
      const level=.72*Math.sin(k*.77)/Math.pow(k,.78);
      let now=level*Math.sin(phase), prev=level*Math.sin(phase-a)/decay;
      for(let i=0;i<data.length;i++){
        data[i]+=now;
        const next=w*now-q*prev;
        prev=now;
        now=next;
      }
    }
  }
  const dizi=wave(1,[[0,1]], [1,.28,.14,.085,.037,.029,.019]);
  const temple=sample(.61,(t,n,s,f)=>{
    const tone=Math.sin(tau*487*t)+.45*Math.sin(tau*1040*t);
    return .37*tone*Math.exp(-34*t)+.5*f*Math.exp(-139*t);
  });
  const tom=sample(1.12,(t,n,s)=>{
    const phase=tau*(76*t+.99*(1-Math.exp(-43*t)));
    return (.71*Math.sin(phase)+.23*Math.sin(1.54*phase))*Math.exp(-6.7*t)
      +(.71*s+.081*n)*Math.exp(-49*t);
  });
  const pulse=wave(2,[[0,.94],[-.49,.28],[.49,.31]],
    [1,.14,.53,.075,.32,.056,.225,.041,.117,.034,.061,.026,.034]);
  // Pre-render the quick one-shots once. The two wing emitters are offset by
  // a few ms, but the impact stays centred and survives mono downmix.
  const crystal=sample(1.32,(t,n,s,f,ch)=>{
    const p=tau*440*t;
    const bell=Math.sin(p)+.23*Math.sin(p*2.006+ch*.26)*Math.exp(-6*t)
      +.144*Math.sin(p*3.077)*Math.exp(-21*t);
    return (.71*bell+.21*f*Math.exp(-180*t))*Math.min(1,t*600)*Math.exp(-4.8*t);
  });
  function salvo(charged) {
    return sample(.297,(t,n,s,f,ch)=>{
      const time=t*(charged? .86:1);
      const body=tau*(82*time+4.39*(1-Math.exp(-61*time)));
      const beam=tau*(168*time+24*(1-Math.exp(-47*time)));
      const strike=.602*Math.sin(body)*Math.exp(-27*time)
        +.322*Math.sin(beam)*Math.exp(-40*time)
        +.41*(f-s)*Math.exp(-79*time);
      const v=Math.max(0,t-(ch? .019:.012));
      const flare=tau*((ch?221:185)*v+13*(1-Math.exp(-44*v)));
      const spread=.27*(Math.sin(flare)+.31*Math.sin(1.52*flare))*Math.exp(-23*v);
      const coil=tau*((ch?374:331)*v+27*(1-Math.exp(-48*v)));
      const arc=charged? .31*Math.sin(.58*body)*Math.exp(-19*time)
        +.173*Math.sin(coil)*Math.exp(-24*v)+.083*Math.sin(1.75*flare)*Math.exp(-29*v)
        : .078*Math.sin(beam*1.34)*Math.exp(-36*time);
      return Math.min(t*920,1)*(strike+spread*(charged?1.26:.56)+arc);
    });
  }
  const spark=salvo(false), fan=salvo(true);
  // Broadband cracking, a concussive pitch drop and a stereo rolling tail.
  let low=0, rumble=0;
  const fracture=sample(2.12,(t,n,s,f,ch)=>{
    if(!t)low=rumble=0;
    low+=.059*(n-low);
    rumble+=.017*(low-rumble);
    const tremor=.8+.2*Math.cos(tau*(t*5.7+.12*ch))+.072*Math.sin(t*173);
    const pressure=tau*(37*t+4.24*(1-Math.exp(-34*t)));
    const impact=.73*Math.sin(pressure)*Math.exp(-7*t)+.45*(f-s)*Math.exp(-53*t);
    const roar=(3.6*rumble+.89*low)*tremor*Math.exp(-2.77*t);
    const spall=.37*s*Math.exp(-9*t)*(.7+.3*Math.cos(t*191));
    return Math.min(1,t*540)*Math.tanh(impact+roar+spall);
  });
  // Short rain strikes have independent pitches and positions per ear.
  // The loop is four seconds long and never starts at a bar boundary.
  const rainfall=sample(4.03,(t,n,s,f,ch)=>{
    const v=.76+.18*Math.sin(t*4.68+ch)+.069*Math.cos(t*13.72);
    return v*(.7*s+.38*(f-s));
  },24000);
  for(let ch=0;ch<2;ch++){
    const data=rainfall.getChannelData(ch);
    for(let j=0;j<720;j++){
      const start=Math.floor((rand()+1)*.5*data.length);
      const omega=tau*(1670+1050*rand())/24000;
      const amp=.13+.28*rand()**4;
      let decay=amp;
      for(let i=0;i<290;i++){
        data[(start+i)%data.length]+=decay*Math.sin(omega*i*(1+i*.0008));
        decay*=.982;
      }
    }
  }
  const brass=wave(2,[[0,.83],[-.46,.36],[.54,.4]],
    [1,.85,.75,.61,.34,.23,.16,.14,.098,.06,.047,.029]);
  const neon=wave(1,[[0,.8],[1,.25],[-1,.17]],
    [1,.04,.52,.29,.012,.16,.019,.10,.068,.023]);
  const giant=sample(1.65,(t,n,s,f)=>{
    const phase=tau*(51*t+2.13*(1-Math.exp(-32*t)));
    const body=.77*Math.sin(phase)+.4*Math.sin(phase*1.54)+.14*Math.sin(phase*2.41);
    return Math.tanh(body)*Math.exp(-4.7*t)+(.83*s+.11*f)*Math.exp(-38*t);
  });
  // A struck orbital bell. Non-integral partials and unequal decay times
  // separate it from the pickup chimes without requiring another audio file.
  const clockbell=sample(2.53,(t,n,s,f,ch)=>{
    const p=tau*220*t*(ch?1.00088:.99912);
    const body=Math.sin(p)*.46+Math.sin(p*2.004)*.26;
    const rim=Math.sin(p*2.67)*.21+Math.sin(p*4.09)*.18+Math.sin(p*6.33)*.071;
    return Math.min(t*500,1)*(body*Math.exp(-2.83*t)+rim*Math.exp(-7.2*t)+.32*f*Math.exp(-185*t));
  },24000);
  const strings=wave(2,[[0,.55],[-1.24,.58],[.71,.56],[1.61,.27]],
    [1,.83,.54,.41,.33,.47,.33,.24,.12,.18,.1,.092,.068,.063,.043,.054,.032,.02]);
  // Froststring. A short, damped bowstring under a narrow whistle travelling
  // outwards. Render once at unlock, so firing never regenerates PCM.
  const arrow=sample(.388,(t,n,s,f,ch)=>{
    const u=Math.max(0,t-(ch?.018:.009));
    const string=tau*(146.83*t+1.25*(1-Math.exp(-49*t)));
    const tension=Math.sin(string)+.38*Math.sin(3.011*string)+.21*Math.sin(4.018*string);
    const streak=tau*((ch?392:440)*u+36*(1-Math.exp(-34*u)));
    const crack=(.65*(f-s)+.19*n)*Math.exp(-82*t);
    const whistle=Math.sin(streak+.48*Math.sin(2*streak))*Math.exp(-19*u);
    const resonator=.14*Math.sin(tau*587.33*t)*Math.exp(-10*t);
    return Math.min(t*720,1)*(.55*tension*Math.exp(-19*t)+crack+.27*whistle+resonator)
      *Math.min(1,(.388-t)*68);
  });
  // Armour feedback occupies the short gap between launches. The percussive
  // edge is centred, while slightly inharmonic upper modes decay in stereo.
  const tap=sample(.135,(t,n,s,f,ch)=>{
    const p=tau*880*t;
    return Math.min(1,t*1150)*(.44*Math.sin(p)*Math.exp(-45*t)
      +.33*Math.sin(p*2.012+ch*.24)*Math.exp(-58*t)
      +.25*Math.sin(p*3.145)*Math.exp(-82*t)+.47*(f-s)*Math.exp(-144*t));
  });
  return {pad,lead,bass,keys,kick,clap,hat,air,hall,zither,dizi,temple,tom,pulse,spark,fan,crystal,fracture,rainfall,neon,brass,giant,clockbell,strings,arrow,tap};
}

export function createSound(field={}) {
  let ctx, bank, output, fx, space, echo, track, engine, timer, bus, bed, impact;
  let pausedFrom='menu', chain=0, gemCount=0, pullCount=0, iceBus;
  const tones=[62,65,69,72,74,77,81,84,86];
  const masterVolume=.78, approaches=[];
  let state = 'menu', muted = false, disabled = false;
  let beat = 0, next = 0, progress = 0, lastUpdate = -1;
  let region=0,shotCount=0,wingSide=1,combatPhase=0;
  const last = Object.create(null);
  const cooldown={foldDrive:.884,nightBeat:.338,nightWindup:.29,rescue:.275,assist:.084,near:.25,max:.7,warp:1,shot:.071,kill:.109,wave:.257,boost:.194,ready:.65,nova:2.55,blast:1.65,
    wingBreak:.19,phaseShift:.62,salvo:.19,expose:.35,warning:.3,
    thunder:4.1,railPass:2.2,dragonEnter:2.6,whaleRelease:.8,whaleRise:.8,whaleFall:.8,frostShot:.19,frostNova:.65,weakHit:.099,lockOn:.55};
  function gain(dest, volume = 1) {
    const n = ctx.createGain();
    n.gain.value = volume;
    if (dest) n.connect(dest);
    return n;
  }
  function filter(dest, type, frequency, q = .65) {
    const n = ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = frequency;
    n.Q.value = q;
    if (dest) n.connect(dest);
    return n;
  }
  function send(src, dest, amount) { src.connect(gain(dest, amount)); }
  function pan(dest, pos) {
    if (!pos || !ctx.createStereoPanner) return dest;
    const p = ctx.createStereoPanner();
    p.pan.value = pos;
    p.connect(dest);
    return p;
  }
  function source(buf, dest, rate, loop) {
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = rate;
    s.loop = loop;
    s.connect(dest);
    return s;
  }
  let atlas,loading,tryAfter=0,atmos=[],arrival=0,variant=0;
  let hullSample,hullLoad,pocket,pocketTask;
  function pocketCue(t,offset,length,amount){
    if(!pocket)return;
    const env=gain(impact,0);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(amount,t+.006);
    env.gain.setValueAtTime(amount,t+length-.038);
    env.gain.linearRampToValueAtTime(0,t+length);
    source(pocket,env,1,false).start(t,offset,length);
  }
  function decodePocket(ac){
    if(pocketTask||!field.gravityAtlas)return;
    pocketTask=(async()=>{
       const raw=atob(field.gravityAtlas.slice(field.gravityAtlas.indexOf(',')+1));
       pocket=await ac.decodeAudioData(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer);
       return pocket.duration>=6.05;
    })().catch(()=>{pocketTask=null;return false});
  }
  // Kept inline and independent of the large ambience atlas on slow connections.
  function decodeHull(ac){
    decodePocket(ac);
    if(!field.armor||hullLoad)return;
    hullLoad=(async()=>{
      const raw=atob(field.armor.slice(field.armor.indexOf(',')+1));
      const buf=Uint8Array.from(raw,c=>c.charCodeAt(0));
      hullSample=await ac.decodeAudioData(buf.buffer);
      return true;
    })().catch(()=>{hullLoad=null;return false});
  }
  // Only decode after an audio gesture. A failed or slow download leaves
  // the score, feedback and synthesis available on the first frame.
  async function decodeField(decoder=ctx){
    let bytes;
    if(field.file.startsWith('data:')){
      const raw=atob(field.file.slice(field.file.indexOf(',')+1));
      bytes=new Uint8Array(raw.length);
      for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);
      bytes=bytes.buffer;
    }else{
      const res=await fetch(field.file,{credentials:'omit'});
      if(!res.ok)throw Error('Audio '+res.status);
      bytes=await res.arrayBuffer();
    }
    const decoded=await decoder.decodeAudioData(bytes);
    const [offset,span]=field.cues.recoil;
    if(decoded.duration<offset+span)throw Error('Incomplete recording');
    atlas=decoded;
    if(ctx&&state==='play')ambience(ctx.currentTime);
    return true;
  }
  function loadField(){
    if(!ctx||!field.file||atlas||loading||ctx.currentTime<tryAfter)return;
    loading=decodeField().catch(()=>{
      loading=null;
      tryAfter=ctx?ctx.currentTime+4:0;
      return false;
    });
  }
  async function ready(){
    const [ok,hit]=await Promise.all([loading||!!atlas,hullLoad||!!hullSample]);
    return ok&&(!field.armor||hit)&&(!field.gravityAtlas||await pocketTask);
  }
  function playField(key,t,level,pitch=1,side=0,dest=fx,move){
    if(!atlas||!field.cues[key])return;
    const [offset,span]=field.cues[key],end=t+span/pitch;
    const out=pan(dest,side);
    if(out!==dest&&move!==undefined){
      out.pan.setValueAtTime(side,t);
      out.pan.linearRampToValueAtTime(move,t+span*.76/pitch);
    }
    const env=gain(out,0),s=source(atlas,env,pitch,false);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(level,t+.006);
    env.gain.setValueAtTime(level,end-.047);
    env.gain.linearRampToValueAtTime(0,end);
    s.start(t,offset);s.stop(end);
  }
  function ambience(t){
    for(const a of atmos){
      a.level.setTargetAtTime(0,t,.046);
      a.s.stop(t+.334);
    }
    atmos=[];
    if(!atlas||state!=='play')return;
    if(region===8&&arrival>t){
      playField('roar',t+.146,.52,.916,-.31,impact,.11);
      arrival=0;
    }
    const names=region===7?['sirocco','grains']:region===3?['caldera']:[];
    for(const key of names){
      const [start,length]=field.cues[key],layer=gain(bed,0);
      const s=source(atlas,layer,1,true);
      s.loopStart=start;s.loopEnd=start+length;
      s.start(t,start);
      atmos.push({s,level:layer.gain,key});
    }
  }
  function mixLandscape(t,v,p,over,altitude){
    const close=unit(1-altitude*3.4);
    for(const {s,level,key} of atmos){
      const grains=key==='grains',desert=key==='sirocco';
      const amount=grains?close*close*(.72+.34*v+.3*p+.33*over):
        desert?.29+.246*v+.15*over+.108*close:.332+.32*close+.085*p;
      const pitch=grains?.69+.24*v+.117*over:
        desert?.879+.106*v+.104*p+.081*over:1.13+.12*close;
      level.setTargetAtTime(amount,t,grains?.049:.16);
      s.playbackRate.setTargetAtTime(pitch,t,.147);
    }
  }
  function note(dest, patch, midi, t, volume, attack, duration, tail, sustain = .85, slide = 0) {
    const env = gain(dest, 0), s = source(patch, env, hz(midi) / 220, true);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(volume, t+attack);
    env.gain.exponentialRampToValueAtTime(volume*sustain, t+duration);
    env.gain.exponentialRampToValueAtTime(.00004, t+duration+tail);
    if (slide) {
      s.detune.setValueAtTime(slide,t);
      s.detune.linearRampToValueAtTime(0,t+.08);
    }
    s.start(t, patch === bank.pad ? Math.random()*patch.duration : 0);
    s.stop(t+duration+tail+.01);
  }
  function key(dest, midi, t, amount, length = .65, pos = 0) {
    note(pan(dest, pos), bank.keys, midi, t, amount, .006, length*.47, length*.68, .095);
  }
  function drum(dest, sample, t, level, rate = 1) {
    source(sample, gain(dest, level), rate, false).start(t);
  }
  function wind(t, from, to, peak, attack, duration, panAmount = 0, q = .9, dest = fx) {
    const out = pan(dest, panAmount), g = gain(out,0), f = filter(g, 'bandpass', from, q);
    const s = source(bank.air, f, 1, true);
    if (out !== dest) {
      out.pan.setValueAtTime(panAmount,t);
      out.pan.linearRampToValueAtTime(-panAmount,t+duration*.53);
    }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak,t+attack);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    f.frequency.setValueAtTime(from,t);
    f.frequency.exponentialRampToValueAtTime(to,t+duration*.69);
    s.start(t, Math.random()*2);
    s.stop(t+duration);
  }
  function drop(t, from, to, volume, length, dest = fx) {
    const env = gain(dest,0), s = source(bank.bass, env, from/220, true);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(volume,t+.009);
    env.gain.exponentialRampToValueAtTime(.0001,t+length);
    s.playbackRate.setValueAtTime(from/220,t);
    s.playbackRate.exponentialRampToValueAtTime(to/220,t+length*.56);
    s.start(t);
    s.stop(t+length);
  }

  function renewEffects() {
    // Abandoned runs must not fire a scheduled explosion in the next menu.
    const now=ctx.currentTime;
    for(const path of [fx,impact])if(path)path.gain.setTargetAtTime(0,now,.013);
    fx=gain(bed);
    impact=gain(bus);
    iceBus=null;
    send(fx,space,.32);
    send(impact,space,.24);
    bed.gain.cancelScheduledValues(now);
    bed.gain.setTargetAtTime(1,now,.042);
    for(const name in last)delete last[name];
    variant=chain=gemCount=pullCount=shotCount=0;
    approaches.length=0;
  }
  function duck(t,target,attack,hold,release) {
    const g=bed.gain;
    if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);
    else{
      const level=g.value;
      g.cancelScheduledValues(t);
      g.setValueAtTime(level,t);
    }
    g.linearRampToValueAtTime(target,t+attack);
    g.setValueAtTime(target,t+hold);
    g.exponentialRampToValueAtTime(1,t+release);
  }
  function gather(dest,t,from,to,amp,len,side){
    const image=pan(dest,side), env=gain(image,0);
    const voice=source(bank.keys,env,from/220,true);
    if(image!==dest){
      image.pan.setValueAtTime(side,t);
      image.pan.linearRampToValueAtTime(0,t+len*.9);
    }
    voice.playbackRate.setValueAtTime(from/220,t);
    voice.playbackRate.exponentialRampToValueAtTime(to/220,t+len*.91);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(amp*.37,t+len*.57);
    env.gain.linearRampToValueAtTime(amp,t+len*.9);
    env.gain.linearRampToValueAtTime(0,t+len);
    voice.start(t);
    voice.stop(t+len);
  }
  function chime(dest,midi,t,volume,pos){
    drum(pan(dest,pos),bank.crystal,t,volume,hz(midi)/440);
  }
  function supernova(t) {
    // The score pulls back as two moving harmonics converge. A brief gap
    // before the 320 ms shock makes room for the transient without clipping.
    const hit=t+.32;
    duck(t,.186,.269,.405,1.64);
    gather(impact,t,72,440,.153,.268,-.72);
    gather(impact,t+.033,145,880,.093,.238,.72);
    wind(t,183,3650,.294,.225,.281,.56,1.36,impact);
    drum(impact,bank.fracture,hit,.78);
    drum(impact,bank.kick,hit+.008,.247,.91);
    drop(hit+.083,82,38,.207,1.78,impact);
    wind(hit+.014,2470,178,.242,.035,1.07,-.84,.87,impact);
    wind(hit+.062,1710,165,.26,.095,1.34,.88,.76,impact);
    // The outgoing wave leaves a D/A chord and scattered shards above it.
    [38,45,50].forEach((m,i)=>{
      note(pan(impact,(i-1)*.42),bank.pulse,m,hit+.048*i,.108,.086,.36,1.42,.69,251);
    });
    [74,81,77,86,81,89,86,81,86].forEach((m,i)=>{
      chime(impact,m,hit+.125+i*.141,.104-i*.008,(i%2?1:-1)*(.34+i*.074));
    });
    drum(impact,bank.fracture,hit+.343,.26,1.17);
    note(impact,bank.pad,57,hit+.42,.125,.147,1.06,.75,.46,-73);
    wind(hit+.71,740,98,.159,.153,1.52,-.56,.97,impact);
  }
  function releaseIce(t) {
    if(!iceBus)return;
    iceBus.gain.setTargetAtTime(0,t+.046,.061);
    iceBus=null;
  }
  function frostNova(t) {
    releaseIce(t);
    const ice=iceBus=gain(impact);
    // Two wings tighten into a fifth, with a small breath before each release.
    duck(t,.38,.54,.799,2.45);
    gather(ice,t,110,587.33,.181,.627,-.75);
    gather(ice,t+.086,220,880,.117,.545,.75);
    wind(t,183,5040,.283,.525,.652,.51,1.6,ice);
    for(let i=0;i<6;i++){
      const delay=.076*i,side=(i%2?1:-1)*(.72-i*.093);
      chime(ice,[62,69,74,81,86,93][i],t+delay,.086-i*.006,side);
    }
    // Match the arrow, split shot and feather fan to the three damage ticks.
    for(let i=0;i<3;i++){
      const at=t+.68+.61*i, lastWave=i===2;
      const pitch=[1,.75,.5][i], level=[.46,.39,.54][i];
      if(i)gather(ice,at-.178,294,1174,.085,.148,i===1?-.51:.51);
      drum(ice,bank.arrow,at,level,pitch);
      drum(ice,bank.giant,at+.008,level*.95,lastWave?.79:1.12);
      drop(at+.021,174,lastWave?36:55,lastWave?.31:.21,lastWave?.89:.499,ice);
      for(const side of [-1,1]){
        const when=at+.024+(side>0?.021:0);
        wind(when,3970,244,.234,.023,.42+.117*i,side*.85,1.05,ice);
        if(i===1)drum(pan(ice,.66*side),bank.arrow,when,.24,side<0?1.18:1.5);
        for(let k=0;k<(lastWave?5:2);k++){
          const midi=[86,81,77,74,69][k]+(side<0?0:12);
          chime(ice,midi,when+.058+k*.057,.09-.009*k,side*(.29+.14*k));
        }
      }
    }
  }
  function coreBlast(t) {
    // kill() already supplies a sharp hit. Stagger the larger detonations
    // behind it, especially if a nova has just broken the last shield.
    const stacked=t-(last.nova??-10)<1.36||t-(last.frostNova??-10)<2.55;
    releaseIce(t);
    const at=t+(stacked? .154:.057), mult=stacked? .66:1;
    if(!stacked)duck(t,.55,.048,.263,1.24);
    drum(impact,bank.fracture,at,.65*mult,.87);
    wind(at,2260,134,.283*mult,.042,1.17,.54,.92,impact);
    for(let i=0;i<3;i++){
      const side=i%2?-.66:.56, onset=at+[.136,.308,.567][i];
      drum(pan(impact,side),bank.tom,onset,.33*mult,.69+i*.162);
      drum(pan(impact,side),bank.clap,onset+.018,.18*mult,.59-i*.087);
    }
    drop(at+.245,115,33,.237*mult,1.72,impact);
    [62,69,74].forEach((m,i)=>key(impact,m,at+.51+i*.096,.091,1.27,(i-1)*.53));
  }

  // Assemble the bank at the native mixer rate while the loading screen
  // is up. The graph stays disconnected and suspended until a gesture.
  let inactive=null;
  function prepareBank(){
    if(bank||ctx)return;
    try{
      const AC=window.AudioContext||window.webkitAudioContext;
      inactive=new AC({latencyHint:'interactive'});
      inactive.suspend().catch(()=>{});
      bank=instruments(inactive);
      decodeHull(inactive);
      if(field.file?.startsWith('data:')){
        loading=decodeField(inactive).catch(()=>{loading=null;return false});
      }
    }catch{bank=null}
  }
  function init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx=inactive||new AC({latencyHint:'interactive'});
    inactive=null;
    decodeHull(ctx);
    if(!bank||bank.hall.sampleRate!==ctx.sampleRate)bank = instruments(ctx);
    output = gain(ctx.destination, muted ? 0 : masterVolume);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 6;
    limiter.attack.value = .002;
    limiter.release.value = .18;
    limiter.connect(output);
    bus = filter(limiter, 'highpass', 26);
    const reverb = ctx.createConvolver();
    reverb.normalize = false;
    reverb.buffer = bank.hall;
    reverb.connect(bus);
    space = filter(reverb, 'highpass', 180);
    echo = filter(null,'lowpass',3100);
    for (const side of [-1,1]) {
      const delay = ctx.createDelay(1);
      delay.delayTime.value = B*(side === -1 ? .75 : 1.25);
      echo.connect(delay);
      delay.connect(pan(gain(bus,.67),side*.82));
      send(delay,space,.26);
    }
    bed = gain(bus);
    renewEffects();
    const jets = gain(bed, 0);
    function jetLayer(buffer, type, freq, q, rate,side=0) {
      const volume = gain(pan(jets,side),0);
      const tone = filter(volume,type,freq,q);
      const src = source(buffer,tone,rate,true);
      src.start(0, Math.random()*buffer.duration);
      return {amp:volume.gain, pitch:src.playbackRate, freq:tone.frequency};
    }
    engine = {
      level:jets.gain,
      rain:jetLayer(bank.rainfall,'highpass',470,.68,1),
      rumble:jetLayer(bank.air,'lowpass',320,.90,.55),
      turbine:jetLayer(bank.bass,'lowpass',500,.45,.28),
      spray:jetLayer(bank.air,'bandpass',2400,.75,1),
      cone:jetLayer(bank.pulse,'lowpass',1690,.59,1),
      wash:[-.69,.69].map(side=>jetLayer(bank.air,'bandpass',1400,.66,1,side)),
    };
  }

  function musicBuses() {
    const song = gain(bed,1);
    const pads = filter(song,'lowpass',2300);
    const pluck = gain(song), solo = gain(song), drums = gain(song);
    // All sends pass through the same fade on changes of scene.
    const wet = gain(space), repeats = gain(echo);
    send(pads, wet,.62);
    send(pluck, wet,region===1? .74:.52);
    send(pluck, repeats,region===1? .223:.38);
    send(solo, wet,region===1? .77:.48);
    send(solo, repeats,region===1? .16:.24);
    send(drums,wet,.14);
    return {song, pads, pluck, solo, drums, wet, repeats};
  }

  function ambientBar(bar, t) {
    const ending = state === 'win' || state === 'lost';
    const triad = state === 'win' ? [2,3,1,2] : state === 'lost' ? [0,5,1,0] : [0,1,2,3];
    const [root, notes, arp] = chords[triad[(bar >> 1)%4]];
    if (bar % 2 === 0) {
      notes.forEach((n,i) => note(track.pads, bank.pad, n, t+.035*i, .036, .81, 7.8*B, 2.8));
      note(track.song, bank.bass, root, t, .047, .73, 7.7*B, 2.4);
    }
    if (!bar && ending) {
      const phrase = state === 'win' ? [65,69,72,79,81,84] : [69,65,64,62];
      phrase.forEach((n,i) => key(track.pluck,n,t+.155*i,.15,2.4,(i-2)*.18));
    } else {
      key(track.pluck, arp[(bar+1)%4]+12, t+.03,.067,1.9,-.34);
      if (bar%2===0) key(track.pluck,arp[2]+12,t+1.53*B,.06,1.5,.38);
    }
  }

  function string(dest,midi,t,amp,pos,slide=0){
    const p=pan(dest,pos), rate=hz(midi)/220;
    const s=source(bank.zither,gain(p,amp),rate,false);
    s.detune.setValueAtTime(slide||11,t);
    s.detune.linearRampToValueAtTime(0,t+(slide? .111:.036));
    if(rate<2.4 && amp>.18){
      s.detune.linearRampToValueAtTime(21,t+.21);
      s.detune.linearRampToValueAtTime(-4,t+.36);
    }
    s.start(t);
  }
  function flute(midi,t,length,amp,slide){
    const dest=track.solo, env=gain(dest,0), s=source(bank.dizi,env,hz(midi)/220,true);
    const a=env.gain;
    a.setValueAtTime(0,t);
    a.linearRampToValueAtTime(amp*.79,t+.028);
    a.linearRampToValueAtTime(amp,t+Math.min(length*.48,.2));
    a.linearRampToValueAtTime(amp*.74,t+length);
    a.exponentialRampToValueAtTime(.0001,t+length+.254);
    s.detune.setValueAtTime(slide||-14,t);
    s.detune.linearRampToValueAtTime(6,t+(slide? .077:.045));
    s.detune.linearRampToValueAtTime(0,t+.118);
    for(let i=.163;i<length;i+=.046){
      const w=unit((i-.15)/.43);
      s.detune.linearRampToValueAtTime(w*(14*Math.sin(i*31.8)+2*Math.sin(i*8.6)),t+i);
    }
    s.detune.linearRampToValueAtTime(-39,t+length+.084);
    s.start(t);
    s.stop(t+length+.26);
    const breath=source(bank.air,filter(gain(env,.41),'bandpass',2650,.81),1,true);
    // Wind noise shares the amplitude envelope, not the pitch modulation.
    breath.start(t,Math.random());breath.stop(t+length+.26);
  }
  function palace(ordinal,b,t){
    const d=beats[1], bar=ordinal%32, phrase=bar%16;
    const [root,notes,arp] = palaceChords[palacePlan[phrase]];
    const {pads,solo,pluck,drums,song}=track;
    const march=bar>=4 && !(bar>=16 && bar<20);
    const high=bar>=8 && bar<16 || bar>=24;
    const silence=b===3 && phrase===15;
    if(!b){
      pads.frequency.setTargetAtTime(high?2450:1630,t,.32);
      notes.forEach((m,i)=>note(pads,bank.pad,m,t+.022*i,.054,.34,3.91*d,1.5,.94));
      note(song,bank.bass,root,t,.15,.095,3.73*d,1.11,.64);
      if(!ordinal || bar===16 || bar===24){
        [50,53,55,57,60,62,65,67,69,72,74].forEach((m,i)=>{
          string(pluck,m,t+.034*i,.112,(i-5)*.12);
        });
      }
      if(!ordinal || bar%4===0){
        drum(drums,bank.hat,t,.118,.29);
        note(pads,bank.keys,86,t,.066,.02,2.43*d,1.68,.25);
      }
    }
    if(silence)return;
    const noteVolume=bar===0? .209:high? .177:.159;
    const odd=(bar&1);
    const index=(odd?[0,3,2,4]:[0,2,1,3])[b];
    string(pluck,arp[index],t+.011,noteVolume,odd? .32:-.32);
    if(b===1||b===3||march){
      string(pluck,arp[(index+2)%5],t+.502*d,.154,odd?-.56:.56,b===3&&odd?-82:0);
    }
    if(high && b===3){
      string(pluck,arp[1]+12,t+.76*d,.095,.31);
    }
    if(!b||march&&b===2)drum(drums,bank.tom,t,march? .416:.327,b===0? .91:1.12);
    if(march){
      if(b===0||high&&b===2)drum(drums,bank.kick,t,.31,1.03);
      if(b%2)drum(pan(drums,odd? .2:-.2),bank.temple,t+.007,.208,b===1?1.03:.82);
      if(b===2||odd&&b===3)drum(drums,bank.tom,t+.511*d,.247,1.29);
      if(high||b%2)drum(drums,bank.hat,t+.492*d,.061,.65);
      if(high&&b%2===1)drum(drums,bank.clap,t+.012,.13,.72);
    }else if(b===2)drum(drums,bank.temple,t,.18,.88);
    if(bar>=16&&bar<20){
      // A four-bar reply on the strings, then the flute returns.
      for(const [i,m] of fluteSong[phrase]) if((i>>1)===b){
        string(solo,m,t+(i%2)*.5*d,.243,.08,-41);
      }
      return;
    }
    for(const [i,m,len,slide] of fluteSong[phrase]) if((i>>1)===b){
      const at=t+(i%2)*.5*d;
      flute(m,at,len*d*.5,m>=79? .126:.153,slide);
      if(high&&len>2)note(pads,bank.lead,m-12,at,.055,.09,len*d*.5,.61,.69);
    }
  }
  function orbit(ordinal,b,t){
    const d=beats[4], bar=ordinal%32;
    const [root,notes,arp]=chords[ionPlan[bar%16]];
    const {pads,solo,pluck,song,drums}=track;
    const final=progress>=22400/24000;
    const hush=!final&&(bar===7||bar===15||bar>=20&&bar<=22);
    const rush=final||bar>=8&&!hush;
    if(!b){
      notes.forEach((m,i)=>note(pads,bank.pad,m,t+.013*i,hush? .072:.052,.12,d*3.63,.93));
      pads.frequency.setTargetAtTime(hush?1120:rush?4480:2540,t,.34);
      if(bar%4===0){
        drum(drums,bank.hat,t,.153,.265);
        drum(drums,bank.tom,t,.33,.87);
        note(song,bank.bass,root,t,.154,.019,.41,.58,.52);
      }
    }
    if(hush){
      if(!b)note(song,bank.bass,root,t,.163,.079,3.5*d,.67,.51);
      key(pluck,arp[[2,3,1,0][b]]+12,t,.094,.89,b%2? .6:-.6);
      if(bar%8===7||bar===22){
        drum(drums,bank.tom,t,.13+.043*b,.96+.08*b);
        if(b===2)drum(drums,bank.clap,t+.5*d,.16,1.08);
      }
      return;
    }
    if(rush||b===0||b===2)drum(drums,bank.kick,t,rush? .48:.44,.97);
    if(b===1||b===3){
      drum(drums,bank.clap,t+.009,.29,.91);
      drum(drums,bank.clap,t+.026,.13,1.27);
    }
    if(!rush&&b===1)drum(drums,bank.kick,t+.515*d,.385,1.04);
    drum(drums,bank.hat,t+.49*d,.093,.893);
    if(rush||b===3)drum(drums,bank.hat,t+.748*d,.065,1.14);
    const tone=filter(song,'lowpass',rush?1950:1210,.93);
    tone.frequency.setValueAtTime(rush?1950:1210,t);
    tone.frequency.exponentialRampToValueAtTime(345,t+.94*d);
    note(tone,bank.pulse,root+12,t+.046,.12,.034,.426*d,.125,.46,22);
    note(song,bank.bass,root,t+.039,.175,.045,.761*d,.124,.71);
    note(tone,bank.pulse,root+(b===3&&bar%2?12:0),t+.51*d,.162,.02,.33*d,.163,.79);
    const p=(b%2? .4:-.4);
    key(pluck,arp[[1,3,1,2][b]],t+.26*d,.08,.33,p);
    key(pluck,arp[[3,2,0,3][b]],t+.51*d,.069,.38,-p);
    if(rush)key(pluck,arp[1]+12,t+.76*d,.05,.29,.72);
    const hook=bar%16<8?ionHook[bar%8]:answer[bar%8];
    for(const [i,m,len] of hook) if((i>>1)===b){
      const at=t+(i%2)*.5*d;
      note(solo,bank.lead,m,at,rush? .115:.099,.032,len*d*.5,.385,.74,-46);
      note(solo,bank.pulse,m-12,at+.012,.067,.064,len*d*.5,.421,.67,-26);
      if(final&&len>=2.4)key(pluck,m+12,at,.079,.87,-p);
    }
  }
  function metropolis(ordinal,b,t){
    const d=beats[2],bar=ordinal%32,j=bar%8;
    const [root,notes,arp]=chords[neonPlan[bar%16]];
    const {pads,pluck,song,drums,solo}=track;
    const pace=unit((progress*24000-6960)/6480);
    const bridge=bar>=16&&bar<20;
    const peak=!bridge&&(bar>=8||pace>.75);
    if(!b){
      pads.frequency.setTargetAtTime(bridge?1200:peak?3100:1920,t,.23);
      notes.forEach((n,i)=>note(pads,bank.pad,n,t+.012*i,.047,.103,d*3.55,1.08));
      if(bar%8===0)drum(drums,bank.hat,t,.16,.31);
      if(j===6||!ordinal){
        // Distant thunder, followed by its quieter reflection.
        drum(pan(drums,-.52),bank.fracture,t,.21,.71);
        drum(pan(drums,.54),bank.tom,t+d*.85,.16,.66);
      }
    }
    if(bridge){
      if(!b)note(song,bank.bass,root,t,.154,.12,d*3.62,.7,.73);
      key(pluck,arp[[3,2,0,1][b]]+12,t,.111,.94,b%2? .61:-.61);
      if(b===2)drum(drums,bank.clap,t,.22,.7);
      return;
    }
    if(j===7&&b===3)return;
    if(!b||b===2||peak&&b===3)drum(drums,bank.kick,t,.49,1.07);
    if(b%2)drum(drums,bank.clap,t+.007,.32,1.16);
    if(b===1||b===3&&bar%2)drum(drums,bank.kick,t+d*.526,.365,1.03);
    drum(pan(drums,.3),bank.hat,t+.5*d,.087,.73);
    if(peak)drum(pan(drums,-.33),bank.hat,t+.757*d,.056,1.18);
    const bass=filter(song,'lowpass',1280,.99);
    bass.frequency.setValueAtTime(peak?2430:1340,t);
    bass.frequency.exponentialRampToValueAtTime(315,t+.91*d);
    note(bass,bank.neon,root,t+.038,.18,.044,.52*d,.12,.72);
    note(bass,bank.pulse,root+12,t+.55*d,.125,.006,.23*d,.1,.47,47);
    const seq=b%2?[3,2,1]:[0,1,3];
    for(let i=0;i<(peak?3:2);i++){
      const n=arp[seq[i]]+(b===3?12:0);
      const at=t+d*[.015,.269,.739][i];
      note(pan(pluck,i%2? .46:-.43),bank.neon,n,at,.062,.007,.117,.109,.14);
    }
    const line=bar%16<8?neonHook[j]:theme[j];
    for(const [e,m,len] of line)if((e>>1)===b){
      const at=t+(e%2)*d*.5;
      note(solo,bank.lead,m,at,.122,.022,d*len*.47,.294,.65,-74);
      if(peak)note(solo,bank.neon,m-12,at+.016,.068,.028,d*len*.47,.27,.47,-28);
    }
  }

  function foundry(ordinal,b,t){
    const bar=ordinal%24,j=bar%8,d=beats[3],trip=d/3;
    const {pads,pluck,song,drums,solo}=track;
    const [root,notes,arp]=chords[emberPlan[bar%16]];
    const pace=unit((progress*24000-13440)/6480);
    const breath=bar>=12&&bar<16;
    const rise=!breath&&(bar>=6||pace>.72);
    if(!b){
      notes.forEach((m,i)=>note(pads,bank.pad,m,t+i*.019,.054,.34,d*3.94,1.31));
      pads.frequency.setTargetAtTime(breath?1420:rise?3360:2310,t,.24);
      note(song,bank.bass,root,t,.144,.076,d*3.69,.6,.55);
      drum(drums,bank.giant,t,breath? .33:.527,.91);
      if(!(bar%4))drum(drums,bank.hat,t,.177,.213);
    }
    if(breath){
      string(pluck,arp[[0,2,3,1][b]],t,.176,b%2? .54:-.54);
      if(b===3)drum(drums,bank.tom,t,.32,.87);
      if(!b)note(solo,bank.brass,notes[0],t,.084,.32,d*3.2,1.01,.53,-19);
      return;
    }
    if(b===2||b===3&&rise)drum(drums,bank.giant,t,b===2? .476:.264,b===2?1.14:.97);
    if(b%2){
      drum(pan(drums,.36),bank.tom,t,.329,.82);
      drum(drums,bank.clap,t+.017,.154,.61);
    }
    drum(pan(drums,-.41),bank.tom,t+trip*2,b===3? .376:.207,b%2?1.37:1.21);
    if(rise||j===3){
      drum(pan(drums,.44),bank.temple,t+trip,.13,.71);
      drum(drums,bank.hat,t+trip*2,.061,.55);
    }
    for(let i=0;i<3;i++){
      const at=t+i*trip, m=i===1?arp[b%2?0:1]:root+12;
      note(pan(pluck,i===1? .35:-.23),bank.brass,m,at,i===1? .058:.099,.025,.151,.153,.28);
    }
    const call=hornCalls[bar%16<8?j:[2,3,0,5,4,3,6,7][j]];
    for(const [q,m,length] of call)if(Math.floor(q/3)===b){
      const at=t+q%3*trip,len=length*trip;
      const horn=filter(solo,'lowpass',2350);
      horn.frequency.setValueAtTime(840,at);
      horn.frequency.linearRampToValueAtTime(rise?3620:2240,at+.15);
      note(horn,bank.brass,m,at,.15,.079,len,.59,.85,-28);
      note(horn,bank.lead,m-12,at+.013,.073,.092,len,.43,.73,-19);
      if(rise&&length>=3)note(pads,bank.lead,m+12,at+.026,.072,.093,len,.54,.7,18);
    }
  }

  // The underlying transport never restarts when the player breaks a wing.
  // The next beat picks up a new orchestration at the current harmonic position.
  function zenith(ordinal,b,t){
    const bar=ordinal%16,d=beats[5],second= combatPhase===1,final= combatPhase===2;
    const [root,notes,arp]=solarChanges[crownPlan[bar]];
    const {pads,pluck,song,drums,solo}=track;
    const bridge=bar===10||bar===11,fill=bar%4===3,turn=bar===15;
    const side=b%2? .46:-.46;
    if(!b){
      const level=bridge? .054:.044;
      pads.frequency.setTargetAtTime(bridge?1540:final?3990:second?3280:2360,t,.17);
      notes.forEach((m,i)=>note(pads,bank.pad,m,t+.013*i,level,.114,d*3.77,.84,.79));
      if(!(bar%4)||bridge){
        drum(drums,bank.giant,t,.427,.855);
        drum(drums,bank.hat,t+.012,.137,.27);
        drum(pan(pluck,.36),bank.clockbell,t+.017,.173,hz(notes[2])/220);
      }
      if(fill)wind(t,241,3600,.129,d*3.41,4*d,-.68,.8,drums);
    }
    if(turn&&b===3)return;
    // A two-bar pullback keeps the gunfire and warning beeps legible during a long fight.
    if(bridge&&!final){
      if(!b)note(song,bank.bass,root,t,.152,.11,3.59*d,.44,.76);
      if(b===2)drum(drums,bank.tom,t,.35,.81);
      key(pluck,arp[[0,2,1,3][b]]+12,t,.091,.86,side);
    }else{
      // Halftime processional → broken backbeat → double-time pursuit.
      if(!b||final||second&&b===2)drum(drums,bank.kick,t,.46,.963);
      if(!final&&b===1||final&&fill&&b===3)drum(drums,bank.kick,t+.519*d,.342,1.14);
      if(!combatPhase?b===2:b%2){
        drum(drums,bank.clap,t+.007,.293,final?1.09:.79);
        drum(pan(drums,-.24),bank.tom,t,.292,1.26);
      }
      if(second||final||b%2)drum(pan(drums,side),bank.hat,t+.507*d,.078,second? .68:.88);
      if(fill||final)drum(pan(drums,-side),bank.hat,t+.755*d,.056,1.18);
      if(fill&&b>=2||!combatPhase&&b%2){
        drum(pan(drums,.5),bank.tom,t+.521*d,.205,.913);
        drum(pan(drums,-.47),bank.tom,t+.779*d,.155,1.18);
      }
      note(song,bank.bass,root,t+.024,.153,.041,.72*d,.134,.58);
      if(second||final)note(song,bank.pulse,root+12,t+.51*d,.105,.009,.23*d,.127,.39,18);
      // Alternating bow strokes in 3+3+2. The low octave keeps ticking when
      // the high strings move to the opposite side for the second phase.
      const p=b*2;
      for(let i=0;i<2;i++){
        const pick=[0,1,2,0,2,1,0,3][p+i];
        const hard=!p&&!i||p+i===3||p+i===6;
        const start=t+.5*d*i;
        note(pan(pads,i? .32:-.33),bank.strings,arp[pick],start,hard? .122:.084,.019,hard? .139:.087,.135,.31);
        if(second||final&&i){
          const q=arp[[2,3,1,2,3,2,3,1][p+i]]+12;
          note(pan(pluck,i?-.52:.56),second?bank.neon:bank.strings,q,start+.245*d,
            second? .052:.069,.011,.072,.109,.31);
        }
      }
    }
    // Muted horn & bells become a bowed octave and high brass in phase 3.
    for(const [i,m,len] of crownCall[bar])if((i>>1)===b){
      const start=t+(i%2)*.5*d,body=len*d*.475;
      note(solo,second?bank.lead:bank.brass,m,start,second? .116:.122,.046,body,.307,.73,-31);
      if(!second||len>1.7){
        const high=final||second||bridge;
        note(pads,high?bank.strings:bank.lead,m+(high?12:-12),start+.014,high? .067:.072,.052,body,.415,.7,-18);
      }
      if(len>=2.5)drum(pan(pluck,-side),bank.clockbell,start+.027,.104,hz(m+12)/220);
    }
  }

  // The final movement revisits the opening D-minor motif in three tempi.
  function beyond(bar,b,t){
    const polar=region===6,race=region===7, d=beats[region]
    const {pads,solo,pluck,drums,song}=track
    const ii=(polar?[0,3,4,5,2,1,0,3]:race?[0,2,1,3,4,3,0,5]:[4,5,0,1,4,2,3,5])[bar%8]
    const [root,notes,ar]=chords[ii],side=b%2?.41:-.41
    if(!b){
      pads.frequency.setTargetAtTime(polar?1660:race?2780:1580,t,.19)
      notes.forEach((m,i)=>note(pads,bank.pad,m,t+i*.027,polar?.054:.047,.221,d*3.83,1.13,.78))
      if(!race||bar%4===3)drum(drums,bank.giant,t,polar?.197:.302,polar?.68:.93)
    }
    if(polar){
       // Pairs of rising harmonics answer each other across the ice.
       key(pluck,ar[[0,1,3,2][b]],t,.094,1.54,side)
       if(b%2===0){
          chime(solo,ar[b]+12,t+.666*d,.067,-side)
          note(song,bank.bass,root,t,.119,.118,d*1.57,.54,.73)
       }
       if(!(bar%3)&&!b){
         gather(solo,t+.16,hz(root+24),hz(root+29),.051,1.42,side)
         wind(t,330,764,.068,.67,1.88,-side,3.31,solo)
       }
       if(bar%8>2&&b===2)drum(drums,bank.tom,t,.176,.79)
    }else if(race){
       drum(drums,bank.kick,t,b%2?.29:.399,.972)
       if(b%2)drum(drums,bank.clap,t+.015,.224,1.18)
       const offset=[0,1,2,3,2,1,3,1]
       for(let j=0;j<3;j++){
         const beat=t+j*d/3
         key(pluck,ar[offset[(b*3+j)%8]]+(j===1?12:0),beat,j?.063:.092,.48,side)
         if(j)drum(pan(drums,side),bank.hat,beat,.063,1.1)
       }
       note(song,bank.bass,root,t,.154,.023,.611*d,.216,.72)
       drum(drums,bank.tom,t+d*.657,.175,b%2?1.47:.94)
    }else{
       const k=b*2
       if(!b||b===2)drum(drums,bank.kick,t,.457,.883)
       if(b===2)drum(drums,bank.clap,t,.218,.77)
       for(let j=0;j<2;j++){
         const at=t+.5*j*d
         note(song,bank.pulse,root+(j?12:0),at,.091,.021,.17,.12,.44,13)
         key(pluck,ar[[0,1,2,1,3,2,0,1][k+j]],at,.072,.52,j?.58:-.58)
       }
       if(b===3)wind(t,281,3068,.111,d*.84,d,-side,1.32,drums)
       if(!b)note(song,bank.bass,root,t,.163,.074,d*3.5,.291,.65)
       if(b===1)drum(pan(solo,-.42),bank.clockbell,t,.153,hz(notes[2])/330)
    }
  }
  // Three companion themes. All inherit the opening motif but have their own
  // meter accents and instruments, leaving space for the attack telegraphs.
  function finalFlight(bar,b,t){
     const moon=region===9||region===13,sea=region===10||region===12,d=beats[region]
     const {pads,solo,pluck,drums,song}=track
     const phrase=region===12?[1,4,3,0,2,4,1,2]:region===13?[4,2,3,0,1,4,2,0]:region===14?[5,2,3,0,5,4,1,0]:moon?[5,4,0,1,0,2,1,3]:sea?[0,1,2,4,3,4,2,0]:[0,3,2,1,4,3,0,0]
     const [root,notes,ar]=chords[phrase[bar%8]],side=b%2?.46:-.46
     if(!b){
       pads.frequency.setTargetAtTime(sea?1370:moon?2100:2910,t,.19)
       notes.forEach((m,i)=>note(pads,bank.pad,m,t+i*.043,.047,.214,d*3.69,1.04,.72))
       note(song,bank.bass,root,t,.132,.073,d*3.33,.41,.68)
     }
     if(sea){
       const a=ar[[3,1,2,0][b]]
       key(pluck,a,t,.085,1.34,side)
       chime(solo,a+12,t+.45*d,.049,-side)
       if(b===2||b===0)drum(drums,bank.kick,t,.314,.672)
       if(b===3)wind(t,138,1123,.089,.4,.92,side,1.73,pads)
     }else if(moon){
       if(!b||b===2)drum(drums,bank.kick,t,.324,.913)
       for(let j=0;j<3;j++){
          const at=t+j*d/3
          key(pluck,ar[(2*b+j)%4]+(j===1?12:0),at,j===1?.043:.062,.328,side)
          if(j!==1)drum(pan(drums,-side),bank.hat,at,.057,.92)
       }
       if(b%2)drum(drums,bank.tom,t+d*.61,.23,1.01)
       if(b===3)drum(drums,bank.clap,t,.212,.843)
     }else{
       if(!b)drum(drums,bank.giant,t,.266,1.11)
       drum(drums,bank.kick,t,.329,.92)
       if(b===2)drum(drums,bank.clap,t,.173,1.38)
       const trail=[0,1,2,3,2,1,2,3]
       for(let j=0;j<2;j++)key(pluck,ar[trail[2*b+j]],t+.5*d*j,.069,.537,side)
       if(b===0||b===2)note(solo,bank.strings,notes[b===2?1:2]+12,t,.073,.086,d*1.79,.53,.67)
     }
  }
  // SP 01. Four variations on one D-minor descent, from isolated crystals
  // through antiphonal strings to a three-against-four final movement.
  function butterflyTheme(bar,b,t){
    const {pads,solo,pluck,drums,song}=track,d=beats[15],h=combatPhase;
    const seq=[0,5,4,1,3,4,5,0], [root,voices,ar]=chords[seq[bar%8]];
    const hand=bar%2?.59:-.59;
    if(!b){
       pads.frequency.setTargetAtTime(1460+h*318,t,.25);
       voices.forEach((n,i)=>note(pads,bank.pad,n,t+.039*i,.059,.21,3.6*d,1.17,.71));
       note(song,bank.bass,root,t,.142,.052,d*3.181,.542,.68);
       if(h===3||bar%4===0)drum(drums,bank.giant,t,.257,.911);
    }
    const motif=[3,2,0,1,2,1,3,2];
    const m=ar[motif[(bar%2)*4+b]];
    if(b!==3||h)key(pluck,m,t,.087,.74,hand*.49);
    if(!b||b===2){
       chime(solo,m+12,t+d*.22,.051,hand);
       drum(drums,bank.kick,t,.289+h*.021,.93);
       if(h)note(solo,bank.strings,voices[b===2?1:2]+(h===3?12:0),t+.022,.078,.074,d*1.36,.46,.77);
    }
    if(b===3&&bar%2===1)wind(t,316,4400,.091,.263,.564,hand,1.47,pads);
    if(h===1||h===3){
       if(b%2===1)drum(drums,bank.tom,t,.264,.831+b*.072);
       if(b===2)drum(drums,bank.clap,t,.221,1.16);
       key(pluck,ar[(b+2)%4],t+.5*d,.062,.391,-hand);
    }
    if(h===2){
       // The false choir answers from the opposite side.
       note(pan(solo,-hand),bank.strings,ar[(b+1)%4]+12,t+d*.54,.073,.087,d*.844,.391,.56);
       if(b===1||b===3)drum(pan(drums,hand),bank.hat,t+d*.71,.063,.72);
    }
    if(h===3){
       for(let i=0;i<3;i++){
          drum(pan(drums,i%2?.33:-.33),bank.hat,t+i*d/3,i===0?.072:.048,.87+i*.19);
          if(i===2&&b!==2)key(pluck,m-12,t+i*d/3,.048,.364,-hand);
       }
       if(b%2)drum(drums,bank.kick,t+d*.51,.267,1.16);
    }
  }
  function compose(index, t) {
    const ordinal = index >> 2, b = index % 4;
    if (state !== 'play') {
      if (!b) ambientBar(ordinal,t);
      return;
    }
    if(region===1)return palace(ordinal,b,t);
    if(region===2)return metropolis(ordinal,b,t);
    if(region===3)return foundry(ordinal,b,t);
    if(region===4)return orbit(ordinal,b,t);
    if(region===15)return butterflyTheme(ordinal,b,t)
    if(region>=9)return finalFlight(ordinal,b,t)
    if(region>=6)return beyond(ordinal,b,t)
    if(region===5)return zenith(ordinal,b,t);
    const bar = ordinal < 40 ? ordinal : 32+(ordinal-40)%8;
    const [root, notes, arp] = chords[score[bar]];
    const bridge = (bar>=12 && bar<16) || (bar>=24 && bar<28);
    const drive = bar>=4 && !bridge;
    const peak = bar>=28 || progress>.73;
    const gap = (bar===15 || bar===27) && b===3;
    const {pads, drums, song, pluck, solo} = track;
    if (!b) {
      const width = peak ? .058 : bridge ? .056 : .05;
      notes.forEach((n,i) => note(pads,bank.pad,n,t+.013*i,width,bridge ? .32 : .17,3.87*B,1.16));
      pads.frequency.setTargetAtTime(bridge ? 1260 : peak ? 3900 : 2300,t,.39);
      if ([4,12,16,24,28,36].includes(bar)) {
        drum(drums,bank.hat,t,.14,.27);
        note(song,bank.bass,root,t,.13,.02,.46,.9,.55);
      }
      if (bar===15 || bar===27) {
        const riser = gain(song,0), f = filter(riser,'bandpass',340,1.1);
        f.frequency.setValueAtTime(340,t);
        f.frequency.exponentialRampToValueAtTime(5200,t+3.68*B);
        riser.gain.setValueAtTime(0,t);
        riser.gain.linearRampToValueAtTime(.19,t+3.62*B);
        riser.gain.linearRampToValueAtTime(0,t+3.8*B);
        const s = source(bank.air,f,1,false);
        s.start(t);
      }
    }
    if (gap) return;
    if (drive || b===0 || (b===2 && !bridge)) {
      drum(drums,bank.kick,t,bridge ? .28 : .46);
    }
    if (drive && b%2) drum(drums,bank.clap,t+.012,.31,1.02);
    if (!drive && b===2) drum(drums,bank.clap,t+.013,.26,.84);
    if (drive || (!bridge && b%2)) {
      drum(drums,bank.hat,t+.5*B,.096,.9);
      if ((peak || bar%4===3) && b%2) drum(drums,bank.hat,t+.76*B,.057,1.18);
    }
    if (bridge) {
      if (!b) note(song,bank.bass,root,t,.135,.12,3.7*B,.83,.72);
      key(pluck,arp[[3,1,2,0][b]]+12,t,.096,1.3,b%2 ? .3 : -.3);
      return;
    }
    // Bass ducks under the initial transient of each kick.
    note(song,bank.bass,root,t+.015,.152,.071,.39*B,.14,.75);
    note(song,bank.bass,root+(b===3 && bar%2 ? 12 : 0),t+.5*B,.172,.018,.36*B,.15,.67);
    const pos = b%2 ? .38 : -.38;
    key(pluck,arp[[0,1,2,1][b]],t+.015,.082,.56,pos);
    key(pluck,arp[[2,3,1,3][b]],t+.5*B,.086,.48,-pos);
    if ((peak || bar%4===3) && b%2) key(pluck,arp[1]+12,t+.76*B,.051,.43,pos);
    if (!drive) return;
    const line = bar<12 ? theme[bar-4] : bar<24 ? answer[bar-16]
      : bar<36 ? theme[bar-28] : answer[bar-32];
    for (const [i,midi,length] of line) if ((i >> 1)===b) {
      const start = t + (i%2)*.5*B;
      note(solo,bank.lead,midi,start,peak ? .118 : .103,.048,length*B*.5,.48,.73,-28);
      if (peak) note(solo,bank.pad,midi-12,start,.068,.074,length*B*.5,.54,.69);
    }
  }

  function tick() {
    if (ctx.state !== 'running' || muted || state==='paused') return;
    const now = ctx.currentTime,d=state==='play'?beats[region]:B;
    if (next < now-.10) {
      const skipped = Math.max(1,Math.ceil((now-next)/d));
      next += skipped*d;
      beat += skipped;
    }
    while (next < now+.245) {
      compose(beat++, Math.max(next, now+.004));
      next += d;
    }
  }
  function clock() {
    clearInterval(timer);
    if (state==='paused' || muted) return;
    tick();
    timer = setInterval(tick,62);
  }
  function enter(resuming=false, crossing=false) {
    const t = ctx.currentTime;
    if(region===8&&state==='play'&&!resuming)arrival=t+3.25;
    else arrival=0;
    ambience(t);
    const fade = state==='paused' ? .026 : crossing ? .052 : .115;
    if (track) {
      for (const f of [track.song,track.wet,track.repeats]) f.gain.setTargetAtTime(0,t,fade);
    }
    track = musicBuses();
    engine.rain.amp.setTargetAtTime(state==='play'&&region===2? .18:0,t,.153);
    engine.level.setTargetAtTime(state==='play' ? (region===1? .81:1) : 0, t, .064);
    lastUpdate = -1;
    if (state !== 'paused') {
      if (!resuming) beat = 0;
      next = t+(crossing? .244:.034);
    }
    clock();
  }
  function unlock() {
    if (disabled) return;
    try {
      if (!ctx) {
        init();
        enter();
      }
      loadField();
      if (state!=='paused'&&ctx.state!=='running') ctx.resume().catch(()=>{});
    } catch {
      // The rest of the game remains playable in browsers with no audio API.
      disabled = true;
      clearInterval(timer);
      ctx?.close().catch(()=>{});
      ctx = null;
    }
  }
  function setMuted(value) {
    if (muted === !!value) return;
    muted = !!value;
    if (!ctx) return;
    output.gain.setTargetAtTime(muted ? 0 : masterVolume,ctx.currentTime,.018);
    clock();
  }
  function mode(name) {
    if (state === name) return;
    const old=state;
    state=name;
    if(name==='paused'){
      pausedFrom=old;
      clock();
      // Freeze the audio clock as well as the sequencer. A charge interrupted
      // by pause will burst on the same simulation frame after resuming.
      if(ctx)ctx.suspend().catch(()=>{});
      return;
    }
    if(old==='paused'&&ctx){
      ctx.resume().catch(()=>{});
      if(name===pausedFrom){clock();return;}
    }
    if(name==='play'){progress=0;region=0;}
    if(ctx){
      if(name==='menu'||name==='play')renewEffects();
      enter();
    }
  }
  function update(speed,boost,altitude,fraction,world=0,max=0,phase=0,craft=0) {
    progress = unit(fraction);
    const realm=world>=0&&world<beats.length?world|0:0;
    combatPhase=realm===15?Math.max(0,Math.min(3,phase|0)):realm===5?Math.max(0,Math.min(2,phase|0)):0;
    if(realm!==region&&state==='play'){
      region=realm;
      if(ctx){enter(false,true);loadField();}
    }
    if(!ctx || state!=='play' || muted || ctx.currentTime-lastUpdate<.036)return;
    const t=lastUpdate=ctx.currentTime;
    const v=unit(speed),p=unit(boost),over=unit(max),low=unit(1-altitude*5.7);
    const wet=low*low*(3-2*low);
    if(atmos.length)mixLandscape(t,v,p,over,altitude);
    const {rumble,turbine,spray,cone,wash,rain}=engine;
    if(region===2){
      rain.amp.setTargetAtTime(.152+.043*v+.035*p+.021*Math.sin(t*2.1),t,.154);
      rain.pitch.setTargetAtTime(.86+.19*v+.079*over,t,.194);
    }
    const fold=craft===10;
    rumble.amp.setTargetAtTime(fold?.061+.099*v+.042*p+.022*over:.081+.153*v+.091*p+.09*over,t,.091);
    rumble.freq.setTargetAtTime(fold?215+51*v-72*p-49*over:139+213*v+111*p+175*over,t,.117);
    turbine.amp.setTargetAtTime(fold?0:.013+.024*v+.022*p+.023*over,t,.114);
    turbine.pitch.setTargetAtTime(.24+.39*v+.153*p+.347*over,t,.133);
    cone.amp.setTargetAtTime(fold?0:.008*p+.029*over,t,.068);
    cone.pitch.setTargetAtTime(.83+.35*v+.29*p+.64*over,t,.092);
    const gust=(Math.sin(t*6.18)+Math.sin(t*13.94)+Math.sin(t*3.91))*.039;
    spray.amp.setTargetAtTime((.009+.023*v+.037*p+.042*over)*(1+gust)*(fold?.34:1),t,.079);
    spray.freq.setTargetAtTime(601+881*v+413*p+522*over,t,.093);
    for(let i=0;i<2;i++){
      const swell=.94+.177*Math.sin(t*(i?8.1:7.76)+i*3.6)+.121*Math.sin(t*(i?16.8:18.5));
      const w=wash[i];
      w.amp.setTargetAtTime((.022+.109*v+.041*p+.032*over)*wet*swell*(region>=8?0:region===7&&atlas?.16:1),t,.055);
      w.freq.setTargetAtTime(590+swell*935+240*p+490*over,t,.054);
      w.pitch.setTargetAtTime(.79+.281*v+.123*p+.11*over+.088*swell,t,.077);
    }
  }
  function event(name,n=name==='pull'? .29:1) {
    if(name==='count'&&state==='paused')mode(pausedFrom);
    if(!ctx||muted||state==='paused')return;
    let t=ctx.currentTime+.006;
    const since=t-(last[name]??-10);
    if(name==='gem'||name==='pull'){
      // Both rows can arrive in one frame. Give each one a distinct onset.
      if(since<-.119)return;
      if(since<.042)t=last[name]+.042;
    }else if(since<(cooldown[name]||.054))return;
    last[name]=t;
    switch (name) {
      case 'thunder':
          playField('squall',t+.126,.314,n<0?.9:1.034,n*.41,fx,-n*.22)
          break
      case 'railPass':
          playField('rail',t,.314,1.15,n*.76,fx,-n*.66)
          break
      case 'dragonEnter':
          playField('roar',t,.525,.925,-.31,impact,.16)
          break
      case 'surfacing':
          playField('foam',t,.255,.927,n*.46,fx,n*.27)
          if(n<0)playField('answer',t+.185,.275,.83,n*.48)
          break
      case 'distantSplash':
          playField('breach',t,.251,.97+n*.051,n*.144,fx,-n*.36)
          break
      case 'whaleRelease':{
          const q=variant++%5
          playField('release',t,.513,[1,1.12,.948,1.17,.972][q],-n*.242)
          playField(q%2?'answer':'call',t+.265,.727,[.84,.978,.752,.866,.929][q],n*.439,impact,n*.17)
          break
        }
      case 'whaleRise':
          playField('foam',t,.389,.962,n*.526,fx,n*.192)
          gather(fx,t,118,322,.069,.933,-.433)
          gather(fx,t+.22,241,431,.027,1.199,.421)
          wind(t+.058,330,2230,.079,.14,.49,.37,1.35)
          break
      case 'whaleFall':{
          const volume=Math.abs(n)
          playField('breach',t,.564*volume,.858+.026*(variant%5),n*.106,impact,-n*.394)
          drop(t,88,24,.135*volume,.53)
          wind(t,2500,381,.154*volume,.044,.994,-.186,1.18)
          wind(t+.113,1340,5160,.067*volume,.271,.94,.531,1.37)
          break
        }
      case 'hooked':
          playField('release',t,.32,1.57,-.32)
          gather(fx,t,160,670,.077,.235,.26)
          chime(fx,81,t+.09,.115,-.26)
          break
      case 'tetherPulse':{
          const a=[62,69,74,81][n]||69
          chime(fx,a,t,.054,Math.sin(n*3.92)*.494)
          gather(fx,t,hz(a-12),hz(a),.022,.167,.34)
          break
        }
        case 'shieldReady':
        case 'wardUp':
          gather(fx,t,110,440,.064,.321,.72)
          gather(fx,t+.027,659,329.5,.042,.344,-.74)
          wind(t,385,1352,.08,.045,.32,.48,1.36)
          break
        case 'reward':{
          const voice=n===1?[76,81,88,93]:n===6?[69,76,79,86]:n===8?[62,69,74,81]:[74,81,86]
          voice.forEach((m,i)=>chime(fx,m,t+i*.058,.092,Math.sin(i*2)*.54))
          wind(t,490,2370,.128,.126,.397,-.61)
          if(n===0)playField('foam',t,.391,1.25,.339,fx,-.379)
          if(n===1&&since>2.65)playField('temple',t,.349,1.056,-.213)
          if(n===3)playField('caldera',t,.206,1.62,-.234)
          if(n===7)playField('sail',t,1.015,.922+.074*(++variant%4),variant%2?-.56:.56,fx,variant%2?.56:-.56)
          if(n===6){
            gather(fx,t+.132,109,381,.046,.707,.45)
            gather(fx,t+.746,378,231,.037,.622,-.43)
          }
          if(n===8){
            // The returned star reaches the pearl after 0.497 seconds.
            playField('recoil',t+.497,.688,[.881,1.039,.921][variant++%3],-.165,impact,.184)
            drop(t,186,41,.198,.54)
            drum(impact,bank.fracture,t+.49,.306,.81)
            wind(t+.51,4480,390,.171,.025,.714,-.363,1.18)
          }
          break
        }
        case 'boltShot':
          drum(fx,bank.spark,t,.175,1.66)
          wind(t,3458,512,.116,.012,.145,.31,2.16)
          break
        case 'railShot':
          for(let j=0;j<3;j++){
            const a=t+.036*j
            drum(pan(impact,j%2?.36:-.36),bank.kick,a,.231,1.22+j*.064)
            drum(impact,bank.clap,a,.119,1.841)
            drop(a,179,55,.087,.163,impact)
          }
          break
        case 'foldDrive':
          // Converge the two voices in the centre as MAX reaches 90%.
          if(pocket)pocketCue(t,4.64,1.416,.438)
          else{
            gather(impact,t,136,444,.101,.312,-.68)
            gather(impact,t,961,444,.106,.312,.68)
            drop(t+.316,188,38,.172,.47,impact)
          }
          break
        case 'nightWindup': {
          const voice=pan(fx,.37*n)
          note(voice,bank.neon,76,t,.085,.004,.063,.052,.57,-212)
          note(voice,bank.keys,64,t+.009,.082,.011,.062,.08,.58)
          break
        }
        case 'nightBeat':
          // Live, so a pause cannot leave a future parry cue in the mixer.
          note(fx,bank.keys,88,t,.124,.004,.043,.078,.67)
          drum(fx,bank.spark,t,.093,1.74)
          break
        case 'gravityShot': {
          const sign=shotCount++%2?1:-1
          wind(t,2188,361,.097,.019,.202,sign*.51,2.61,fx)
          gather(fx,t,173,391,.073,.171,-sign*.49)
          wind(t+.016,1398,246,.066,.011,.172,-sign*.47,2.02,fx)
          drum(impact,bank.kick,t,.186,1.713)
          drum(pan(fx,-sign*.3),bank.spark,t+.013,.111,1.617)
          drop(t,231,56,.108,.157,impact)
          break
        }
        case 'gravityNova': {
          duck(t,.411,.29,.8,2.54)
          gather(impact,t,110,1046,.17,.41,-.36)
          ;[62,69,74,76,81,86,88,93,98].forEach((note,i)=>{
             const a=t+.446+.161*i,pos=(i%2?.59:-.59)
             chime(fx,note,a,.077,pos)
             drum(pan(impact,pos),bank.fan,a,.176,.767+.082*i)
             wind(a,1603+146*i,364,.101,.024,.274,-pos,1.64,impact)
          })
          gather(impact,t+1.691,185,743,.141,.381,.15)
          drum(impact,bank.giant,t+2.104,.485,.776)
          drum(impact,bank.fracture,t+2.14,.321,1.31)
          drop(t+2.104,171,29,.249,.51,impact)
          break
        }
        case 'tear':
          duck(t,.273,.242,.632,1.34)
          pocketCue(t,0,1.525,.573)
          wind(t,168,3169,.147,.516,1.28,-.691,1.4,impact)
          chime(fx,81,t+.641,.092,.32)
          break
        case 'implode':
          duck(t,.336,.341,.724,1.38)
          pocketCue(t,1.641,1.924,.536)
          drum(impact,bank.giant,t,.41,.736)
          drop(t,131,37,.156,.693,impact)
          break
        case 'riposte':
          pocketCue(t,3.73,.812,.283)
          drum(fx,bank.spark,t,.224,1.213)
          wind(t,440,3287,.094,.117,.351,.36,1.238,fx)
          break
        case 'taiyiShot': {
          const sign=shotCount++%2?1:-1
          drum(impact,bank.kick,t,.193,1.59)
          drum(pan(fx,sign*.35),bank.fan,t,.158,1.86)
          wind(t,2910,528,.128,.017,.167,-sign*.35,2.58)
          drop(t,281,78,.092,.113,impact)
          break
        }
        case 'taiyiNova':
          duck(t,.34,.4,.78,2.72)
          gather(impact,t,124,988,.161,.435,-.42)
          ;[69,76,78,81,85,88,90,97].forEach((m,i)=>{
             const a=t+.47+i*.16,s=i%2?-.65:.65
             chime(pan(fx,s),m,a,.088,.48)
             drum(pan(impact,s*.57),bank.spark,a,.213,1.01+i*.067)
             wind(a,2314,506,.125,.031,.277,s,.98,impact)
          })
          gather(impact,t+1.63,133,628,.128,.431,.16)
          drum(impact,bank.giant,t+2.08,.533,.678)
          drum(impact,bank.fracture,t+2.097,.379,1.32)
          drop(t+2.08,175,32,.241,.563,impact)
          break
        case 'solarShot':
          drum(fx,bank.fan,t,.197,1.25)
          chime(fx,[76,81,88][shotCount++%3],t,.069,.338)
          wind(t,1850,661,.094,.021,.215,-.37,2.23)
          break
        case 'boltNova':
          duck(t,.34,.4,.85,2.32)
          gather(impact,t,93,739,.147,.414,-.39)
          for(let i=0;i<12;i++){
            const a=t+.44+i*.161
            drum(pan(impact,i%2?-.46:.46),bank.spark,a,.18,1.4+i*.05)
            drop(a,304-i*11,62,.086,.16,impact)
            if(i%3===0)drum(impact,bank.fracture,a,.17,1.4)
          }
          break
        case 'railNova':
          duck(t,.36,.4,.74,2.54)
          gather(impact,t,66,230,.21,.597,.38)
          for(let i=0;i<5;i++){
            const a=t+.62+i*.41
            drum(impact,bank.giant,a,.38,.84-i*.041)
            drum(pan(impact,i%2?.63:-.63),bank.clap,a,.361,.71)
            drop(a,138,34,.16,.36,impact)
          }
          break
        case 'solarNova':
          duck(t,.324,.41,.79,2.51)
          gather(impact,t,123,617,.178,.553,.22)
          drum(impact,bank.fan,t,.31,.626)
          ;[62,69,74,76,81,86,88,93,98].forEach((m,j)=>{
             const a=t+.56+j*.215
             key(impact,m,a,.109,.92,j%2?.52:-.52)
             wind(a,2290-j*83,148,.151,.035,.445,j%2?.58:-.58,.98,impact)
          })
          drum(impact,bank.giant,t+2.241,.54,.59)
          drop(t+2.24,151,36,.214,.541,impact)
          break
        case 'cinderShot':
          drum(impact,bank.kick,t,.493,.76)
          drum(impact,bank.fracture,t+.016,.18,1.72)
          drop(t,157,43,.164,.402)
          wind(t,1282,186,.165,.008,.265,.31)
          break
        case 'jadeShot':
          chime(fx,81,t,.086,-.49)
          wind(t,2580,389,.092,.027,.237,-.41,2.4)
          key(fx,88,t+.043,.033,.268,.54)
          break
        case 'cinderNova':
          duck(t,.37,.38,.78,2.41)
          gather(impact,t,72,377,.212,.47,-.43)
          wind(t,132,1260,.207,.275,.539,.58,.83,impact)
          for(let j=0;j<10;j++){
             const at=t+.51+j*.194
             drum(impact,bank.giant,at,j===0?.51:.194,.72+.042*j)
             wind(at,619+j*128,121,.184,.036,.46,j%2?.61:-.61,1.24,impact)
             drop(at,118,42,.126,.287,impact)
          }
          break
        case 'jadeNova':
          duck(t,.42,.47,.81,2.41)
          gather(impact,t,196,1320,.13,.514,-.56)
          for(let j=0;j<11;j++){
             const at=t+.64+j*.17,side=j%2?.62:-.62
             const k=[81,86,88,93,86,88,93,96,93,88,86][j]
             chime(fx,k,at-.29,.145,side)
             wind(at-.16,317,4300,.144,.105,.184,-side,1.58,fx)
             drum(impact,bank.arrow,at,.17,1.28+j*.027)
          }
          drop(t+2.349,323,48,.22,.51)
          break
        case 'darkStar':
          gather(impact,t,73.4,146.8,.067,.74,-.4)
          gather(fx,t+.16,220,587,.041,.9,.56)
          wind(t,212,1420,.074,.4,.99,-.36,.63)
          break
        case 'starReturn':
          ;[62,69,74,81].forEach((m,i)=>chime(fx,m,t+i*.058,.081,Math.sin(i*2)*.64))
          wind(t,490,2370,.128,.126,.397,-.61)
          drop(t,186,41,.198,.54)
          break
        case 'scaleHit':
          playField('recoil',t,.64,[.881,1.039,.921][variant++%3],-.165,impact,.184)
          drum(impact,bank.fracture,t,.304,.81)
          wind(t+.013,4480,390,.154,.025,.68,-.32,1.18)
          break
        case 'scaleBreak':{
          const side=n<0?-.65:.65
          drum(pan(fx,side),bank.fracture,t,.44,.94)
          playField('recoil',t+.057,.39,1.31,side,impact,-side*.56)
          for(let i=0;i<4;i++)drum(pan(fx,side*(1-i*.44)),bank.clockbell,t+.035+i*.072,.114-i*.019,[1.97,1.48,1.13,.832][i])
          drop(t+.031,172,39,.151,.47)
          break
        }
        case 'dragonShift':
          playField('roar',t+.141,.431,n===1?1.01:.814,-.43,impact,.415)
          wind(t,167,2380,.169,.31,.79,.43,1.13)
          drum(impact,bank.giant,t+.204,.38,.782)
          ;(n===1?[50,57,62]:[50,62,69]).forEach((m,i)=>note(pan(fx,(i-1)*.43),bank.brass,m,t+.227+.041*i,.095,.055,.35,.64,.42,-467))
          break
        case 'sunFound':
          ;[74,81,86].forEach((m,i)=>chime(fx,m,t+.102*i,.122,(i-1)*.61))
          gather(fx,t,hz(62),hz(86),.076,.466,-.41)
          break
        case 'solarStrike':
          gather(fx,t,110,880,.109,.42,.63)
          gather(fx,t,146.8,1174,.081,.39,-.67)
          wind(t,275,2750,.113,.29,.568,.32)
          drum(impact,bank.giant,t+.408,.446,.936)
          playField('recoil',t+.408,.386,.831,.26,impact,-.34)
          break
        case 'sunPulse':{
          const lastBeat=n===7
          drum(impact,bank.arrow,t,.278,1.31-n*.062)
          chime(fx,[0,62,69,74,81,86,88,93][n],t,.082,n%2?.48:-.48)
          drop(t,128,lastBeat?26:52,lastBeat?.151:.083,lastBeat?.531:.221)
          if(lastBeat)drum(impact,bank.fracture,t,.315,.73)
          break
        }
        case 'dragonDown':
          playField('roar',t+.208,.429,.718,.193,impact,-.377)
          coreBlast(t)
          wind(t+.66,1910,121,.144,.11,1.96,.29,.68)
          ;[57,62,69,74,81,86].forEach((m,i)=>chime(fx,m,t+1.51+.164*i,.096,Math.cos(i*3.66)*.47))
          break
        case 'returnFire':
          drum(impact,bank.arrow,t,.32,.87)
          chime(fx,86,t,.219,.1)
          break
        case 'ui':
        key(fx,81,t,.101,.27);
        key(fx,88,t+.045,.047,.24);
        break;
      case 'count':
        key(fx, [0,74,69,62][n] || 69, t,.175,.61);
        drum(fx,bank.kick,t,.22,1.42);
        break;
      case 'start':
        drop(t,133,39,.31,1.7);
        wind(t,2400,96,.31,.108,1.43);
        [69,74,81].forEach((m,i) => key(fx,m,t+.046*i,.118,1.36));
        break;
      case 'gate': {
        const combo = Math.max(1,n|0);
        const pan = combo%2 ? -.35 : .35;
        const m = [69,72,74,77,81][(combo-1)%5];
        wind(t,1630,208,.265,.048,.74,pan*2);
        key(fx,m,t,.178,.87,pan);
        key(fx,m+12,t+.04,.081,.74,-pan);
        if (combo%5===0) key(fx,86,t+.136,.10,1.12,pan);
        break;
      }
      case 'warp': {
        // A fast inhale, a moment of silence, then the bass arrives a
        // quarter-second later, on the first downbeat of the new score.
        wind(t,220,5100,.29,.169,.245,-.78,1.32);
        wind(t+.03,440,5200,.225,.146,.224,.68,1.36);
        drop(t,92,555,.102,.332);
        const hit=t+.244;
        drum(fx,bank.tom,hit,.356,.68);
        drop(hit,171,39,.266,1.69);
        wind(hit,3250,174,.29,.061,1.63,.83,.79);
        wind(hit+.012,1960,238,.21,.039,1.39,-.86,.56);
        [62,69,74,77,81,86].forEach((m,i)=>key(fx,m,hit+.051*i,.132-i*.009,1.77,(i-2.5)*.256));
        break;
      }
      case 'max':
        drop(t,188,40,.319,1.45);
        drum(fx,bank.clap,t,.252,.57);
        wind(t,205,3500,.29,.206,.92,-.54);
        wind(t+.123,1720,144,.366,.073,1.58,.68);
        note(fx,bank.pulse,45,t,.086,.027,.458,.55,.26,-793);
        note(fx,bank.lead,57,t+.034,.061,.048,.54,.81,.48,-1210);
        break;
      case 'pull': {
        // The game predicts arrival from distance / speed. Several crystals
        // can be on their way at once, including both lanes of a split.
        const eta=Math.max(.064,Math.min(1.6,Number(n)||.29));
        while(approaches.length && approaches[0].at<t-.32)approaches.shift();
        const before=approaches.filter(p=>p.at<=t+eta).length;
        const index=(t-(last.gem??-10)>1.14?0:chain)+before;
        const side=++pullCount%2?-.69:.69;
        const pitch=hz(tones[index%tones.length]);
        const amp=since<.157? .59:1, layer=gain(fx);
        const len=Math.min(eta,.422), cue=t+eta-len;
        approaches.push({at:t+eta,layer});
        approaches.sort((a,b)=>a.at-b.at);
        if(eta>.46)wind(t,245,1180,.111*amp,.055,eta*.76,-side,1.21,layer);
        gather(layer,cue,146.83,pitch,.106*amp,len*.971,side);
        wind(cue,363,2480,.166*amp,len*.76,len,side*.62,1.68,layer);
        break;
      }
      case 'gem': {
        // If the player accelerates during the pull, end its rise on the
        // actual pickup frame rather than leaving a delayed whistle.
        while(approaches.length && approaches[0].at<t-.32)approaches.shift();
        const capture=approaches.shift();
        if(capture)capture.layer.gain.setTargetAtTime(0,t,.009);
        const count=Math.max(1,n|0);
        if(since>1.14 || count<=gemCount)chain=0;
        gemCount=count;
        const m=tones[chain++%tones.length];
        const side=count%2?-.21:.21, amp=since<.151? .75:1;
        // Some pickups start inside the capture radius and have no approach.
        if(!capture)wind(t,340,1840,.093,.036,.114,-side,.84);
        chime(fx,m,t,.262*amp,side);
        key(fx,m-12,t,.107*amp,.52,-side);
        chime(fx,m+12,t+.043,(m>80? .066:.101)*amp,-side);
        if(count%5===0){
          chime(fx,81,t+.08,.089,.38);
          chime(fx,86,t+.147,.071,-.38);
        }
        break;
      }
      case 'rescue':
        // A rising radio answer moves from the rescued pilot to centre.
        wind(t,284,1830,.171,.158,.53,.78,1.41);
        [62,69,74,77,81].forEach((m,i)=>{
          key(fx,m,t+.078*i,.121,.81,.63-i*.21);
          if(i%2===0)chime(fx,m+12,t+.086*i,.084,-.33);
        });
        note(fx,bank.pad,57,t+.069,.116,.12,.64,.68,.58,-56);
        break;
      case 'assist':
        // A lighter, higher shot alternates between the two flanks.
        wingSide*=-1;
        drum(pan(fx,wingSide*.72),bank.spark,t,.165,1.39);
        drum(pan(fx,wingSide*.45),bank.spark,t+.047,.1,1.11);
        wind(t,2690,520,.079,.011,.23,wingSide*.71,1.2);
        break;
      case 'ready':
        [62,69,74,81].forEach((m,i)=>chime(fx,m,t+.074*i,.145,(i-1.5)*.26));
        key(fx,74,t+.24,.123,1.09);
        wind(t,370,2360,.12,.195,.47,-.39,1.6);
        break;
      case 'nova':
        supernova(t);
        break;
      case 'frostNova':
        frostNova(t);
        break;
      case 'frostShot': {
        const side=++shotCount%2?1:-1, charged=n>=2;
        const ratio=[1,.997,1.012,.991][shotCount%4];
        drum(pan(fx,side*.12),bank.arrow,t,charged?.43:.367,ratio);
        wind(t+.011,4030,611,.139,.021,.282,side*.71,1.24);
        if(charged){
          drum(pan(fx,-side*.54),bank.arrow,t+.024,.168,ratio*.75);
          drop(t,168,63,.109,.258);
        }
        break;
      }
      case 'weakHit': {
        const centered=n>=2, volume=since<.22?.102:.148;
        drum(fx,bank.tap,t+.047,volume,centered?1.335:1);
        if(centered)drum(fx,bank.tap,t+.069,volume*.62,1.671);
        break;
      }
      case 'lockOn':
        note(fx,bank.keys,81,t,.082,.003,.033,.043,.78,-62);
        note(fx,bank.keys,86,t+.046,.103,.004,.052,.071,.63);
        break;
      case 'blast':
        if(region===8)playField('roar',t+.985,.428,.742,.13,impact,-.38);
        coreBlast(t);
        break;
      case 'wingBreak': {
        const side=n<0?-.71:.71;
        playField('servo',t+.081,.435,1.183,side);
        drum(pan(fx,side),bank.fracture,t,.412,1.38);
        drop(t+.036,162,41,.202,.72);
        for(let i=0;i<3;i++)drum(pan(fx,side*(1-i*.53)),bank.clockbell,
          t+.065+i*.059,.128-i*.022,[2,1.48,.99][i]);
        break;
      }
      case 'phaseShift':
        playField('servo',t,.527,.793,-.423,fx,.425);
        releaseIce(t);
        wind(t,289,4420,.251,.193,.274,-.72,1.4);
        drum(fx,bank.giant,t+.223,.446,.81);
        drum(fx,bank.clap,t+.244,.206,.73);
        [50,57,62].forEach((m,i)=>note(pan(fx,(i-1)*.43),bank.brass,m,
          t+.226+.036*i,.091,.041,.32,.71,.45,-540));
        break;
      case 'salvo':
        // Broad, descending pulse, spectrally below the player's fan.
        drum(fx,bank.spark,t,.239,.694);
        wind(t,2850,187,.156,.021,.44,-.6,.84);
        wind(t+.052,3200,271,.152,.023,.396,.6,.92);
        drop(t,300,76,.14,.32);
        break;
      case 'expose':
        drum(fx,bank.temple,t,.189,.95);
        [69,74,81].forEach((m,i)=>chime(fx,m,t+.058*i,.147,(i-1)*.32));
        wind(t,684,3100,.141,.119,.35,.65,1.25);
        break;
      case 'warning':
        // Only two narrow pips; a held warning must not grate over a full salvo.
        for(let i=0;i<2;i++){
          note(fx,bank.neon,81-1*i,t+.154*i,.107,.009,.076,.046,.72,78);
          note(fx,bank.keys,69-i,t+.154*i,.098,.013,.084,.064,.66);
        }
        break;
      case 'shot': {
        const side=shotCount++%2?1:-1, charged=n>=2;
        const variation=[.972,1.023,1.053,1][shotCount%4];
        drum(pan(fx,side*.15),charged?bank.fan:bank.spark,t,charged? .291:.251,variation);
        if(charged){
          drum(pan(fx,-side*.58),bank.spark,t+.027,.117,.81*variation);
          wind(t,2730,340,.115,.013,.255,side*.74,1.13);
        }else wind(t,2360,665,.083,.008,.18,-side*.4,1.26);
        break;
      }
      case 'kill':
        drum(fx,bank.clap,t,.292,.68);
        drop(t,177,39,.257,.64);
        wind(t,3380,226,.311,.013,.71,-.47,.82);
        key(fx,81,t+.089,.098,.42,.39);
        key(fx,86,t+.138,.069,.62,-.29);
        break;
      case 'wave':
        if(since>1.22)playField('foam',t,.436,1.163,-.369,fx,.39);
        wind(t,308,1890,.26,.064,.52,-.59,.66);
        wind(t+.072,2950,240,.248,.056,.83,.73,.69);
        drum(fx,bank.tom,t+.026,.29,1.08);
        [69,74,81].forEach((m,i)=>key(fx,m,t+.106+.054*i,.105,.81,(i-1)*.39));
        break;
      case 'counter':
      case 'alert':
        for(let i=0;i<2;i++){
          key(fx,60-i*5,t+i*.205,.165,.22,.22-i*.44);
          wind(t+i*.205,290,870,.1,.048,.14,.18,2.2);
        }
        break;
      case 'dodge':
        key(fx,79,t,.12,.28,.24);
        key(fx,86,t+.09,.083,.28,-.23);
        wind(t,2700,168,.2,.027,.43,-.6);
        break;
      case 'near':
        wind(t,2700,168,.22,.057,.48,Math.random()<.5?-.83:.83);
        break;
      case 'boost':
        drop(t,95,32,.29,1.45);
        wind(t,224,2950,.33,.27,1.55);
        wind(t+.21,1530,174,.28,.025,1.24,-.6);
        break;
      case 'miss':
        drop(t,242,94,.18,.56);
        drop(t+.116,179,69,.114,.67);
        break;
      case 'hit':
        duck(t,.65,.009,.064,.235);
        if(hullSample)drum(impact,hullSample,t,.74,.966+.068*Math.random());
        else drum(impact,bank.clap,t,.45,.63);
        drop(t,120,40,.23,.23);
        break;
      case 'finish':
        wind(t,940,4500,.18,.12,1.7);
        drop(t,102,43,.27,1.61);
        break;
    }
  }
  return {unlock,prepareBank,setMuted,mode,update,event,ready};
}
