import test from "node:test";
import assert from "node:assert/strict";
import {gocharaEpoch,buildGocharaSnapshot,currentGocharaEpoch,buildCurrentGocharaSnapshot} from "../src/gochara-epoch.mjs";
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

test("public snapshot uses the actual instant and Indian civil date, not noon or a selected date",()=>{
 const instant=new Date("2027-01-01T18:45:12.345Z"),seen=[];
 const core={at(utc,tt){seen.push([utc.toISOString(),tt]);return {position(id,{speed}){assert.equal(speed,true);return {sidereal:1,rashi:1,nakshatra:1,pada:1,siderealSpeedDegPerDay:1};}}}};
 const s=buildCurrentGocharaSnapshot({core,now:instant,nodeModel:"Mean"});
 assert.deepEqual(seen,[[instant.toISOString(),69.184]]);
 assert.equal(s.date,"2027-01-02");
 assert.equal(s.chart.utc,instant.toISOString());
 assert.equal(s.chart.graha[0].speed,1);
 assert.equal(s.chart.nodeModel,"Mean");
 assert.notEqual(s.utc,instant);
});
test("current public coverage fails closed outside reviewed atomic time",()=>{
 for(const now of [new Date("2025-12-31T18:29:59Z"),new Date("2027-06-28T00:00:00Z"),new Date(NaN),null,"2027-01-01"])assert.throws(()=>currentGocharaEpoch(now));
 assert.equal(currentGocharaEpoch(new Date("2025-12-31T18:30:00Z")).date,"2026-01-01");
 assert.equal(currentGocharaEpoch(new Date("2027-06-27T23:59:59Z")).ttMinusUtcSeconds,69.184);
});
