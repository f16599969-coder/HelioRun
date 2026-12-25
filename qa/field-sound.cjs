const fs=require('node:fs')
const bank=require('esbuild').buildSync({stdin:{contents:`export {fieldwork} from './src/fieldwork.js';export {default as gravityAtlas} from './assets/singularity.mp3'`,resolveDir:process.cwd()},loader:{'.mp3':'dataurl'},bundle:true,globalName:'recordings',format:'iife',write:false}).outputFiles[0].text
module.exports=fs.readFileSync('src/sound.js','utf8').replace('export function createSound','function createSound')+'\n'+bank+';return createSound({...recordings.fieldwork,gravityAtlas:recordings.gravityAtlas})'
