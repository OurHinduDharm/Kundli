import test from "node:test";
import assert from "node:assert/strict";
import {SHODASHAVARGA,vargaRashi,shodashavargaRashis,shashtiamshaDeityIndex} from "../src/shodashavarga.mjs";
import {navamshaRashi} from "../src/kundli.mjs";
import {naturalRelationship,compoundRelationship} from "../src/graha-classical.mjs";
test("All sixteen source-selected divisions for the Cancer arithmetic fixture",()=>{
 const L=90+25+19/60+45/3600;
 assert.deepEqual(shodashavargaRashis(L),{D1:4,D2:5,D3:12,D4:1,D7:3,D9:11,D10:8,D12:2,D16:2,D20:5,D24:12,D27:8,D30:8,D40:4,D45:2,D60:6});
 // P.V.R. Narasimha Rao, Vedic Astrology, section 6.2.20, example 26.
 assert.equal(vargaRashi(210+12+58/60,60),9);
});
test("Independent start-sign fixtures across all twelve natal signs",()=>{
 const starts={
  1:[1,2,3,4,5,6,7,8,9,10,11,12],
  2:[5,4,5,4,5,4,5,4,5,4,5,4],
  3:[1,2,3,4,5,6,7,8,9,10,11,12],
  4:[1,2,3,4,5,6,7,8,9,10,11,12],
  7:[1,8,3,10,5,12,7,2,9,4,11,6],
  9:[1,10,7,4,1,10,7,4,1,10,7,4],
  10:[1,10,3,12,5,2,7,4,9,6,11,8],
  12:[1,2,3,4,5,6,7,8,9,10,11,12],
  16:[1,5,9,1,5,9,1,5,9,1,5,9],
  20:[1,9,5,1,9,5,1,9,5,1,9,5],
  24:[5,4,5,4,5,4,5,4,5,4,5,4],
  27:[1,4,7,10,1,4,7,10,1,4,7,10],
  30:[1,2,1,2,1,2,1,2,1,2,1,2],
  40:[1,7,1,7,1,7,1,7,1,7,1,7],
  45:[1,5,9,1,5,9,1,5,9,1,5,9],
  60:[1,2,3,4,5,6,7,8,9,10,11,12]
 };
 for(const n of SHODASHAVARGA)for(let s=0;s<12;s++)assert.equal(vargaRashi(s*30,n),starts[n][s],`D${n} s${s}`);
});
test("Every equal-division boundary belongs to incoming interval",()=>{
 for(const n of SHODASHAVARGA.filter(n=>n!==30)){
  for(let k=1;k<12*n;k++){
   const b=k*360/(12*n);
   assert.equal(vargaRashi(b,n),vargaRashi(b+1e-9,n),`D${n} boundary ${k}`);
   assert.equal(vargaRashi(b-1e-9,n),vargaRashi((k-.5)*360/(12*n),n));
  }
 }
});
test("D9 agrees with existing Kundli pada mapping for all 108 quarters",()=>{
 for(let k=0;k<108;k++){
  const expected=navamshaRashi(Math.floor(k/4)+1,k%4+1);
  for(const f of [0,.01,.5,.99])assert.equal(vargaRashi((k+f)*360/108,9),expected);
 }
});
test("D30 unequal parts and D60 separate reversed deity index",()=>{
 for(let s=0;s<12;s++){
  const odd=s%2===0,edges=odd?[0,5,10,18,25]:[0,5,12,20,25],signs=odd?[1,11,9,3,7]:[2,6,12,10,8];
  for(let j=0;j<5;j++){
   assert.equal(vargaRashi(s*30+edges[j],30),signs[j]);
   if(j)assert.equal(vargaRashi(s*30+edges[j]-1e-9,30),signs[j-1]);
  }
  for(let j=0;j<60;j++){
   assert.equal(vargaRashi(s*30+j*.5,60),(s+j)%12+1);
   assert.equal(shashtiamshaDeityIndex(s*30+j*.5),odd?j+1:60-j);
  }
 }
});
test("Reject unsupported divisions and invalid longitudes",()=>{
 for(const x of [-1,360,NaN,Infinity,null,"30",undefined]){
  assert.throws(()=>vargaRashi(x,9));assert.throws(()=>shashtiamshaDeityIndex(x));
 }
 for(const n of [0,5,8,11,NaN,"9",undefined])assert.throws(()=>vargaRashi(0,n));
});
test("BPHS directed natural friendship matrix and all temporary/compound relations",()=>{
 const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
 const matrix=[[null,1,1,0,1,-1,-1],[1,null,0,1,0,0,0],[1,1,null,-1,1,0,0],[1,-1,0,null,0,1,0],[1,1,1,-1,null,-1,0],[-1,-1,0,1,0,null,1],[-1,-1,-1,1,0,1,null]];
 for(let a=0;a<7;a++)for(let b=0;b<7;b++){
  assert.equal(naturalRelationship(ids[a],ids[b]),matrix[a][b]);
  if(a===b)continue;
  for(let s=1;s<=12;s++)for(let t=1;t<=12;t++){
   const d=(t-s+12)%12+1,temp=[2,3,4,10,11,12].includes(d)?1:-1;
   const r=compoundRelationship(ids[a],ids[b],s,t);
   assert.equal(r.natural,matrix[a][b]);assert.equal(r.temporary,temp);assert.equal(r.score,matrix[a][b]+temp);
  }
 }
});
