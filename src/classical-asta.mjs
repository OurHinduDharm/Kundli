// Traditional horoscope longitude-proximity convention.
// Limits: Brihat Jataka, Ayurdaya, verse 2, translator's note (f).
// Compare Surya Siddhanta IX.6–8 and X.1: those are degrees of time,
// not ecliptic longitude. This is NOT a local heliacal visibility model.
// No strength reduction, war decision, or predicted outcome is implied.
export const ASTA_LIMITS=Object.freeze({
 Moon:Object.freeze({direct:12,retrograde:12}),
 Mars:Object.freeze({direct:17,retrograde:17}),
 Mercury:Object.freeze({direct:14,retrograde:12}),
 Jupiter:Object.freeze({direct:11,retrograde:11}),
 Venus:Object.freeze({direct:10,retrograde:8}),
 Saturn:Object.freeze({direct:15,retrograde:15})
});
function requireLongitude(x){
 if(!Number.isFinite(x)||x<0||x>=360)throw new RangeError("Unrounded longitude in [0,360) required");
}
export function classicalAsta(id,sunLongitude,longitude,{retrograde=null}={}){
 if(!Object.hasOwn(ASTA_LIMITS,id))throw new RangeError("Six non-solar classical grahas only");
 requireLongitude(sunLongitude);requireLongitude(longitude);
 if(retrograde!==null&&typeof retrograde!=="boolean")throw new TypeError("Explicit motion or null required");
 const d=Math.abs(longitude-sunLongitude),separationDegrees=Math.min(d,360-d);
 const {direct,retrograde:retro}=ASTA_LIMITS[id];
 const limits=direct===retro?[direct]:retrograde===null?[retro,direct]:[retrograde?retro:direct];
 const states=limits.map(limit=>separationDegrees===limit?"boundary":separationDegrees<limit?"asta":"not-asta");
 const status=states.every(s=>s===states[0])?states[0]:"indeterminate";
 return {id,method:"brihat-jataka-ayurdaya-note-longitude-v1",status,separationDegrees,
  limitDegrees:limits.length===1?limits[0]:null,possibleLimitsDegrees:limits,
  retrograde,scope:"Traditional longitude proximity only; not heliacal visibility."};
}
export function analyzeClassicalAsta(chart){
 if(!Array.isArray(chart?.graha))throw new TypeError("Calculated grahas required");
 const byId=new Map();
 for(const g of chart.graha){
  if(!g||typeof g.id!=="string"||byId.has(g.id))throw new RangeError("Invalid or duplicate graha");
  byId.set(g.id,g);
 }
 const sun=byId.get("Sun");requireLongitude(sun?.longitude);
 return Object.keys(ASTA_LIMITS).map(id=>{
  const g=byId.get(id);if(!g)throw new RangeError("Missing graha: "+id);
  if(g.speed!==undefined&&g.speed!==null&&!Number.isFinite(g.speed))throw new RangeError("Invalid speed");
  if(g.retrograde!==undefined&&g.retrograde!==null&&typeof g.retrograde!=="boolean")throw new TypeError("Invalid retrograde flag");
  if(Number.isFinite(g.speed)&&g.speed!==0&&typeof g.retrograde==="boolean"&&g.retrograde!==(g.speed<0))throw new RangeError("Inconsistent motion");
  const retrograde=g.speed===0?null:g.retrograde??(Number.isFinite(g.speed)?g.speed<0:null);
  return classicalAsta(id,sun.longitude,g.longitude,{retrograde});
 });
}
