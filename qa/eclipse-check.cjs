// Static component checks. No game loop, input playback or navigation.
const assert=require('node:assert/strict')
const {abs,min,max,hypot,exp}=Math,clamp=(x,a,b)=>min(b,max(a,x))
async function check(){
  const {nightNames,makeCast,patterns,nightClear,nightExit}=await import('../src/night-attacks.js')
  const {nightSteer:K,nextPhrase,restTime}=await import('../src/night-rhythm.js')
  const {counterSpan,nightHP}=await import('../src/empress.js')
  assert.equal(new Set(nightNames.map(k=>makeCast({x:0,y:23},k,1).shape)).size,27)
  const rates=[],reference=[[8,25.694],[10,26.908],[11,28.065],[15,31.673],[18,31.296]]
  // Include the 120 Hz integration grid as well as the exact analytical
  // period. Each first step of a telegraph is already counted at onset.
  for(let tier=0;tier<5;tier++){
    const h=min(tier,3),rage=tier===4,deck=patterns[h]
    let casts=0,time=0,discrete=0,mn=Infinity
    for(let seed=1;seed<=64;seed++){
      const d={shuffle:seed*317,index:0},seen=new Set()
      let prior='',row=-1
      for(let n=0;n<3*deck.length;n++){
        const combo=nextPhrase(d,h,rage)
        assert.notEqual(d.lastPhrase,row)
        row=d.lastPhrase
        if(n%deck.length===0)seen.clear()
        assert.ok(!seen.has(row));seen.add(row)
        if(rage)assert.equal(combo.length,4)
        for(const [i,kind] of combo.entries()){
          assert.notEqual(kind,prior);prior=kind
          const a=makeCast({x:3,y:17},kind,i,null,rage),gap=restTime(h,i<combo.length-1,rage)
          const window=counterSpan({phase:h,ship:10,core:nightHP[3],mini:{attack:a}})
          assert(window>0&&window<a.span*.5)
          time+=a.span+gap;mn=min(mn,a.span);casts++
          discrete+=(Math.ceil(a.span*120)+Math.ceil(gap*120)-1)/120
        }
      }
    }
    const base=reference[tier][0]*60/reference[tier][1],rate=casts*60/time,tick=casts*60/discrete
    for(const n of [rate,tick])assert(Math.abs(n/base-2)<.055,'cadence '+tier+' '+n)
    rates.push([tier+1,base.toFixed(2),rate.toFixed(2),tick.toFixed(2),mn.toFixed(3)].join(' / '))
  }
  console.log('Band / prior per minute / current / 120 Hz / min warning\n'+rates.join('\n'))
  // Reaction margin with the slowest hull, no manual boost in stage I.
  // The pilot can enter the warning at full speed in either direction.
  // During the reaction interval assume no braking. Integrate subsequent
  // reversal analytically and exclude the entire outer feather region from
  // outbound travel. We only need a comfortably open *reachable* area.
  const delay=.18,frame=1/60
  function reach(x,dir,speed,rate,span,lo,hi,insetL,insetR){
    const v=dir*speed,x1=clamp(x+v*delay,lo,hi)
    const t=span-delay-frame,off=(1-exp(-t*rate))/rate
    const c=x1+v*off,w=speed*(t-off)
    const A=max(c-w,min(x1,lo+insetL)),B=min(c+w,max(x1,hi-insetR))
    return [clamp(A,lo,hi),clamp(B,lo,hi)]
  }
  let cases=0,redirect=0,minWarn=1,miss=[],low=40
  for(let tier=0;tier<5;tier++){
    const h=min(tier,3),rage=tier===4,ratio=.968*(h?1.69:1)
    const kinds=new Set(patterns[h].flat())
    for(const kind of kinds)for(const x of [-72,-67,-54,-33,0,24,49,64,72])
    for(const y of [.67,4,13,20.8,23.9,24,30,42,46.8,48])for(const sign of [-1,1])for(const lift of [-1,1]){
      const i=(sign===1?1:0)+(lift===1?2:0),r={x,y,vx:sign*K.x*ratio,vy:lift*K.y*ratio}
      const previous={x:x+sign*18+lift*4,y:y+lift*17}
      const a=makeCast(r,kind,i,previous,rage)
      const q=nightExit(a,r)
      assert(nightClear(a,x,y)<0&&nightClear(a,q.x,q.y)>.36&&nightClear(a,a.goal.x,a.goal.y)>0,kind)
      assert(abs(q.x)<=72&&q.y>=.67&&q.y<=48,kind)
      const [x0,x1]=reach(x,sign,K.x*ratio,K.onX,a.span,-72,72,12,12)
      const [y0,y1]=reach(y,lift,K.y*ratio,K.onY,a.span,.67,48,0,5)
      let room=nightClear(a,clamp(q.x,x0,x1),clamp(q.y,y0,y1))
      if(room<.81){
        redirect++
        for(let v=0;v<=14;v++)for(let u=0;u<=18;u++){
          room=max(room,nightClear(a,x0+(x1-x0)*u/18,y0+(y1-y0)*v/14))
        }
      }
      if(room<.81)miss.push([kind,x,y,sign,lift,+room.toFixed(3)])
      low=min(low,room);minWarn=min(minWarn,a.span);cases++
    }
  }
  console.log('Reachability',cases,'alternate openings',redirect,'failures',miss.length,'margin',low.toFixed(3),'after',delay,'s')
  assert.equal(miss.length,0,JSON.stringify(miss.slice(0,8)))
}
check().catch(err=>{console.error(err);process.exitCode=1})
