import test from "node:test";
import assert from "node:assert/strict";
import {ASTA_LIMITS,classicalAsta,analyzeClassicalAsta} from "../src/classical-asta.mjs";
test("all six thresholds and both directions, preserving exact boundary",()=>{
 for(const [id,{direct,retrograde}] of Object.entries(ASTA_LIMITS))for(const [motion,limit] of [[false,direct],[true,retrograde]]){
  for(const sign of [-1,1]){
   const f=x=>classicalAsta(id,180,180+sign*x,{retrograde:motion});
   assert.equal(f(limit-.001).status,"asta");
   assert.equal(f(limit).status,"boundary");
   assert.equal(f(limit+.001).status,"not-asta");
   assert.equal(f(limit).limitDegrees,limit);
  }
 }
});
test("wraparound, conjunction, opposition and different signs",()=>{
 assert.equal(classicalAsta("Mars",359,1).separationDegrees,2);
 assert.equal(classicalAsta("Mars",359,1).status,"asta");
 assert.equal(classicalAsta("Venus",29,31,{retrograde:false}).status,"asta");
 assert.equal(classicalAsta("Jupiter",0,0).status,"asta");
 assert.equal(classicalAsta("Saturn",0,180).status,"not-asta");
});
test("unknown motion only blocks classifications where limits differ",()=>{
 for(const [id,lo,hi] of [["Mercury",12,14],["Venus",8,10]]){
  assert.equal(classicalAsta(id,0,lo-1).status,"asta");
  assert.equal(classicalAsta(id,0,lo).status,"indeterminate");
  assert.equal(classicalAsta(id,0,(lo+hi)/2).status,"indeterminate");
  assert.equal(classicalAsta(id,0,hi).status,"indeterminate");
  assert.equal(classicalAsta(id,0,hi+1).status,"not-asta");
 }
});
test("chart integration uses explicit speeds, not sign or node labels",()=>{
 const graha=[{id:"Sun",longitude:256},...Object.keys(ASTA_LIMITS).map(id=>({id,longitude:id==="Mercury"?269:258,speed:id==="Mercury"?-1:1,retrograde:id==="Mercury"})),{id:"MeanRahu",longitude:30},{id:"MeanKetu",longitude:210}];
 const r=analyzeClassicalAsta({graha});
 assert.equal(r.length,6);
 assert.equal(r.find(g=>g.id==="Mercury").status,"not-asta");
 assert.equal(r.find(g=>g.id==="Mars").status,"asta");
 const station=graha.map(g=>g.id==="Mercury"?{...g,speed:0,retrograde:false}:g);
 assert.equal(analyzeClassicalAsta({graha:station}).find(g=>g.id==="Mercury").status,"indeterminate");
 assert.throws(()=>analyzeClassicalAsta({graha:graha.slice(1)}));
 assert.throws(()=>analyzeClassicalAsta({graha:[...graha,graha[0]]}));
});
test("invalid input fails closed",()=>{
 for(const id of ["Sun","Rahu","Ketu","MeanRahu","Unknown"])assert.throws(()=>classicalAsta(id,0,1));
 for(const v of [-1,360,NaN,Infinity,null])assert.throws(()=>classicalAsta("Mars",v,1));
 assert.throws(()=>classicalAsta("Mercury",0,1,{retrograde:"false"}));
});
