import test from "node:test";
import assert from "node:assert/strict";
import {ghatiPala,birthSunriseDurations} from "../src/birth-sunrise-durations.mjs";
const H=3600000,rise=Date.UTC(2026,11,17,1),set=rise+11*H,next=rise+24*H+24000;
const vara={available:true,sunriseMs:rise};
const run=(ms,over={})=>birthSunriseDurations({utc:new Date(ms),vara,findSunrise:()=>new Date(next),findSunset:()=>new Date(set),...over});
test("fixed pala rounding, carry and invalid values",()=>{
 assert.deepEqual(ghatiPala(H),{ghati:2,pala:30});
 assert.deepEqual(ghatiPala(1440000-1000),{ghati:1,pala:0});
 assert.deepEqual(ghatiPala(0),{ghati:0,pala:0});
 for(const v of [-1,Infinity,NaN])assert.throws(()=>ghatiPala(v));
});
test("day/night and elapsed birth time from one sunrise cohort",()=>{
 const r=run(rise+6*H);
 assert.deepEqual(r.dinamana,{ghati:27,pala:30});
 assert.deepEqual(r.ratrimana,{ghati:32,pala:31});
 assert.deepEqual(r.ishtakala,{ghati:15,pala:0});
 assert.deepEqual(run(rise).ishtakala,{ghati:0,pala:0});
 assert.deepEqual(run(rise+22*H).ishtakala,{ghati:55,pala:0});
 assert.deepEqual(run(set).ishtakala,r.dinamana);
 assert.equal(run(next).available,false);
});
test("unavailable polar or inconsistent events cannot become fabricated durations",()=>{
 assert.equal(run(rise,{vara:{available:false}}).available,false);
 assert.equal(run(rise,{findSunset:()=>null}).available,false);
 assert.equal(run(rise,{findSunrise:()=>null}).available,false);
 assert.equal(run(rise,{findSunset:()=>new Date(next+H)}).available,false);
 assert.throws(()=>run(rise,{findSunset:()=>new Date(rise-1)}));
 assert.throws(()=>run(rise-1));
});
