const fs=require('node:fs'), esbuild=require('esbuild'),path=require('path')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const bin=f=>fs.readFileSync(f).toString('base64')
const js=esbuild.buildSync({entryPoints:['src/game.js'],bundle:true,format:'iife',target:'es2020',minify:true,write:false,legalComments:'inline',loader:{'.mp3':'dataurl','.bin':'base64','.jpg':'dataurl','.png':'dataurl','.woff2':'dataurl'}}).outputFiles[0].text
const html=read('src/index.html').replace('/*__STYLE__*/',()=>read('src/style.css')).replace('/*__GAME__*/',()=>js.replace(/<\/script/gi,'<\\/script')).replace('<!--CREDITS-->',()=>'<!--\n'+read(path.join(path.dirname(require.resolve('three')),'..','LICENSE'))+'\n-->')
fs.writeFileSync('逐日.html',html)
console.log('HELIO RUN   '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB')
