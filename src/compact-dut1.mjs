// Compact daily IERS DUT1 representation. No ephemeris or predicted data.
// OHD1 magic, first MJD, count (uint32 LE), then signed 1e-7-second integers.
const MAGIC=0x3144484f, HEADER=12, SCALE=10000000;
import {VALID_UNTIL_EXCLUSIVE} from "./time-scales.mjs";
const FIRST=41317, LAST=Math.ceil(Date.parse(VALID_UNTIL_EXCLUSIVE)/86400000+40587)-1;
export function encodeDailyDut1(rows,{historical=false}={}){
 if(!Array.isArray(rows)||rows.length<2)throw new RangeError("At least two daily rows required");
 const first=rows[0]?.mjd, count=rows.length;
 if(!Number.isInteger(first)||first<(historical?37665:FIRST)||first+count-1>LAST)throw new RangeError("Outside reviewed UTC epochs");
 const bytes=new Uint8Array(HEADER+4*count), view=new DataView(bytes.buffer);
 view.setUint32(0,MAGIC,true);view.setUint32(4,first,true);view.setUint32(8,count,true);
 rows.forEach((r,i)=>{
  if(r?.mjd!==first+i||!Number.isFinite(r.dut1Seconds)||Math.abs(r.dut1Seconds)>0.9)throw new RangeError("Invalid or nonconsecutive daily row");
  const units=Math.round(r.dut1Seconds*SCALE);
  if(units/SCALE!==r.dut1Seconds)throw new RangeError("Source precision exceeds format; refusing rounding");
  view.setInt32(HEADER+4*i,units,true);
 });
 return bytes;
}
export function decodeDailyDut1(bytes,{historical=false}={}){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<HEADER)throw new TypeError("Invalid DUT1 binary");
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(view.getUint32(0,true)!==MAGIC)throw new RangeError("Unsupported DUT1 format");
 const first=view.getUint32(4,true),count=view.getUint32(8,true);
 if(count<2||first<(historical?37665:FIRST)||first+count-1>LAST||bytes.byteLength!==HEADER+4*count)throw new RangeError("Invalid DUT1 coverage or length");
 return Array.from({length:count},(_,i)=>{
  const dut1Seconds=view.getInt32(HEADER+4*i,true)/SCALE;
  if(Math.abs(dut1Seconds)>0.9)throw new RangeError("Invalid encoded DUT1");
  return {mjd:first+i,dut1Seconds};
 });
}
