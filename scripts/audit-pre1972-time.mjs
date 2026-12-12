import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {DRIFT_HISTORY,historicalAtomicOffset,createHistoricalUt1Provider} from "../src/pre1972-time.mjs";
import {parseC04Daily} from "../src/observed-ut1.mjs";
const [c04,usno,out]=process.argv.slice(2);
const raw=readFileSync(usno,"utf8");
const expected=raw.split(/\r?\n/).filter(l=>/^\s*196[1-8]\s/.test(l)).map(l=>{
 const m=l.match(/=JD\s+([\d.]+)\s+TAI-UTC=\s*([\d.]+)\s*S\s*\+\s*\(MJD\s*-\s*([\d.]+)\)\s*X\s*([\d.]+)\s*S/);
 if(!m)throw Error("Unexpected USNO format");
 return [Number(m[1])-2400000.5,...m.slice(2).map(Number)];
});
assert.deepEqual(DRIFT_HISTORY,expected);
const bytes=readFileSync(c04),rows=parseC04Daily(bytes.toString("utf8"),{firstYear:1962,lastYear:1972}).filter(r=>r.mjd<=41317);
const p=createHistoricalUt1Provider(rows,{source:"IERS C04 historical observations"});
assert.equal(p.firstUtc,"1962-01-01T00:00:00.000Z");
assert.equal(p.lastUtc,"1972-01-01T00:00:00.000Z");
assert.equal(rows.length,3653);
const samples=[],day=86400000;
let maxDailyDeltaTChange=0,maxAbsDut1=0,previous=null;
for(const r of rows){
 const ms=(r.mjd-40587)*day,t=p.at(new Date(ms));
 assert.equal(t.ut1MinusUtcSeconds,r.dut1Seconds);
 maxAbsDut1=Math.max(maxAbsDut1,Math.abs(t.ut1MinusUtcSeconds));
 if(previous!==null)maxDailyDeltaTChange=Math.max(maxDailyDeltaTChange,Math.abs(t.deltaTSeconds-previous));
 previous=t.deltaTSeconds;
 for(const offset of ms===Date.parse(p.lastUtc)?[0]:[0,43200000]){
  const utc=new Date(ms+offset),v=p.at(utc);
  samples.push({utc:utc.toISOString(),tai:v.taiMinusUtcSeconds,deltaT:v.deltaTSeconds});
 }
}
for(const r of [...DRIFT_HISTORY,[41317]]){
 const ms=(r[0]-40587)*day;
 for(const offset of [-1000,0,1000]){
  const utc=new Date(ms+offset);
  if(+utc<Date.UTC(1961,0,1))continue;
  samples.push({utc:utc.toISOString(),tai:historicalAtomicOffset(utc).taiMinusUtcSeconds});
 }
}
assert.ok(maxDailyDeltaTChange<0.03,"Investigate historical EOP continuity");
writeFileSync(out,JSON.stringify(samples));
console.log(JSON.stringify({USNORows:expected.length,observedRows:rows.length,firstUtc:p.firstUtc,lastUtc:p.lastUtc,maxDailyDeltaTChange,maxAbsDut1,atomicSamples:samples.length,c04Sha256:createHash("sha256").update(bytes).digest("hex"),usnoSha256:createHash("sha256").update(raw).digest("hex")},null,2));
