// Descriptive D1 sign co-occupancy and shortest longitude separation.
// Not a yoga, combustion, planetary war or predictive judgement.
const IDS=Object.freeze(["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu","Ketu"]);
export function analyzeRashiConjunctions(chart){
 if(!Array.isArray(chart?.graha))throw new TypeError("Calculated grahas required");
 const byId=new Map();
 for(const raw of chart.graha){
  const g=typeof raw?.id==="string"?{...raw,id:raw.id.replace(/^(Mean|True)(?=Rahu$|Ketu$)/,"")}:raw;
  if(!IDS.includes(g?.id)||byId.has(g.id)||!Number.isFinite(g.longitude)||g.longitude<0||g.longitude>=360||
   g.rashi!==Math.floor(g.longitude/30)+1)throw new RangeError("Invalid graha placement");
  byId.set(g.id,g);
 }
 if(byId.size!==IDS.length)throw new RangeError("Nine grahas required");
 const groups=[];
 for(let rashi=1;rashi<=12;rashi++){
  const grahas=IDS.filter(id=>byId.get(id).rashi===rashi);
  if(grahas.length<2)continue;
  const pairs=[];
  for(let i=0;i<grahas.length;i++)for(let j=i+1;j<grahas.length;j++){
   const a=grahas[i],b=grahas[j],d=Math.abs(byId.get(a).longitude-byId.get(b).longitude);
   pairs.push({a,b,separationDegrees:Math.min(d,360-d)});
  }
  groups.push({rashi,grahas,pairs});
 }
 return {method:"D1-same-sign-v1",groups};
}
