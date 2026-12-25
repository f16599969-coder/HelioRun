// Clear the chapter to bank the two optional objectives. Each one can be
// earned on a separate flight. Only a single flight counts for the high score.
export const merits=[
  [['穿过 14 环',r=>r.total>=14],['跃浪 2 次',r=>r.mission.jumps>=2]],
  [['收集 72 枚',r=>r.pearls>=72],['点亮 4 盏花灯',r=>r.mission.blossoms>=4]],
  [['救援 5 架',r=>r.saved>=5],['接管 3 趟列车',r=>r.mission.rail>=3]],
  [['击碎 12 块熔岩',r=>r.rocks>=12],['穿越 4 个冷却口',r=>r.mission.cool>=4]],
  [['反射 1 次激光',r=>r.mission.reflects>=1],['全程无伤',r=>!r.mission.damage[4]]],
  [['成功规避 6 次',r=>r.duel?.dodged>=6],['反击 2 次',r=>r.duel?.ripostes>=2]],
  [['救出全部 5 头',r=>r.mission.cut===5],['乘鲸浪 2 次',r=>r.mission.surges>=2]],
  [['借风 6 次',r=>r.mission.draft>=6],['50 秒内冲线',r=>r.chapterTime<=50]],
  [['反弹 2 颗暗星',r=>r.mission.returned>=2],['夺取 2 枚日核',r=>r.dragon?.suns>=2]],
  [['冲刺反击 2 次',r=>r.mini?.counters>=2],['成功规避 3 次',r=>r.mini?.dodged>=3]],
  [['反射 3 次潮汐',r=>r.mini?.pearls>=3],['全程无伤',r=>!r.mission.damage[10]]],
  [['截获 2 枚凰羽',r=>r.mini?.feathers>=2],['成功规避 3 次',r=>r.mini?.dodged>=3]],
  [['共鸣达到 70%',r=>r.relay?.link>=70],['完成 4 次合鸣',r=>r.relay?.beats>=4]],
  [['击落 12 架猎隼',r=>r.relay?.down>=12],['躲过全部电弧',r=>r.relay?.avoided>=5]],
  [['夺取 3 枚金印',r=>r.mini?.solved>=3],['冲刺反击 6 次',r=>r.mini?.counters>=6]]
]
export const stars=n=>(n&1)+((n>>1)&1)+((n>>2)&1)
export const countStars=results=>results.reduce((sum,n)=>sum+stars(n),0)
export const badges=n=>'★'.repeat(stars(n))+'☆'.repeat(3-stars(n))
export const goals=(w,bits)=>['过关',...merits[w].map(s=>s[0])].map((v,i)=>((bits>>i)&1?'★ ':'☆ ')+v).join('　')
export function progress(r){
 return merits[r.world].reduce((bits,entry,j)=>bits|(entry[1](r)?2<<j:0),0)
}
export function grant(r,event){
 if(r.free||r.mission.stars[r.world])return
 const bits=1|progress(r)
 r.mission.stars[r.world]=bits
 const bonus=stars(bits)===3?1750:stars(bits)===2?500:0
 r.points+=bonus
 event('merit',{world:r.world,bits,bonus})
}
