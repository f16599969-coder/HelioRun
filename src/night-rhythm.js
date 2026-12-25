import {patterns} from './night-attacks.js'
// One pass of each stage's deck before any combination can recur. The
// cursor and RNG travel in the phase checkpoint, making a retry learnable.
function roll(d,n){
   d.shuffle=(Math.imul(d.shuffle,1664525)+1013904223)>>>0
   return Math.floor(d.shuffle*2.3283064365386963e-10*n)
}
const fins=[['vortex','crown','dusk','blossom'],['fork','mooncut','grid','bloom']]
export function nextPhrase(d,h,rage){
   const deck=patterns[h]
   if(!d.bag?.length){
      d.bag=deck.map((_,i)=>i)
      for(let i=d.bag.length-1;i>0;i--){
         const j=roll(d,i+1),q=d.bag[i]
         d.bag[i]=d.bag[j];d.bag[j]=q
      }
      if(!d.index&&h===0){
         const intro=d.bag.indexOf(0),q=d.bag[0]
         d.bag[intro]=q;d.bag[0]=0
      }
      if(d.bag[0]===d.lastPhrase){
         const j=1+roll(d,deck.length-1),q=d.bag[0]
         d.bag[0]=d.bag[j];d.bag[j]=q
      }
   }
   let k=d.bag.findIndex(i=>deck[i][0]!==d.previousKind&&i!==d.lastPhrase)
   if(k<0)k=0
   d.lastPhrase=d.bag.splice(k,1)[0]
   const row=deck[d.lastPhrase].slice()
   // If a deck ends on an echo, rotate this last combo instead of repeating
   // the just-resolved attack at the start of the next telegraph.
   if(row[0]===d.previousKind){
      if(row.length>1)row.push(row.shift())
      else row.unshift(h===0?'blade':'split')
   }
   if(rage)while(row.length<4){
      const rest=fins[(d.index+row.length)%2].filter(k=>!row.includes(k))
      row.push(rest[roll(d,rest.length)])
   }
   d.index++
   d.previousKind=row[row.length-1]
   return row
}
export const restTime=(h,linked,rage)=>linked?(rage?.091:h===3?.132:.153):[.53,.46,.427,rage?.192:.25][h]

// Full travel per second, before drive and hull modifiers. Distinct rise and
// release constants give a quick reversal without a long coast past a seam.
export const nightSteer={x:31.7,y:20.4,onX:18,offX:24,onY:15.7,offY:20}
