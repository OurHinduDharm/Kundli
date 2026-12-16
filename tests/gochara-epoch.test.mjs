import test from "node:test";
import assert from "node:assert/strict";
import {gocharaEpoch,buildGocharaSnapshot} from "../src/gochara-epoch.mjs";
test("daily gochara uses noon IST = 06:30 UTC on every day, no observer",()=>{
 let count=0;
 for(let ms=Date.UTC(2026,0,1);ms<Date.UTC(2041,0,1);ms+=86400000){
  const date=new Date(ms).toISOString().slice(0,10),e=gocharaEpoch(date);
  assert.equal(+e.utc,ms+23400000);
  assert.equal(e.ttMinusUtcSeconds,69.184);
  assert.equal(e.planned,date>="2027-06-28");
  count++;
 }
 assert.equal(count,5479);
});
test("invalid dates and out of range normalized dates are rejected",()=>{
 for(const d of ["2026-02-29","2027-02-30","2040-04-31","2025-12-31","2041-01-01","2026-2-01",null])assert.throws(()=>gocharaEpoch(d));
 assert.equal(gocharaEpoch("2028-02-29").utc.toISOString(),"2028-02-29T06:30:00.000Z");
});
test("snapshot passes precisely the reviewed epoch and explicit node convention",()=>{
 const requested=[];
 const core={at(utc,tt){requested.push([utc.toISOString(),tt]);return {position(){return {sidereal:1,rashi:1,nakshatra:1,pada:1}}}}};
 const s=buildGocharaSnapshot({core,date:"2040-12-31",nodeModel:"True"});
 assert.deepEqual(requested,[["2040-12-31T06:30:00.000Z",69.184]]);
 assert.equal(s.chart.nodeModel,"True");
 assert.equal(s.chart.lagna,null);
 assert.equal(s.planned,true);
});
