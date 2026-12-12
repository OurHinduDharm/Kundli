import test from "node:test";
import assert from "node:assert/strict";
import {ojhayugmaBala,drekkanaBala,kendradiBala} from "../src/sthana-bala.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
test("Ojhayugma: each rashi and navamsha contributes independently",()=>{
 for(const id of ids)for(let r=1;r<=12;r++)for(let n=1;n<=12;n++){
  const eligible=["Moon","Venus"].includes(id)?[2,4,6,8,10,12]:[1,3,5,7,9,11];
  const a=eligible.includes(r)?15:0,b=eligible.includes(n)?15:0;
  assert.deepEqual(ojhayugmaBala(id,r,n),{rashiVirupas:a,navamshaVirupas:b,totalVirupas:a+b});
 }
});
test("Drekkana: classical groups and exact 10-degree boundaries",()=>{
 const expected={Sun:1,Moon:3,Mars:1,Mercury:2,Jupiter:1,Venus:3,Saturn:2};
 for(const id of ids)for(let sign=0;sign<12;sign++)for(let d=1;d<=3;d++){
  for(const offset of [0,0.000001,9.999999]){
   const result=drekkanaBala(id,30*sign+10*(d-1)+offset);
   assert.equal(result.drekkana,d);assert.equal(result.preferredDrekkana,expected[id]);
   assert.equal(result.virupas,expected[id]===d?15:0);
  }
 }
});
test("Kendradi: all twelve houses, explicit conventions",()=>{
 for(const houseSystem of ["whole-sign","sripati"])for(let house=1;house<=12;house++){
  const value=[1,4,7,10].includes(house)?60:[2,5,8,11].includes(house)?30:15;
  assert.equal(kendradiBala(house,{houseSystem}).virupas,value);
 }
 assert.throws(()=>kendradiBala(1));
 assert.throws(()=>kendradiBala(1,{houseSystem:"unknown"}));
});
test("Malformed values and unsupported grahas are rejected",()=>{
 for(const id of ["MeanRahu","TrueKetu","__proto__",""]) {
  assert.throws(()=>ojhayugmaBala(id,1,1));assert.throws(()=>drekkanaBala(id,0));
 }
 for(const x of [0,13,1.5,NaN,"1",null]) {
  assert.throws(()=>ojhayugmaBala("Sun",x,1));
  assert.throws(()=>ojhayugmaBala("Sun",1,x));
  assert.throws(()=>kendradiBala(x,{houseSystem:"sripati"}));
 }
 for(const x of [-1,360,NaN,Infinity,"10",null])assert.throws(()=>drekkanaBala("Sun",x));
});
