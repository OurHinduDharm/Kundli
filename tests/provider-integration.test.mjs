// Actual pinned provider smoke test is opt-in via the dedicated CI job.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {createChartEngine} from "../src/chart-engine.mjs";
import {resolveBirthTime,selectBirthInstant} from "../src/birth-time.mjs";
import {analyzeBirthSensitivity} from "../src/birth-sensitivity.mjs";
const enabled=process.env.KUNDLI_PROVIDER_INTEGRATION==="1";
test("pinned real Panchang sphuta engine, lagna, nine grahas and sensitivity", {skip:!enabled},async()=>{
 const require=createRequire(import.meta.url);
 const astronomy=require("astronomy-engine"),panchang=require("@ishubhamx/panchangam-js");
 const {createSphutaCore,VERSION}=await import("../.provider/core/sphuta-v1.mjs");
 assert.equal(VERSION,"1.0.0-draft.1");
 const core=createSphutaCore(astronomy,panchang),calculate=createChartEngine({astronomy,core});
 const utc=selectBirthInstant(resolveBirthTime({date:"2026-01-01",time:"12:00",timeZone:"Asia/Kolkata"}));
 const input={ttMinusUtcSeconds:69.184,ut1MinusUtcSeconds:0,observer:{latitude:29.5828,longitude:80.2182},nodeModel:"Mean",timeSource:"smoke test: TT offset, UT1 approximated by UTC"};
 const calculateChart=date=>calculate({...input,utc:date});
 const chart=calculateChart(utc);
 assert.equal(chart.graha.length,9);assert.ok(chart.lagna.longitude>=0&&chart.lagna.longitude<360);
 const a=core.at(utc,input.ttMinusUtcSeconds);
 assert.equal(chart.graha.find(g=>g.id==="Moon").longitude,a.position("Moon").sidereal);
 const r=analyzeBirthSensitivity({utc,radiusMinutes:5,calculateChart});
 assert.equal(r.sampleCount,11);assert.equal(r.features.lagnaRashi.knownSamples,11);
 // Smoke test only, not an external physical accuracy benchmark.
});
