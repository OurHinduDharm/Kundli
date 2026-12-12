import {historicalAtomicOffset} from "./pre1972-time.mjs";

// McCarthy & Babcock (1986), USNO historic_deltat.data.
// Decimal-year epochs map to fractions of the actual Gregorian year.
// Interpolation is an explicit approximation, not a measured daily value.
function epoch(y){
 const year=Math.floor(y),start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
 return start+(y-year)*(end-start);
}
export function parseHistoricalDeltaT(text){
 if(typeof text!=="string")throw new TypeError("Historical Delta T text required");
 const lines=text.trim().split(/\r?\n/);
 if(!/Year\s+TDT-UT1\s+error\s+LOD\s+error/.test(lines[0])||!/^\s*\(s\)\s+\(s\)\s+\(ms\)\s+\(ms\)\s*$/.test(lines[1]))throw new RangeError("Unrecognized USNO header");
 const result=[];
 let previous=null;
 for(const line of lines.slice(2)){
  if(!line.trim())continue;
  const fields=line.trim().split(/\s+/);
  if(fields.length!==5||fields.some(v=>!/^[-+]?\d+(?:\.\d+)?$/.test(v)))throw new RangeError("Invalid historical Delta T row");
  const [year,deltaTSeconds,sourceErrorSeconds]=fields.map(Number);
  if(!Number.isFinite(deltaTSeconds)||!Number.isFinite(sourceErrorSeconds)||sourceErrorSeconds<0||!Number.isInteger(year*2)||(previous!==null&&year!==previous+.5))throw new RangeError("Invalid or missing historical epoch");
  previous=year;
  if(year>=1899.5&&year<=1962)result.push({year,deltaTSeconds,sourceErrorSeconds});
 }
 if(result.length!==126||result[0].year!==1899.5||result.at(-1).year!==1962)throw new RangeError("Historical coverage incomplete");
 return result;
}
export function createHistoricalDeltaTProvider(rows,{source}={}){
 if(typeof source!=="string"||!source.trim()||!Array.isArray(rows)||rows.length!==126)throw new TypeError("Complete identified historical source required");
 const samples=rows.map((r,i)=>{
  if(r?.year!==1899.5+i*.5||!Number.isFinite(r.deltaTSeconds)||!Number.isFinite(r.sourceErrorSeconds)||r.sourceErrorSeconds<0)throw new RangeError("Invalid historical row");
  return {...r,ms:epoch(r.year)};
 });
 const start=samples[0].ms,end=samples.at(-1).ms;
 function deltaTAt(ut1Label){
  if(!(ut1Label instanceof Date)||!Number.isFinite(+ut1Label)||+ut1Label<start||+ut1Label>end)throw new RangeError("Outside historical Delta T model");
  const ms=+ut1Label;
  const i=samples.findLastIndex(r=>r.ms<=ms);
  const a=samples[i],b=samples[i+1]??a;
  const f=b===a?0:(ms-a.ms)/(b.ms-a.ms);
  return {deltaTSeconds:a.deltaTSeconds+(b.deltaTSeconds-a.deltaTSeconds)*f,
    sourceEndpointErrorSeconds:Math.max(a.sourceErrorSeconds,b.sourceErrorSeconds),
    interpolation:"linear between half-year epochs"};
 }
 function at(label){
  if(!(label instanceof Date)||!Number.isFinite(+label)||+label<start||+label>=end)throw new RangeError("Outside pre-1962 model");
  if(+label<Date.UTC(1961,0,1)){
   // A converted historical civil time is treated as a UT1-like label.
   // These field names describe offsets to the supplied label, not modern UTC.
   const d=deltaTAt(label);
   return {...d,ttMinusUtcSeconds:d.deltaTSeconds,ut1MinusUtcSeconds:0,ut1Approximation:true,
    clockConvention:"historical civil label treated as UT1",timeSource:source+"; historical Delta T interpolation; civil label treated as UT1"};
  }
  // 1961: known UTC drift, but no daily C04. Derive UT1 using Delta T.
  const atomic=historicalAtomicOffset(label);
  let d=deltaTAt(label),dut1=atomic.ttMinusUtcSeconds-d.deltaTSeconds;
  // Refine interpolation at the estimated UT1 instant; source uncertainty
  // is much greater than the sub-millisecond numerical correction.
  const shifted=new Date(+label+dut1*1000);
  if(+shifted>=start&&+shifted<=end){d=deltaTAt(shifted);dut1=atomic.ttMinusUtcSeconds-d.deltaTSeconds;}
  return {...atomic,...d,ut1MinusUtcSeconds:dut1,ut1Approximation:true,
   clockConvention:"historical UTC drift; reconstructed UT1",timeSource:source+"; USNO UTC drift; reconstructed UT1"};
 }
 return Object.freeze({at,deltaTAt,firstLabel:new Date(start).toISOString(),endLabelExclusive:new Date(end).toISOString()});
}
