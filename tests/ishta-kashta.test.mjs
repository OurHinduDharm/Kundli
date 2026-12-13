import test from "node:test";
import assert from "node:assert/strict";
import {sripatiIshtaKashta} from "../src/ishta-kashta.mjs";
const calc=(u,c)=>sripatiIshtaKashta({uchchaVirupas:u,cheshtaVirupas:c});
const near=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
test("Sripati printed Sun example p60, using printed rounded strength inputs",()=>{
 const r=calc(.957*60,.810*60);
 near(r.ishtaRupas,.88043,0.00002);
 near(r.kashtaRupas,.09039,0.00002);
});
test("endpoints, mixed strengths and exact examples",()=>{
 for(const [u,c,i,k] of [[0,0,0,60],[60,60,60,0],[0,60,0,0],[60,0,0,0],[30,30,30,30],[15,60,30,0]]){
  const r=calc(u,c);near(r.ishtaVirupas,i);near(r.kashtaVirupas,k);
 }
});
test("symmetry, complement, range and monotonicity; no forced sum of 60",()=>{
 for(let u=0;u<=60;u++)for(let c=0;c<=60;c++){
  const r=calc(u,c),swap=calc(c,u),complement=calc(60-u,60-c);
  near(r.ishtaVirupas,swap.ishtaVirupas);near(r.kashtaVirupas,swap.kashtaVirupas);
  near(r.ishtaVirupas,complement.kashtaVirupas);
  assert.ok(r.ishtaVirupas>=0&&r.kashtaVirupas>=0&&r.ishtaVirupas+r.kashtaVirupas<=60+1e-10);
  if(u<60){const next=calc(u+1,c);assert.ok(next.ishtaVirupas>=r.ishtaVirupas&&next.kashtaVirupas<=r.kashtaVirupas);}
 }
});
test("reject missing, nonfinite, out-of-range or nonnumeric input",()=>{
 for(const x of [undefined,null,-1,60.01,NaN,Infinity,"30"]) {
  assert.throws(()=>calc(x,30),RangeError);assert.throws(()=>calc(30,x),RangeError);
 }
});
