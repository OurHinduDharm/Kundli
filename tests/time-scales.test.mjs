import test from "node:test";
import assert from "node:assert/strict";
import {atomicTimeOffset,resolveTimeScales,LEAP_HISTORY} from "../src/time-scales.mjs";
const t=x=>new Date(x);
test("1972 base and known historical offsets",()=>{
 for(const [date,tai,tt] of [["1972-01-01",10,42.184],["1980-01-01",19,51.184],["1995-01-01",29,61.184],["2000-01-01",32,64.184],["2010-01-01",34,66.184],["2026-12-12",37,69.184],["2027-01-01",37,69.184],["2027-06-27T23:59:59Z",37,69.184]]){
  const r=atomicTimeOffset(t(date));assert.equal(r.taiMinusUtcSeconds,tai);assert.ok(Math.abs(r.ttMinusUtcSeconds-tt)<1e-10);
 }
});
test("all 27 leap transitions use the incoming offset at effective midnight",()=>{
 assert.equal(LEAP_HISTORY.length,28);
 for(const e of LEAP_HISTORY.slice(1)){
  assert.equal(atomicTimeOffset(new Date(e.ms-1)).taiMinusUtcSeconds,e.taiMinusUtcSeconds-1);
  assert.equal(atomicTimeOffset(new Date(e.ms)).taiMinusUtcSeconds,e.taiMinusUtcSeconds);
 }
});
test("unknown historical or future offsets fail rather than extrapolate",()=>{
 for(const date of ["1900-01-01","1971-12-31T23:59:59Z","2027-06-28","2040-01-01","invalid"])assert.throws(()=>atomicTimeOffset(t(date)));
 assert.throws(()=>atomicTimeOffset("2000-01-01"));
});
test("UT1 requires independent labelled input; Delta T identity",()=>{
 const r=resolveTimeScales(t("2000-01-01"),{dut1Seconds:0.25,dut1Source:"synthetic witness"});
 assert.equal(r.ut1MinusUtcSeconds,0.25);assert.ok(Math.abs(r.deltaTSeconds-63.934)<1e-10);
 assert.equal(r.ut1Approximation,false);
 for(const x of [{},{dut1Seconds:0},{dut1Seconds:1,dut1Source:"test"},{dut1Seconds:0,dut1Source:" "},{approximateUt1:true,dut1Seconds:0}])assert.throws(()=>resolveTimeScales(t("2000-01-01"),x));
});
test("UTC approximation only by explicit choice",()=>{
 const r=resolveTimeScales(t("2026-01-01"),{approximateUt1:true});
 assert.equal(r.ut1MinusUtcSeconds,0);assert.equal(r.ut1Approximation,true);
 assert.equal(r.deltaTSeconds,r.ttMinusUtcSeconds);assert.match(r.timeSource,/approximation/);
});
