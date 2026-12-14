import {wholeSignHouse,RASHI} from "./kundli.mjs";
// Phaladipika 26.1–2: count the transit signs inclusively from natal Moon.
// This is a sign-level classical classification, NOT a complete prediction.
export const FAVORABLE=Object.freeze(Object.fromEntries(Object.entries({
 Sun:[3,6,10,11],Moon:[1,3,6,7,10,11],Mars:[3,6,11],Mercury:[2,4,6,8,10,11],
 Jupiter:[2,5,7,9,11],Venus:[1,2,3,4,5,8,9,11,12],Saturn:[3,6,11],Rahu:[3,6,10,11],Ketu:[3,6,10,11]
}).map(([k,v])=>[k,Object.freeze(v)])));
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
export function analyzeDailyGochara(natal,transit){
 const birth=checked(natal),sky=checked(transit);
 if(!["Mean","True"].includes(natal.nodeModel)||natal.nodeModel!==transit.nodeModel)throw new RangeError("Use consistent node model");
 const moon=birth.get("Moon"),movingMoon=sky.get("Moon");
 const taraCount=(movingMoon.nakshatra-moon.nakshatra+27)%27+1;
 const taraIndex=(taraCount-1)%9;
 const tara=["जन्म","सम्पत्","विपत्","क्षेम","प्रत्यरि","साधक","नैधन","मित्र","परममित्र"][taraIndex];
 const rows=IDS.map(id=>{
  const g=sky.get(id),house=wholeSignHouse(g.rashi,moon.rashi);
  return {id,name:g.name,rashi:g.rashi,rashiName:RASHI[g.rashi-1],house,baseFavorable:FAVORABLE[id].includes(house)};
 });
 const saturn=rows.find(r=>r.id==="Saturn");
 return {birthRashi:moon.rashi,birthNakshatra:moon.nakshatra,moonHouse:rows.find(r=>r.id==="Moon").house,
  tara:{count:taraCount,index:taraIndex+1,name:tara},rows,
  saturnPhase:({12:"साढ़ेसाती — प्रथम चरण",1:"साढ़ेसाती — मध्य चरण",2:"साढ़ेसाती — अन्तिम चरण",4:"चतुर्थ शनि (ढैया)",8:"अष्टम शनि (ढैया)"})[saturn.house]??null,
  source:"फलदीपिका 26.1–2",scope:"base-sign-transit-only",vedhaEvaluated:false};
}
