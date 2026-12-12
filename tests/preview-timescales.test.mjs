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
