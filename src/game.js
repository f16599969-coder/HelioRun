import {hasRift,riftWindow,riftTime,riftCooldown,resetRift} from './rift.js'
import {stars,countStars,badges,goals,progress} from './merits.js'
import {chapters,guidance,counter} from './missions.js'
import {gunsight} from './sight.js'
import {weaponsList} from './weapons.js'
import {fleet} from './fleet.js'
import {topSpeed,voltage} from './drive.js'
import {relayGuide,moonray} from './relay.js'
import {bossInfo,guardianGuide} from './guardians.js'
import {dragonHP,dragonStages} from './dragon.js'
import {dragonGuide} from './dragon-ui.js'
import {titanHP,stages} from './duel.js'
import {instruction} from './duel-ui.js'
import {hangar} from './hangar.js'
import * as T from 'three'
import {createView} from './view.js'
import {clamp,mix,smooth} from './noise.js'
import {track} from './structures.js'
import {createSound} from './sound.js'
import gravityAtlas from '../assets/singularity.mp3'
import {fieldwork} from './fieldwork.js'
import {strike} from './storm.js'
import {relief} from './relief.js'
import {effects} from './effects.js'
import {wellLift,wellBank} from './wuji.js'
import {makeSpray} from './spray.js'
import {realms} from './realms.js'
import {targets} from './targets.js'
import {rescues,rescueAt,finish,step,gates,names,newRun,realm,borders,novaTime,skims,areaAt,lockOn,bossStart,bossEnd,bossHP,jewels,corePos,nextDoor} from './course.js'
import {stageAssets,prepare,primeMaterials,available} from './material-bank.js'
import {routeStream} from './streaming.js'
const $=id=>document.getElementById(id), ui=document.body.dataset
function set(id,value){if($(id).textContent!==String(value))$(id).textContent=value}
const pad=(n,len=2)=>String(Math.floor(n)).padStart(len,'0')
const clock=s=>pad(s/60)+':'+pad(s%60)+'.'+Math.floor(s*10)%10
const storagePrefix=location.hash==='#qa'?'helio-qa-':'helio-vista-'
function readKey(k){try{return localStorage.getItem(storagePrefix+k)}catch{}}
function save(k,v){try{localStorage.setItem(storagePrefix+k,v)}catch{}}
const audio=createSound({...fieldwork,gravityAtlas}),sight=gunsight()
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')
let pinned=null,quickPin=null
const keys=new Set(),input={x:0,y:0,boost:false,target:null}
let r=newRun(),mode='boot',beforePause='play',timer=0,t=0,muted=readKey('muted')==='yes',best=+readKey('best15')||0
let outro=0,skylands,objects,spray,fireButton=null,checkpoint=null,maxMode=true,tourWorld=0
let selectedChallenge=false
const medals=chapters.map((c,i)=>(Number(readKey('medal_'+i))||0)&7)
const realmCards=Array.from(document.querySelectorAll('[data-realm]'))
for(const c of realmCards)c.dataset.caption=c.querySelector('small').textContent
let trimId=0
// The menu has its own pointer capture. Dragging the aircraft never starts
// a flight or takes ownership of the flight stick.
let orbitDrag=null,orbitSpeed=.343
const deck=$('menu')
deck.addEventListener('pointerdown',e=>{
 if(mode!=='menu'||e.button!==0||orbitDrag||e.target.closest('button,select,label,.hero,footer,a'))return
 deck.setPointerCapture(e.pointerId)
 deck.classList.add('held')
 orbitDrag={id:e.pointerId,x:e.clientX,t:e.timeStamp,velocity:0}
 orbitSpeed=0
})
deck.addEventListener('pointermove',e=>{
 const p=orbitDrag
 if(!p||p.id!==e.pointerId||mode!=='menu')return
 const angle=(e.clientX-p.x)*2*Math.PI/Math.min(931,innerWidth*1.17)
 displayAngle+=angle
 const dt=Math.max(.008,(e.timeStamp-p.t)*.001)
 p.velocity=mix(p.velocity,clamp(angle/dt,-3.15,3.15),.54)
 p.x=e.clientX;p.t=e.timeStamp
})
function finishOrbit(e){
 if(e&&orbitDrag?.id!==e.pointerId)return
 orbitSpeed=e&&e.type==='pointerup'&&e.timeStamp-orbitDrag.t<104?orbitDrag.velocity:0
 deck.classList.remove('held')
 orbitDrag=null
}
for(const k of ['pointerup','pointercancel','lostpointercapture'])deck.addEventListener(k,finishOrbit)

