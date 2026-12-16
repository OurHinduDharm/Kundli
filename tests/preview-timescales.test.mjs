import test from "node:test";
import assert from "node:assert/strict";
import {encodeDailyDut1} from "../src/compact-dut1.mjs";
import {createPreviewTimeProvider} from "../src/preview-timescales.mjs";
const bytes=encodeDailyDut1([{mjd:41317,dut1Seconds:0.1},{mjd:41318,dut1Seconds:0.2}]);
const manifest={source:"synthetic fixture",sha256:"a".repeat(64),compactSha256:"b".repeat(64),firstUtc:"1972-01-01T00:00:00.000Z",lastUtc:"1972-01-02T00:00:00.000Z",observedRows:2,compactBytes:bytes.length};
test("observed and interpolated historical birth times use actual historical TT offset",()=>{
 const p=createPreviewTimeProvider(bytes,manifest);
 const t=p.at(new Date("1972-01-01T12:00:00Z"));
 assert.equal(t.ttMinusUtcSeconds,42.184);
 assert.ok(Math.abs(t.ut1MinusUtcSeconds-0.15)<1e-12);
 assert.equal(t.ut1Approximation,false);
 assert.equal(p.at(new Date(manifest.lastUtc)).ut1Approximation,false);
});
test("recent tail explicitly approximates UT1 and fails closed outside bounds",()=>{
 const p=createPreviewTimeProvider(bytes,manifest);
 assert.equal(p.at(new Date("1972-01-02T00:00:01Z")).ut1Approximation,true);
 assert.throws(()=>p.at(new Date("1971-12-31T23:59:59Z")));
 assert.throws(()=>p.at(new Date(p.endUtcExclusive)));
});
test("snapshot identity and coverage mismatch rejected",()=>{
 assert.throws(()=>createPreviewTimeProvider(bytes,{...manifest,observedRows:3}));
 assert.throws(()=>createPreviewTimeProvider(bytes,{...manifest,sha256:"z".repeat(64)}));
});

test("all historical preview time regimes join without silently using modern UTC",()=>{
 const earlyRows=Array.from({length:3653},(_,i)=>({mjd:37665+i,dut1Seconds:i===3652?0.1:0.05}));
 const early=encodeDailyDut1(earlyRows,{historical:true});
 const m={source:"synthetic early fixtures",c04Sha256:manifest.sha256,compactSha256:"c".repeat(64),deltaTSha256:"d".repeat(64),
  observedRows:earlyRows.length,compactBytes:early.length,
  deltaTRows:Array.from({length:126},(_,i)=>({year:1899.5+i/2,deltaTSeconds:20+i/10,sourceErrorSeconds:0.2}))};
 const p=createPreviewTimeProvider(bytes,manifest,early,m);
 const old=p.at(new Date("1900-01-01T12:00:00Z"));
 assert.match(old.clockConvention,/treated as UT1/);
 assert.equal(old.ut1MinusUtcSeconds,0);
 assert.equal(old.ttMinusUtcSeconds,old.deltaTSeconds);
 assert.match(p.at(new Date("1961-07-01T12:00:00Z")).clockConvention,/reconstructed UT1/);
 assert.equal(p.at(new Date("1962-01-01T12:00:00Z")).ut1Approximation,false);
 assert.equal(p.at(new Date("1971-12-31T23:59:59Z")).ut1Approximation,false);
 assert.equal(p.at(new Date("1972-01-01T00:00:00Z")).ttMinusUtcSeconds,42.184);
 assert.throws(()=>createPreviewTimeProvider(bytes,manifest,early,{...m,c04Sha256:"e".repeat(64)}));
});

test("recent coverage derives from reviewed leap horizon and audited snapshot, not December 13",()=>{
 const DAY=86400000,start=41317;
 for(const [last,expected] of [["2026-11-11","2026-12-26"],["2026-12-01","2027-01-15"],["2027-06-01","2027-06-28"]]){
  const end=Date.parse(last+"T00:00:00Z")/DAY+40587;
  const rows=Array.from({length:end-start+1},(_,i)=>({mjd:start+i,dut1Seconds:0.1}));
  const data=encodeDailyDut1(rows);
  const p=createPreviewTimeProvider(data,{...manifest,lastUtc:last+"T00:00:00.000Z",observedRows:rows.length,compactBytes:data.length});
  assert.equal(p.endUtcExclusive,expected+"T00:00:00.000Z");
  assert.equal(p.at(new Date(last+"T00:00:01Z")).ut1Approximation,true);
  if(last==="2026-12-01")assert.equal(p.at(new Date("2027-01-01T06:30:00Z")).ttMinusUtcSeconds,69.184);
  assert.throws(()=>p.at(new Date(p.endUtcExclusive)));
 }
});
