import {atomicTimeOffset} from "./time-scales.mjs";
// Source: https://maia.usno.navy.mil/ser7/tai-utc.dat
// [effective MJD, base TAI-UTC seconds, reference MJD, seconds/day].
// USNO table starts in 1961; do not extrapolate before its first row.
export const DRIFT_HISTORY=Object.freeze([
 [37300,1.422818,37300,.001296],[37512,1.372818,37300,.001296],
 [37665,1.845858,37665,.0011232],[38334,1.945858,37665,.0011232],
 [38395,3.240130,38761,.001296],[38486,3.340130,38761,.001296],
 [38639,3.440130,38761,.001296],[38761,3.540130,38761,.001296],
 [38820,3.640130,38761,.001296],[38942,3.740130,38761,.001296],
 [39004,3.840130,38761,.001296],[39126,4.313170,39126,.002592],
 [39887,4.213170,39126,.002592]
].map(Object.freeze));
const DAY=86400000,UNIX_MJD=40587;
export function historicalAtomicOffset(utc){
 if(!(utc instanceof Date)||!Number.isFinite(+utc))throw new TypeError("Valid UTC label required");
 const wholeDay=Math.floor(+utc/DAY),mjd=wholeDay+UNIX_MJD;
 const fraction=(+utc-wholeDay*DAY)/DAY;
 if(mjd>=41317)return atomicTimeOffset(utc);
 const row=DRIFT_HISTORY.findLast(r=>r[0]<=mjd);
 if(!row)throw new RangeError("Before reviewed USNO UTC drift history (1961)");
 const tai=row[1]+(mjd-row[2]+fraction)*row[3];
 return {taiMinusUtcSeconds:tai,ttMinusUtcSeconds:tai+32.184,source:"USNO historical TAI-UTC drift table; TT=TAI+32.184 s"};
}
// Ordinary UTC clock labels only; Date cannot represent fractional inserted
// or deleted labels on historical adjustment days. Civil-clock provenance
// is separate from this mathematical time-scale conversion.
export function createHistoricalUt1Provider(rows,{source}={}){
 if(typeof source!=="string"||!source.trim()||!Array.isArray(rows)||rows.length<2)throw new TypeError("Identified daily source required");
 const samples=rows.map((r,i)=>{
  if(!Number.isInteger(r?.mjd)||!Number.isFinite(r.dut1Seconds)||Math.abs(r.dut1Seconds)>2|| (i&&r.mjd!==rows[i-1].mjd+1))throw new RangeError("Invalid or missing historical EOP row");
  const ms=(r.mjd-UNIX_MJD)*DAY,tai=historicalAtomicOffset(new Date(ms)).taiMinusUtcSeconds;
  return {ms,tai,dut1:r.dut1Seconds,continuous:r.dut1Seconds-tai};
 });
 const first=samples[0].ms,last=samples.at(-1).ms;
 function at(utc){
  const atomic=historicalAtomicOffset(utc),ms=+utc;
  if(ms<first||ms>last)throw new RangeError("Outside historical observed EOP coverage");
  const index=Math.floor((ms-first)/DAY),a=samples[index];
  let dut1=a.dut1;
  if(ms!==a.ms){
   const b=samples[index+1];
   const elapsed=(ms-a.ms)/1000+atomic.taiMinusUtcSeconds-a.tai;
   const duration=DAY/1000+b.tai-a.tai;
   dut1=a.continuous+(b.continuous-a.continuous)*elapsed/duration+atomic.taiMinusUtcSeconds;
  }
  return {...atomic,ut1MinusUtcSeconds:dut1,deltaTSeconds:atomic.ttMinusUtcSeconds-dut1,ut1Approximation:false,timeSource:atomic.source+"; "+source+"; daily UT1-TAI interpolation"};
 }
 return Object.freeze({at,firstUtc:new Date(first).toISOString(),lastUtc:new Date(last).toISOString()});
}
