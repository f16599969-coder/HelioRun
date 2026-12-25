// Run from the game folder: node qa/soundcheck.cjs
// No live game or network connection is needed. Pass --listen=9 for a
// five-second audition from second 9 (base64 mono WAV on stdout).
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const listen=process.argv.find(a=>a.startsWith('--listen='))
const src=require('./field-sound.cjs')
const rate=48000,seconds=145
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--autoplay-policy=no-user-gesture-required']})
  try{
    const page=await browser.newPage({offline:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const report=await page.evaluate(async({src,rate,seconds})=>{
      let seed=7031
      Math.random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
      // The native offline renderer handles every AudioNode. Only the JS
      // scheduler's currentTime and interval are advanced before rendering.
      const render=new OfflineAudioContext(2,seconds*rate,rate)
      let now=0,timer=null,callbackAt=0,clockCount=0
      function Offline(){
        return new Proxy(render,{get(target,k){
          if(k==='state')return 'running'
          if(k==='currentTime')return now
          const v=target[k]
          return typeof v==='function'?v.bind(target):v
        }})
      }
      const sound=new Function('window','setInterval','clearInterval',src)(
        {AudioContext:Offline},
        f=>{if(timer)throw Error('Two sequencers');timer=f;callbackAt=now+.062;clockCount++;return 1},
        ()=>{timer=null})
      sound.unlock();if(!await sound.ready())throw Error('Audio atlas decode failed');sound.mode('play')
      const events=[]
      const fire=(time,name,n=1)=>events.push([time,name,n])
      let gem=0
      for(let j=0;j<13;j++){
        const at=1.07+j*.425,eta=1.01-j*.06
        fire(at-eta,'pull',eta);fire(at,'gem',++gem)
        if(j===4||j===7){fire(at-eta,'pull',eta);fire(at,'gem',++gem)}
      }
      fire(2.4,'wave');fire(4.9,'wave');fire(5.91,'ready');fire(6.29,'warp')
      for(let j=0;j<69;j++)fire(6.81+j*.126,'shot',j<12?1:2)
      fire(7.84,'kill');fire(8.79,'kill');fire(9.46,'ready');fire(9.93,'nova')
      fire(10.25,'kill');fire(11.3,'counter');fire(11.85,'dodge')
      fire(12.82,'nova');fire(13.14,'blast');fire(13.14,'kill');fire(13.14,'max')
      fire(13.14,'hit');fire(13.14,'boost');fire(13.14,'wave')
      fire(15.94,'kill');fire(15.94,'blast')
      fire(17.31,'nova');fire(18.62,'ready')
      fire(2.43,'reward',1);fire(8.79,'railPass',1);fire(10.98,'thunder',-1);fire(44.72,'phaseShift')
      fire(8.03,'rescue');fire(13.14,'rescue');fire(13.14,'assist')
      fire(20.1,'warp');fire(22.46,'rescue');fire(26.35,'wave')
      fire(28.15,'nova');fire(28.47,'blast');fire(28.47,'kill')
      fire(33.12,'warp');fire(38.5,'nova');fire(38.82,'blast')
      fire(38.82,'rescue');fire(38.82,'kill');fire(38.82,'max')
      for(let j=0;j<32;j++){
        fire(23+j*.181,'assist');fire(34+j*.168,'assist')
        fire(34+j*.165,'shot',2)
      }
      fire(43,'warp')
      for(let i=0;i<16;i++)fire(43.44+i*.515,'cinderShot')
      fire(46.28,'cinderNova');fire(48,'blast');fire(48.5,'warp');fire(49.1,'reward',6)
      for(let i=1;i<=3;i++)fire(52.68+i*.382,'tetherPulse',i)
      fire(49.1,'whaleRelease',-1);fire(49.64,'whaleRise',-1);fire(51.85,'whaleFall',-1)
      fire(53.87,'hooked');fire(54.31,'whaleRelease',1);fire(54.31,'reward',6);fire(56,'warp');fire(58.701,'max');fire(59.11,'reward',7)
      fire(62.221,'reward',7);fire(63,'warp');fire(63.46,'darkStar');fire(63.84,'shieldReady');fire(64.511,'starReturn');fire(65.008,'scaleHit')
      for(let j=0;j<13;j++)fire(63.3+j*.25,'jadeShot')
      fire(66.33,'dragonShift',1);fire(67.17,'jadeNova');fire(69.72,'scaleBreak',-1)
      fire(70.61,'warning');fire(71.54,'salvo');fire(72.06,'returnFire');fire(72.91,'scaleBreak',1)
      fire(72.91,'dragonShift',2);fire(74.91,'sunFound');fire(77.12,'solarStrike')
      for(let i=0;i<7;i++)fire(77.54+.32*i,'sunPulse',i+1)
      fire(80.03,'kill');fire(80.03,'dragonDown');fire(86.15,'warp')
      for(const [i,key] of ['bolt','rail','solar'].entries()){
        const t=86.4+i*9
        if(i)fire(t,'warp')
        for(let j=0;j<19;j++)fire(t+.39+j*[.214,.345,.278][i],key+'Shot',j%2+1)
        fire(t+2.11,'warning');fire(t+3.67,'phaseShift',1);fire(t+4.92,'reward',9+i)
        fire(t+5.66,key+'Nova');fire(t+6.81,'max');fire(t+7.41,'blast')
      }
      fire(113.91,'finish')
      fire(116,'warp')
      for(let phase=0;phase<4;phase++){
        const start=116+phase*7
        for(let i=0;i<11;i++)fire(start+.942+i*.336,'gravityShot',1+i%2)
        if(phase<2)fire(start+.167,'foldDrive')
        for(let k=0,dt=[1.61,1.35,1.27,.87][phase];k*dt<5.98;k++){
           fire(start+k*dt+.261,'nightWindup',k%2?-1:1)
           fire(start+k*dt+.261+dt*.63,'nightBeat')
           if(k===1)fire(start+k*dt+.261+dt*.89,'riposte')
        }
        if(phase===1||phase===3){
           fire(start+.47,'tear');fire(start+2.21,'gravityNova');fire(start+5.16,'implode')
        }
      }
      events.sort((a,b)=>a[0]-b[0])
      for(let j=0;j<seconds*120;j++){
        now=j/120
        while(events.length && now>=events[0][0]){
          const [,name,n]=events.shift()
          sound.event(name,n)
        }
        if(j===17*120)sound.setMuted(true)
        if(j===18.5*120)sound.setMuted(false)
        const max=+(now>13&&now<14.25||now>123)
        const region=now>=116?15:now<.33?0:now<6.29?1:now<20.1?2:now<33.12?3:now<43?4:now<48.5?5:now<56?6:now<63?7:now<86.15?8:now<95.4?9:now<104.4?10:11
        sound.update(.79+.21*max,now<5||now>12?1:0,now<6||max&&region!==15?0:region===7?.5+.5*Math.cos(now*2.8):1,now/seconds,region,max,region===15?Math.min(3,Math.floor((now-116)/7)):0,region===15?10:0)
        if(timer&&now>=callbackAt){timer();callbackAt+=.062}
      }
      const output=await render.startRendering()
      const l=output.getChannelData(0),r=output.getChannelData(1)
      const data=new Float32Array(l.length*2)
      let peak=0,muted=0
      for(let i=0;i<l.length;i++){
        data[2*i]=l[i];data[2*i+1]=r[i]
        const a=Math.max(Math.abs(l[i]),Math.abs(r[i]))
        peak=Math.max(peak,a)
        if(i>17.33*rate&&i<18.45*rate)muted=Math.max(muted,a)
      }
      const db=v=>+(20*Math.log10(Math.max(1e-8,v))).toFixed(2)
      function rms(start,end){
        let sum=0
        for(let i=Math.round(2*rate*start);i<Math.round(2*rate*end);i++)sum+=data[i]**2
        return db(Math.sqrt(sum/(2*rate*(end-start))))
      }
      const stages=[[1,4],[7,8],[8.4,9.4],[10.21,10.25],[10.26,10.4],[13.15,13.3],
        [18.73,19.7],[21,25],[28.5,30.5],[34.5,36.5],[40,42],[43.79,48],[49.5,55.91],[56.2,62.34],[63.5,70.9],[71,74.8],[75,79.86],[80,85.99],[86.6,89.8],[92,94.2],[95.6,98.6],[101.1,103.3],[104.6,108.8],[110.1,112.3],[116.6,122.1],[123.5,129],[130.5,136],[137.5,143]]
      const bytes=new Uint8Array(data.buffer)
      const blocks=[]
      for(let i=0;i<bytes.length;i+=3*4096){
        blocks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+3*4096))))
      }
      return {bytes:blocks.join(''),peak:db(peak),muted:db(muted),rms:stages.map(a=>rms(...a)),clockCount}
    },{src,rate,seconds})
    const {bytes,...summary}=report
    assert.ok(summary.peak<-1,'Need 1 dB minimum sample headroom: '+summary.peak)
    assert.ok(summary.muted<-74,'Mute leaked')
    assert.ok(summary.rms[4]>summary.rms[3]+5,'Nova lacked a clear attack')
    assert.ok(summary.rms.slice(6).every(db=>db>-32),'No audio after unmuting or crossing a portal')
    const pcm=Buffer.from(bytes,'base64')
    fs.writeFileSync('qa/soundcheck.pcm',pcm)
    const command=process.env.FFMPEG||'ffmpeg'
    const run=(...args)=>spawnSync(command,['-hide_banner','-nostats','-f','f32le','-ar',String(rate),'-ac','2','-i','pipe:0',...args],{input:pcm,maxBuffer:4e6})
    if(listen){
      const cut=run('-ss',listen.split('=')[1],'-t','5','-ac','1','-ar','22050','-f','wav','pipe:1')
      if(cut.status)throw Error(cut.stderr.toString())
      cut.stdout.writeUInt32LE(cut.stdout.length-8,4)
      const i=cut.stdout.indexOf('data')+4
      cut.stdout.writeUInt32LE(cut.stdout.length-i-4,i)
      process.stdout.write(cut.stdout.toString('base64'))
      return
    }
    const mix=run('-af','ebur128=peak=true','-f','null','-')
    if(mix.error)console.log('FFmpeg unavailable, only checking sample peaks')
    else{
      assert.equal(mix.status,0)
      const report=mix.stderr.toString().split('Summary:').pop()
      console.log(report)
      assert.ok(Number(report.match(/Peak:\s+(-?[\d.]+)/)[1])<=-1,'True peak above -1 dBTP')
    }
    // Validate real AudioContext state transitions without playing audible audio.
    const result=await page.evaluate(async src=>{
      let ctx
      class Probe extends AudioContext{constructor(opts){super(opts);ctx=this}}
      const s=new Function('window',src)({AudioContext:Probe})
      s.setMuted(true);s.unlock();s.mode('play')
      const wait=ms=>new Promise(done=>setTimeout(done,ms))
      await wait(180)
      const initial=ctx.state
      s.mode('paused')
      await wait(90);const stopped=ctx.currentTime
      await wait(180)
      const paused=ctx.state,elapsed=ctx.currentTime-stopped
      s.unlock();s.mode('play');await wait(130)
      const resumed=ctx.state
      s.mode('paused');s.mode('menu');await wait(110)
      const menu=ctx.state
      await ctx.close()
      return {initial,paused,elapsed,resumed,menu}
    },src)
    assert.deepEqual(result,{initial:'running',paused:'suspended',elapsed:0,resumed:'running',menu:'running'})
    assert.deepEqual(errors,[])
    console.log(JSON.stringify({summary,result},null,2))
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
