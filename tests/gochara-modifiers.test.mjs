import test from "node:test";
import assert from "node:assert/strict";
import {gocharaAsta,gocharaModifierContext,qualifyGocharaFinding} from "../src/gochara-modifiers.mjs";
import {analyzeDailyGocharaByRashi,analyzeDailyGochara} from "../src/daily-gochara.mjs";
import {transitBoundaryReview} from "../src/gochara-boundary.mjs";
import {publicGocharaPhala,publicGocharaExplanation} from "../src/public-gochara-phala.mjs";
import {compareGocharaSnapshots} from "../src/gochara-change.mjs";

const defaults={Sun:10,Moon:42,Mars:100,Mercury:75,Jupiter:105,Venus:350,Saturn:190,Rahu:230,Ketu:50};
function sky(overrides={},nodeModel="Mean",date="2027-01-01",motion={}){
 return {nodeModel,utc:date+"T06:30:00.000Z",graha:Object.entries({...defaults,...overrides}).map(([id,longitude])=>({
  id:id==="Rahu"||id==="Ketu"?nodeModel+id:id,name:id,longitude,rashi:Math.floor(longitude/30)+1,nakshatra:Math.floor(longitude*27/360)+1,
  retrograde:motion[id]??null
 }))};
}
const context=(chart,id)=>gocharaModifierContext(chart).find(m=>m.id===id);
const asta=(chart,id)=>gocharaAsta(chart).find(m=>m.id===id);
const finding=(p,id)=>p.groups.flatMap(g=>g.findings).find(f=>f.id===id);
function reading(chart,birthRashi=1){
 return publicGocharaPhala(analyzeDailyGocharaByRashi(birthRashi,chart),transitBoundaryReview(chart),chart);
}
const base=(tone)=>({id:"Sun",tone,text:"मूल फल",source:"फलदीपिका 26.9"});
const emptyContext={dignity:"other",asta:null,enemyCandidate:false,aspects:[]};

test("26.31–32: actual sign dignity reused; seven planets only and no invented nodal modifiers",()=>{
 const chart=sky();
 assert.equal(context(chart,"Sun").dignity,"exalted");
 assert.equal(context(chart,"Jupiter").dignity,"exalted");
 assert.equal(context(chart,"Saturn").dignity,"exalted");
 assert.equal(context(sky({Sun:125}),"Sun").dignity,"own");
 assert.equal(context(sky({Sun:195}),"Sun").dignity,"debilitated");
 assert.equal(context(sky({Mercury:165}),"Mercury").dignity,"exalted-own");
 assert.equal(context(sky({Sun:0}),"Sun").dignity,"uncertain");
 assert.equal(gocharaModifierContext(sky({},"True")).length,7);
 assert.equal(context(chart,"Rahu"),undefined);
 assert.equal(context(chart,"Ketu"),undefined);
 const bad=sky({},"True");bad.graha[7].id="MeanRahu";
 assert.throws(()=>gocharaModifierContext(bad));
});

test("26.32: combustion only under existing longitude method, including unknown motion and review margin",()=>{
 assert.equal(asta(sky({Sun:355,Mars:5}),"Mars").status,"asta");
 assert.equal(asta(sky({Sun:5,Mars:25}),"Mars").status,"not-asta");
 assert.equal(asta(sky({Sun:5,Mars:22}),"Mars").status,"uncertain");
 assert.equal(asta(sky({Sun:5,Mars:22+49/3600}),"Mars").status,"uncertain");
 assert.equal(asta(sky({Sun:5,Mars:22+51/3600}),"Mars").status,"not-asta");
 assert.equal(asta(sky({Sun:5,Mercury:18}),"Mercury").status,"uncertain");
 assert.equal(asta(sky({Sun:5,Mercury:18},"Mean","2027-01-01",{Mercury:false}),"Mercury").status,"asta");
 assert.equal(asta(sky({Sun:5,Mercury:18},"Mean","2027-01-01",{Mercury:true}),"Mercury").status,"not-asta");
 assert.equal(gocharaAsta(sky()).length,6);
});

