import test from "node:test";
import assert from "node:assert/strict";
import {analyzeBirthSensitivity} from "../src/birth-sensitivity.mjs";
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
