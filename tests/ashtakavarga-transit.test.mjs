import test from "node:test";
import assert from "node:assert/strict";
import {calculateAshtakavarga,PLANETS} from "../src/ashtakavarga.mjs";
import {ashtakavargaTransit,KAKSHYA_LORDS} from "../src/ashtakavarga-transit.mjs";
const raw=calculateAshtakavarga({lagna:{rashi:10},graha:PLANETS.map((id,i)=>({id,rashi:[6,11,8,7,3,6,5][i]}))});
test("all 672 planetary sign/kakshya combinations match the natal matrix",()=>{
 assert.deepEqual(KAKSHYA_LORDS,["Saturn","Jupiter","Mars","Sun","Venus","Mercury","Moon","Lagna"]);
 for(const id of PLANETS)for(let r=0;r<12;r++)for(let k=0;k<8;k++){
  const start=r*30+k*3.75;
  for(const lon of [start,start+3.75-1e-8]){
   const t=ashtakavargaTransit(raw,id,lon);
   assert.equal(t.rashi,r+1);assert.equal(t.kakshya.number,k+1);assert.equal(t.kakshya.lord,KAKSHYA_LORDS[k]);
   assert.equal(t.bav,raw.bav[id].points[r]);assert.equal(t.sav,raw.sav[r]);
   assert.equal(t.kakshya.beneficMark,raw.bav[id].contributions[KAKSHYA_LORDS[k]][r]===1);
  }
 }
});
test("no node BAV substitution and no invalid longitude or reduced matrix",()=>{
 for(const id of ["Rahu","Ketu"])assert.equal(ashtakavargaTransit(raw,id,30).available,false);
 for(const x of [NaN,Infinity,-1,360])assert.throws(()=>ashtakavargaTransit(raw,"Sun",x));
 assert.throws(()=>ashtakavargaTransit({...raw,reduced:true},"Sun",0));
});
