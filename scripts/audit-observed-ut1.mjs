import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {parseC04Daily,createObservedUt1Provider} from "../src/observed-ut1.mjs";
import {encodeDailyDut1,decodeDailyDut1} from "../src/compact-dut1.mjs";
import {LEAP_HISTORY} from "../src/time-scales.mjs";

const [file,source,compactOutput]=process.argv.slice(2);
if(!file||!source)throw new Error("Usage: node scripts/audit-observed-ut1.mjs FILE SOURCE");
const bytes=readFileSync(file);
const sha256=createHash("sha256").update(bytes).digest("hex");
const rows=parseC04Daily(bytes.toString("utf8"));
const provider=createObservedUt1Provider(rows,{source:source+"; sha256="+sha256});
const ms=mjd=>(mjd-40587)*86400000;
assert.equal(provider.firstUtc,"1972-01-01T00:00:00.000Z");
assert.ok(Date.parse(provider.lastUtc)>=Date.parse("2026-11-11"),"Unexpectedly short source coverage");
let maxDailyDeltaTChange=0,maxAbsDut1=0;
for(let i=0;i<rows.length;i++){
 const row=rows[i],t=ms(row.mjd);
 const actual=provider.at(new Date(t));
 assert.equal(actual.ut1MinusUtcSeconds,row.dut1Seconds);
 assert.equal(actual.ut1Approximation,false);
 maxAbsDut1=Math.max(maxAbsDut1,Math.abs(row.dut1Seconds));
 if(i===0)continue;
 const previous=rows[i-1];
 assert.equal(row.mjd-previous.mjd,1,"Missing daily observation");
 const a=provider.at(new Date(t-86400000));
 const midpoint=provider.at(new Date(t-43200000));
 assert.ok(Math.abs(midpoint.ut1MinusUtcSeconds)<=0.9);
 const change=Math.abs(actual.deltaTSeconds-a.deltaTSeconds);
 maxDailyDeltaTChange=Math.max(maxDailyDeltaTChange,change);
 // Broad sanity gate, not an estimate of interpolation accuracy.
 assert.ok(change<0.02,"Unphysical daily Delta T discontinuity near "+new Date(t).toISOString());
}
const leaps=[];
for(const entry of LEAP_HISTORY.slice(1)){
 if(entry.ms> Date.parse(provider.lastUtc))continue;
 const before=provider.at(new Date(entry.ms-1));
 const after=provider.at(new Date(entry.ms));
 const difference=Math.abs(after.deltaTSeconds-before.deltaTSeconds);
 assert.ok(difference<0.00001,"Leap boundary discontinuity: "+entry.date);
 leaps.push({date:entry.date,dut1Before:before.ut1MinusUtcSeconds,dut1After:after.ut1MinusUtcSeconds,deltaTDiscontinuitySeconds:difference});
}
assert.equal(leaps.length,27);
assert.throws(()=>provider.at(new Date(Date.parse(provider.lastUtc)+1)));
const compact=encodeDailyDut1(rows);
assert.deepEqual(decodeDailyDut1(compact),rows,"Lossless source round-trip");
const compactSha256=createHash("sha256").update(compact).digest("hex");
if(compactOutput)writeFileSync(compactOutput,compact);
console.log(JSON.stringify({source,sha256,compactBytes:compact.byteLength,compactSha256,compactFormat:"OHD1 daily DUT1 signed 1e-7 seconds",bytes:bytes.length,observedRows:rows.length,firstUtc:provider.firstUtc,lastUtc:provider.lastUtc,maxAbsDut1,maxDailyDeltaTChange,leapBoundaries:leaps,limitations:"Source ingestion and continuity sanity checks only; not independent lagna or subdaily precision validation."},null,2));
