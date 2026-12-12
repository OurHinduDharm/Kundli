import test from "node:test";
import assert from "node:assert/strict";
import {analyzeNodeContext} from "../src/node-context.mjs";
const base={Sun:15,Moon:100,Mars:130,Mercury:19,Jupiter:40,Venus:340,Saturn:220};
function chart(asc=1,rahu=225,changes={},nodeModel="Mean"){
 const positions={...base,...changes,[nodeModel+"Rahu"]:rahu,[nodeModel+"Ketu"]:(rahu+180)%360};
 return {nodeModel,lagna:{rashi:asc},graha:Object.entries(positions).map(([id,longitude])=>({id,longitude,rashi:Math.floor(longitude/30)+1}))};
}
test("all 144 ascendant/node sign combinations and both node conventions",()=>{
 for(const model of ["Mean","True"])for(let asc=1;asc<=12;asc++)for(let r=1;r<=12;r++){
  const c=chart(asc,(r-1)*30+5,{},model),before=JSON.stringify(c),v=analyzeNodeContext(c);
  const h=(r-asc+12)%12+1;
  assert.equal(v.rahuDashaRule.house,h);
  assert.equal(v.rahuDashaRule.candidate,[6,8,12].includes(h));
  assert.equal(v.placements.find(x=>x.id==="Ketu").house,(h+5)%12+1);
  assert.equal(v.conjunctions.length,14);
  assert.equal(v.rahuDashaRule.status,![6,8,12].includes(h)?"absent":v.rahuDashaRule.benefics.length?"exception":v.rahuDashaRule.uncertain.length?"indeterminate":"conditions-match");
  assert.equal(JSON.stringify(c),before);
 }
});
test("eighth Rahu: Jupiter aspect or conjunction exception; absence outside 6/8/12",()=>{
 const aspect=analyzeNodeContext(chart(1,225,{Jupiter:105})).rahuDashaRule;
 assert.equal(aspect.status,"exception");assert.ok(aspect.benefics.some(x=>x.id==="Jupiter"&&x.aspect));
 const conj=analyzeNodeContext(chart(1,225,{Jupiter:220})).rahuDashaRule;
 assert.equal(conj.status,"exception");assert.ok(conj.benefics.some(x=>x.id==="Jupiter"&&x.conjunction));
 const bare=analyzeNodeContext(chart(1,225,{Sun:15,Moon:300,Mars:130,Mercury:19,Jupiter:160,Venus:340,Saturn:220})).rahuDashaRule;
 assert.equal(bare.status,"conditions-match");
 const ambiguous=analyzeNodeContext(chart(1,225,{Sun:45,Moon:225,Mercury:19,Jupiter:160,Venus:340})).rahuDashaRule;
 assert.equal(ambiguous.status,"indeterminate");
 assert.equal(analyzeNodeContext(chart(1,75)).rahuDashaRule.status,"absent");
});
test("Moon–Ketu same sign is distinct from shortest longitude separation; no automatic dosha",()=>{
 const v=analyzeNodeContext(chart(1,225,{Moon:48}));
 const m=v.conjunctions.find(x=>x.node==="Ketu"&&x.graha==="Moon");
 assert.equal(m.sameSign,true);assert.equal(m.separationDegrees,3);
 assert.ok(v.worship.verses.some(x=>x.id==="Moon"&&x.verse===2));
 assert.ok(v.worship.verses.some(x=>x.id==="Ketu"&&x.verse===9));
 assert.equal(Object.hasOwn(m,"dosha"),false);
 const w=analyzeNodeContext(chart(1,179,{Moon:1})).conjunctions.find(x=>x.node==="Ketu"&&x.graha==="Moon");
 assert.equal(w.sameSign,false);assert.equal(w.separationDegrees,2);
});
test("missing nodes, duplicate or inconsistent chart fails closed",()=>{
 const c=chart();
 assert.throws(()=>analyzeNodeContext({...c,graha:c.graha.slice(0,7)}));
 assert.throws(()=>analyzeNodeContext({...c,nodeModel:"True"}));
 assert.throws(()=>analyzeNodeContext({...c,graha:[...c.graha,c.graha[0]]}));
});
