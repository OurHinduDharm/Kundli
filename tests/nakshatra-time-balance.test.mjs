import test from "node:test";
import assert from "node:assert/strict";
import {nakshatraTimeBalance} from "../src/nakshatra-time-balance.mjs";
import {buildVimshottari} from "../src/vimshottari.mjs";
const H=3600000,utc=new Date("2000-01-01T00:00:00Z"),birth=+utc;
const norm=x=>((x%360)+360)%360;
const provider=(fn,offset=()=>64)=>d=>({longitude:norm(fn((+d-birth)/H)),ttMinusUtcSeconds:offset(+d)});
test("constant speed Revati crosses 360 to Ashwini and gives expected fraction",()=>{
 const r=nakshatraTimeBalance({utc,sampleAt:provider(h=>355+h*0.5)});
 assert.equal(r.nakshatra,27);
 assert.ok(Math.abs(r.durationSeconds-96000)<0.002);
 assert.ok(Math.abs(r.elapsedFraction-0.625)<1e-8);
 assert.ok(Math.abs(r.elapsedFraction-r.arcFraction)<1e-8);
});
test("variable speed yields time fraction distinct from arc fraction",()=>{
 const r=nakshatraTimeBalance({utc,sampleAt:provider(h=>20+0.55*h+0.001*h*h)});
 assert.equal(r.nakshatra,2);
 assert.ok(Math.abs(r.arcFraction-0.5)<1e-10);
 assert.ok(Math.abs(r.elapsedFraction-r.arcFraction)>0.005);
 const timeline=buildVimshottari({utc,moonLongitude:20,yearDays:365.25,balanceMethod:"nakshatra-time",elapsedFraction:r.elapsedFraction});
 assert.ok(Math.abs(timeline.balanceYears-20*(1-r.elapsedFraction))<1e-10);
});
test("exact start belongs to incoming star and has zero elapsed fraction",()=>{
 const r=nakshatraTimeBalance({utc,sampleAt:provider(h=>h*0.55)});
 assert.equal(r.nakshatra,1);assert.equal(r.startMs,birth);assert.equal(r.elapsedFraction,0);
});
test("TT offset steps are included in elapsed physical seconds",()=>{
 const r=nakshatraTimeBalance({utc,sampleAt:provider(h=>20+h*0.5,ms=>ms<birth?63:64)});
 assert.ok(Math.abs(r.elapsedSeconds-(birth-r.startMs)/1000-1)<1e-8);
 assert.ok(Math.abs(r.durationSeconds-(r.endMs-r.startMs)/1000-1)<1e-8);
});
test("reject unavailable or nonphysical samples without substituting arc fraction",()=>{
 for(const sampleAt of [provider(()=>20),provider(h=>20-h*0.5),()=>({longitude:NaN,ttMinusUtcSeconds:64}),d=>{if(+d!==birth)throw Error("coverage");return {longitude:20,ttMinusUtcSeconds:64}}])assert.throws(()=>nakshatraTimeBalance({utc,sampleAt}));
});
