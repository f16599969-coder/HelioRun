const assert=require('node:assert/strict')
;(async()=>{
 const {step,newRun,borders}=await import('../src/course.js')
 const {guidePoint,exitTime}=await import('../src/guardians.js')
 const {weaponsList}=await import('../src/weapons.js')
 const {stars}=await import('../src/merits.js')
 const summary=[]
 assert.ok(weaponsList.length===10)
 for(let ship=0;ship<weaponsList.length;ship++){
    const rows=[],r=newRun(false,9)
    r.ship=ship
    for(let w=9;w<=11;w++){
      const stages=new Set(),threats=new Set(),d=r.mini,events=[]
      const dt=1/120
      assert.equal(r.world,w)
      assert.equal(d.cap,r.core)
      assert.equal(d.t,0)
      let time=0,attacks=0,phase=-1,score=0
      const e=(type,v)=>{
        if(type==='warning')attacks++
        if(type==='merit'){assert.equal(v.world,w);score=v.bits}
        if(type==='sentinelDown'||type==='warp'||type==='done')events.push([type,v])
      }
      while(!r.done&&r.world===w&&time<(w===11?310:130)){
        const m=r.mini,a=m.attack,q=m.target
        const goal=guidePoint(r)
        const avoid=a&&w!==10&&a.age>.29
        const boost=!!m.chase||avoid&&a.age>a.span-.27
        const nova=r.charge===1&&!!q&&!m.grace&&!(w===11&&r.phase===1)
        const i={target:goal,fire:!(w===11&&r.phase===1),boost,nova:!!nova,max:boost}
        if(process.env.PIN&&q){i.pin=q.key;i.bullseye=true}
        if(a)threats.add(a.kind)
        stages.add(r.phase)
        if(phase!==r.phase){phase=r.phase;if(process.env.DEBUG)console.log(ship,w,time.toFixed(1),phase,r.x.toFixed(1),r.y.toFixed(1),r.core)}
        assert.ok([r.x,r.y,r.s,m.body.x,m.body.y,r.core,r.velocity].every(Number.isFinite))
        if(r.core&&m.target)assert.ok(m.target.hp>0&&m.target.hp<=m.target.cap)
        step(r,dt,i,e);time+=dt
      }
      assert.equal(r.done,false,'ship '+ship+' chapter '+w+' '+r.failed)
      assert.equal(r.world,w+1)
      assert.equal(r.s,borders[w+1])
      assert.equal(r.mission.miniWins,w-8)
      assert.deepEqual(events,[['sentinelDown',w],['warp',w+1]])
      assert.equal(r.mission.stars[w],score)
      assert.ok(d.complete&&d.dead>=exitTime(w))
      assert.ok(threats.size>0)
      assert.equal(stages.size,w===11?3:2)
      assert.equal(d.cap,[272,368,2240][w-9])
      assert.ok(time>=(w===11?72:13)&&time<(w===11?300:90),'check duration '+time)
      assert.ok(attacks>=2)
      if(!process.env.PIN)assert.equal(stars(score),3,ship+'-'+w)
      rows.push([time.toFixed(1)+'s',d.dodged+'/'+attacks,d.counters+'c',d.pearls+'o',d.feathers+'f',stars(score)+'*',r.shield+'hp'].join(' '))
    }
    assert.equal(r.phase,0)
    assert.equal(r.mini,null)
    assert.ok(r.relay&&r.relay.link===0&&r.relay.age===0)
    assert.equal(r.ship,ship)
    summary.push([ship,...rows])
 }
 console.table(summary)
 for(let w=9;w<=11;w++){
    const r=newRun(false,w)
    for(let k=0;k<6000&&!r.done;k++)step(r,1/60,{},()=>{})
    assert.equal(r.done,'lost');assert.ok(r.failed);assert.equal(r.core,r.mini.cap-35*r.mini.pearls)
 }
 const loop=newRun(true,8);loop.loop=true
 const list=new Set([8])
 for(let k=0;k<24000&&!loop.lap;k++){
    step(loop,1/60,{boost:true,max:true},()=>{})
    list.add(loop.world)
    assert.ok(!loop.mini&&!loop.dragon&&!loop.duel&&!loop.relay&&Number.isFinite(loop.x+loop.y))
 }
 assert.deepEqual(Array.from(list),[8,9,10,11,12,13,14,0])
 console.log('failure, loop and transitions passed')
})().catch(e=>{console.error(e);process.exitCode=1})
