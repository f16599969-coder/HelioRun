const fs=require('node:fs'), path=require('node:path')
process.chdir(path.join(__dirname,'..'))
const hosted=process.argv.includes('--shared')
const sharp=require('sharp')
const {createHash}=require('node:crypto')
const release=require('../package.json').version.split('.').slice(0,2).join('.')
const stamps={},reserve={}
function stamp(name,buf){
 stamps[name]=[createHash('sha256').update(buf).digest('hex').slice(0,20),Buffer.byteLength(buf)]
}
// The first six maps share one external art origin. Supply a playable
// emergency copy for slow connections. Keep the original downloads intact.
const widths={pearl:1152,prism:544,storm:850,caldera:850,titan:850,reactor:448,zenith:850}
function withReserve(page,firstOnly=false){
 const data=firstOnly?{'pearl.png':reserve['pearl.png'],'prism.png':reserve['prism.png']}:reserve
 return page.replace('</aside>',()=>'</aside><script>window.__flightReserve='+JSON.stringify(data)+'</script>')
}
const {syzygy,syzygyHost,lastHost,launch,firstPaint,metals,standby,art,creatures,scenery,distribution,mapHost,afterglow,skyHost}=require('./sources.cjs')
const {folder:out,terrain,pages,prefix,endgame,zenith,sourceDir}=distribution(hosted)
fs.mkdirSync(out,{recursive:true})
if(hosted)for(const dir of [terrain,endgame,zenith])fs.mkdirSync(dir,{recursive:true})
let s=fs.readFileSync('逐日.html','utf8')
s=s.replace('</style>',fs.readFileSync('src/online.css','utf8')+'</style>')
// Preserve every texel sampled by the game. Ridges, islands and asteroids all
// read the green channel of the same height field. Keep the original PNGs in
// the offline edition and as failover on the main site.
async function lossless(name,buf){
 const field=name==='cliffs.png',img=sharp(buf)
 const input=await img.clone().raw().toBuffer()
 if(field)img.extractChannel(1)
 const out=await img.webp({lossless:true,effort:6}).toBuffer()
 const raw=await sharp(out).raw().toBuffer()
 if(input.length!==raw.length)throw Error('Changed dimensions '+name)
 for(let i=field?1:0;i<input.length;i+=field?3:1)if(input[i]!==raw[i])throw Error('Unmatched texel '+name+' '+i)
 console.log('Lossless',name,field?'height samples':'all channels',buf.length,out.length)
 return out
}
;(async()=>{
let bytes=0,preload='',firstBytes=0
for (const file of art){
 const buf=fs.readFileSync('assets/'+file)
 const src='data:image/'+(file.endsWith('.jpg')?'jpeg':'png')+';base64,'+buf.toString('base64')
 if(!s.includes(src))throw Error(file)
 const dest=firstPaint[file]||file, address=prefix(dest)
 const served=dest===file?buf:await lossless(file,buf)
 stamp(dest,served)
 const width=widths[path.parse(file).name]
 if(width){
   const webp=await sharp(buf).resize(width).webp({quality:83,effort:5}).toBuffer()
   reserve[file]='data:image/webp;base64,'+webp.toString('base64')
 }
 s=s.replaceAll(src,address+dest)
 if(address!==skyHost)fs.writeFileSync(sourceDir(dest)+'/'+dest,served)
 if(hosted&&firstPaint[file])fs.writeFileSync(out+'/'+file,buf)
 if(hosted&&metals.includes(file))fs.writeFileSync(terrain+'/'+file,buf)
 bytes+=served.length
 if(launch.includes(dest)){
    firstBytes+=served.length
    // Preconnect in the HTML head. Avoid preloading these same URLs a
    // second time when a browser cannot reuse preload responses for XHR.
 }
}
{
 const file='fieldwork.mp3',buf=fs.readFileSync('assets/'+file)
 const src='data:audio/mpeg;base64,'+buf.toString('base64')
 if(!s.includes(src))throw Error('Missing sound atlas')
 const address=prefix(file)
 s=s.replaceAll(src,address+file)
 fs.writeFileSync((address===mapHost?terrain:out)+'/'+file,buf)
 bytes+=buf.length
}
for(const [name,rig,world] of creatures){
 const [geometry,binding]=[name,rig].map(file=>file&&fs.readFileSync('assets/'+file+'.bin').toString('base64'))
 if(!s.includes(geometry)||(binding&&!s.includes(binding)))throw Error('Missing rig '+name)
 const file=name+'.json'
 s=s.replaceAll(geometry,prefix(file)+file)
 if(binding)s=s.replaceAll(binding,'data')
 const data=JSON.stringify({world,version:1,geometry,binding})
 stamp(file,data)
 fs.writeFileSync(sourceDir(file)+'/'+file,data)
 bytes+=Buffer.byteLength(data)
}
if(hosted){
 for(const host of [lastHost,'https://helio-run-nine.deed.page/',skyHost])
   preload+='<link rel="preconnect" crossorigin="anonymous" href="'+host+'">'
 preload+='<script>window.__flightMirrors='+JSON.stringify(standby)+'</script>'
}
preload+='<script>window.__flightAssets='+JSON.stringify(stamps)+'</script>'
const urls=launch.map(file=>prefix(file)+file)
const bootstrap=require('esbuild').buildSync({stdin:{contents:"import {preflight} from './src/flight-cache.js';preflight("+JSON.stringify(urls)+")",resolveDir:process.cwd()},
    target:'es2020',bundle:true,minify:true,write:false,format:'iife'}).outputFiles[0].text
preload+='<script>'+bootstrap+'</script>'
s=s.replaceAll('location.hash==="#qa"','false').replace('<title>',preload+'<meta name="helio-release" content="'+release+'">'+'<meta name="robots" content="noindex,nofollow"><link rel="icon" href="data:,"><title>')
s=s.replace('<meta name="robots"', '<meta name="robots"').replace('<div id="boot">','<div id="boot"><button hidden id="reloadGame" style="position:fixed;bottom:18%;padding:14px 28px;border:1px solid #ffc675;pointer-events:auto" onclick="location.reload()">重新加载</button>')
s=s.replace('</body>', '<script>setTimeout(function(){if(document.body.dataset.mode==="boot")document.getElementById("reloadGame").hidden=false},12500)</script></body>')
fs.writeFileSync(out+'/pc.html',withReserve(s,hosted))
if(s.includes('#qa')||s.match(/data:image\/(?:png|jpg|jpeg);base64,/))throw Error('Unexpected embedded resource')
const phone=s.replace('<title>逐日 · 天外','<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><title>逐日 · 天外 · 手机版')
.replaceAll('(pointer:coarse)','(any-pointer:coarse)')
fs.writeFileSync(out+'/index.html',withReserve(phone,hosted))
const total=pages.reduce((n,f)=>n+fs.statSync(path.join(out,f)).size,0)
if(hosted){
 const notice='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>逐日 · 天外</title><a href="https://helio-run-nine.deed.page/">进入逐日 · 天外</a></html>'
 fs.writeFileSync(terrain+'/index.html',notice)
 fs.writeFileSync(endgame+'/index.html',notice)
 fs.writeFileSync(zenith+'/index.html',notice)
 const outer=['index.html',...syzygy]
 // A review build on the existing scene host keeps the live front doors
 // unchanged. Share only byte-identical public assets with the stable game.
 if(process.argv.includes('--preview')){
   let preview=s
   for(const f of pages.filter(f=>!f.endsWith('.html'))){
      preview=preview.replaceAll('./'+f,'https://helio-run-nine.deed.page/'+f)
   }
   if(preview.match(/["']\.\/[\w-]+\.(png|json|jpg|webp|mp3)/))throw Error('Unexpected relative asset in preview')
   fs.writeFileSync(zenith+'/taiyi.html',withReserve(preview))
   outer.push('taiyi.html')
 }
 const outerBytes=outer.reduce((s,name)=>s+fs.statSync(zenith+'/'+name).size,0)
 if(outerBytes>26214400)throw Error('Oversized outer site')
 console.log('Outer',outerBytes,'files',outer.length)
 const media=['index.html',...scenery,...metals],extra=['index.html',...afterglow]
 const extraBytes=extra.reduce((s,name)=>s+fs.statSync(endgame+'/'+name).size,0)
 console.log('Guardians',extraBytes,'files',extra.length)
 if(extraBytes>26214400)throw Error('Oversized guardian site')
 fs.writeFileSync('qa/public-files.json',JSON.stringify({pages,media,extra,outer}))
 const mediaBytes=media.reduce((s,name)=>s+fs.statSync(terrain+'/'+name).size,0)
 console.log('Textures',mediaBytes,'Site',total,'pages',pages.length)
 if(mediaBytes>26214400)throw Error('Oversized texture site')
}
if(hosted&&total>26214400)throw Error('Oversized public build')
console.log('Site bytes',total)
const pageBytes=fs.statSync(out+'/index.html').size
console.log('Game assets',bytes,'Total per player',bytes+pageBytes,'Initial',firstBytes+pageBytes)
})().catch(e=>{console.error(e);process.exitCode=1})
