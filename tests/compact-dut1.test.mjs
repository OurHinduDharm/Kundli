import test from "node:test";
import assert from "node:assert/strict";
import {encodeDailyDut1,decodeDailyDut1} from "../src/compact-dut1.mjs";
const rows=[{mjd:57753,dut1Seconds:-0.4087129},{mjd:57754,dut1Seconds:0.591287}];
test("compact encoding preserves every source decimal and handles nonzero byte offsets",()=>{
 const b=encodeDailyDut1(rows);
 assert.equal(b.length,20);
 assert.deepEqual(decodeDailyDut1(b),rows);
 const padded=new Uint8Array(b.length+3);padded.set(b,3);
 assert.deepEqual(decodeDailyDut1(padded.subarray(3)),rows);
});
test("reject missing days, unsupported precision and invalid observations",()=>{
 for(const r of [[rows[0]],[rows[0],{...rows[1],mjd:57755}],[rows[0],{...rows[1],dut1Seconds:0.12345678}],[rows[0],{...rows[1],dut1Seconds:1}],[{mjd:41316,dut1Seconds:0},{mjd:41317,dut1Seconds:0}]])assert.throws(()=>encodeDailyDut1(r));
});
test("reject corrupt framing, out-of-range values and trailing bytes",()=>{
 const b=encodeDailyDut1(rows);
 assert.throws(()=>decodeDailyDut1(b.subarray(0,b.length-1)));
 assert.throws(()=>decodeDailyDut1(new Uint8Array(b.length+1)));
 const bad=b.slice();bad[0]=0;assert.throws(()=>decodeDailyDut1(bad));
 const val=b.slice();new DataView(val.buffer).setInt32(12,9000001,true);assert.throws(()=>decodeDailyDut1(val));
});

test("compact format uses the reviewed UTC horizon, including 2027",()=>{
 const mjd=date=>Date.parse(date)/86400000+40587;
 const rows=[{mjd:mjd("2027-06-26"),dut1Seconds:0.1},{mjd:mjd("2027-06-27"),dut1Seconds:0.2}];
 const b=encodeDailyDut1(rows);
 assert.deepEqual(decodeDailyDut1(b),rows);
 assert.throws(()=>encodeDailyDut1(rows.map(r=>({...r,mjd:r.mjd+1}))));
 const beyond=b.slice();new DataView(beyond.buffer).setUint32(4,rows[0].mjd+1,true);
 assert.throws(()=>decodeDailyDut1(beyond));
});
