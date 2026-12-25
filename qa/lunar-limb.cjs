// Sample the steepest negative gradient around the exposed limb of the crescent.
const sharp=require('sharp')
async function limb(file,x,y,R){
 const {data,info:{width:W,height:H}}=await sharp(file).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true})
 const samples=[]
 for(let j=-68;j<=122;j++){
    const a=j*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    const sample=r=>{
       const i=x+r*c,h=y+r*s,v=i%1,u=h%1,k=(Math.floor(i)+W*Math.floor(h))*3
       const f=k=>.44*data[k]+.41*data[k+1]+.15*data[k+2]
       return (1-u)*((1-v)*f(k)+v*f(k+3))+u*((1-v)*f(k+W*3)+v*f(k+W*3+3))
    }
    let best=0,d=null
    for(let r=R*.79;r<=R*1.21;r+=.2){
       const score=(sample(r-1.42)-sample(r+1.42))*(.89+.11*Math.cos((r/R-1)*11))
       if(score>best){best=score;d=r}
    }
    if(best>10)samples.push({a:j,d:+d.toFixed(2),x:x+c*d,y:y+s*d,best:+best.toFixed(2)})
 }
 let p=x,q=y,r=R
 for(let iter=0;iter<16;iter++){
    let sum=0,n=0,gx=0,gy=0
    for(const o of samples){
       const d=Math.hypot(o.x-p,o.y-q),e=d-r
       const weight=Math.min(1,(iter>8?1.32:5.11)/Math.abs(e))
       sum+=e*weight;gx+=(o.x-p)/d*e*weight;gy+=(o.y-q)/d*e*weight;n+=weight
    }
    p+=1.78*gx/n;q+=1.78*gy/n;r+=sum/n
 }
 const err=samples.map(o=>Math.abs(Math.hypot(o.x-p,o.y-q)-r)).sort((a,b)=>a-b)
 console.log('fit',file,'n',err.length,...[p,q,r,err[err.length>>1],err[Math.floor(err.length*.9)]].map(n=>n?.toFixed(2)))
 if(process.env.LIMB)console.log(samples.filter(o=>!(o.a%10)).map(o=>[o.a,o.d,o.best]))
 return {p,q,r,err}
}
if(require.main===module){
 const [file='assets/sylvan.png',x=1083,y=149,R=123]=process.argv.slice(2)
 limb(file,+x,+y,+R)
}
module.exports=limb
