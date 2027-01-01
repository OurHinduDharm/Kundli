import {wholeSignHouse,RASHI} from "./kundli.mjs";
// Phaladipika 26.1–2: count the transit signs inclusively from natal Moon.
// This is a sign-level classical classification, NOT a complete prediction.
export const FAVORABLE=Object.freeze(Object.fromEntries(Object.entries({
 Sun:[3,6,10,11],Moon:[1,3,6,7,10,11],Mars:[3,6,11],Mercury:[2,4,6,8,10,11],
 Jupiter:[2,5,7,9,11],Venus:[1,2,3,4,5,8,9,11,12],Saturn:[3,6,11],Rahu:[3,6,10,11],Ketu:[3,6,10,11]
}).map(([k,v])=>[k,Object.freeze(v)])));
// Phaladipika 26.3–8, V. Subrahmanya Sastri edition, printed pp. 321–323
// (digital pages 321–323). Retain this text's actual pairs, not a blended
// popular vedha table. For shadow planets, verse 2 only specifies base signs.
export const VEDHA=Object.freeze(Object.fromEntries(Object.entries({
 Sun:{11:5,3:9,10:4,6:12},Moon:{7:2,1:5,6:12,11:8,10:4,3:9},
 Mars:{3:12,11:5,6:9},Saturn:{3:12,11:5,6:9},
 Mercury:{2:5,4:3,6:9,8:1,10:8,11:12},Jupiter:{2:12,11:8,9:10,5:4,7:3},
 Venus:{1:8,2:7,3:1,4:10,5:9,8:5,9:11,12:6,11:3}
}).map(([id,pairs])=>[id,Object.freeze(pairs)])));
const EXCEPT=Object.freeze({Sun:"Saturn",Saturn:"Sun",Moon:"Mercury",Mercury:"Moon"});
const IDS=Object.keys(FAVORABLE);
const idOf=id=>String(id).replace(/^(Mean|True)(?=Rahu$|Ketu$)/,"");
function checked(chart){
 if(!Array.isArray(chart?.graha)||chart.graha.length!==9)throw new TypeError("Complete nine-graha chart required");
 const map=new Map();
 for(const g of chart.graha){
  const id=idOf(g.id);
  if(!IDS.includes(id)||map.has(id)||!Number.isInteger(g.rashi)||g.rashi<1||g.rashi>12||!Number.isInteger(g.nakshatra)||g.nakshatra<1||g.nakshatra>27)throw new RangeError("Invalid graha sectors");
  map.set(id,g);
 }
 return map;
}
// Both entry modes use the same Moon-sign classification. The sign-only mode
// must never fabricate a natal chart, birth nakshatra, or Tara.
function fromMoonReference(birthRashi,sky,birthNakshatra=null){
 if(!Number.isInteger(birthRashi)||birthRashi<1||birthRashi>12)
  throw new RangeError("Select a natal Moon sign (1–12)");
 let tara=null;
 if(birthNakshatra!==null){
  const count=(sky.get("Moon").nakshatra-birthNakshatra+27)%27+1;
  const index=(count-1)%9+1;
  tara={count,index,name:["जन्म","सम्पत्","विपत्","क्षेम","प्रत्यरि","साधक","नैधन","मित्र","परममित्र"][index-1]};
 }
 const rows=IDS.map(id=>{
  const g=sky.get(id),house=wholeSignHouse(g.rashi,birthRashi);
  return {id,name:g.name,rashi:g.rashi,rashiName:RASHI[g.rashi-1],house,baseFavorable:FAVORABLE[id].includes(house)};
 });
 for(const r of rows){
  const target=VEDHA[r.id]?.[r.house];
  const blockers=target===undefined?[]:rows.filter(g=>g.house===target&&g.id!==r.id&&g.id!==EXCEPT[r.id]);
  const visible=blockers.filter(g=>g.id!=="Rahu"&&g.id!=="Ketu");
  const nodes=blockers.filter(g=>g.id==="Rahu"||g.id==="Ketu");
  r.vedha={targetHouse:target??null,blockers:visible.map(g=>g.id),nodeCandidates:nodes.map(g=>g.id),
   status:!r.baseFavorable?"not-applicable":target===undefined?"unreviewed":visible.length?"obstructed":nodes.length?"node-scope-unresolved":"clear"};
 }
 const saturn=rows.find(r=>r.id==="Saturn");
 return {birthRashi,birthNakshatra,moonHouse:rows.find(r=>r.id==="Moon").house,tara,rows,
  saturnPhase:({12:"साढ़ेसाती — प्रथम चरण",1:"साढ़ेसाती — मध्य चरण",2:"साढ़ेसाती — अन्तिम चरण",4:"चतुर्थ शनि (ढैया)",8:"अष्टम शनि (ढैया)"})[saturn.house]??null,
  source:"फलदीपिका 26.1–8",scope:"seven-visible-graha-vedha; node scope unresolved",vedhaEvaluated:true};
}
export function analyzeDailyGocharaByRashi(birthRashi,transit){
 if(!["Mean","True"].includes(transit?.nodeModel))throw new RangeError("Select a transit node model");
 return fromMoonReference(birthRashi,checked(transit));
}
export function analyzeDailyGochara(natal,transit){
 const birth=checked(natal),sky=checked(transit);
 if(!["Mean","True"].includes(natal.nodeModel)||natal.nodeModel!==transit.nodeModel)throw new RangeError("Use consistent node model");
 const moon=birth.get("Moon");
 return fromMoonReference(moon.rashi,sky,moon.nakshatra);
}
