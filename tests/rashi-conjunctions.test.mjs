import test from "node:test";
import assert from "node:assert/strict";
import {analyzeRashiConjunctions} from "../src/rashi-conjunctions.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu","Ketu"];
const chart=(xs)=>({graha:ids.map((id,i)=>({id,longitude:xs[i],rashi:Math.floor(xs[i]/30)+1}))});
test("four grahas in one sign produce one group and six unique pairs",()=>{
 const r=analyzeRashiConjunctions(chart([256,40,258,244,70,255,330,310,130]));
 assert.equal(r.groups.length,1);
 const g=r.groups[0];assert.equal(g.rashi,9);
 assert.deepEqual(g.grahas,["Sun","Mars","Mercury","Venus"]);
 assert.equal(g.pairs.length,6);
 assert.equal(g.pairs.find(p=>p.a==="Sun"&&p.b==="Venus").separationDegrees,1);
 assert.equal(new Set(g.pairs.map(p=>p.a+":"+p.b)).size,6);
});
test("adjacent signs including zero boundary are not same-sign conjunctions",()=>{
 assert.deepEqual(analyzeRashiConjunctions(chart([359.99,0.01,30,60,90,120,150,210,270])).groups,[]);
});
test("nodes included, zero separation valid, deterministic input order",()=>{
 const c=chart([10,10,35,65,95,125,155,5,185]);
 const r=analyzeRashiConjunctions(c);
 assert.deepEqual(r.groups[0].grahas,["Sun","Moon","Rahu"]);
 assert.equal(r.groups[0].pairs[0].separationDegrees,0);
 assert.deepEqual(analyzeRashiConjunctions({graha:c.graha.slice().reverse()}),r);
});
test("reject incomplete, duplicate, inconsistent, nonfinite and invalid coordinates",()=>{
 const c=chart([10,20,35,65,95,125,155,5,185]);
 assert.throws(()=>analyzeRashiConjunctions({graha:c.graha.slice(1)}));
 assert.throws(()=>analyzeRashiConjunctions({graha:[...c.graha,c.graha[0]]}));
 for(const patch of [{longitude:360},{longitude:NaN},{rashi:2},{id:"Unknown"}]){
  assert.throws(()=>analyzeRashiConjunctions({graha:[{...c.graha[0],...patch},...c.graha.slice(1)]}));
 }
});

test("accept engine node-model IDs and reject duplicate normalized nodes",()=>{
 const c=chart([10,10,35,65,95,125,155,5,185]);
 for(const prefix of ["Mean","True"]){
  const mapped={graha:c.graha.map(g=>["Rahu","Ketu"].includes(g.id)?{...g,id:prefix+g.id}:g)};
  assert.deepEqual(analyzeRashiConjunctions(mapped),analyzeRashiConjunctions(c));
  assert.throws(()=>analyzeRashiConjunctions({graha:[...mapped.graha,c.graha[7]]}));
 }
});
