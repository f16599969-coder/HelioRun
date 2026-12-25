// Browser-free, same course logic and animation equations as the game bundle.
const project=['src/course','src/drive','src/rahu','src/mudra','src/weapons','src/duel','src/dragon','src/guardians','qa/ascend-pilot']
const lib=require('esbuild').buildSync({stdin:{contents:project.map(p=>"export * from './"+p+".js'").join('\n'),resolveDir:process.cwd()},platform:'node',format:'cjs',bundle:true,write:false})
new Function('module','exports',lib.outputFiles[0].text)(module,exports)
