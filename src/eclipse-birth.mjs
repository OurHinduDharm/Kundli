// BPHS 91.1–2 concerns birth during an actual solar/lunar eclipse.
// Provider-native contact/horizon calculation; independent contact audit pending.
const DAY=86400000, GUARD=2/1440, HORIZON_GUARD=1;
function interval(t,start,end,altitude){
 if(![t,start,end].every(Number.isFinite)||!(start<end))throw new RangeError("Invalid eclipse contact interval");
 const near=Math.min(Math.abs(t-start),Math.abs(t-end))<=GUARD;
 if(!near&&(t<start||t>end))return "absent";
 const alt=altitude();
 if(!Number.isFinite(alt))throw new RangeError("Invalid horizon altitude");
 if(near||Math.abs(alt)<=HORIZON_GUARD)return "boundary";
 return alt>0?"present":"below-horizon";
}
export function analyzeEclipseBirth({chart,observer,astronomy}){
 const birth=Date.parse(chart?.utc),tt=chart?.frames?.ttDaysSinceJ2000;
 if(!Number.isFinite(birth)||!Number.isFinite(tt)||!Number.isFinite(observer?.latitude)||!Number.isFinite(observer?.longitude)||!astronomy)throw new TypeError("Resolved birth and eclipse provider required");
 // Contact windows around the nearest eclipse cannot span two days.
 // A short global prefilter avoids searching years for a local solar event on ordinary dates.
 const from=new Date(birth-2*DAY);
 const model="Astronomy Engine native eclipse/rotation model; birth TT from chart; sea-level standard horizon, independent contact audit pending";
 const common={source:"बृहत्पाराशर होराशास्त्र 91.1–2",model,scope:"वास्तविक ग्रहणकाल का खगोलीय विचार; पारंपरिक शान्ति प्रकरण का संदर्भ, निश्चित अशुभ फल नहीं।"};
 function altitude(body){
  const o=new astronomy.Observer(observer.latitude,observer.longitude,0);
  const time=astronomy.AstroTime.FromTerrestrialTime(tt);
  const e=astronomy.Equator(body,time,o,true,true);
  return astronomy.Horizon(time,o,e.ra,e.dec,"normal").altitude;
 }
 function safe(id,f){
  try{return {id,...f()};}catch{return {id,status:"unavailable"};}
 }
 const solar=safe("solar",()=>{
  const global=astronomy.SearchGlobalSolarEclipse(from),peak=global?.peak?.tt;
  if(!Number.isFinite(peak))throw new RangeError("Invalid global eclipse");
  if(Math.abs(peak-tt)>2)return {status:"absent"};
  const o=new astronomy.Observer(observer.latitude,observer.longitude,0),local=astronomy.SearchLocalSolarEclipse(from,o);
  const start=local?.partial_begin?.time,end=local?.partial_end?.time;
  let alt=null;
  const status=interval(tt,start?.tt,end?.tt,()=>alt=altitude("Sun"));
  return status==="absent"?{status}:{status,kind:local.kind,startMs:+start.date,endMs:+end.date,altitude:alt};
 });
 const lunar=safe("lunar",()=>{
  const event=astronomy.SearchLunarEclipse(from),peak=event?.peak?.tt;
  if(!Number.isFinite(peak)||!Number.isFinite(event.sd_partial)||!Number.isFinite(event.sd_penum)||event.sd_partial<0||event.sd_penum<=0)throw new RangeError("Invalid lunar eclipse");
  const penumbral=Math.abs(tt-peak)<=event.sd_penum/1440;
  // Explicit convention: main shadow only for the classical screening.
  if(event.sd_partial===0)return {status:"absent",penumbral};
  const half=event.sd_partial/1440;
  let alt=null;
  const status=interval(tt,peak-half,peak+half,()=>alt=altitude("Moon"));
  return status==="absent"?{status,penumbral}:{status,kind:event.kind,penumbral,startMs:+event.peak.date-event.sd_partial*60000,endMs:+event.peak.date+event.sd_partial*60000,altitude:alt};
 });
 return {...common,solar,lunar,contactGuardSeconds:120,horizonGuardDegrees:HORIZON_GUARD,guardScope:"Operational review margins, not certified error bounds."};
}