test("26.31–32 qualification refuses unsupported reversal or hierarchy",()=>{
 let f=qualifyGocharaFinding(base("caution"),{baseFavorable:false},{...emptyContext,dignity:"exalted"});
 assert.equal(f.tone,"qualified");assert.equal(f.text,"मूल फल");assert.match(f.modifier.notes.join(" "),/शमन/);
 assert.deepEqual(f.modifier.sources,["फलदीपिका 26.31"]);
 f=qualifyGocharaFinding(base("supportive"),{baseFavorable:true},{...emptyContext,dignity:"debilitated"});
 assert.equal(f.tone,"qualified");assert.match(f.modifier.notes.join(" "),/अनुकूल फल पर सीमा/);
 f=qualifyGocharaFinding(base("caution"),{baseFavorable:false},{...emptyContext,asta:{status:"asta"}});
 assert.equal(f.tone,"caution");assert.match(f.modifier.notes.join(" "),/अतिरिक्त आधार/);
 f=qualifyGocharaFinding(base("supportive"),{baseFavorable:true},{...emptyContext,dignity:"own",asta:{status:"asta"}});
 assert.equal(f.tone,"qualified");assert.match(f.modifier.notes.join(" "),/मिश्रित/);
 f=qualifyGocharaFinding(base("qualified"),{baseFavorable:true},{...emptyContext,dignity:"exalted"});
 assert.equal(f.tone,"qualified");
 assert.equal(qualifyGocharaFinding(base("uncertain"),{baseFavorable:false},{...emptyContext,dignity:"own"}).modifier,undefined);
});
test("26.30: directional full-sign aspect evidence; conditional nature and enemy ambiguity not automatic cancellation",()=>{
 const chart=sky({Sun:10,Jupiter:130,Saturn:190,Moon:195,Mercury:15});
 const aspects=context(chart,"Sun").aspects;
 assert.ok(aspects.some(a=>a.from==="Jupiter"&&a.nature==="benefic"));
 assert.ok(aspects.some(a=>a.from==="Saturn"&&a.nature==="malefic"));
 assert.ok(aspects.some(a=>a.from==="Moon"&&a.nature==="conditional"));
 assert.ok(!aspects.some(a=>a.from==="Mercury"));
 assert.ok(!context(sky({Sun:10,Jupiter:120}),"Sun").aspects.some(a=>a.from==="Jupiter"));
 assert.equal(context(sky({Saturn:130}),"Saturn").enemyCandidate,true);
 const f=qualifyGocharaFinding(base("caution"),{baseFavorable:false},{...emptyContext,aspects:[{from:"Jupiter",nature:"benefic",enemyCandidate:false}]});
 assert.equal(f.tone,"qualified");assert.match(f.modifier.notes.join(" "),/स्वतः फल-निरस्तीकरण नहीं/);
 assert.equal(qualifyGocharaFinding(base("supportive"),{baseFavorable:true},{...emptyContext,aspects:[{from:"Moon",nature:"conditional",enemyCandidate:false}]}).modifier,undefined);
});
test("both public modes use identical modifier evidence; actual birth Tara does not invent different graha context",()=>{
 const chart=sky({Mercury:165,Sun:160});
 const natal=sky({Moon:10},"Mean","1992-07-29"),r=analyzeDailyGochara(natal,chart),review=transitBoundaryReview(chart);
 const full=publicGocharaPhala(r,review,chart),general=reading(chart);
 assert.deepEqual(full,general);
 assert.match(finding(full,"Mercury").modifier.notes.join(" "),/मिश्रित/);
 assert.equal(finding(full,"Mercury").tone,"qualified");
 assert.equal(finding(full,"Ketu").tone,"unavailable");
 assert.equal(full.context.length,7);
 const bad=structuredClone(r);bad.rows.find(g=>g.id==="Mars").rashi=12;
 assert.throws(()=>publicGocharaPhala(bad,review,chart));
 assert.equal(reading(sky({Sun:0})).groups.flatMap(g=>g.findings).find(f=>f.id==="Sun").tone,"uncertain");
});
test("comparison adds only definite combustion-state change and withholds ambiguous threshold",()=>{
 const a=sky({Sun:5,Mars:23},"Mean","2027-01-01"),b=sky({Sun:6,Mars:22},"Mean","2027-01-02");
 const ref={birthRashi:1};
 const compared=compareGocharaSnapshots(a,b,ref);
 assert.ok(compared.changes.some(c=>c.kind==="asta"&&c.id==="Mars"&&c.from==="not-asta"&&c.to==="asta"));
 const ambiguous=compareGocharaSnapshots(a,sky({Sun:6,Mars:23},"Mean","2027-01-02"),ref);
 assert.ok(ambiguous.withheld.includes("asta"));
 assert.ok(!ambiguous.changes.some(c=>c.kind==="asta"&&c.id==="Mars"));
});

test("optional general conduct is not triggered solely by a traditionally mitigated caution",()=>{
 const chart=sky({Sun:125,Moon:65,Mars:66,Mercury:67,Jupiter:68,Venus:69,Saturn:70,Rahu:71,Ketu:251});
 const result=analyzeDailyGocharaByRashi(5,chart),review=transitBoundaryReview(chart);
 assert.equal(publicGocharaPhala(result,review).practice.kind,"general-practice");
 const qualified=publicGocharaPhala(result,review,chart);
 assert.equal(finding(qualified,"Sun").tone,"qualified");
 assert.equal(qualified.practice,null);
});

test("every qualified actual-chart row has plain-language evidence, without changing the established tone",()=>{
 for(let birthRashi=1;birthRashi<=12;birthRashi++){
  const chart=sky(),review=transitBoundaryReview(chart),result=analyzeDailyGocharaByRashi(birthRashi,chart);
  const reading=publicGocharaPhala(result,review,chart);
  for(const f of reading.groups.flatMap(g=>g.findings).filter(f=>f.tone==="qualified")){
   const notes=publicGocharaExplanation(f,result.rows.find(r=>r.id===f.id),review);
   assert.ok(notes.length, f.id+" "+birthRashi);
   assert.doesNotMatch(notes.join(" "),/अष्टकवर्ग|कक्ष्या|फलदीपिका|वेध|नीच राशि/);
  }
 }
});
