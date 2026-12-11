import test from "node:test";
import assert from "node:assert/strict";
import {createChartEngine} from "../src/chart-engine.mjs";
const utc=new Date("2026-01-01T00:00:00Z");
const observer={latitude:29.5828,longitude:80.2182};
const pos={sidereal:42,rashi:2,nakshatra:4,pada:1};
let calls=0;
const core={at:(date,offset)=>{calls++;return {ttDaysSinceJ2000:(+date-Date.UTC(2000,0,1,12)+offset*1000)/86400000,ayanamsa:24,position:()=>pos}}};
const astronomy={AstroTime:{FromTerrestrialTime:tt=>({tt,ut:tt-70/86400})},SiderealTime:()=>8,e_tilt:()=>({tobl:23.44})};
const calculateChart=createChartEngine({astronomy,core});
const input={utc,ttMinusUtcSeconds:69.184,ut1MinusUtcSeconds:0.1,observer,nodeModel:"Mean",timeSource:"synthetic fixture"};
test("single shared epoch supplies grahas and lagna in same frame",()=>{
 calls=0;
 const r=calculateChart(input);
 assert.equal(calls,1);assert.equal(r.graha.length,9);assert.ok(r.lagna);
 assert.equal(r.frames.ayanamsaDegrees,24);assert.ok(r.graha.every(g=>g.house>=1&&g.house<=12));
 assert.equal(r.observer.elevationMeters,null);
});
test("UT1 adjustment changes GAST without changing TT or graha positions",()=>{
 const a=calculateChart(input),b=calculateChart({...input,ut1MinusUtcSeconds:1.1});
 assert.ok(Math.abs((b.frames.greenwichApparentSiderealDegrees-a.frames.greenwichApparentSiderealDegrees)*3600-15*1.00273781191135448)<0.001);
 assert.equal(a.frames.ttDaysSinceJ2000,b.frames.ttDaysSinceJ2000);
 assert.equal(a.graha[0].longitude,b.graha[0].longitude);
});
test("missing time source or offset and inconsistent TT reject",()=>{
 for(const patch of [{timeSource:""},{ut1MinusUtcSeconds:undefined},{ttMinusUtcSeconds:NaN},{observer:{latitude:90,longitude:0}}])
  assert.throws(()=>calculateChart({...input,...patch}));
 const bad=createChartEngine({astronomy,core:{at:()=>({...core.at(utc,69.184),ttDaysSinceJ2000:0})}});
 assert.throws(()=>bad(input));
});
