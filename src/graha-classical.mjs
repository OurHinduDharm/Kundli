// Traditional descriptive placement, not Shadbala or predictive certainty.
// Brihajjataka 1.6, 1.13–14 and 2.13. Nodes intentionally excluded.
const RULES=Object.freeze({
 Sun:{own:[5],exalt:1,peak:10,moola:5,full:[7]},
 Moon:{own:[4],exalt:2,peak:3,moola:2,full:[7]},
 Mars:{own:[1,8],exalt:10,peak:28,moola:1,full:[4,7,8]},
 Mercury:{own:[3,6],exalt:6,peak:15,moola:6,full:[7]},
 Jupiter:{own:[9,12],exalt:4,peak:5,moola:9,full:[5,7,9]},
 Venus:{own:[2,7],exalt:12,peak:27,moola:7,full:[7]},
 Saturn:{own:[10,11],exalt:7,peak:20,moola:11,full:[3,7,10]}
});
const mod=(v,n)=>((v%n)+n)%n;
const sign=(n)=>mod(n-1,12)+1;
export function grahaDignity(id,longitude){
 if(!Number.isFinite(longitude)||longitude<0||longitude>=360)throw new RangeError("Unrounded longitude required");
 const r=Object.hasOwn(RULES,id)?RULES[id]:null;
 if(!r)return null;
 const rashi=Math.floor(longitude/30)+1,degree=longitude-(rashi-1)*30;
 const debil=sign(r.exalt+6);
 return {id,rashi,degree,exaltedSign:rashi===r.exalt,debilitatedSign:rashi===debil,
  ownSign:r.own.includes(rashi),moolatrikonaSign:rashi===r.moola,
  exaltationPoint:(r.exalt-1)*30+r.peak,debilitationPoint:(debil-1)*30+r.peak,
  vargottama:null};
}
// Discrete full-sign aspects only; not exact angular drishti-bala.
export function fullGrahaAspects(id,rashi){
 if(!Number.isInteger(rashi)||rashi<1||rashi>12)throw new RangeError("Valid rashi required");
 if(!Object.hasOwn(RULES,id))return null;
 return RULES[id].full.map(distance=>({distance,targetRashi:sign(rashi+distance-1)}));
}
export function analyzeClassicalPlacements(chart){
 if(!Array.isArray(chart?.graha)||!Number.isInteger(chart?.lagna?.rashi)||chart.lagna.rashi<1||chart.lagna.rashi>12)throw new TypeError("Calculated chart required");
 const seen=new Set();
 return chart.graha.map(g=>{
  if(seen.has(g.id))throw new RangeError("Duplicate graha");seen.add(g.id);
  const dignity=grahaDignity(g.id,g.longitude);
  if(!dignity)return {id:g.id,name:g.name,dignity:null,aspects:null,vargottama:g.rashi===g.navamshaRashi};
  if(g.rashi!==dignity.rashi||!Number.isInteger(g.navamshaRashi)||g.navamshaRashi<1||g.navamshaRashi>12)throw new RangeError("Inconsistent chart placement");
  const aspects=fullGrahaAspects(g.id,g.rashi).map(a=>({...a,targetHouse:mod(a.targetRashi-chart.lagna.rashi,12)+1,
   targetGrahas:chart.graha.filter(v=>v.rashi===a.targetRashi).map(v=>v.id)}));
  const vargottama=g.rashi===g.navamshaRashi;
  return {id:g.id,name:g.name,dignity:{...dignity,vargottama},aspects,vargottama};
 });
}
