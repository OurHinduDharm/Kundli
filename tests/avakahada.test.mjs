import test from "node:test";
import assert from "node:assert/strict";
import {avakahadaFromMoon} from "../src/avakahada.mjs";
const moon=q=>({nakshatra:Math.floor(q/4)+1,pada:q%4+1,rashi:Math.floor(q/9)+1,longitude:q*360/108});
test("all 108 exact pada starts and all 27 traditional groups",()=>{
 const counts={gana:{},nadi:{},yoni:{}};
 for(let q=0;q<108;q++){
  const m=moon(q),r=avakahadaFromMoon(m);
  assert.equal(r.rashi,m.rashi);assert.ok(r.nameSyllable);
  assert.deepEqual(avakahadaFromMoon({...m,longitude:(q+.5)*360/108}),r);
  if(q%4===0)for(const k of Object.keys(counts))counts[k][r[k]]=(counts[k][r[k]]??0)+1;
 }
 assert.deepEqual(Object.values(counts.gana),[9,9,9]);
 assert.deepEqual(Object.values(counts.nadi),[9,9,9]);
 assert.equal(Object.keys(counts.yoni).length,14);
 assert.equal(counts.yoni["नकुल"],1);
 assert.ok(Object.entries(counts.yoni).every(([k,v])=>v===(k==="नकुल"?1:2)));
});
test("representative traditional classifications",()=>{
 assert.deepEqual(avakahadaFromMoon(moon(0)),{method:"avakahada-27-v1",nakshatra:1,pada:1,rashi:1,nameSyllable:"चू",gana:"देव",yoni:"अश्व",nadi:"आदि"});
 assert.equal(avakahadaFromMoon(moon(26)).nameSyllable,"हा");
 assert.equal(avakahadaFromMoon(moon(26)).yoni,"मार्जार");
 assert.equal(avakahadaFromMoon(moon(80)).yoni,"नकुल");
 assert.equal(avakahadaFromMoon(moon(107)).nameSyllable,"ची");
});
test("reject mismatched or invalid Moon coordinates",()=>{
 for(const patch of [{pada:0},{nakshatra:28},{rashi:2},{longitude:360},{longitude:NaN},{longitude:360/108}])assert.throws(()=>avakahadaFromMoon({...moon(0),...patch}));
 assert.throws(()=>avakahadaFromMoon(null));
});
