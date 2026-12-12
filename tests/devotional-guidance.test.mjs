import test from "node:test";
import assert from "node:assert/strict";
import {analyzeDevotionalIndications} from "../src/devotional-guidance.mjs";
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
