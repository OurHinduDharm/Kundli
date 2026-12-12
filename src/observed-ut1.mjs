import {atomicTimeOffset, resolveTimeScales} from "./time-scales.mjs";

const DAY_MS=86400000, UNIX_MJD=40587;
const midnight=mjd=>(mjd-UNIX_MJD)*DAY_MS;

// Input: observed IERS C04 daily 0h UTC samples, already extracted
// from an identified source edition. Never mix predicted and observed rows.
// JavaScript Date cannot represent 23:59:60 itself.
export function createObservedUt1Provider(rows,{source}={}){
 if(typeof source!=="string"||!source.trim())throw new TypeError("Identified EOP source required");
 if(!Array.isArray(rows)||rows.length<2)throw new RangeError("At least two daily EOP rows required");
 const samples=rows.map((row,i)=>{
  if(!row||!Number.isInteger(row.mjd)||!Number.isFinite(row.dut1Seconds)||
     Math.abs(row.dut1Seconds)>0.9)throw new RangeError("Invalid observed EOP row "+i);
  const ms=midnight(row.mjd),tai=atomicTimeOffset(new Date(ms)).taiMinusUtcSeconds;
  return {ms,tai,dut1:row.dut1Seconds,continuous:row.dut1Seconds-tai};
 });
 for(let i=1;i<samples.length;i++){
  if(samples[i].ms<=samples[i-1].ms)throw new RangeError("EOP rows must be strictly increasing");
 }
 function at(utc){
  const atomic=atomicTimeOffset(utc),ms=+utc;
  if(ms<samples[0].ms||ms>samples.at(-1).ms)throw new RangeError("Outside observed EOP coverage");
  let lo=0,hi=samples.length-1;
  while(lo<hi){
   const mid=Math.ceil((lo+hi)/2);
   if(samples[mid].ms<=ms)lo=mid;else hi=mid-1;
  }
  const a=samples[lo];
  let dut1=a.dut1, method="observed midnight";
  if(ms!==a.ms){
   const b=samples[lo+1];
   if(!b||b.ms-a.ms!==DAY_MS)throw new RangeError("Missing adjacent daily EOP sample");
   // Interpolate UT1−TAI, not UT1−UTC, across leap discontinuities.
   // The elapsed TAI duration includes an inserted leap second.
   const elapsed=(ms-a.ms)/1000+atomic.taiMinusUtcSeconds-a.tai;
   const duration=(b.ms-a.ms)/1000+b.tai-a.tai;
   const fraction=elapsed/duration;
   dut1=a.continuous+(b.continuous-a.continuous)*fraction+atomic.taiMinusUtcSeconds;
   method="daily linear UT1−TAI interpolation";
  }
  return {...resolveTimeScales(utc,{dut1Seconds:dut1,dut1Source:source+"; "+method}),eopMethod:method};
 }
 return Object.freeze({at,firstUtc:new Date(samples[0].ms).toISOString(),
  lastUtc:new Date(samples.at(-1).ms).toISOString(),sampleCount:samples.length,source});
}
