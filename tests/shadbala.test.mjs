import test from "node:test";
import assert from "node:assert/strict";
import {SHADBALA_GRAHAS,uchchaBala,naisargikaBala,calculatePartialShadbala} from "../src/shadbala.mjs";
// Explicit reference points, independent of the implementation table.
const peaks={Sun:10,Moon:33,Mars:298,Mercury:165,Jupiter:95,Venus:357,Saturn:200};
const norm=x=>(x+360)%360;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
test("all seven grahas: deep exaltation, debilitation and quarter-circle",()=>{
 for(const [id,p] of Object.entries(peaks)){
  near(uchchaBala(id,p),60);
  near(uchchaBala(id,norm(p+180)),0);
  near(uchchaBala(id,norm(p+90)),30);
  near(uchchaBala(id,norm(p+270)),30);
 }
});
test("BPHS commentary worked example: Sun at Pisces 12 degrees 15 minutes",()=>{
 near(uchchaBala("Sun",342.25),50.75);
});
test("circular wrap, symmetry and range on a dense degree grid",()=>{
 for(const id of SHADBALA_GRAHAS){
  const p=peaks[id];
  for(let x=0;x<180;x+=0.25){
   near(uchchaBala(id,norm(p+x)),uchchaBala(id,norm(p-x)));
   const b=uchchaBala(id,norm(p+x));
   assert.ok(b>=0&&b<=60);
   near(b,60-x/3);
  }
  assert.ok(Math.abs(uchchaBala(id,0)-uchchaBala(id,359.999999))<1e-6);
 }
});
test("natural strength order uses exact fractions, without display rounding",()=>{
 const order=["Saturn","Mars","Mercury","Jupiter","Venus","Moon","Sun"];
 order.forEach((id,i)=>near(naisargikaBala(id),60*(i+1)/7));
 near(order.reduce((s,id)=>s+naisargikaBala(id),0),240);
});
test("reject unsupported grahas and invalid unrounded longitudes",()=>{
 for(const id of ["Rahu","MeanRahu","TrueKetu","__proto__","unknown"]) {
  assert.throws(()=>uchchaBala(id,10));assert.throws(()=>naisargikaBala(id));
 }
 for(const x of [-1,360,Infinity,NaN,"10",null])assert.throws(()=>uchchaBala("Sun",x));
});
test("chart adapter excludes nodes, preserves missing coverage, refuses incomplete or duplicate records",()=>{
 const graha=SHADBALA_GRAHAS.map(id=>({id,longitude:peaks[id]}));
 const chart={graha:[...graha,{id:"MeanRahu",longitude:0},{id:"MeanKetu",longitude:180}]};
 const r=calculatePartialShadbala(chart);
 assert.equal(r.grahas.length,7);
 assert.ok(r.grahas.every(g=>g.uchchaVirupas===60));
 assert.equal(r.status,"partial");assert.equal(r.totalVirupas,null);assert.equal(r.coverage.sthana,"uchcha-only");
 assert.throws(()=>calculatePartialShadbala({graha:graha.slice(1)}));
 assert.throws(()=>calculatePartialShadbala({graha:[...graha,graha[0]]}));
});
