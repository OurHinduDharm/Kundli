import test from "node:test";
import assert from "node:assert/strict";
import {PLANETS} from "../src/ashtakavarga.mjs";
import {trikonaShodhana,ekadhipatyaShodhana,calculateAshtakavargaShodhana} from "../src/ashtakavarga-shodhana.mjs";
// User-supplied Gemini report, said to be Raman's standard chart.
// Fixed sign-level reference, not verification of the reported birth-time ephemeris or printed edition.
const chart={lagna:{rashi:10},graha:PLANETS.map((id,i)=>({id,rashi:[6,11,8,7,3,6,5][i]}))};
const expectedRaw=[[5,3,5,4,4,4,3,5,5,0,5,5],[5,3,5,5,3,2,3,4,6,5,3,5],[4,3,4,3,4,1,1,5,3,2,5,4],[4,6,4,5,5,5,3,6,4,4,5,3],[3,4,7,6,4,4,6,4,5,5,4,4],[7,4,4,3,3,4,5,3,4,5,4,6],[5,2,4,4,3,3,5,2,3,3,1,4]];
const expectedReduced=[[0,3,2,0,0,4,0,1,0,0,2,0],[2,1,2,1,0,0,0,0,1,3,0,1],[0,2,3,0,1,0,0,2,0,0,4,1],[0,2,1,2,1,1,0,3,0,0,2,0],[0,0,3,2,1,0,2,0,2,1,0,0],[4,0,0,0,0,0,1,0,1,1,0,1],[2,0,3,2,0,1,4,0,0,1,0,2]];
test("supplied Raman-labelled reference: 84 raw, 12 SAV, 84 reduced counts and Sun pinda",()=>{
 const r=calculateAshtakavargaShodhana(chart);
 assert.deepEqual(PLANETS.map(id=>r.raw.bav[id].points),expectedRaw);
 assert.deepEqual(r.raw.sav,[33,25,33,30,26,23,26,29,30,24,27,31]);
 assert.equal(r.raw.total,337);
 assert.deepEqual(PLANETS.map(id=>r.reductions[id].ekadhipatya),expectedReduced);
 assert.deepEqual([r.reductions.Sun.rashiPinda,r.reductions.Sun.grahaPinda,r.reductions.Sun.shodhyaPinda],[96,86,182]);
});
test("trine rules exhaust all 729 possible triples without mutation",()=>{
 for(let a=0;a<=8;a++)for(let b=0;b<=8;b++)for(let c=0;c<=8;c++){
  const input=Array(12).fill(0);input[0]=a;input[4]=b;input[8]=c;
  const before=input.slice(),r=trikonaShodhana(input),v=[a,b,c],zeros=v.filter(x=>x===0).length;
  assert.deepEqual([r[0],r[4],r[8]],zeros>=2?[0,0,0]:zeros===1?v:v.map(x=>x-Math.min(...v)));
  assert.deepEqual(input,before);
 }
});
test("dual-lord rules exhaust all counts and occupancy states",()=>{
 for(let a=0;a<=8;a++)for(let b=0;b<=8;b++)for(let mask=0;mask<4;mask++){
  const input=Array(12).fill(0);input[0]=a;input[7]=b;input[3]=4;input[4]=5;
  const occ=[...(mask&1?[1]:[]),...(mask&2?[8]:[])],r=ekadhipatyaShodhana(input,occ);
  let expected=[a,b];
  if(a&&b&&mask!==3){
   if(mask===1)expected=[a,b>a?a:0];
   else if(mask===2)expected=[a>b?b:0,b];
   else expected=a===b?[0,0]:[Math.min(a,b),Math.min(a,b)];
  }
  assert.deepEqual([r[0],r[7]],expected);
  assert.equal(r[3],4);assert.equal(r[4],5);
 }
});
test("nodes and ascendant are not counted as occupying planets in this profile",()=>{
 const r=calculateAshtakavargaShodhana(chart);
 const withNodes={...chart,graha:[...chart.graha,{id:"Rahu",rashi:1},{id:"Ketu",rashi:7}]};
 assert.deepEqual(calculateAshtakavargaShodhana(withNodes),r);
 assert.throws(()=>trikonaShodhana([1]));
 assert.throws(()=>ekadhipatyaShodhana(Array(12).fill(1),[13]));
});
