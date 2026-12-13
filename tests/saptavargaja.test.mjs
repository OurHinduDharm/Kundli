import test from "node:test";
import assert from "node:assert/strict";
import {sripatiSaptavargaja,SAPTAVARGA} from "../src/saptavargaja.mjs";
const all=(score)=>Object.fromEntries(["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"].map(id=>[id,score]));
test("Sripati pp27–30 worked Sun example: 2.5 rupas",()=>{
 const r=sripatiSaptavargaja("Sun",17+43/60+30/3600,{natalMoolatrikona:false,compoundByLord:{Mars:2,Moon:2,Mercury:1,Jupiter:0}});
 assert.deepEqual(r.components.map(c=>c.division),[1,2,3,7,9,12,30]);
 assert.deepEqual(r.components.map(c=>c.rashi),[1,4,5,5,6,8,9]);
 assert.deepEqual(r.components.map(c=>c.virupas),[22.5,22.5,30,30,15,22.5,7.5]);
 assert.equal(r.virupas,150);
});
test("moola bonus only natal D1; own vargas stay at 30",()=>{
 const a=sripatiSaptavargaja("Sun",120,{natalMoolatrikona:true,compoundByLord:all(0)});
 const b=sripatiSaptavargaja("Sun",120,{natalMoolatrikona:false,compoundByLord:all(0)});
 assert.equal(a.components[0].virupas,45);assert.equal(b.components[0].virupas,30);
 assert.deepEqual(a.components.slice(1),b.components.slice(1));assert.equal(a.virupas-b.virupas,15);
});
test("all five relationship weights; no implicit exaltation override",()=>{
 for(const [score,value] of [[-2,1.875],[-1,3.75],[0,7.5],[1,15],[2,22.5]]){
  const r=sripatiSaptavargaja("Sun",10,{natalMoolatrikona:false,compoundByLord:all(score)});
  assert.equal(r.components[0].virupas,value);
  assert.ok(r.components.every(c=>c.virupas===(c.lord==="Sun"?30:value)));
 }
});
test("seven grahas, dense longitude grid, bounded finite subtotal and explicit inputs",()=>{
 for(const id of Object.keys(all(0)))for(let x=0;x<360;x+=0.5){
  const r=sripatiSaptavargaja(id,x,{natalMoolatrikona:false,compoundByLord:all(-2)});
  assert.deepEqual(r.components.map(c=>c.division),SAPTAVARGA);
  assert.ok(r.virupas>=7*1.875&&r.virupas<=210);
 }
 for(const opts of [{},{natalMoolatrikona:false,compoundByLord:{}},{natalMoolatrikona:true,compoundByLord:all(0)},{natalMoolatrikona:false,compoundByLord:all(3)}])
  assert.throws(()=>sripatiSaptavargaja("Sun",10,opts),RangeError);
 for(const x of [-1,360,NaN])assert.throws(()=>sripatiSaptavargaja("Sun",x,{natalMoolatrikona:false,compoundByLord:all(0)}),RangeError);
 assert.throws(()=>sripatiSaptavargaja("MeanRahu",10,{natalMoolatrikona:false,compoundByLord:all(0)}),RangeError);
});
