const prefix=process.env.LABEL||'cloud'
const programs={
  13:[[64800,0,8],[65410,-4,21],[66245,-11,8,1],[67235,4,12],[68125,14,30],[68495,-33,12]],
  14:[[68701,0,8],[69221,0,14],[69850,2,24],[71421,4,18,1],[72180,-14,7],[73238,11,26]],
  15:[[73921,0,8]]
}
for(const key of (process.env.ZONE||'13,14').split(',')){
 let i=0
 for(const data of programs[key]){
    await page.evaluate(([s,x,y,p])=>{qa.show(s,x,y,p||0,0,0,false,p||0);qa.place({velocity:p?155:54});if(s===68701)qa.sim(130)},data)
    await shot(prefix+key+'-'+i++)
 }
}
console.log('textures',await ev(()=>qa.canvas))