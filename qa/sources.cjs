const skyHost='https://helio-run-frostbow.deed.page/'
const mapHost='https://helio-run-scenery.deed.page/'
const syzygyHost='https://helio-run-syzygy.deed.page/'
const zenithArt=['sylvan.png','meridian.png','umbra.png','moss.jpg','moss-normal.jpg','starlace.jpg','veilfield.jpg']
const syzygy=[...zenithArt,'long.json','fluke.json','firn.jpg']
const lastHost='https://helio-run-afterglow.deed.page/'
const shared=["storm.png","pearl.png","caldera.png","zenith.png","titan.png","reactor.png","prism.png"]
const epilogueArt=[
  'vesper.png','pelagos.png','empyrean.png',
  'luna.jpg','luna-normal.jpg','luna-rough.jpg','reef.jpg','reef-normal.jpg','reef-rough.jpg','ivory.jpg','ivory-rough.jpg',
  ...['sting','medusa','firebird'].flatMap(n=>['.jpg','-relief.jpg','-orm.jpg'].map(e=>n+e))
]
const scenery=['meteor.jpg','fracture.jpg','sandstone.jpg','sand.jpg','fieldwork.mp3',"fluke.jpg","fluke-orm.jpg","fluke-relief.jpg","erg.png","erg-normal.png","erg-rough.png","long.jpg","long-orm.jpg","long-relief.jpg"]
const art=["eclipse.png","cliffs.png","alloy.jpg","patina.jpg","pearl.png","titan.png","zenith.png","storm.png","caldera.png","reactor.png","prism.png","borealis.png","mirage.png","singularity.png","sand.jpg","firn.jpg","meteor.jpg","fracture.jpg","sandstone.jpg","nacre.jpg","brush.jpg","scuff.jpg","fluke.jpg","fluke-orm.jpg","fluke-relief.jpg","erg.png","erg-normal.png","erg-rough.png","long.jpg","long-orm.jpg","long-relief.jpg",...epilogueArt,...zenithArt]
const creatures=[['fluke','fluke-ao',6],['long','long-flex',8],['sting',null,9],['medusa',null,10],['firebird',null,11],['solar-wings',null,11]]
const objects=creatures.map(([name])=>name+'.json')
const firstPaint={'eclipse.png':'eclipse.webp','cliffs.png':'cliffs.webp'}
const metals=['alloy.jpg','patina.jpg','nacre.jpg','brush.jpg','scuff.jpg']
const launch=[...Object.values(firstPaint),...metals]
const afterglow=[...epilogueArt,...objects.slice(2),...Object.values(firstPaint)]
const standby=Object.fromEntries([...Object.entries(firstPaint).map(([orig,lite])=>[lastHost+lite,'./'+orig]),...metals.map(file=>['./'+file,mapHost+file])])
function distribution(hosted){
  const folder=hosted?'双端发布':'双端网页'
  const terrain='场景资源发布',endgame='日庭资源发布',zenith='天门资源发布'
  const prefix=file=>!hosted?'./':syzygy.includes(file)?syzygyHost:shared.includes(file)?skyHost:scenery.includes(file)?mapHost:afterglow.includes(file)?lastHost:'./'
  const hosts=hosted?[skyHost,mapHost,lastHost,syzygyHost]:[]
  const sourceDir=file=>prefix(file)===syzygyHost?zenith:prefix(file)===lastHost?endgame:prefix(file)===mapHost?terrain:prefix(file)===skyHost?'assets':folder
  const all=['index.html','pc.html',...art.map(f=>firstPaint[f]||f),...objects,'fieldwork.mp3']
  const pages=all.filter(f=>prefix(f)==='./')
  if(hosted)pages.push(...Object.keys(firstPaint))
  return {hosted,folder,terrain,endgame,zenith,all,pages,hosts,prefix,sourceDir}
}
module.exports={syzygy,syzygyHost,firstPaint,metals,standby,launch,afterglow,lastHost,skyHost,mapHost,shared,scenery,art,creatures,objects,distribution}
