import test from "node:test";
import assert from "node:assert/strict";
import {sripatiSthanaBala} from "../src/sripati-sthana.mjs";
const frame={greenwichApparentSiderealDegrees:0,longitude:0,latitude:0,trueObliquityDegrees:23.44,ayanamsaDegrees:0};
const all=score=>Object.fromEntries(["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"].map(id=>[id,score]));
const inputs={frame,compoundByLord:all(0),natalMoolatrikona:false};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test("five components; source Saptavargaja subtotal plus synthetic frame",()=>{
 const x=17+43/60+30/3600;
 const r=sripatiSthanaBala("Sun",x,{...inputs,compoundByLord:{Mars:2,Moon:2,Mercury:1,Jupiter:0}});
 near(r.components.uchchaVirupas,57.425);
 assert.equal(r.components.saptavargaja.virupas,150);
 assert.equal(r.components.ojhayugma.totalVirupas,15);
 assert.equal(r.components.drekkana.virupas,0);
 assert.equal(r.components.kendradi.virupas,30);
 assert.equal(r.placement.house,11);
 near(r.virupas,252.425);near(r.rupas,252.425/60);
 assert.equal(r.status,"explicit-input-arithmetic");
});
test("use actual Sripati placement instead of natal sign house; exact sandhi enters next house",()=>{
 const before=sripatiSthanaBala("Sun",75-1e-7,inputs);
 const at=sripatiSthanaBala("Sun",75,inputs);
 assert.equal(before.placement.house,12);assert.equal(before.components.kendradi.virupas,15);
 assert.equal(at.placement.house,1);assert.equal(at.placement.onSandhi,true);assert.equal(at.components.kendradi.virupas,60);
});
test("all seven grahas across a full circle; sum, units and bounded finite components",()=>{
 for(const id of Object.keys(all(0)))for(let x=0;x<360;x+=1){
  const r=sripatiSthanaBala(id,x,inputs),c=r.components;
  near(r.virupas,c.uchchaVirupas+c.saptavargaja.virupas+c.ojhayugma.totalVirupas+c.drekkana.virupas+c.kendradi.virupas);
  assert.ok(r.virupas>=0&&r.virupas<=375);
  near(r.rupas*60,r.virupas);
 }
});
test("refuse implicit or unsupported inputs rather than fill zero",()=>{
 for(const x of [{},{...inputs,frame:undefined},{...inputs,natalMoolatrikona:undefined},{...inputs,compoundByLord:{}}])
  assert.throws(()=>sripatiSthanaBala("Sun",10,x));
 assert.throws(()=>sripatiSthanaBala("MeanRahu",10,inputs));
 assert.throws(()=>sripatiSthanaBala("Sun",360,inputs));
});
