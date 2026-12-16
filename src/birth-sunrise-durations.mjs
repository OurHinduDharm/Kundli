// Fixed civil-time ghati/pala: 24 min and 24 sec. See research/birth-sunrise-durations.md.
// Not an unequal 30-ghati daytime/30-ghati nighttime muhurta clock.
const HOUR=3600000, PALA=24000;
export function ghatiPala(ms){
 if(!Number.isFinite(ms)||ms<0)throw new RangeError("Nonnegative elapsed duration required");
 const n=Math.round(ms/PALA);
 return {ghati:Math.floor(n/60),pala:n%60};
}
export function birthSunriseDurations({utc,vara,findSunrise,findSunset}){
 if(!(utc instanceof Date)||!Number.isFinite(+utc)||typeof findSunrise!=="function"||typeof findSunset!=="function")throw new TypeError("Resolved birth and rise/set provider required");
 if(!vara?.available)return {available:false};
 const rise=vara.sunriseMs;
 if(!Number.isFinite(rise)||rise>+utc||+utc-rise>30*HOUR)throw new RangeError("Invalid preceding sunrise");
 const nextEvent=(find)=>{
  const start=rise+60000,days=1.5;
  const event=find(new Date(start),days);
  if(event===null)return null;
  if(!(event instanceof Date)||!Number.isFinite(+event)||+event<start||+event>start+days*24*HOUR)throw new RangeError("Invalid rise/set event");
  return +event;
 };
 const set=nextEvent(findSunset),next=nextEvent(findSunrise);
 if(set===null||next===null||!(rise<set&&set<next)||+utc>=next||next-rise<20*HOUR||next-rise>28*HOUR)return {available:false};
 return {available:true,method:"standard-horizon-fixed-ghati-pala",sunriseMs:rise,sunsetMs:set,nextSunriseMs:next,
  dinamana:ghatiPala(set-rise),ratrimana:ghatiPala(next-set),ishtakala:ghatiPala(+utc-rise)};
}
