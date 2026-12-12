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
