import test from "node:test";
import assert from "node:assert/strict";
import {analyzeBirthSensitivity,summarizeBirthSensitivity} from "../src/birth-sensitivity.mjs";
const utc=new Date("2000-01-01T00:00:00Z");
const calc=date=>({utc:date.toISOString(),lagna:{rashi:1,navamshaRashi:+date>=+utc+120000?2:1},graha:[{id:"Moon",rashi:12,nakshatra:27,pada:4,navamshaRashi:12}]});
test("samples include both boundaries and exact central instant",()=>{
 const r=analyzeBirthSensitivity({utc,radiusMinutes:5,stepMinutes:2,calculateChart:calc});
 assert.deepEqual(r.samples.map(s=>s.offsetMinutes),[-5,-4,-2,0,2,4,5]);
 assert.equal(r.sampleCount,7);
 assert.equal(r.samples[0].utc,"1999-12-31T23:55:00.000Z");
});
test("variation yields observed bracket, not an exact transition claim",()=>{
 const r=analyzeBirthSensitivity({utc,calculateChart:calc});
 assert.equal(r.features.lagnaNavamsha.status,"variation-observed");
 assert.deepEqual(r.features.lagnaNavamsha.changes,[{from:1,to:2,bracketStart:"2000-01-01T00:01:00.000Z",bracketEnd:"2000-01-01T00:02:00.000Z"}]);
 assert.equal(r.features.moonRashi.status,"no-variation-observed");
});
test("missing lagna never becomes a stable result",()=>{
 const r=analyzeBirthSensitivity({utc,calculateChart:date=>({...calc(date),lagna:null})});
 assert.equal(r.features.lagnaRashi.status,"unavailable");
 assert.equal(r.features.lagnaNavamsha.knownSamples,0);
});
test("partial data stays unavailable unless variation is observed",()=>{
 const r=analyzeBirthSensitivity({utc,calculateChart:date=>({...calc(date),lagna:+date===+utc?null:{rashi:1,navamshaRashi:1}})});
 assert.equal(r.features.lagnaRashi.status,"unavailable");
});
test("stale chart, asynchronous or failed provider is not silently accepted",()=>{
 assert.throws(()=>analyzeBirthSensitivity({utc,calculateChart:()=>calc(utc)}));
 assert.throws(()=>analyzeBirthSensitivity({utc,calculateChart:async date=>calc(date)}));
 assert.throws(()=>analyzeBirthSensitivity({utc,calculateChart:()=>{throw new Error("unavailable")}}));
});
test("bounds prevent invalid or excessive sampling",()=>{
 for(const x of [{radiusMinutes:0},{radiusMinutes:121},{stepMinutes:0},{stepMinutes:11},{radiusMinutes:1.5}])
  assert.throws(()=>analyzeBirthSensitivity({utc,calculateChart:calc,...x}));
 assert.equal(analyzeBirthSensitivity({utc,radiusMinutes:120,calculateChart:calc}).sampleCount,241);
});

test("plain-language summary uses nearest changed sample separately on each side of birth",()=>{
 const r=analyzeBirthSensitivity({utc,radiusMinutes:30,calculateChart:date=>({...calc(date),lagna:{rashi:+date<=+utc-180000?12:1,navamshaRashi:+date>=+utc+120000?2:1}})});
 assert.equal(r.sampleCount,61);
 const summary=summarizeBirthSensitivity(r);
 assert.deepEqual(summary.find(f=>f.key==="lagnaRashi"),{key:"lagnaRashi",baseline:1,earlier:{minutes:3,value:12},later:null,complete:true});
 assert.deepEqual(summary.find(f=>f.key==="lagnaNavamsha"),{key:"lagnaNavamsha",baseline:1,earlier:null,later:{minutes:2,value:2},complete:true});
 assert.deepEqual(summary.find(f=>f.key==="moonRashi"),{key:"moonRashi",baseline:12,earlier:null,later:null,complete:true});
});
test("partial coverage cannot be presented as unchanged",()=>{
 const r=analyzeBirthSensitivity({utc,calculateChart:date=>+date>+utc?{utc:date.toISOString()}:calc(date)});
 assert.ok(summarizeBirthSensitivity(r).every(f=>!f.complete));
});
