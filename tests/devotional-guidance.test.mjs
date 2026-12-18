import test from "node:test";
import assert from "node:assert/strict";
import {analyzeDevotionalIndications,jaiminiDevotionalIndications} from "../src/devotional-guidance.mjs";
import {navamshaRashi} from "../src/kundli.mjs";
const base={Sun:29,Moon:64,Mars:104,Mercury:133,Jupiter:163,Venus:194,Saturn:214,MeanRahu:285,MeanKetu:105};
function chart(overrides={},nodeModel="Mean"){
 const graha=Object.entries({...base,...overrides}).map(([id,longitude])=>{
  const q=Math.floor(longitude*108/360),nakshatra=Math.floor(q/4)+1,pada=q%4+1;
  return {id:id.replace(/^Mean/,nodeModel),longitude,rashi:Math.floor(longitude/30)+1,nakshatra,pada,navamshaRashi:navamshaRashi(nakshatra,pada)};
 });
 return {nodeModel,graha};
}
test("Sun wins by degrees within sign, not total longitude; D9 conjunction rules",()=>{
 const c=chart({Moon:65,Mars:145,Venus:185}),before=JSON.stringify(c);
 const r=analyzeDevotionalIndications(c);
 assert.equal(r[0].atmakaraka.id,"Sun");assert.equal(r[0].karakamsha,9);assert.equal(r[0].twelfth,8);
 assert.deepEqual(r[0].indications.map(x=>x.id).sort(),["gauri","lakshmi","skanda"]);
 assert.deepEqual(r[1].indications,r[0].indications);
 assert.equal(JSON.stringify(c),before);
});
test("Ketu alone gives Ganesh and Skanda, not automatic Shiva",()=>{
 const r=analyzeDevotionalIndications(chart({Moon:61,Mars:101,Mercury:131,Jupiter:161,Venus:191,Saturn:211}))[0];
 assert.deepEqual(r.occupants,["Ketu"]);
 assert.deepEqual(r.indications.map(x=>x.id),["ganesha","skanda"]);
});
test("Rahu's reversed degree can select a different atmakaraka; true model is preserved",()=>{
 const c=chart({MeanRahu:180.1,MeanKetu:0.1},"True");
 const r=analyzeDevotionalIndications(c);
 assert.equal(r[0].atmakaraka.id,"Sun");assert.equal(r[1].atmakaraka.id,"Rahu");assert.equal(r[1].karakamsha,7);
});
test("No arbitrary deity if no reviewed rule; exact ties are not silently broken",()=>{
 const r=analyzeDevotionalIndications(chart({Moon:61,Mars:101,Mercury:131,Jupiter:161,Venus:191,Saturn:211,MeanKetu:101,MeanRahu:281}))[0];
 assert.equal(r.status,"no-reviewed-match");assert.deepEqual(r.indications,[]);
 const t=analyzeDevotionalIndications(chart({Moon:59}))[0];
 assert.equal(t.status,"ambiguous");assert.deepEqual(t.tied,["Sun","Moon"]);assert.deepEqual(t.indications,[]);
});
test("reject incomplete, duplicated and inconsistent source chart",()=>{
 const c=chart();
 assert.throws(()=>analyzeDevotionalIndications({...c,graha:c.graha.slice(1)}));
 assert.throws(()=>analyzeDevotionalIndications({...c,graha:[...c.graha,c.graha[0]]}));
 c.graha[0].navamshaRashi=1;assert.throws(()=>analyzeDevotionalIndications(c));
});