let pendingShot=false,novaTap=false,riftTap=false,boostTap=false,drag=null,button=null,guideUntil=0,last=0,fx,view,world,preview=0
const touch=matchMedia('(pointer:coarse)').matches
const test=location.hash==='#qa'
const picked=Number.parseInt(readKey('ship'),10)
// Preview links do not overwrite the pilot's saved selection.
const previewHull=Number(new URLSearchParams(location.search).get('ship'))-1
let ship=fleet[previewHull]?previewHull:fleet[picked]?picked:2
const models=Array.from(document.querySelectorAll('#fleet [data-ship]'))
function selectShip(value,sound=true){
 if(sound){audio.unlock();audio.event('ui');save('ship',value)}
 ship=value;ui.ship=String(value)
 r.ship=ship
 const loadout=weaponsList[ship]
 set('weaponKey',loadout.primary);set('novaKey',loadout.nova)
 $('nova').setAttribute('aria-label',loadout.nova);$('nova').title=loadout.nova+' (Q)'
 set('arsenal',loadout.primary+'　/　'+loadout.nova)
 for(const el of models)el.setAttribute('aria-pressed',String(Number(el.dataset.ship)===ship))
 const sig=fleet[value],deck=$('fleetReadout')
 deck.style.setProperty('--trim',getComputedStyle(models[value]).getPropertyValue('--accent'))
 deck.querySelector('b').textContent=models[value].querySelector('small').textContent
 deck.querySelector('span').textContent=['速射','贯穿','重炮','剑阵','闪击','齐射','极速 756 km/h','双目标追踪','低耗推进','极速增伤 24%','E 奇点囚笼'][value]
 deck.querySelector('em').textContent=loadout.primary+'　/　'+loadout.nova
 document.querySelector('.bayHead .edition').textContent=sig.label
 document.querySelector('.bayHead h2').textContent=sig.title
 view?.craft.select(ship)
}
for(const el of models)el.onclick=()=>selectShip(+el.dataset.ship)
$('swapBay').onclick=()=>selectShip((ship+1)%fleet.length)
selectShip(ship,false)
const qualityLabels={uhd:'4K',qhd:'2K',hd:'HD',auto:'自动'}
const storedPreset=readKey('quality')
let preset=Object.hasOwn(qualityLabels,storedPreset)?storedPreset:(touch?'auto':'uhd')
function reflectPreset(){
 $('quality').value=preset;set('resName',qualityLabels[preset])
}
reflectPreset()
$('quality').onchange=()=>{
 preset=$('quality').value;save('quality',preset);reflectPreset()
 quality=1;slow=0;view?.size(quality,preset);repaint=true;$('quality').blur()
}
function sound(){
 audio.setMuted(muted)
 $('audio').querySelector('use').setAttribute('href',muted?'#sound-off':'#sound-on')
 $('audio').setAttribute('aria-label',muted?'打开声音':'静音')
}
sound()
function clear(){
 keys.clear();input.trim=0;pinned=quickPin=null;drag=null;pendingShot=riftTap=novaTap=boostTap=false;button=fireButton=null;$('fire').classList.remove('active');input.target=null
 $('pad').firstElementChild.style.transform='';$('thruster').classList.remove('active')
}
function switchMode(m){
 if(orbitDrag)finishOrbit()
 r.ship=ship;mode=ui.mode=m;ui.free=r.free?'yes':'no';$('count').textContent=''
 ui.special=r.world===15?'yes':'no'
 $('nightCredits').hidden=r.world!==15||!['tour','win','lost'].includes(m)
 if(m!=='play')ui.hidden='no'
 if(m!=='play'&&m!=='countdown'){clear();$('feedback').className='';set('feedback','')}
 if(m!=='countdown'&&m!=='outro')audio.mode(m==='guide'||m==='tour'||m==='hangar'?'menu':m)
 $('flightHelp').style.display='none'
 $('c').style.cursor=m==='play'?'crosshair':'default'
 if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()
}
const inspect=hangar(()=>r,()=>{
 audio.unlock();r=newRun(true);switchMode('hangar');$('c').style.cursor='grab'
},()=>home(),v=>audio.event(v==='max'&&ship===10?'foldDrive':v))
function home(){
 r=newRun();checkpoint=null;objects.reset()
 $('record').hidden=!best;set('best',pad(best,6))
 switchMode('menu')
}
let priorWorld=0,instar=0,nightRetries=0
const nightText=[
 '飞到青色一侧，最后一拍轻点 Shift 反击。',
 '自动进入极速。依次击碎两侧翼瞳，趁破绽追击。',
 '追踪金冠真身。精准反击可以驱散两道幻影。',
 '连闪两次或反击一次破幕。残血时提防四连击。'
]
const instars=Array.from(document.querySelectorAll('[data-instar]'))
function nightCard(n=instar){
 instar=n;r.phase=n
 instars.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))
 set('nightAdvice',nightText[n].replace('Shift',touch?'反击键':'Shift'))
 const kit=weaponsList[ship]
 set('nightHull',models[ship].querySelector('span').textContent+'　·　'+fleet[ship].label.split('　')[0])
 set('nightPower',ship===10?'Q 无界星陨　／　E 奇点囚笼 · 5.2 s':kit.primary+'　／　Q '+kit.nova)
 const hi=Number(readKey('night_best'))||0
 set('nightMarks',badges(+readKey('night_medal')||0)+'　通关 · 反击 12 次 · 全程无伤'+(hi?'　／　'+pad(hi,6):''))
}
function turnVessel(step){
 if(mode!=='tour'||tourWorld!==15)return
 selectShip((ship+step+fleet.length)%fleet.length)
 nightCard()
}
$('prevHull').onclick=()=>turnVessel(-1)
$('nextHull').onclick=()=>turnVessel(1)
for(const [i,b] of instars.entries())b.onclick=()=>{audio.event('ui');nightCard(i)}
function specialChart(){
 audio.unlock();audio.event('ui')
 chart(true,15)
}
$('special').onclick=$('nightMode').onclick=specialChart
function nightReport(m){
 const d=r.mini,win=m==='win',n=win?r.nightMedal:0,full=win&&n===7
 if(win){
    save('night_medal',n|(+readKey('night_medal')||0))
    save('night_best',Math.max(r.points,+readKey('night_best')||0))
 }
 panel(m,win?'蝶渊破晓':'星幕未破','SP 01   /   '+(win?'ECLIPSE CLEARED':'ETERNAL NIGHT'),
    win?'蚀星蝶皇已击破　·　'+clock(d.t-d.dead)+(nightRetries?'　·　阶段重试 '+nightRetries+' 次':''):r.failed,
    win?'再战蝶皇':'本阶段重试','返回特殊关')
 $('honors').hidden=false
 set('honors',win?badges(n)+'　'+(full?'无伤制霸':n&4?'无伤通关':n&2?'反击大师':'蝶渊通关'):'形态 '+(r.phase+1)+' / 4　　剩余生命 '+r.core+' / '+d.cap)
 document.querySelector('.stats').hidden=false
 const rows=['形态','规避','反击','连闪','爆发','用时']
 document.querySelectorAll('.stats>div').forEach((e,i)=>e.firstChild.textContent=rows[i])
 set('rank',!win?'—':full?'S+':n&4?'S':n&2?'A':'B');set('finalPoints',pad(r.points,6))
 set('passed',win?'4/4':r.phase+'/4');set('precise',d.dodged);set('chain',d.counters)
 set('rescued',d.perfect);set('broken',r.novaCount);set('seconds',clock(d.t-d.dead))
}
function tour(id=0){
 if(id!==15)priorWorld=id
 if(tourWorld===15&&id!==15){$('missionMode').setAttribute('aria-pressed',String(selectedChallenge));set('launchText',selectedChallenge?'从本关挑战':'起飞')}
 tourWorld=id
 r=newRun(true,id);r.ship=ship
 r.s=borders[id]+[215,23,500,486,260,426,366,747,516,422,461,476,450,400,346,450][id]
 if(mode!=='tour')switchMode('tour')
 ui.special=id===15?'yes':'no'
 $('nightCredits').hidden=$('nightBrief').hidden=id!==15
 $('nightMode').setAttribute('aria-pressed',String(id===15))
 if(id===15){
    set('missionMode','选关挑战')
    set('launchText','挑战蝶皇')
    nightCard(0)
    return
 }
 for(const [i,btn] of realmCards.entries()){
    btn.classList.toggle('active',i===id)
    btn.querySelector('small').textContent=selectedChallenge?badges(medals[i]):btn.dataset.caption
    btn.classList.toggle('rated',selectedChallenge)
    btn.setAttribute('aria-label',names[i]+(selectedChallenge?'　已得 '+stars(medals[i])+' 星':''))
 }
 $('goals').hidden=!selectedChallenge
 set('goals',goals(id,medals[id]))
 set('missionMode','选关挑战'+(selectedChallenge?'　'+countStars(medals)+'/45':''))
 set('tipline',selectedChallenge?chapters[id].mission:maxMode?ship===10?'无极引力推进，极速 806 km/h':ship===9?'太一极限推进，极速 785 km/h':ship===6?'金乌超进化推进，极速 756 km/h':'持续加速进入 MAX，极速 558 km/h':'无限推进能量，保留常规加速')
}
function pace(max){
 maxMode=max
 $('maximum').classList.toggle('active',max)
 $('standard').classList.toggle('active',!max)
 tour(tourWorld)
}
for(const btn of document.querySelectorAll('[data-realm]'))btn.onclick=()=>{audio.event('ui');tour(Number(btn.dataset.realm))}
$('back').onclick=home
function chart(battle,id=tourWorld===15?priorWorld:tourWorld){
 selectedChallenge=battle
 $('pace').hidden=battle
 $('cruiseMode').setAttribute('aria-pressed',String(!battle))
 $('missionMode').setAttribute('aria-pressed',String(battle&&id!==15))
 set('launchText',battle?'从本关挑战':'起飞')
 tour(id)
}
$('cruiseMode').onclick=()=>chart(false)
$('missionMode').onclick=()=>chart(true)
$('beyond').onclick=()=>{audio.unlock();audio.event('ui');chart(true,12)}
$('depart').onclick=()=>go(!selectedChallenge,false,selectedChallenge&&tourWorld===5,selectedChallenge?tourWorld:0)
$('standard').onclick=()=>pace(false)
$('maximum').onclick=()=>pace(true)
$('cycle').onclick=()=>{const enabled=$('cycle').classList.toggle('active');$('cycle').setAttribute('aria-pressed',enabled);set('cycle',enabled?'循环开启':'单程')}
function go(free=false,retry=false,practice=false,chapter=0,drakeOnly=false){
 audio.unlock();audio.event('ui');clear()
 if(!retry){checkpoint=null;nightRetries=0}
 r=retry&&checkpoint?structuredClone(checkpoint):newRun(free,free?tourWorld:practice?5:chapter)
 if(!retry&&!free){r.drakeOnly=drakeOnly;r.route=chapter>0&&!practice;r.ship=ship;checkpoint=structuredClone(r)}
 if(retry){r.failed='';if(r.night)r.retries=++nightRetries;resetRift(r)}
 if(retry){r.overdrive=false;r.novaKey=false;if(!r.duel&&!r.dragon&&!r.mini)r.s=borders[r.world];else{r.shield=4;r.charge=1;r.energy=1;r.impact=0};r.vx=0;r.vy=0;r.warp=0;r.velocity=0;r.chapterTime=0;r.held=0;r.boost=0;r.max=0;r.thrust=false}
 r.maxEnabled=maxMode;r.loop=free&&$('cycle').classList.contains('active')
 objects.reset()
 outro=0;timer=2.25;preview=mode==='menu'||mode==='tour'?1:0
 switchMode('countdown')
 hud();count(3)
}
function count(n){
 set('count',n);audio.event('count',n)
 $('count').animate([{opacity:0,scale:'1.17'},{opacity:1,scale:'1',offset:.22},{opacity:0,scale:'.88'}],{duration:720,fill:'none'})
}
function panel(m,title,kicker,why,primary,secondary){
 switchMode(m)
 set('headline',title);set('category',kicker);set('reason',why)
 $('reason').hidden=!why
 set('primary',primary);set('secondary',secondary||'')
 $('secondary').hidden=!secondary
 $('guide').hidden=m!=='guide'
 $('report').hidden=m!=='win'&&m!=='lost'||r.free
}
function pause(){
 if(mode==='paused'){
   audio.unlock()
   switchMode(beforePause);last=performance.now()
   if(mode==='countdown')count(Math.ceil(timer/.75))
 }else if(mode==='play'||mode==='countdown'){
   beforePause=mode
   if(r.night){
      panel('paused','飞行暂停','SP 01  /  ETERNAL NIGHT','永夜蝶渊　·　'+bossInfo(r).parts[r.phase]+'　·　'+clock(r.seconds)+'\n'+nightText[r.phase].replace('Shift',touch?'反击键':'Shift'),'继续飞行','返回特殊关')
      return
   }
   panel('paused','飞行暂停','HOLD  /  '+pad(r.world+1),(r.free?'自由飞行':r.origin===5?'首领决战':'十五境挑战')+'　 ·　 '+names[r.world]+'　 ·　 '+clock(r.seconds)+(r.free?'':'\n'+goals(r.world,progress(r))),'继续飞行',r.free||r.route?'选择航线':'返回主界面')
 }
}
function result(m){
 if(r.night){nightReport(m);return}
 const free=r.free
 const practice=!free&&r.origin===5
 const record=m==='win'&&!free&&!practice&&!r.route&&r.points>best
 if(record){best=r.points;save('best15',best)}
 const win=m==='win'
 const title=free?'巡航完成':win?practice?'裁决者陨落':r.drakeOnly?'衔日龙陨落':r.route?'无相破晓':'十五境破晓':'挑战未完成'
 const why=free?'飞行 '+((r.s-borders[r.origin])/1000).toFixed(2)+' km　 ·　 极速 '+Math.round(r.peak*3.6)+' km/h　 ·　 '+clock(r.seconds):win?(practice?'击破用时 '+clock(r.duel.t-r.escape)+'　·　成功规避 '+r.duel.dodged+' 次':r.drakeOnly?'击破用时 '+clock(r.dragon.t-r.dragon.dead)+'　·　夺取日核 '+r.dragon.suns+' 枚':record?'十五境通关，刷新了个人最佳成绩。':r.mini?'击破守卫 '+r.mission.miniWins+'　·　夺取金印 '+r.mini.solved+' 枚　·　'+clock(r.seconds):''):r.failed?r.failed:r.duel?'避开红色区域，进入青色通道。大招可以抵消攻击。':!r.shield?'护盾耗尽，请留意红色障碍和敌机。':'核心逃离了。追上蚀星核心，瞄准框变绿时持续开火。'
 panel(m,title,free?'FREE FLIGHT':win?'MISSION COMPLETE':'FLIGHT REPORT',why,checkpoint&&!win?r.duel||r.dragon||r.world===14||r.world===11?'本阶段重试':'本界重试':'再飞一次',free||r.route?'选择航线':'返回主界面')
 $('honors').hidden=free
 if(!free){
    const wins=r.mission.stars.filter(Boolean).length
    const total=wins*3
    set('honors',(wins?'本次 '+countStars(r.mission.stars)+' / '+total+' ★　　 ':'')+'已收集 '+countStars(medals)+' / 45 ★')
 }
 document.querySelector('.stats').hidden=practice
 set('rank',!win?'—':practice?r.duel.t-r.escape<80?'S':r.duel.t-r.escape<110?'A':'B':r.route?r.shield===4?'S':r.shield>=2?'A':'B':r.total>=14&&r.pearls>=40&&r.saved>=3&&r.rocks>=7&&r.kills-r.rocks>=7?'S':r.total>=10&&r.pearls>=26?'A':r.points>=8000?'B':'C')
 set('finalPoints',pad(r.points,6))
 const alt=r.origin>=6
 document.querySelectorAll('.stats>div').forEach((d,i)=>d.firstChild.textContent=(r.drakeOnly?['反弹','断角','日核','规避','大招','用时']:r.origin>=9?['守卫','规避','反击','护盾','爆发','用时']:alt?['救鲸','顺风','反弹','护盾','爆发','用时']:['穿环','掠浪距离','拾取光晶','救援','击碎','用时'])[i])
 if(r.drakeOnly&&r.dragon){
    set('passed',r.mission.returned);set('precise',r.dragon.shattered.length);set('chain',r.dragon.suns)
    set('rescued',r.dragon.dodged);set('broken',r.novaCount);set('seconds',clock(r.dragon.t-r.dragon.dead));return
 }
 if(r.origin>=9){
    set('passed',r.mission.miniWins||0);set('precise',r.mission.evades||0);set('chain',r.mission.counters||0)
    set('rescued',r.shield);set('broken',r.novaCount);set('seconds',clock(r.seconds));return
 }
 if(alt){set('passed',r.mission.cut);set('precise',r.mission.draft);set('chain',r.mission.returned);set('rescued',r.shield);set('broken',r.novaCount);set('seconds',clock(r.seconds));return}
 set('passed',r.total+'/'+gates.length);set('precise',Math.round(r.skim)+'m');set('rescued',r.saved);set('broken',r.rocks);set('chain',r.pearls);set('seconds',clock(r.seconds))
}
function tip(str,color='#fff'){
 const el=$('feedback');el.style.color=color;el.className=''
 set('feedback',str);void el.offsetWidth;el.className='pulse'
}
function onEvent(type,v){
 if(type==='whaleRelease'||type==='whaleRise'||type==='whaleFall'||type==='railPass'||type==='surfacing'||type==='distantSplash'){
   if(type==='whaleFall'&&r.mission.pod)v*=1-.68*smooth(clamp((r.s-r.mission.pod.s+10)/135))
   audio.event(type,v);return
 }
 if(type==='done'){
   if(v==='win'){
     outro=0;switchMode('outro');audio.event('finish')
   }else result(v)
   return
 }
 if(type==='tear')tip('奇点囚笼　／　主炮与大招强化','#ffdf96')
 if(type==='implode')tip('引力坍缩','#fff0b4')
 if(type==='boost'&&(ship===10||r.night&&r.autoMax))return
 if(type==='warning'&&r.night){audio.event('nightWindup',v);return}
 if(type==='riposte'){
    tip('精准反击　+'+v+(r.phase===2?'　真身显现':''),'#ffdf96')
    audio.event('riposte');return
 }
 if(type==='evadeNight'){
    if(!r.barrier&&v>=2)tip('连闪　×'+v,'#8affea')
    audio.event('duelDodge',v);return
 }
 if(type==='merit'){
    medals[v.world]|=v.bits
    save('medal_'+v.world,medals[v.world])
    if(v.world<14&&!r.drakeOnly&&r.journey)tip(names[v.world]+'　'+badges(v.bits)+(v.bonus?'　+'+v.bonus:''),'#ffe49d')
    return
 }
 if(type==='feat'||type==='late'){
   tip(v,type==='feat'?'#a8ffdf':'#ffc587')
   audio.event(type==='feat'?'reward':'warning',r.world)
   if(type==='feat')fx.burst(false)
   return
 }
 if(type==='warp'){
   pinned=quickPin=null
   if(!r.free)checkpoint=structuredClone(r)
   input.target=null;if(drag&&!drag.pad){drag.x=drag.lastX??drag.x;drag.y=drag.lastY??drag.y;drag.sx=0;drag.sy=8}
   guideUntil=r.seconds+2.67
   set('prompt',pad(v+1)+'　/　'+names[v])
 }
 if(type==='counter')tip('自动极速　躲开光束后反击','#ffe2a3')
 if(type==='retreat'){
   pinned=quickPin=null
   tip((v===9?'断钳　裂星蝎':'潮汐水母')+'正在撤离','#ffde97')
   audio.event('warning',1);return
 }
 if(type==='intercept'){
   tip('截停　＋850　　强化弹 ＋12','#75ffdc');audio.event('reward',v);fx.burst(false);return
 }
 if(type==='metamorph'){
   if(r.world===15||r.world===14||r.world===11)checkpoint=structuredClone(r)
   pinned=quickPin=null
   tip(bossInfo(r).parts[r.phase]+(r.phase===1?'　／　自动极速':''),bossInfo(r).color);audio.event('phaseShift',r.phase)
   return
 }
 if(type==='sentinelDown'){
   tip(bossInfo(r).name+'击破　+'+bossInfo(r).score,bossInfo(r).color)
   fx.burst(false);audio.event('blast');return
 }
 if(type==='phaseShift'){
   checkpoint=structuredClone(r)
   tip((r.phase===1?'自动极速':'阶段 3')+'　'+stages[r.phase],'#ffdf95')
 }
 if(type==='dragonShift'){
    pinned=quickPin=null
    checkpoint=structuredClone(r)
    tip('形态 '+(v+1)+(v===1?'　·　自动极速':'　·　护盾修复'),'#ffe7aa')
 }
 if(type==='scaleBreak')tip(v.label+'破碎　强化弹 +10','#ffdda2')
 if(type==='returnFire'&&r.dragon)tip('极限反击　+540','#86ffe2')
 if(type==='starReturn')tip('反弹成功　+1220','#b3ffed')
 if(type==='solarStrike'&&r.world===8){tip('贯日天枪　+1650','#ffe3a6');fx.burst(false)}
 if(type==='hooked')tip('已挂索　↑ 拉升至 '+v+' 米','#91fff6')
 if(type==='wingBreak')tip((v<0?'左':'右')+'翼已破坏','#ffe69b')
 if(type==='expose')tip(r.dragon||r.mini?'大招抵消攻击':'防御解除　集中开火','#90ffe0')
 if(type==='duelDodge'){
   const bonus=r.mini?'强化弹 +4':r.dragon?'强化弹 +7':'强化弹 +9'
   tip((r.mini?r.mini.streak:v%3)?'闪避成功　'+bonus:'连续闪避　护盾 +1','#83ffd6')
 }
 if(type==='altitude'&&r.world!==12)tip('云端补给　强化弹 +6','#fff2a0')
 if(type==='slip')tip('擦过熔岩　推进补满 +410','#ffe9a8')
 if(type==='rescue')tip('僚机归队　+800','#7effdc')
 if(!(r.dragon&&type==='kill')&&['shot','kill','shatter','pierce','assist'].includes(type))objects.action(type,v,r)
 audio.event(type==='max'&&ship===10?'foldDrive':type==='shot'?['shot','frostShot','cinderShot','jadeShot','boltShot','railShot','solarShot','jadeShot','railShot','taiyiShot','gravityShot'][ship]:type==='nova'?['nova','frostNova','cinderNova','jadeNova','boltNova','railNova','solarNova','frostNova','boltNova','taiyiNova','gravityNova'][ship]:type,type==='scaleBreak'?v.key===5?-1:1:['weakHit','wingBreak','tetherPulse','sunPulse','dragonShift'].includes(type)?v:type==='gate'?r.combo:type==='gem'?r.pearls:type==='shot'?v.power:type==='pull'?Math.max(.08,(v.s-r.s)/Math.max(30,r.velocity)):1)
 if(type==='nova')tip((ship===10&&r.rift&&!r.rift.spent?'双星共鸣　／　':'')+weaponsList[ship].nova.split('').join(' '),['#ffe38e','#c1faff','#ffb291','#99ffdd','#9eeeff','#ffb054','#ffdc73','#e3b6ff','#76fff1','#91deff','#ffd981'][ship])
 if(type==='returnFire')tip('完美反击　✦ 8','#9bffdc')
 if(type==='ready')tip(weaponsList[ship].nova+'已就绪',ship?'#baf4ff':'#ffe38e')
 if(type==='max'&&!r.mini?.chase&&!r.mission.pulse&&(!(r.dragon||r.mini)||r.core))tip(ship===10?'无极　／　引力推进':ship===9?'太一　／　极限推进':ship===6?'金乌　／　超进化推进':'MAX　／　极速推进',ship===6||ship===10?'#ffde83':'#a5fffd')
 if(type==='kill'&&(r.nova===0||v.id===-1))tip(v.id<0?r.dragon?'衔日龙击破  +12500':r.duel?'天穹裁决者击破  +8000':'蚀星核心击破  +3500':v.rock?'熔岩击碎　+650':'击落  +480','#ffcc74')
 if(type==='gem'&&!r.relay&&r.pearls%10===0&&!r.nova&&!r.mission.crane)tip('光晶  ×'+r.pearls,'#ffec8f')
 if(type==='wave'&&!r.nova&&!r.mission.crane)tip('破浪充能  +235','#85ffe3')
 if(type==='gate'){
   fx.burst(false)
   tip(r.precisionChain&&r.precisionChain%3===0?'三连完美　强化弹 +8':(v.heal?'护盾修复':v.precise?'完美穿环':'穿环')+'  +'+v.bonus,v.precise?'#ffe09b':'#8ffff1')
 }else if(type==='hit'){
   r.struckAt=r.seconds
   r.struckSide=Math.abs(r.vx)>1?-Math.sign(r.vx):(r.shield%2?1:-1)
   fx.burst(true);tip('护盾 −1','#ff8e81')
 }
 else if(type==='miss')tip('错过光环','#ffcd91')
 else if(type==='dodge')tip(v?'闪避成功　补充强化弹':'极限闪避  +220','#80ffe4')
 else if(type==='near')tip('极限闪避  +130','#ffebba')
}
function primary(){
 audio.unlock()
 if(mode==='outro'){result('win');return}
 else if(mode==='guide')home()
 else if(mode==='tour')$('depart').click()
 else if(mode==='paused')pause()
 else if(mode==='win'||mode==='lost')go(r.free,mode==='lost',!r.free&&r.origin===5,r.origin,r.drakeOnly)
 else if(mode==='menu')go()
}
$('primary').onclick=primary
$('secondary').onclick=()=>{audio.event('ui');if(r.free||r.route)chart(!!r.route,tourWorld);else home()}
$('start').onclick=()=>go()
$('duel').onclick=()=>go(false,false,true)
$('drake').onclick=()=>{tourWorld=8;go(false,false,false,8,true)}
$('free').onclick=()=>{audio.unlock();audio.event('ui');chart(false)}
$('pause').onclick=pause
$('how').onclick=()=>{
 audio.unlock();audio.event('ui')
 panel('guide','飞行指南','FLIGHT MANUAL','','知道了')
}
$('audio').onclick=()=>{
 muted=!muted;save('muted',muted?'yes':'no');sound();audio.unlock();audio.event('ui')
 $('audio').blur()
}
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()
 }catch{}
 $('full').blur()
}
document.addEventListener('fullscreenchange',()=>{
 $('full').querySelector('use').setAttribute('href',document.fullscreenElement?'#shrink':'#expand')
})
window.addEventListener('keydown',e=>{
 const k=e.code
 if(e.target===$('quality')||e.target===$('licensing')&&k==='Enter')return
 if(e.ctrlKey||e.metaKey||e.altKey||mode==='boot')return
 if((k==='Enter'||k==='Space')&&e.target instanceof HTMLButtonElement&&mode!=='play'&&mode!=='countdown')return
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter'].includes(k))e.preventDefault()
 if(e.repeat)return
 if(k==='Escape'||k==='KeyP'){
   if(mode==='guide'||mode==='win'||mode==='lost'||mode==='tour'||mode==='hangar')home()
   else pause()
 }else if((mode==='menu'||mode==='hangar')&&k==='Minus')selectShip(10)
 else if((mode==='menu'||mode==='hangar')&&/^Digit[0-9]$/.test(k))selectShip((+k.at(-1)||10)-1)
 else if(['menu','hangar','tour'].includes(mode)&&['ArrowLeft','ArrowRight'].includes(k)){
    const step=k==='ArrowLeft'?-1:1
    if(mode==='tour'&&tourWorld===15)nightCard((instar+step+4)%4)
    else if(mode==='tour')tour((tourWorld+step+names.length)%names.length)
    else selectShip((ship+step+fleet.length)%fleet.length)
  }
  else if(mode==='tour'&&['Digit0','Minus','Equal'].includes(k))tour(9+['Digit0','Minus','Equal'].indexOf(k))
 else if(mode==='tour'&&['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9'].includes(k))tour(+k.at(-1)-1)
 else if(k==='KeyM')$('audio').click()
 else if(k==='KeyQ'&&mode==='play')novaTap=true
 else if(k==='KeyE'&&mode==='play')riftTap=true
 else if(k==='KeyF')$('full').click()
 else if(k==='KeyH'&&mode==='play')ui.hidden=ui.hidden==='yes'?'no':'yes'
 else if(k==='Enter'||(mode==='menu'&&k==='Space'))primary()
 else {
    if(mode==='play'&&r.night&&(k==='ShiftLeft'||k==='ShiftRight'))boostTap=true
    keys.add(k);if((k==='KeyJ'||k==='KeyK')&&mode==='play')pendingShot=true}
})
window.addEventListener('keyup',e=>keys.delete(e.code))
function autoPause(){if(orbitDrag)finishOrbit();if(mode==='play'||mode==='countdown')pause()}
window.addEventListener('blur',autoPause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause();last=performance.now()})
$('c').addEventListener('pointerdown',e=>{
 if(mode!=='play'&&mode!=='countdown')return
 if(mode==='play'&&(r.duel||r.dragon||r.mini||r.relay)&&r.core&&(e.button===0||e.button===2)){
   const target=sight.pick(e.clientX,e.clientY,e.pointerType==='touch')
   if(target){
     pinned={id:e.pointerId,key:target.key,x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'}
     quickPin=target;fireButton=e.pointerId;pendingShot=true
     e.target.setPointerCapture(e.pointerId)
     return
   }
 }
 if(e.button===2){pendingShot=true;fireButton=e.pointerId;e.target.setPointerCapture(fireButton);return}
 if(e.button!==0||drag)return
 if(e.pointerType!=='touch'&&!r.free){fireButton=e.pointerId;pendingShot=true}
 drag={id:e.pointerId,pad:e.pointerType==='touch',x:e.clientX,y:e.clientY,sx:r.x,sy:r.y,u:0,v:0}
 e.target.setPointerCapture(e.pointerId)
 if(drag.pad){
   const a=$('pad').getBoundingClientRect()
   if(Math.hypot(drag.x-a.x-a.width/2,drag.y-a.y-a.height/2)<a.width*.73){
     drag.x=a.x+a.width/2;drag.y=a.y+a.height/2
     steer(e)
   }
 }
})
function steer(e){
 if(pinned?.id===e.pointerId){
   pinned.x=e.clientX;pinned.y=e.clientY
   const key=sight.pick(pinned.x,pinned.y,pinned.touch)?.key
   if(key)pinned.key=key
   return
 }
 if(drag?.id!==e.pointerId)return
 drag.lastX=e.clientX;drag.lastY=e.clientY
 const dx=e.clientX-drag.x,dy=drag.y-e.clientY
 if(drag.pad){
   const radius=Math.min(40,innerHeight*.09),len=Math.max(Math.hypot(dx,dy),radius)
   drag.u=dx/len;drag.v=dy/len
   $('pad').firstElementChild.style.transform='translate('+drag.u*radius*.78+'px,'+(-drag.v*radius*.78)+'px)'
 }else if(input.target||Math.hypot(dx,dy)>4)input.target={x:clamp(drag.sx+dx/innerWidth*(r.duel||r.dragon||r.mini||r.relay?146:77),-83,83),y:clamp(drag.sy+dy/innerHeight*47,.67,85)}
}
$('c').addEventListener('pointermove',steer)
$('thruster').addEventListener('pointerdown',e=>{
 if(mode==='play'&&r.night)boostTap=true
 button=e.pointerId;$('thruster').setPointerCapture(button)
 $('thruster').classList.add('active')
})
$('c').oncontextmenu=e=>e.preventDefault()
$('rift').onpointerdown=e=>{if(mode==='play'){riftTap=true;e.preventDefault()}}
$('rift').onclick=e=>{if(e.detail===0&&mode==='play')riftTap=true}
$('nova').onpointerdown=e=>{if(mode==='play'){novaTap=true;e.preventDefault()}}
$('nova').onclick=e=>{if(e.detail===0&&mode==='play')novaTap=true}
$('fire').onpointerdown=e=>{
 if(r.world===6&&!r.free){
   input.trim=++trimId
   e.preventDefault();return
 }
 pendingShot=true
 fireButton=e.pointerId;$('fire').setPointerCapture(fireButton)
 $('fire').classList.add('active')
}
function release(e){
 if(pinned?.id===e.pointerId)pinned=null
 if(e.pointerId===fireButton){fireButton=null;$('fire').classList.remove('active')}
 if(e.pointerId===drag?.id){drag=input.target=null;$('pad').firstElementChild.style.transform=''}
 if(e.pointerId===button){button=null;$('thruster').classList.remove('active')}
}
for(const k of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(k,release)
const down=(a,b)=>+(keys.has(a)||keys.has(b))
function control(){
 input.x=drag?.pad?drag.u:down('ArrowRight','KeyD')-down('ArrowLeft','KeyA')
 input.y=drag?.pad?drag.v:down('ArrowUp','KeyW')-down('ArrowDown','KeyS')
 if(keys.has('Space'))input.y=1
 input.directX=!!input.x;input.directY=!!input.y
 if(drag&&!drag.pad&&input.target){
   if(input.directX){drag.sx=r.x;drag.x=drag.lastX??drag.x;input.target.x=r.x}
   if(input.directY){drag.sy=r.y;drag.y=drag.lastY??drag.y;input.target.y=r.y}
 }
 input.pin=pinned?.key??quickPin?.key
 const pinSample=pinned?sight.pick(pinned.x,pinned.y,pinned.touch):quickPin
 input.bullseye=!!pinSample?.precise&&pinSample.key===input.pin;quickPin=null
 input.max=keys.has('ShiftLeft')||keys.has('ShiftRight')
 // Retain taps shorter than one painted frame. The boss consumes
 // the edge once even when a frame contains several physics substeps.
 input.boost=button!==null||input.max||boostTap
 input.tapBoost=boostTap;boostTap=false
 input.nova=novaTap;novaTap=false
 input.rift=riftTap;riftTap=false
 input.fire=pendingShot||fireButton!==null||keys.has('KeyJ')||keys.has('KeyK')
 pendingShot=false
}
function simulate(dt){
 if(mode==='paused')return
 t+=dt
 if(mode==='outro'){
   outro+=dt
   audio.update(1,1,1,1,r.world,r.max,r.phase,ship)
   if(outro>=2.05)result('win')
   return
 }
 if(mode==='countdown'){
   const old=Math.ceil(timer/.75)
   timer-=dt
   if(timer<=0){
     switchMode('play');audio.event('start')
     guideUntil=r.seconds+3.65;set('prompt',r.night?nightText[0]:!r.free&&r.origin>0?chapters[r.world].mission:r.free?(maxMode?ship===10?'持续加速 0.41 秒进入引力推进':ship===9?'持续加速 0.48 秒进入极限推进':ship===6?'持续加速 0.54 秒进入超进化':'持续加速 0.9 秒进入 MAX':'标准巡航　·　无限推进能量'):touch?'左手升降转向　右手加速和开火':'')
   }else if(Math.ceil(timer/.75)!==old)count(Math.ceil(timer/.75))
 }
 if(mode==='play'){
   control()
   const wasAuto=r.autoMax
   let remain=dt
   while(remain>0&&!r.done){step(r,Math.min(1/120,remain),input,onEvent);input.tapBoost=false;remain-=1/120}
   if(ship===10&&!wasAuto&&r.autoMax)audio.event('foldDrive')
   const ground=r.world===7?relief(r.x,r.s):0
   const power=1-(r.rescueZone||0)*.74
   audio.update(r.velocity/72,Math.max(r.boost,r.max)*power,(r.y-ground-.67)/16.25,Math.min(1,r.s/24000),r.world,r.max*power,r.phase,ship)
   if(r.world===2){
     const {age,cycle}=strike(t)
     if(age>=0&&age<dt)audio.event('thunder',cycle%2?1:-1)
   }
 }
}
const point=new T.Vector3()
function screenPos(node,x,y,s){
 const pos=point.set(x,y,-s).project(view.cam)
 const margin=node.id==='waymark'&&r.world>=6
 node.style.left=(margin?clamp(50+50*pos.x,6.6,93.4):50+50*pos.x)+'%'
 node.style.top=(margin?clamp(50-50*pos.y,16.2,81.4):50-50*pos.y)+'%'
}
function hud(){
 set('points',pad(r.points,6))
 set('combo',r.world===0&&r.combo>1?'×'+r.combo:'')
 ui.duel=r.duel||r.dragon||r.mini?'yes':'no'
 ui.phoenix=r.world===11&&r.mini?'yes':'no'
 ui.dragon=r.dragon?String(r.phase):''
 set('gates',r.night?'反击 '+r.mini.counters+'　连闪 '+r.mini.streak:r.world>=6&&!r.free?counter(r):r.duel?'规避 '+r.duel.dodged:r.world===0?pad(r.total)+' / '+gates.length:r.world===1?'光晶 '+r.pearls:r.world===2?'救援 '+r.saved+' / '+rescues.length:r.world===3?'击碎 '+r.rocks:'击落 '+(r.kills-r.rocks))
 const life=$('life').children
 for(let i=0;i<4;i++)life[i].classList.toggle('gone',i>=r.shield)
 set('sector',r.night?'SP 01　永夜蝶渊':pad(r.world+1)+'　'+names[r.world])
 const pct=r.mini?1-r.core/r.mini.cap:r.dragon?1-r.core/dragonHP:r.duel?1-r.core/titanHP:clamp((r.s-borders[r.world])/(borders[r.world+1]-borders[r.world]))
 set('percent',r.mini?.chase&&!r.mini.chase.pending?'极速追击':r.mini?bossInfo(r).parts[r.phase]:r.dragon?['Ⅰ','Ⅱ','Ⅲ'][r.phase]+'  '+dragonStages[r.phase].slice(0,2):r.duel?['Ⅰ','Ⅱ','Ⅲ'][r.phase]+'  '+stages[r.phase]:Math.min(100,Math.floor(pct*100))+'%')
 $('distance').querySelector('i').style.transform='scaleX('+pct+')'
 $('battery').firstElementChild.style.transform='scaleX('+(r.free&&maxMode?Math.min(1,.28+r.held*.84):r.energy)+')'
 $('battery').firstElementChild.style.background=r.lock?'#ff825b':r.autoMax?'#ffe3a0':r.thrust?'var(--gold)':'var(--cyan)'
 const extra=$('rift')
 extra.hidden=!hasRift(r)||!!r.mini?.chase
 if(!extra.hidden){
    const ready=riftWindow(r)&&!r.riftCD
    const progress=r.rift?1-r.rift.age/riftTime:1-(r.riftCD||0)/riftCooldown
    extra.style.setProperty('--fill',clamp(progress)*360+'deg')
    extra.classList.toggle('armed',ready);extra.classList.toggle('casting',!!r.rift)
    set('riftCaption',r.rift?'囚笼 '+(riftTime-r.rift.age).toFixed(1)+' s':r.riftCD?Math.ceil(r.riftCD)+' s':ready?'奇点囚笼':'待接敌')
 }
 const nova=$('nova')
 nova.style.setProperty('--fill',(r.nova?r.nova/novaTime:r.charge)*360+'deg')
 nova.classList.toggle('armed',r.charge>=1&&r.core>0)
 nova.classList.toggle('casting',r.nova>0)
 nova.hidden=r.free||!r.core&&!r.nova||!!r.mini?.chase&&!r.mini.chase.pending
 const linked=ship===10&&r.rift&&!r.rift.spent
 nova.classList.toggle('linked',!!(linked&&(r.nova||r.charge>=1)))
 set('novaCaption',r.nova?linked?'双星共鸣':'爆发中':r.charge>=1?linked?'星陨强化':weaponsList[ship].nova:Math.floor(r.charge*100)+'%')
 set('speed',Math.round(r.velocity*3.6));set('height',r.y.toFixed(1))
 const gain=Math.round(100*voltage(r))
 ui.speed=r.autoMax?'automatic':r.max>.54?'max':''
 const pursuing=!!r.mini?.chase&&!r.mini.chase.pending
 ui.chase=pursuing?'yes':'no'
 set('accelerate',pursuing?'追击':r.night?'反击':r.autoMax?r.world===10?'极速':'反击':'加速')
 set('charge',pursuing?r.max>.36?'追击加速　推进无限':'按住加速　拉近距离':r.autoMax?'自动极速　火力 +'+gain+'%':(ship===10||ship===9)&&gain>0?(r.free?ship===10?'无极　引力推进':'太一　极限推进':'动能增幅　+'+gain+'%'):!r.free&&gain>0&&r.max>.5?'MAX　火力 +'+gain+'%':ship===6&&r.max>.66?'金乌　超进化':r.rescueZone>.53?r.mission.hooked?'牵索　向上拉升':'救援区　稳速飞行':r.max>.66?'MAX　极限推进':r.free?(r.max>.7?'MAX　极限推进':maxMode?'长按加速 · MAX':'无限推进'):r.thrust?'推进加速':r.lock?'推进冷却':r.y<2.65?r.world>=6?'掠地充能':'掠水充能':'推进能量')
 const g=gates[r.next],l=skims.findIndex(a=>a[0]-94<r.s&&a[1]>r.s)
 const foe=r.free?null:lockOn(r)
 const sos=!r.free&&rescueAt(r)
 const ring=g&&g.s-r.s<145
 const target=foe||sos||ring&&g||r.world===1&&jewels[r.gemIndex]
 const battle=!r.free&&(r.mini||r.world===13||r.dragon||r.world<=5&&r.s>=bossStart-240)&&r.core>0
 $('threat').hidden=!battle
 if(battle){
   const bar=$('threat')
   bar.classList.toggle('ward',r.barrier||r.world===13)
   const hp=r.world===13?r.relay.shield/5:r.core/(r.mini?r.mini.cap:r.dragon?dragonHP:r.duel?titanHP:bossHP)
   bar.querySelector('span').textContent=r.night&&r.barrier?'星幕 ×'+r.mini.guard:r.world===13?'舰盾':r.mini?bossInfo(r).name:r.dragon?'衔日龙':r.duel?(r.barrier?'星冠护盾':'天穹裁决者'):r.barrier?'核心护盾':'蚀星核心'
   bar.querySelector('i').style.transform='scaleX('+hp+')';$('threat').querySelector('b').textContent=Math.ceil(hp*100)+'%'}
 sight.update(r,view.cam,mode==='play')
 $('aim').hidden=!!r.duel||!target||r.free||mode!=='play'
 $('focus').hidden=!!r.duel||!foe||mode!=='play'||r.barrier
 if(target&&!r.duel&&!r.free&&mode==='play'){
   screenPos($('aim'),r.x,r.y,target.s)
   $('aim').classList.toggle('lock',foe?foe.locked&&!r.barrier:Math.hypot(target.x-r.x,target.y-r.y)<(target.r||5.2))
   if(sos&&!foe)$('aim').classList.toggle('lock',Math.hypot(sos.x-r.x,sos.y-r.y)<12)
   if(foe){
     screenPos($('focus'),foe.x,foe.y,foe.s)
     $('focus').style.setProperty('--accent',foe.locked?'#5dffb4':'#ffe868')
   }
 }
 const help=mode==='countdown'||(!r.free&&r.origin===0&&r.seconds<3.65)
 $('flightHelp').style.display=help?'block':'none'
 $('prompt').hidden=r.seconds>guideUntil||mode==='countdown'||!touch&&help
 set('fire',r.world===12?'合鸣':r.world===1?'强吸':r.world===6?r.mission.hooked?'拉升':'下潜':'开火')
 $('missionBar').hidden=true;$('waymark').hidden=true
 if(r.dragon||r.mini||r.relay){
   const hint=r.relay?relayGuide(r,touch):r.mini?guardianGuide(r,touch):dragonGuide(r,touch)
   set('tag','');set('task',mode==='play'?hint.text:'')
   $('task').style.color=hint.color
   $('flightHelp').style.display='none';$('prompt').hidden=true
   if(hint.plane&&mode==='play')sight.approach(r,view.cam,hint,touch)
   else if(hint.goal&&mode==='play'){
      const e=$('waymark')
      screenPos(e,hint.goal.x,hint.goal.y,hint.goal.s||r.s+36)
      e.hidden=false;e.style.color=hint.color
   }
   if(hint.bar!=null&&mode==='play'){
      const b=$('missionBar')
      b.hidden=false;b.firstElementChild.style.transform='scaleX('+clamp(hint.bar)+')'
      b.style.color=hint.color
   }
   return
 }
 if(r.duel){
   const [cue,color]=instruction(r,touch)
   set('tag','');set('task',mode==='play'?cue:'')
   $('task').style.color=color
   $('flightHelp').style.display='none'
   $('prompt').hidden=true
   return
 }
 const next=nextDoor(r.s)-r.s
 let task='',tag=''
 const fire=touch?'按住开火':'按住左键或 J 开火'
 if(next<258&&(r.world<names.length-1||r.loop)){
    task=(next<168?'时空环牵引中　':'前方时空环　')+names[(r.world+1)%names.length]+'　'+Math.ceil(next)+' m'
 }else if(!r.free){
    if(r.nova>0)task=weaponsList[ship].nova+'　·　'+r.nova.toFixed(1)+' s'
    else if(r.laser){
      const safe=Math.hypot(r.x-r.laser.x,r.y-r.laser.y)>6.55
      task=(safe?r.autoMax?touch?'点反击偏转　':'Shift 偏转激光　':'加速反射激光　':'移出红圈　')+Math.max(.0,(r.laser.s-r.s)/(r.routeSpeed||r.velocity)).toFixed(1)+' s'
    }
    else if(foe){
      const dx=foe.x-r.x,dy=foe.y-r.y
      task=foe.rock?(foe.locked?'击碎熔岩　'+fire:'熔岩坠落　注意避开'):foe.locked?'已锁定　'+fire:'对准目标　'+(Math.abs(dx)>Math.abs(dy)?dx>0?'向右 →':'← 向左':dy>0?'↑ 爬升':'↓ 下降')
    }else if(sos){
      const dx=sos.x-r.x,dy=sos.y-r.y
      const aim=Math.hypot(dx,dy)<12?'保持航向':Math.abs(dx)>Math.abs(dy)?dx>0?'向右 →':'← 向左':dy>0?'↑ 上升':'↓ 下降'
      task='救援僚机　'+aim+'　'+Math.ceil(sos.s-r.s)+' m'
    }else if(l>=0){
      task=r.wet?'破浪　'+Math.floor(r.streak)+' / 64 m':'沿绿色水道飞行　低于 2.5 m'
    }else if(r.world===1&&r.s<6700){
      task=r.magnet>.3?'强引力场　·　吸附半径 38 m':r.s<4020?'光晶自动吸附　·　补充强化弹':r.s>4060&&r.s<4650||r.s>5370&&r.s<5820?'高空得分　／　贴水充能':''
    }else if(battle)task='蚀星核心接近中　'+fire
    else if(r.world===4&&r.s>bossStart&&r.core===0)task='核心已摧毁　前往日冕天穹'
    if(r.world===1&&r.highCount)tag='高空光晶 '+r.highCount+'　·　强化弹 '+r.shards
    else if(r.world===0&&r.precisionChain)tag='完美穿环　'+r.precisionChain
    else if(r.world===2)tag=r.allies?'僚机支援　×'+r.allies:'接近青色信标，救援僚机'
    else if(r.world===3&&r.allies)tag='僚机破甲　×'+r.allies+'　·　补射击碎熔岩'
    else if((r.shards||r.world===1)&&!battle&&r.core)tag='强化弹　'+r.shards+' / 48'
 }
 const hint=(!r.free&&next>=258&&mode==='play')?guidance(r,touch):null
 if(hint){
    task=hint.text;tag=hint.tag
    if(hint.goal){
       const e=$('waymark')
       screenPos(e,hint.goal.x,hint.goal.y,r.world===2?r.s+Math.max(21,Math.min(47,(hint.goal.s-r.s)*.49+5)):Math.max(r.s+21,hint.goal.s))
       e.hidden=false;e.style.color=hint.ok?'#76ffda':r.world===6?(r.mission.hooked?'#8dffb7':'#65eeff'):hint.bad?'#ffb095':r.world===8?'#edc4ff':'#ffdf83'
    }
    if(hint.value!==null){
       const b=$('missionBar')
       b.hidden=false;b.firstElementChild.style.transform='scaleX('+hint.value+')'
       b.style.color=hint.ok?'#86ffdb':hint.bad?'#ff8866':'#ffd375'
    }
    $('aim').hidden=true
 }
 set('task',!$('prompt').hidden||help?'':task)
 $('task').style.color=hint?.bad?'#ffab90':hint?.ok?'#83ffdc':r.laser?(Math.hypot(r.x-r.laser.x,r.y-r.laser.y)>6.55?'#7effdc':'#ffb0a0'):r.wet||foe?.locked?'#7effdc':'#fff'
 set('tag',tag)
}
let displayAngle=ship===10?-.46:.65,exitAngle=0
function render(dt,state=r){
 const back=state.done==='win'&&!state.free
 const r=back?{...state,world:0,s:2700,x:0,y:8,warp:clamp(1-outro*2),max:clamp(1-outro*2)}:state.rescueZone?{...state,max:state.max*(1-state.rescueZone*.89),boost:state.boost*(1-state.rescueZone*.61)}:state
 const {cam,craft,draw}=view
 const m=mode==='menu'||mode==='guide'||mode==='win'||mode==='tour'||mode==='hangar',a=cam.aspect
 const portrait=a<=1
 const menu=m?1:mode==='countdown'?preview*smooth(clamp(1-(2.25-timer)/1.28)):0
 const steer=clamp(r.vx/(r.night?(r.autoMax?51:30):r.autoMax?36:r.free?31:21),-1,1),tilt=clamp(r.vy/(r.night?(r.autoMax?33:18):r.autoMax?26:r.free?22:15),-1,1)
 const cast=r.nova?novaTime-r.nova:0
 const release=ship===10&&cast>=2.104?2.104:ship===9&&cast>=2.08?2.08:ship>1?[0,0,.51,.64,.44,.62,.56,.37,.69,.47,.446][ship]:ship?(cast>=1.9?1.9:cast>=1.29?1.29:.68):.32
 const kick=r.nova&&cast>release&&!reducedMotion?.matches?Math.exp(-(ship?9:6.2)*(cast-release))*(ship===9?(cast<2?.42:1):.87):0
 const hurt=!m?r.seconds-(r.struckAt??-1):1
 const shiver=hurt>=0&&hurt<.235&&!reducedMotion?.matches?(1-hurt/.235)**2:0
 const jolt=shiver*.022+r.boost*.012+kick*.142+r.burst**3*.124
 const sway=Math.sin(t*.49)
 const finishShot=mode==='outro'?clamp(outro/2.05):0
 const low=clamp((3.6-r.y)*.34)
 const pitch=tilt*Math.min(.201,.051+.29*(r.y-.67))+.027,turn=-steer*Math.min(.562,(r.y-(ship?.28:.19)-1.8*Math.max(0,pitch))/(ship?2.96:2.65))
 const hull=craft.root
 if(m&&!orbitDrag){
   const rate=ship===10?.343*(1.101-.461*Math.cos(2*displayAngle)):.343
   orbitSpeed=mix(orbitSpeed,rate,1-Math.exp(-5.32*dt))
   if(mode==='tour'&&tourWorld===15&&ship===10){
      const delta=.064+.314*Math.sin(t*.413)-displayAngle
      displayAngle+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-3.17*dt))
   }else displayAngle=(displayAngle+dt*orbitSpeed)%(2*Math.PI)
 }
 if(m)exitAngle=Math.atan2(Math.sin(displayAngle),Math.cos(displayAngle))
 hull.position.set(m?0:r.x,mix(r.y+(ship===10?wellLift(r.y):0),1.55+.092*Math.sin(t*1.51),menu),-r.s)
 hull.rotation.set(mix(pitch,.024+.014*Math.sin(t*.71),menu),mix(-steer*.153,exitAngle,menu),mix(ship===10?turn*wellBank(r.y):turn,.009*Math.sin(t*.86),menu),'YXZ')
 const throttle=Math.max(r.boost,r.max)*(1-(r.rescueZone||0)*.66)
 if(mode!=='hangar')craft.update(t,dt,m?0:throttle,steer,tilt,r.impact,r.max,ship&&r.nova?smooth(clamp(cast*3.5))*smooth(clamp(r.nova*3.2)):0,m,r.y)
 const range=(portrait?Math.max(1.05,.82/a):1)*(ship?(portrait?1.16:1.067):1)
 const exhibit=mode==='tour'&&tourWorld===15
 const mz=(portrait?Math.max(10.35,7.98/a):10.61*Math.max(1,1.79/a)+.10*Math.cos(.42*t))*(exhibit?portrait?1.78:1.217:1)
 const mx=portrait?-.29:-mz*.072+sway*.055
 const my=mz*(portrait?exhibit?.281:.177:exhibit?.376:.334)+.12*Math.cos(t*.59)
 let height=mix((3.19+.35*low)*range-tilt*.34,my,menu)
 cam.position.set(hull.position.x+mix(-steer*.76,mx,menu)+Math.sin(t*141)*jolt,hull.position.y+height+Math.sin(t*105)*jolt,
    -r.s+mix((10.65+r.boost*.76+r.max*.81)*range,mz,menu))
 cam.fov=mix(60.5+(r.nova&&ship?(-4.4*Math.min(1,cast/.61)*Math.min(1,r.nova*2)+9.1*kick):r.nova?(cast<.32?-cast*16:5.4*clamp(r.nova*2)+5*kick-15.5*Math.exp(-44*(cast-.32))):0)+(6.54*r.boost+8*r.max)*(r.duel||r.mini||r.dragon||r.world===4&&!r.free?.49:1)+r.warp*13+(portrait?5:0),portrait?65:53,menu)
 cam.rotation.set(mix(-.052+tilt*.042-.043*low-.0022*Math.max(0,r.y-16),portrait?-.178-(mode==='tour'?.281:innerHeight<740?.246:.188):-.191,menu),mix(-steer*.035,portrait?-.29/mz:Math.atan(.182*a)-.072+.006*sway,menu),mix(turn*.105,0,menu),'YXZ')
 if(!m&&r.relay&&r.world===12){
    const guide=moonray(r.s-64800)
    const follow=smooth(clamp((r.s-64800)/102))*smooth(clamp((68700-r.s)/328))*(1-menu)
    const yaw=-Math.atan2(guide.x-r.x,48)*(portrait?.69:.31)*follow
    cam.position.x+=(cam.position.z+r.s)*Math.sin(yaw)
    cam.rotation.y+=yaw
    cam.rotation.x+=clamp((guide.y-r.y)*.007,-.1,.15)*follow
 }
 if(!m&&r.dragon){
    const d=r.dragon
    cam.rotation.x-=.032
    cam.position.y+=.88*range*(1-menu)
    cam.position.z+=.78*range*(1-menu)
    if(d.beam){
      const u=d.beam.age
      cam.fov+=9.5*smooth(clamp((u-.32)/.22))*smooth(clamp((3.02-u)/.66))-3.8*Math.exp(-46*(u-.33)**2)
      cam.position.y+=.044*Math.sin(103*t)*Math.sin(Math.PI*u/3.02)
    }
 }
 if(!m&&!r.free&&r.world===6&&r.mission.pod){
    const pod=r.mission.pod
    const v=smooth(clamp(pod.jump/.58))*(1-smooth(clamp((pod.jump-2.21)/1.03)))*(1-smooth(clamp((r.s-pod.s+14)/82)))
    const lead=pod.x+pod.side*(27-10.9*pod.jump)-r.x
    const yaw=-clamp(Math.atan2(lead,Math.max(68,pod.s+20-r.s)),-.29,.29)*v*(portrait?.62:.43)
    cam.rotation.y+=yaw
    cam.rotation.x+=v*.024
    cam.position.x+=(cam.position.z+r.s)*Math.sin(yaw)
    cam.fov-=v*(portrait?2.82:6.8)
 }
 // Orbit the chase camera around the craft, keeping the shooting axis
 // visible while there is a large separation between the two aircraft.
 const reactor=ship===10&&!r.free&&r.world===4&&r.s>bossStart-272&&(r.core||r.escape<1)
 const boss=r.duel||r.dragon||r.mini||(reactor?{body:corePos(r.s,r)}:null)
 if(boss&&!m&&!back&&boss.body){
    const b=boss.body
    const bird=r.world===11&&r.mini
    const dusk=!!r.night,fold=ship===10
    // Use the centre of the three mirrors. Tracking the crowned copy here
    // would reveal the answer and whip the horizon through 60 degrees.
    const mirrors=dusk&&b.copies?.length===2
    const centreX=mirrors?(b.x+b.copies[0].x+b.copies[1].x)/3:b.x
    const lead=portrait?.91:a<1.45?.53:r.mini?.41:.29
    const distance=Math.max(bird?36:50,b.s-r.s)
    const follow=1-smooth(clamp((boss.dead||0)/.61))
    const tracking=(1-menu)*(1-clamp(r.escape*1.1))*(reactor?smooth(clamp((r.s-bossStart+272)/206)):1)
    const yaw=-Math.atan2(centreX-r.x,distance)*lead*tracking
    const z=cam.position.z+r.s
    if(bird||dusk||fold){
       // Solve the vertical orbit in the current yaw plane. The separation
       // angle between the ship and the chest is preserved on high passes;
       // a dive changes the skyline smoothly instead of hiding the bird.
       const weight=tracking*(1-smooth(clamp(((boss.dead||0)-.34)/1.08)))
       const near=smooth(clamp((94-distance)/53))
       const ownY=r.y+(fold?wellLift(r.y):0)
       const focalY=mirrors?(b.y+b.copies[0].y+b.copies[1].y)/3:
         bird?b.y-2.42*(1-b.shell):r.world===10?b.y+27.4:r.world===9?b.y+8.6:
         r.world===14?b.y+10:b.y
       cam.fov+=weight*((portrait?3.8:1.38)+near*(portrait?10.6:5.16))
       const D=Math.max(28,distance*Math.cos(yaw)-(centreX-r.x)*Math.sin(yaw))
       const H=focalY-ownY
       const t=Math.tan(cam.fov*Math.PI/360)
       const R=Math.hypot(z,height)*(fold?1.143:1)*(1+.057*near)
       const shipAngle=Math.atan((fold?(portrait?.446:.491):portrait?.422:.447)*t)
       const split=shipAngle+Math.atan((dusk?.147:portrait?.143:.141)*t)
       const elevate=Math.atan2(H,D)
       const arc=split-elevate*(dusk?.936:H>0?.76:.945)+Math.asin(clamp(R*Math.sin(split)/Math.hypot(H,D),0,.8))
       const phi=clamp(arc,.157,1.028)
       const retreat=mix(z,R*Math.cos(phi),weight)
       cam.position.y+=(R*Math.sin(phi)-height)*weight
       cam.position.x+=retreat*Math.sin(yaw);cam.position.z+=retreat*Math.cos(yaw)-z
       const high=clamp(phi-arc,0,.22)
       cam.rotation.x=mix(cam.rotation.x,shipAngle-phi+high*.64+tilt*.021,weight)
    }else{
       cam.position.x+=z*Math.sin(yaw);cam.position.z+=z*(Math.cos(yaw)-1)
       cam.rotation.x+=clamp(((r.mini?boss.target?.y??b.y+10:b.y)-r.y-6)/distance,-.15,.14)*follow*(1-menu)*(r.mini?.63:r.dragon?.56:.28)
    }
    cam.rotation.y+=yaw
 }
 const fly=smooth(finishShot)
 if(finishShot>0){
   const drift=finishShot*finishShot
   hull.position.z-=finishShot*82+drift*50
   hull.position.y+=drift*38
   hull.position.x+=(-r.x)*fly
   hull.rotation.x=mix(pitch,.46,fly)
   hull.rotation.y*=1-fly
   hull.rotation.z=mix(turn,-Math.PI*2,smooth(clamp((finishShot-.055)*1.63)))
   craft.update(t,dt,1,0,0,0,1)
   cam.position.z-=finishShot*82+drift*6
   cam.position.y+=drift*17
   cam.rotation.x=mix(cam.rotation.x,.173,fly)
   cam.rotation.z=mix(cam.rotation.z,-.087,fly)
   cam.fov=mix(cam.fov,70,fly)
 }
 // Apply a single damped roll after framing. Navigation, hit boxes and aim stay stable.
 if(shiver){
   const slip=shiver*r.struckSide*Math.sin(hurt*72+.68)
   hull.position.x+=.094*slip
   hull.position.y+=.042*shiver*Math.cos(hurt*84+.44)
   hull.rotation.z-=.063*slip
   hull.rotation.x-=.024*shiver*Math.cos(hurt*67)
 }
 if(mode==='hangar')inspect(cam,craft,t,dt,r)
 if(ship===10&&!m&&hull.userData.ship===10){
   r.wells=hull.userData.tips.map(n=>{
      n.getWorldPosition(point)
      return {x:point.x,y:point.y,z:point.z}
   })
 }
 const collapse=clamp((r.s/3600-.67)*3.03)
 const heat=m||r.world!==0?0:collapse*.72-.42*Math.sin(clamp((r.s/3600-.267)*2.51)*Math.PI)
 world(t,r,m||menu>.88||back)
 skylands(t,r,m,mode==='tour'?cam:null)
 objects.update(t,dt,r,m||menu>.64||back,mode==='tour'?cam:null)
 spray(t,dt,r,!m&&mode==='play')
 fx.update(t,dt,r,m)
 draw(t,m?0:mix(throttle,1,fly),m?0:r.impact,m?0:r.flash,heat,smooth(clamp((finishShot-.32)/.68)),r)
 if(mode==='play'||mode==='countdown')hud()
}
let slow=0,quality=1,stream
$('skyRetry').onclick=()=>{view?.skies[r.world]?.userData.retry?.();prepare(r.world,true)}
window.addEventListener('online',()=>{
 if(!view)return
 // A disconnected pilot can fly with the reserve. Resume full-resolution
 // transfers for the current route even if the retry budget was exhausted.
 for(let w=r.world;w<=Math.min(15,r.world+2);w++){
   const state=view.skies[w].userData
   if(state.failed)state.retry()
   if(state.loaded||state.preview||state.fetching)prepare(w,true)
 }
})
function waitingForSky(){
 const state=view.skies[r.world].userData
 state.prepare?.()
 const overlay=$('skyStatus')
 const art=stageAssets(r.world)
 // A sky-only chapter has no material set. Treat that as ready so the
 // loading overlay closes even if the panorama completed after entry.
 const wait=(!available(state)||art?.loaded===false)&&!['paused','lost','menu','outro','win','guide'].includes(mode)
 if(overlay.hidden!==!wait)overlay.hidden=!wait
 if(!wait)return false
 const failed=state.failed&&!available(state)||art?.failed
 set('skyWait',(r.world===15?'永夜蝶渊':names[r.world])+(failed?'　资源载入失败':available(state)?'　正在载入精细材质…':'　正在载入原画…'))
 $('skyRetry').hidden=!failed
 return mode==='play'||mode==='countdown'
}
function frame(now){
 const delta=Math.max((now-last)/1000,0)
 last=now
 const dt=Math.min(delta,.09)
 if(!document.hidden){
   if(!waitingForSky())simulate(dt)
   // Resize before drawing. Resizing a canvas clears its drawing buffer.
   if(!test&&preset==='auto'&&(mode==='menu'||mode==='play')&&t>2){
    slow=clamp(slow+(delta>.031?1:-.35),0,80)
    if(slow>=75&&quality>.69){quality*=.84;view.size(quality);slow=0}
   }
   // Retire unfinished background transfers before the first draw in a
   // different world so partially uploaded maps can never become visible.
   stream(r,mode)
   if(mode!=='paused'&&mode!=='lost'||repaint)render(dt)
   repaint=false
 }
 requestAnimationFrame(frame)
}
let repaint=true
window.addEventListener('resize',()=>{repaint=true})
$('c').addEventListener('webglcontextlost',e=>{e.preventDefault();autoPause()})
$('c').addEventListener('webglcontextrestored',()=>{repaint=true})
async function start(){
 const pendingView=createView($('c'),preset,ship)
 audio.prepareBank()
 view=await pendingView
 skylands=realms(view.scene,view.map,view.skies);objects=targets(view.scene);spray=makeSpray(view.scene,view.map)
 world=track(view.scene,view.map);fx=effects(view.scene,view.craft.root)
 stream=routeStream(view)
 if(test)await primeMaterials()
 home()
 // A shared stage link opens the ordinary challenge card. A tap on Depart
 // is still required, so loading a link never spends a life or fires audio.
 const stage=Number(new URLSearchParams(location.search).get('stage'))
 if(Number.isInteger(stage)&&stage>=1&&stage<=names.length+1)chart(true,stage-1)
 render(1/60)
 last=performance.now()
 if(test)window.qa={
   audioReady:()=>audio.ready(),
   get state(){return {...r,mode,muted,t,quality,button,drag}},get canvas(){return view.renderer.info.memory},
   get display(){const {cam,craft}=view;return {...craft.display,angle:craft.root.rotation.y,position:craft.root.position.toArray(),camera:cam.position.toArray(),rotation:cam.rotation.toArray(),zoom:cam.fov}},
   orbit(q,chartTime,dt=0){if((mode==='tour'||mode==='hangar')&&Number.isFinite(chartTime))t=chartTime;displayAngle=q;render(dt)},
   sweep(n=72){
     const {cam,craft:{root}}=view,p=new T.Vector3(),M=new T.Matrix4(),viewProj=new T.Matrix4()
     viewProj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
     const yaw=root.rotation.y
     let x0=1,x1=-1,y0=1,y1=-1
     for(let i=0;i<n;i++){
       root.rotation.y=i*2*Math.PI/n;root.updateMatrixWorld()
       root.traverseVisible(m=>{
         if(!m.isMesh||m.userData.fx||m.material.isShaderMaterial)return
         const pos=m.geometry.attributes.position
         M.multiplyMatrices(viewProj,m.matrixWorld)
         for(let k=0;k<pos.count;k+=3){
           p.fromBufferAttribute(pos,k).applyMatrix4(M)
           x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)
         }
       })
     }
     root.rotation.y=yaw;root.updateMatrixWorld()
     return [x0,x1,-y1,-y0].map(q=>Math.round((q+1)*500)/10)
   },
   still(data,clock){
     r=data;t=clock;objects.reset();switchMode('play');render(0)
     if(data.studyShot){
       objects.action('shot',{power:data.studyShot.power,targets:r.mini?.target?[r.mini.target]:[],blocked:false},r)
       render(data.studyShot.age)
     }
   },
   place(data){Object.assign(r,data);render(1/60)},
   sim(n){for(let i=0;i<n;i++)simulate(1/60);render(1/60)},
   show(s,x,y,boost=0,vx=0,vy=0,free=false,max=0){
     r={...newRun(free,realm(s)),ship,s,x,y,boost,vx,vy,max,world:realm(s),velocity:max?topSpeed(ship):47+boost*21,seconds:s/44,chapterTime:(s-borders[realm(s)])/83,
       next:gates.filter(g=>g.s<=s).length,total:gates.filter(g=>g.s<=s).length,gemIndex:jewels.filter(g=>g.s<=s).length}
     switchMode('play');objects.reset()
     r.points=r.total*157;r.combo=r.total
     for(let i=0;i<2;i++){t+=.015;render(.015)}
   }
 }
 window.ok=true
 requestAnimationFrame(frame)
}
start().catch(e=>{
 console.error(e);set('loading','无法启动 3D 场景，请用开启硬件加速的新版 Edge 或 Chrome 打开。')
})
