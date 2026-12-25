const sharp=require('sharp'),fs=require('node:fs')
;(async()=>{
 const {sculpture}=await import('../src/bestiary.js')
 const g=sculpture(fs.readFileSync('assets/firebird.bin').toString('base64'))
 if(process.env.POSE){
    const T=await import('three'),{bindRaptor,raptorRig}=await import('../src/phoenix-rig.js'),{phoenixPath}=await import('../src/phoenix-flight.js')
    bindRaptor(g,fs.readFileSync('assets/solar-wings.bin').toString('base64'))
    const t=+process.env.POSE,b=phoenixPath(t,0,0,10,0,0,0,0,null)
    const bones=raptorRig().set(b,t),{position,normal,load,hinge}=g.attributes
    const v=new T.Vector3(),p=new T.Vector3(),n=new T.Vector3()
    for(let i=0;i<position.count;i++){
       p.setScalar(0);n.setScalar(0)
       for(let k=0;k<4;k++){
          const weight=load.getComponent(i,k)
          if(!weight)continue
          const m=bones[hinge.getComponent(i,k)]
          p.addScaledVector(v.fromBufferAttribute(position,i).applyMatrix4(m),weight)
          n.addScaledVector(v.fromBufferAttribute(normal,i).transformDirection(m),weight)
       }
       n.normalize();position.setXYZ(i,p.x,p.y,p.z);normal.setXYZ(i,n.x,n.y,n.z)
    }
 }
 const {position:p,uv,normal:n}=g.attributes
 const {data,info}=await sharp('assets/firebird.jpg').raw().toBuffer({resolveWithObject:true})
 const N=p.count,K=g.index.array
 const grid=+process.env.STEP||.25,R=+process.env.UNIT||144
 const poses=process.env.POSES?JSON.parse(process.env.POSES):[[-2.75,2.75,-.25,5.25,0],[-2,2,-.25,5.25,1],[-2.75,2.75,-2,2,2]]
 let tint=null
 if(process.env.WEIGHTS)tint=fs.readFileSync(process.env.WEIGHTS)
 console.log('mesh',p.count,K.length/3)
 for(const [idx,[x1,x2,y1,y2,axis,cut=-9,turn=0]] of poses.entries()){
   const W=Math.round((x2-x1)*R),H=Math.round((y2-y1)*R)
   let buff=Buffer.alloc(W*H*3,19),depth=new Float32Array(W*H).fill(-1e7)
   const pts=Array.from({length:N},(_,i)=>{
     let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
     if(process.env.LOCAL){x+=.416;y-=2.45;z-=.91;[x,z]=[x*.958244+z*.28595,z*.958244-x*.28595]}
     ;[x,z]=[x*Math.cos(turn)-z*Math.sin(turn),z*Math.cos(turn)+x*Math.sin(turn)]
     const q=axis===1?[z,y,x]:axis===2?[x,z,y]:axis===3?[x,y,-z]:[x,y,z]
     const col=3*(Math.floor(uv.getX(i)*(info.width-1))+Math.floor(uv.getY(i)*(info.height-1))*info.width)
     const a=.63+.46*(Math.max(-.4,.88*n.getY(i)+.24*n.getX(i)+.55*n.getZ(i)))
     return [(q[0]-x1)*R,(y2-q[1])*R,q[2],...([0,1,2].map(k=>5+(tint?tint[i*3+k]:data[col+k])*a))]
   })
   for(let i=0;i<K.length;i+=3){
     const a=pts[K[i]],b=pts[K[i+1]],c=pts[K[i+2]]
     if(a[2]<cut||b[2]<cut||c[2]<cut)continue
     const ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],det=ax*by-ay*bx
     if(Math.abs(det)<.00001)continue
     const lo=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),hi=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0])))
     const low=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),high=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])))
     for(let y=low;y<=high;y++)for(let x=lo;x<=hi;x++){
       const u=((x-a[0])*by-(y-a[1])*bx)/det,v=((y-a[1])*ax-(x-a[0])*ay)/det,l=1-u-v
       if(Math.min(u,v,l)<-.00001)continue
       const z=l*a[2]+u*b[2]+v*c[2],j=y*W+x
       if(z<depth[j])continue
       depth[j]=z
       for(let k=0;k<3;k++)buff[3*j+k]=Math.min(255,Math.max(0,l*a[3+k]+u*b[3+k]+v*c[3+k]))
     }
   }
   let svg='<svg width="'+W+'" height="'+H+'" xmlns="http://www.w3.org/2000/svg">'
   for(let q=x1;q<=x2;q+=grid){
     const x=Math.round((q-x1)*R)
     svg+='<path stroke="#a6eeff" opacity="'+(Math.abs(q)<.00001?.8:.18)+'" d="M'+x+',0v'+H+'"/><text x="'+(x+1)+'" y="14" font-size="11" fill="#8fd9ff">'+Number(q.toFixed(2))+'</text>'
   }
   for(let q=y1;q<=y2;q+=grid){
     const y=Math.round((y2-q)*R)
     svg+='<path stroke="#a6eeff" opacity="'+(Math.abs(q)<.00001?.8:.18)+'" d="M0,'+y+'h'+W+'"/><text x="2" y="'+(y-2)+'" font-size="11" fill="#8fd9ff">'+Number(q.toFixed(2))+'</text>'
   }
   await sharp(buff,{raw:{width:W,height:H,channels:3}}).composite(process.env.BARE?[]:[{input:Buffer.from(svg+'</svg>')}]).jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile('qa/'+(process.env.PREFIX||'pho-chart')+'-'+idx+'.jpg')
 }
})().catch(e=>{console.error(e);process.exitCode=1})
