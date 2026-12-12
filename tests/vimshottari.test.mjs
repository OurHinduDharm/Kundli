import test from "node:test";
import assert from "node:assert/strict";
import {LORDS,YEARS,lunarArcBalance,buildVimshottari,activeDasha,activeDashaPeriods} from "../src/vimshottari.mjs";
const utc=new Date("2000-01-01T00:00:00Z"),day=86400000;
const build=x=>buildVimshottari({utc,moonLongitude:0,yearDays:365.25,balanceMethod:"lunar-arc",...x});
test("all 27 nakshatra boundaries and 120-year lord sequence",()=>{
 assert.equal(YEARS.reduce((a,b)=>a+b),120);
 for(let n=0;n<27;n++){
 const edge=n*360/27;
 assert.equal(lunarArcBalance(edge).nakshatra,n+1);
 assert.equal(lunarArcBalance(edge).lord,LORDS[n%9]);
 if(n>0)assert.equal(lunarArcBalance(edge-1e-10).nakshatra,n);
 }
});
test("birth exactly at Ashwini start gives full Ketu period",()=>{
 const t=build();assert.equal(t.balanceYears,7);assert.equal(t.periods.length,9);
 assert.equal(t.periods[0].endMs,+utc+7*365.25*day);
 assert.deepEqual(activeDasha(t,utc),{mahadasha:"Ketu",antardasha:"Ketu"});
});
test("birth halfway through Bharani starts Venus with ten years remaining",()=>{
 const t=build({moonLongitude:20});
 assert.equal(t.birthLord,"Venus");assert.ok(Math.abs(t.balanceYears-10)<1e-12);
 assert.ok(t.periods[0].fullStartMs<+utc);
 assert.equal(t.periods[0].antardashas[0].lord,"Rahu");
 assert.equal(t.periods[0].antardashas[0].startMs,+utc);
});
test("all periods and subdivisions contiguous and cover exactly 120 model years",()=>{
 for(const longitude of [0,0.001,20,73.3,179.999,359.999])for(const yearDays of [360,365.25,365.25636]){
 const t=build({moonLongitude:longitude,yearDays});let cursor=+utc;
 for(const p of t.periods){
 assert.equal(p.startMs,cursor);let sub=p.startMs;
 for(const a of p.antardashas){assert.equal(a.startMs,sub);assert.ok(a.endMs>a.startMs);sub=a.endMs;}
 assert.equal(sub,p.endMs);cursor=p.endMs;
 }
 assert.equal(cursor,t.horizonMs);assert.equal(cursor,+utc+120*yearDays*day);
 }
});
test("explicit time balance is supported without silently substituting longitude fraction",()=>{
 const t=build({moonLongitude:20,balanceMethod:"nakshatra-time",elapsedFraction:0.25});
 assert.equal(t.balanceYears,15);
 assert.equal(t.birthLord,"Venus");
});
test("incoming lord owns exact boundary; horizon excluded",()=>{
 const t=build(),end=t.periods[0].endMs;
 assert.equal(activeDasha(t,new Date(end-1)).mahadasha,"Ketu");
 assert.deepEqual(activeDasha(t,new Date(end)),{mahadasha:"Venus",antardasha:"Venus"});
 assert.equal(activeDasha(t,new Date(t.horizonMs)),null);
});
test("invalid or unspecified conventions and inputs rejected",()=>{
 for(const x of [{yearDays:undefined},{yearDays:0},{moonLongitude:360},{moonLongitude:-1},{balanceMethod:undefined},{balanceMethod:"nakshatra-time"},{elapsedFraction:0.2},{utc:new Date(NaN)}])assert.throws(()=>build(x));
});

test("active interval lookup preserves clipped birth start and exact subperiod boundaries",()=>{
 const t=build({moonLongitude:20}),m=t.periods[0],a=m.antardashas[0];
 const initial=activeDashaPeriods(t,utc);
 assert.equal(initial.mahadasha,m);assert.equal(initial.antardasha,a);
 assert.equal(initial.asOfMs,+utc);
 assert.equal(activeDashaPeriods(t,new Date(a.endMs-1)).antardasha,a);
 assert.equal(activeDashaPeriods(t,new Date(a.endMs)).antardasha,m.antardashas[1]);
 assert.equal(activeDashaPeriods(t,new Date(+utc-1)),null);
 assert.equal(activeDashaPeriods(t,new Date(t.horizonMs)),null);
});