test("Jaimini Tattvadarsha: Moon and Mercury in D9 twelfth imply Gauri, not Vishnu alone",()=>{
 const c=chart({Moon:65,Mars:101,Mercury:105,Jupiter:161,Venus:191,Saturn:211,MeanKetu:101,MeanRahu:281});
 const before=JSON.stringify(c);
 const r=analyzeDevotionalIndications(c)[0];
 assert.equal(r.atmakaraka.id,"Sun");
 assert.equal(r.twelfth,8);
 assert.deepEqual(r.occupants,["Moon","Mercury"]);
 assert.equal(r.status,"no-reviewed-match");
 assert.deepEqual(r.indications,[]);
 assert.equal(r.jaiminiStatus,"indications");
 assert.deepEqual(r.jaiminiIndications.map(x=>[x.id,x.required]),[["gauri",["Moon"]]]);
 assert.match(r.jaiminiIndications[0].source,/1\.2\.73/);
 assert.equal(JSON.stringify(c),before);
});
test("Jaimini dual graha formulations require both planets; sources never blend",()=>{
 for(const occupants of [["Mercury"],["Saturn"],["Sun"],[]])
  assert.deepEqual(jaiminiDevotionalIndications(occupants),[]);
 const pair=jaiminiDevotionalIndications(["Mercury","Saturn"]);
 assert.deepEqual(pair.map(x=>[x.id,x.required]),[["vishnu",["Mercury","Saturn"]]]);
 assert.match(pair[0].source,/1\.2\.76/);
 const solar=jaiminiDevotionalIndications(["Sun","Ketu"]);
 assert.ok(solar.some(x=>x.id==="shiva"&&x.source.includes("1.2.72")));
 assert.equal(jaiminiDevotionalIndications(["Jupiter"])[0].id,"sambashiva");
 assert.deepEqual(jaiminiDevotionalIndications(["Ketu"]).map(x=>x.id),["ganesha","skanda"]);
});
test("all Jaimini indication rules require the specified D9 occupants",()=>{
 const planets=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu","Ketu"];
 const rules=[["shiva",72,["Sun","Ketu"]],["gauri",73,["Moon"]],["lakshmi",74,["Venus"]],["skanda",75,["Mars"]],
  ["vishnu",76,["Mercury","Saturn"]],["sambashiva",77,["Jupiter"]],["durga",78,["Rahu"]],["ganesha",79,["Ketu"]],["skanda",79,["Ketu"]]];
 for(let mask=0;mask<1<<planets.length;mask++){
  const occupants=planets.filter((_,i)=>mask&(1<<i));
  const expected=rules.filter(([, , required])=>required.every(p=>occupants.includes(p))).map(([id,n])=>[id,n]);
  const actual=jaiminiDevotionalIndications(occupants).map(x=>[x.id,Number(x.source.match(/1\.2\.(\d+)/)[1])]);
  assert.deepEqual(actual,expected);
 }
});
test("ambiguous Atmakaraka blocks both schools; empty twelfth remains unresolved",()=>{
 const tied=analyzeDevotionalIndications(chart({Moon:59}))[0];
 assert.equal(tied.jaiminiStatus,"ambiguous");
 assert.deepEqual(tied.jaiminiIndications,[]);
 const vacant=analyzeDevotionalIndications(chart({Moon:61,Mars:101,Mercury:131,Jupiter:161,Venus:191,Saturn:211,MeanKetu:101,MeanRahu:281}))[0];
 assert.equal(vacant.jaiminiStatus,"no-reviewed-match");
 assert.deepEqual(vacant.jaiminiIndications,[]);
});

test("inclusive one-arcsecond tie is independent of zodiac sign",()=>{
 for(let sign=0;sign<12;sign++){
  for(const gap of [0.999999,1,1.000001]){
   const results=analyzeDevotionalIndications(chart({Moon:sign*30+29-gap/3600}));
   for(const r of results){
    assert.equal(r.status==="ambiguous",gap<=1,"sign "+sign+" gap "+gap);
    if(gap<=1){
     assert.deepEqual(r.indications,[]);
     assert.deepEqual(r.jaiminiIndications,[]);
    }else assert.equal(r.atmakaraka.id,"Sun");
   }
  }
 }
});

test("a reversed Rahu tie affects only the eight-karaka result",()=>{
 for(const model of ["Mean","True"]){
  const [seven,eight]=analyzeDevotionalIndications(chart({MeanRahu:271+1/3600,MeanKetu:91+1/3600},model));
  assert.equal(seven.atmakaraka.id,"Sun");
  assert.deepEqual(eight.tied,["Sun","Rahu"]);
  assert.equal(eight.jaiminiStatus,"ambiguous");
 }
});
