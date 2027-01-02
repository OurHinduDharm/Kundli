import {analyzeDevotionalIndications} from "./devotional-guidance.mjs";
import {LORDS,fullGrahaAspects} from "./graha-classical.mjs";
import {grahaAvatarWorshipOption} from "./dasha-devotion.mjs";

const normalize=id=>id.replace(/^(Mean|True)(?=Rahu$|Ketu$)/,"");
const validSign=r=>Number.isInteger(r)&&r>=1&&r<=12;
const mod=(x,n)=>(x%n+n)%n;
const JP=Object.freeze({
 Sun:["surya","भगवान् सूर्य"],Moon:["gauri","माता गौरी"],Venus:["gauri","माता गौरी"],
 Mars:["skanda","श्रीस्कन्द"],Mercury:["vishnu","श्रीविष्णु"],Jupiter:["shiva","भगवान् शिव"]
});

// Jataka Parijata 13.1–2: independent D1 fifth-bhava interpretation.
// Use the repository's existing whole-sign and full planetary aspects;
// no unnamed deity from Saturn/nodes, no inferred node graha-dṛṣṭi.
export function fifthHouseDevotionalIndications(chart){
 const lagna=chart.lagna?.rashi;
 if(!validSign(lagna))return null;
 const fifth=(lagna+3)%12+1,indications=[];
 const unnamed=[];
 for(const g of chart.graha){
  const id=normalize(g.id);
  const occupied=g.rashi===fifth;
  const aspect=fullGrahaAspects(id,g.rashi)?.some(a=>a.targetRashi===fifth)??false;
  if(!occupied&&!aspect)continue;
  if(!Object.hasOwn(JP,id)){unnamed.push({graha:id,relation:occupied?"occupancy":"aspect"});continue;}
  const [deity,name]=JP[id];
  indications.push({id:deity,name,graha:id,relation:occupied?"occupancy":"aspect",source:"जातकपारिजात 13.1–2"});
 }
 return {fifth,indications,unnamed};
}

// Jaimini 1.1.2–4; BPHS 8.2–5. Signs are 1-based.
// Movable/fixed cross aspect except adjacent; dual with other dual.
export function rashiAspects(from,to){
 if(!validSign(from)||!validSign(to))throw new RangeError("Invalid sign");
 if(from===to)return false;
 const a=(from-1)%3,b=(to-1)%3;
 if(a===2||b===2)return a===2&&b===2;
 return a!==b&&![1,11].includes(mod(to-from,12));
}

function extendedFor(ak,planets){
 const karakamsha=planets.get(ak).navamshaRashi,twelfth=(karakamsha+10)%12+1;
 const occupied=[...planets.values()].filter(g=>g.navamshaRashi===twelfth).map(g=>g.id);
 const aspected=[...planets.values()].filter(g=>rashiAspects(g.navamshaRashi,twelfth)).map(g=>g.id);
 // Two co-lords are retained as alternatives in the modern extension.
 const lords=[LORDS[twelfth-1],...(twelfth===8?["Ketu"]:twelfth===11?["Rahu"]:[])];
 const basis=occupied.length?"occupancy":aspected.length?"rashi-aspect":"lord";
 const relevant=occupied.length?occupied:aspected.length?aspected:lords;
 // Modern course notes use strength to decide one graha. We deliberately
 // do NOT adjudicate that strength where several qualify: display candidates.
 return {ak,karakamsha,twelfth,basis,occupied,aspected,lords,
  options:relevant.map(graha=>({...grahaAvatarWorshipOption(graha),graha}))};
}

export function analyzeDevotionalOptions(chart){
 // Reuse complete chart validation, both 7/8-karaka conventions and strict
 // classical results unchanged. No resetting or weakening conjunctions.
 const classical=analyzeDevotionalIndications(chart);
 const planets=new Map(chart.graha.map(g=>[normalize(g.id),{...g,id:normalize(g.id)}]));
 const fifth=fifthHouseDevotionalIndications(chart);
 const extended=classical.flatMap(r=>{
  if(r.indications.length||r.jaiminiIndications.length)return [];
  const ak=r.status==="ambiguous"?r.tied:[r.atmakaraka.id];
  return ak.map(id=>({count:r.count,conditional:r.status==="ambiguous",...extendedFor(id,planets)}));
 });
 return {classical,fifth,extended};
}
