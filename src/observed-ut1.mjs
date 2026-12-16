import {atomicTimeOffset, resolveTimeScales,VALID_UNTIL_EXCLUSIVE} from "./time-scales.mjs";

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

// IERS EOP 20-series C04 0h UTC ASCII format (21 columns).
// https://datacenter.iers.org/versionMetadata.php?filename=latestVersionMeta/254_EOP_C04_20u24.62-NOW254.txt
// Use the source's UT1−UTC column in seconds, not milliseconds.
// Reject malformed input; exclude pre-1972 and unreviewed future epochs.
const reviewedLastYear=new Date(Date.parse(VALID_UNTIL_EXCLUSIVE)-1).getUTCFullYear();
export function parseC04Daily(text,{firstYear=1972,lastYear=reviewedLastYear}={}){
 if(!Number.isInteger(firstYear)||!Number.isInteger(lastYear)||firstYear<1962||lastYear>reviewedLastYear||firstYear>lastYear)throw new RangeError("Unsupported C04 extraction range");
 if(typeof text!=="string")throw new TypeError("C04 text required");
 const rows=[];
 let previous=null;
 for(const [i,raw] of text.split(/\r?\n/).entries()){
  const line=raw.trim();
  if(!line||line.startsWith("#"))continue;
  const fields=line.split(/\s+/);
  if(fields.length!==21||fields.some(x=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(x)))
   throw new RangeError("Unexpected C04 format on line "+(i+1));
  const n=fields.map(Number);
  if(n.some(x=>!Number.isFinite(x)))throw new RangeError("Invalid C04 value");
  const [year,month,day,hour,mjd,,,dut1Seconds]=n;
  const d=new Date(midnight(mjd));
  if(!Number.isInteger(mjd)||hour!==0||d.getUTCFullYear()!==year||
    d.getUTCMonth()+1!==month||d.getUTCDate()!==day||
    (previous!==null&&mjd<=previous))throw new RangeError("Inconsistent C04 daily epoch");
  previous=mjd;
  if(year>=firstYear&&year<=lastYear&&+d<Date.parse(VALID_UNTIL_EXCLUSIVE))rows.push({mjd,dut1Seconds});
 }
 if(rows.length<2)throw new RangeError("No supported daily C04 coverage");
 return rows;
}
