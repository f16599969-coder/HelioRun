const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const base='qa/drake-snapshot/',test='qa/drake-tuned.html'
if(!fs.existsSync(base))fs.mkdirSync(base)
for(let f of fs.readdirSync('src')){
   if(!/\.(js|css|html)$/.test(f))continue
   if(!fs.existsSync(base+f))fs.copyFileSync('src/'+f,base+f)
}
const read=f=>fs.readFileSync(base+f,'utf8')
const custom=['dragon.js','dragon-ui.js','long.js','vertebra.js','wyrm.js','corona.js','dragon-flight.js','dragon-articulation.js','dragon-spine.js','sight.js']
;(async()=>{
const js=(await esbuild.build({entryPoints:['src/game.js'],bundle:true,format:'iife',target:'es2020',minify:true,write:false,legalComments:'inline',loader:{'.mp3':'dataurl','.bin':'base64','.jpg':'dataurl','.png':'dataurl','.woff2':'dataurl'},plugins:[{name:'isolate',setup(build){
 build.onLoad({filter:/[\\/]src[\\/].*\.js$/},args=>{
  const f=path.basename(args.path)
  if(fs.existsSync(base+f)&&!custom.includes(f))return {contents:read(f)}
 })
}}]})).outputFiles[0].text
const html=read('index.html').replace('/*__STYLE__*/',()=>read('style.css')).replace('/*__GAME__*/',()=>js.replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync(test,html)
console.log('drake',html.length)
})()
