import {grahaDignity,fullGrahaAspects} from "./graha-classical.mjs";
const IDS=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const LORDS=["Mars","Venus","Mercury","Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn","Saturn","Jupiter"];
const relative=(from,to)=>(to-from+12)%12+1;
const kendra=n=>[1,4,7,10].includes(n);
// Phaladeepika 7.26,29,30 overlap; 7.27 mutual kendras; 7.28 aspect.
// Whole-sign interpretation, using the existing full graha-aspect convention.
// No Rahu/Ketu dignity convention, no general strength or event prediction.
export function analyzeNeechaBhanga(chart){
 const asc=chart?.lagna?.rashi;
 if(!Number.isInteger(asc)||asc<1||asc>12||!Array.isArray(chart.graha))throw new TypeError("Complete chart required");
 const planets=new Map();
 for(const g of chart.graha){
  if(!IDS.includes(g.id))continue;
  if(planets.has(g.id))throw new RangeError("Duplicate classical graha");
  const d=grahaDignity(g.id,g.longitude);
  if(d.rashi!==g.rashi)throw new RangeError("Inconsistent graha sign");
  planets.set(g.id,{...g,d});
 }
 if(IDS.some(id=>!planets.has(id)))throw new RangeError("Seven classical grahas required");
 const moon=planets.get("Moon").rashi;
 return [...planets.values()].filter(g=>g.d.debilitatedSign).map(g=>{
  const exaltSign=Math.floor(g.d.exaltationPoint/30)+1,neechaLord=planets.get(LORDS[g.rashi-1]),uchchaLord=planets.get(LORDS[exaltSign-1]);
  const conditions=[];
  for(const [role,lord] of [["neecha-lord",neechaLord],["uchcha-lord",uchchaLord]]){
   const bases=[["lagna",asc],["moon",moon]].filter(([,r])=>kendra(relative(r,lord.rashi))).map(([id])=>id);
   if(bases.length)conditions.push({id:role+"-kendra",lord:lord.id,bases,source:"फलदीपिका 7.26, 29–30"});
  }
  if(kendra(relative(neechaLord.rashi,uchchaLord.rashi)))conditions.push({id:"mutual-kendra",lords:[neechaLord.id,uchchaLord.id],distance:relative(neechaLord.rashi,uchchaLord.rashi),source:"फलदीपिका 7.27"});
  const aspect=fullGrahaAspects(neechaLord.id,neechaLord.rashi).find(a=>a.targetRashi===g.rashi);
  if(aspect)conditions.push({id:"dispositor-aspect",lord:neechaLord.id,distance:aspect.distance,source:"फलदीपिका 7.28"});
  const lagnaHouse=relative(asc,g.rashi);
  return {graha:g.id,name:g.name??g.id,rashi:g.rashi,exaltSign,neechaLord:neechaLord.id,uchchaLord:uchchaLord.id,lagnaHouse,
   status:conditions.length?"present":"no-reviewed-match",conditions,
   // 7.28 adds stronger praise for an auspicious placement; keep house evidence,
   // do not infer all auspiciousness from house alone.
   outsideDusthana:![6,8,12].includes(lagnaHouse),
   scope:"मूल नीच राशि यथावत है। यह फलदीपिका के निर्दिष्ट नीचभंग राजयोग की रचना का परीक्षण है, सम्पूर्ण ग्रहबल या निश्चित राजयोग-फल का निर्णय नहीं।"};
 });
}
