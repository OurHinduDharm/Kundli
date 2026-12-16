// Actual pinned provider smoke test is opt-in via the dedicated CI job.
import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {buildReportData} from "../src/report-data.mjs";
import {birthLunarLimbs,birthLunarMonth} from "../src/birth-panchang.mjs";
import {buildVimshottari} from "../src/vimshottari.mjs";
import {analyzeGandanta} from "../src/gandanta.mjs";
import {analyzeEclipseBirth} from "../src/eclipse-birth.mjs";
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
 // Test full calculation packet in CI only, never through a public export UI.
 const asOf=new Date("2026-12-12T06:00:00Z");
 const timeline=buildVimshottari({utc,moonLongitude:chart.graha.find(g=>g.id==="Moon").longitude,yearDays:365.25,balanceMethod:"lunar-arc"});
 const gandanta=analyzeGandanta({chart,sampleAt:(date,kind)=>({
  longitude:kind==="lagna"?calculateChart(date).lagna.longitude:core.at(date,input.ttMinusUtcSeconds).angle(kind==="moon"?"Nakshatra":"Tithi"),
  ttMinusUtcSeconds:input.ttMinusUtcSeconds
 })});
 const eclipseBirth=analyzeEclipseBirth({chart,observer:input.observer,astronomy});
 const data=buildReportData({chart,observer:input.observer,localBirth:{date:"2026-01-01",time:"12:00"},place:"Synthetic test",zone:"Asia/Kolkata",panchang:birthLunarLimbs(a),vara:null,gandanta,eclipseBirth,timeline,asOf});
 assert.equal(data.schema,"ohd-kundli-report-data-v1");
 assert.equal(data.graha.length,9);assert.equal(data.houses.D1.length,12);assert.equal(data.houses.D9.length,12);
 assert.equal(data.sripati.placements.length,9);assert.equal(data.yogas.rules.length,11);
 assert.equal(data.bhavaContext.houses.length,12);assert.equal(data.bhavaContext.houses.flatMap(h=>h.occupants).length,9);
 assert.equal(data.doshas.pitri.rules.length,2);assert.equal(data.doshas.pitri.coverage,"partial");assert.equal(data.doshas.mangala.popularScreen.length,3);
 assert.equal(data.gandanta.rules.length,4);assert.ok(data.gandanta.rules.every(r=>["present","absent","boundary"].includes(r.status)),JSON.stringify(data.gandanta.rules));
 assert.equal(data.gandanta.gandamula.nakshatra,data.graha.find(g=>g.id==="Moon").nakshatra);
 assert.equal(data.eclipseBirth.solar.status,"absent");assert.equal(data.eclipseBirth.lunar.status,"absent");
 assert.equal(data.nodeContext.conjunctions.length,14);assert.equal(data.nodeContext.placements.length,2);
 assert.equal(data.nodeContext.rahuDashaRule.house,data.graha.find(g=>g.id.endsWith("Rahu")).house);
 assert.equal(data.remedyGuidance.planets.length,9);assert.equal(data.remedyGuidance.strengthening.status,"withheld");assert.deepEqual(data.remedyGuidance.strengthening.recommendations,[]);
 assert.ok(["shubha","papa","mixed","absent"].includes(data.kartari.status));assert.equal(Object.keys(data.kartari.classification).length,9);
 assert.equal(data.devotional.length,2);assert.equal(data.dasha.yearDays,365.25);assert.equal(data.dasha.balanceMethod,"lunar-arc");assert.equal(data.dasha.asOfMs,+asOf);
 // Smoke test only, not an external physical accuracy benchmark.
});

test("birth month matches independent Swiss Ephemeris and published Panchang examples",{skip:!enabled},async()=>{
 const require=createRequire(import.meta.url);
 const astronomy=require("astronomy-engine"),panchang=require("@ishubhamx/panchangam-js");
 const {createSphutaCore}=await import("../.provider/core/sphuta-v1.mjs");
 const core=createSphutaCore(astronomy,panchang);
 // Noon IST, well away from conjunctions/full moons. Independent reference:
 // Swiss Ephemeris 2.10.03, Moshier ephemeris, Lahiri sidereal mode.
 // Modern labels cross-checked with Drik Panchang 2023 and 2026.
 const fixtures=[
 ["1900-01-01","पौष"],["1963-10-25","अधिक कार्तिक"],["1963-11-20","मार्गशीर्ष",2],["1963-11-23","कार्तिक",1],["1963-12-01","कार्तिक",1],["1963-12-05","मार्गशीर्ष",2],
 ["1982-09-25","अधिक आश्विन"],["1983-01-20","माघ",2],["1983-01-27","पौष",1],["1983-01-29","पौष",1],["1983-02-05","माघ",2],["1983-02-20","अधिक फाल्गुन"],
 ["2023-07-13","श्रावण"],["2023-07-29","अधिक श्रावण"],["2023-08-12","अधिक श्रावण"],["2023-08-19","श्रावण"],
 ["2026-01-01","पौष"],["2026-05-10","ज्येष्ठ"],["2026-05-27","अधिक ज्येष्ठ"],["2026-06-11","अधिक ज्येष्ठ"],
 ["2026-06-25","ज्येष्ठ"],["2026-07-05","आषाढ़"]];
 for(const [date,expected,half] of fixtures){
  const epochMs=Date.parse(date+"T06:30:00Z");
  // Approximate historical TT for the fixture only; no case near an ingress.
  const offset=date<"1910"?0:date<"1972"?35:date<"2000"?53:69.184;
  const r=birthLunarMonth({epochMs,at:ms=>core.at(new Date(ms),offset)});
  assert.equal(r.available,true,date);
  if(half){assert.equal(r.kshaya,true,date);assert.equal(r.birthMonth,expected,date);assert.equal(r.half,half,date);}
  else assert.equal(r.purnimanta,expected,date);
 }
});
