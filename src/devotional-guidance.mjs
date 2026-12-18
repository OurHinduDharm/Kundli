import {navamshaRashi} from "./kundli.mjs";
const SEVEN=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const wrap=id=>id==="MeanRahu"||id==="TrueRahu"?"Rahu":id==="MeanKetu"||id==="TrueKetu"?"Ketu":id;
const names={shiva:"भगवान् शिव",gauri:"माता गौरी",lakshmi:"श्रीलक्ष्मी",skanda:"श्रीस्कन्द",vishnu:"श्रीविष्णु",durga:"माता दुर्गा",ganesha:"श्रीगणेश",sambashiva:"श्रीसाम्बशिव"};
// Independent reading: Jaimini Upadesha Sutra 1.2.72–79, Tattvadarsha
// commentary (Sitarama Sharma, p. 44). It explicitly refers to the
// twelfth from Karakamsha. Dual graha formulations are kept conjunctive.
// This is not an alternative reading silently applied to the Parashari rules.
export function jaiminiDevotionalIndications(occupants){
 const has=id=>occupants.includes(id);
 const rules=[
  ["shiva",72,["Sun","Ketu"]],
  ["gauri",73,["Moon"]],
  ["lakshmi",74,["Venus"]],
  ["skanda",75,["Mars"]],
  ["vishnu",76,["Mercury","Saturn"]],
  ["sambashiva",77,["Jupiter"]],
  ["durga",78,["Rahu"]],
  ["ganesha",79,["Ketu"]],
  ["skanda",79,["Ketu"]]
 ];
 return rules.filter(([, , required])=>required.every(has))
  .map(([id,verse,required])=>({id,name:names[id],source:"जैमिनिसूत्र 1.2."+verse+" (तत्त्वदर्श)",required}));
}
// Omit practices outside the public, initiation-free devotional scope.
// BPHS 32.1–5; 33.68–72 (alternate numbering 34.68–72).
// D9 occupancy relative to the Atmakaraka's D9 sign, not D1 or D9 lagna.
// No inference from empty signs, aspects or unreviewed deity associations.
export function analyzeDevotionalIndications(chart){
 if(!Array.isArray(chart?.graha)||!["Mean","True"].includes(chart.nodeModel))throw new TypeError("Calculated chart required");
 const planets=new Map();
 for(const g of chart.graha){
  const id=wrap(g.id);
  if(![...SEVEN,"Rahu","Ketu"].includes(id)||planets.has(id))throw new RangeError("Unexpected or duplicate graha");
  if(["Rahu","Ketu"].includes(id)&&g.id!==chart.nodeModel+id)throw new RangeError("Inconsistent node model");
  if(!Number.isFinite(g.longitude)||g.longitude<0||g.longitude>=360||g.rashi!==Math.floor(g.longitude/30)+1||
   g.navamshaRashi!==navamshaRashi(g.nakshatra,g.pada))throw new RangeError("Inconsistent chart placement");
  const q=(g.nakshatra-1)*4+g.pada-1;
  if(g.longitude<q*360/108||g.longitude>=(q+1)*360/108)throw new RangeError("Inconsistent nakshatra/pada");
  planets.set(id,{...g,id,degree:g.longitude-(g.rashi-1)*30});
 }
 if([...SEVEN,"Rahu","Ketu"].some(id=>!planets.has(id)))throw new RangeError("Nine grahas required");
 return [7,8].map(count=>{
  const candidates=[...SEVEN,...(count===8?["Rahu"]:[])].map(id=>({id,degree:planets.get(id).degree,rank:id==="Rahu"?30-planets.get(id).degree:planets.get(id).degree})).sort((a,b)=>b.rank-a.rank);
  // A one-arcsecond tie is a conservative presentation guard, not ephemeris accuracy.
  // Bound rounding from two longitudes in [0,360) before comparing ranks.
  const tieLimit=1/3600+2*360*Number.EPSILON;
  const tied=candidates.filter(g=>candidates[0].rank-g.rank<=tieLimit).map(g=>g.id);
  if(tied.length>1)return {count,status:"ambiguous",tied,candidates,indications:[],jaiminiStatus:"ambiguous",jaiminiIndications:[]};
  const ak=candidates[0],karakamsha=planets.get(ak.id).navamshaRashi,twelfth=(karakamsha+10)%12+1;
  const occupants=[...planets.values()].filter(g=>g.navamshaRashi===twelfth).map(g=>g.id);
  const has=id=>occupants.includes(id),indications=[];
  const add=(id,verse,required)=>indications.push({id,name:names[id],source:"बृहत्पाराशर होराशास्त्र 33."+verse,required});
  for(const [id,planet,verse] of [["shiva","Sun",68],["gauri","Moon",69],["lakshmi","Venus",70],["skanda","Mars",71]]){
   if(has("Ketu")&&has(planet))add(id,verse,[planet,"Ketu"]);
  }
  // Conservative reading of the dual Mercury/Saturn and carried Ketu context.
  if(has("Ketu")&&has("Mercury")&&has("Saturn"))add("vishnu",71,["Mercury","Saturn","Ketu"]);
  if(has("Ketu")&&has("Jupiter"))add("shiva",71,["Jupiter","Ketu"]);
  if(has("Rahu"))add("durga",72,["Rahu"]);
  if(occupants.length===1&&has("Ketu")){add("ganesha",72,["Ketu"]);add("skanda",72,["Ketu"]);}
  const jaiminiIndications=jaiminiDevotionalIndications(occupants);
  return {count,status:indications.length?"indications":"no-reviewed-match",atmakaraka:ak,karakamsha,twelfth,occupants,candidates,indications,
   jaiminiStatus:jaiminiIndications.length?"indications":"no-reviewed-match",jaiminiIndications};
 });
}
