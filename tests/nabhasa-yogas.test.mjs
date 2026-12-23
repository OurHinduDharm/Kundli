import test from "node:test";
import assert from "node:assert/strict";
import {analyzeNabhasaYogas} from "../src/nabhasa-yogas.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const chart=(asc,signs)=>({lagna:{rashi:asc},graha:ids.map(id=>({id,rashi:signs[id]??1,longitude:((signs[id]??1)-1)*30+5}))});
const by=(c,id,options)=>analyzeNabhasaYogas(c,options).rules.find(x=>x.id===id);
test("seven classical grahas only; nodes do not affect formations",()=>{
 const c=chart(1,{Sun:1,Moon:1,Mars:1,Mercury:1,Jupiter:1,Venus:1,Saturn:1});
 const a=analyzeNabhasaYogas(c);c.graha.push({id:"MeanRahu",rashi:4,longitude:95},{id:"MeanKetu",rashi:10,longitude:275});
 assert.deepEqual(analyzeNabhasaYogas(c).matches,a.matches);
 assert.equal(a.rules.filter(x=>x.group==="sankhya"&&x.status==="suppressed").length,1);
});
test("Ashraya modality patterns rotate through all 12 signs",()=>{
 const mods=[1,4,7,10],fixed=[2,5,8,11],dual=[3,6,9,12];
 for(let start=1;start<=12;start++){
  for(const [id,set] of [["rajju",mods],["musala",fixed],["nala",dual]]){
   const c=chart(1,Object.fromEntries(ids.map((id,i)=>[id,set[(i+start-1)%4]])));
   assert.equal(by(c,id).status,"present");
  }
 }
});
test("Nauka seven-house window rotates with each ascendant",()=>{
 for(let asc=1;asc<=12;asc++){
  const houseSigns=h=>((asc+h-2)%12)+1;
  const c=chart(asc,Object.fromEntries(ids.map((id,i)=>[id,houseSigns(i+1)])));
  assert.equal(by(c,"nauka").status,"present");
 }
});
test("Ardhachandra uses a non-kendra seven-house start per Saravali 21.13",()=>{
 for(let asc=1;asc<=12;asc++){
  const houseSigns=h=>((asc+h-2)%12)+1;
  const c=chart(asc,Object.fromEntries(ids.map((id,i)=>[id,houseSigns(i+2)])));
  assert.equal(by(c,"ardhachandra").status,"present");
 }
});
test("Hala searches all 12 possible reference houses, not only Lagna trines",()=>{
 const c=chart(1,{Sun:2,Moon:6,Mars:10,Mercury:2,Jupiter:6,Venus:10,Saturn:2});
 const r=by(c,"hala");assert.equal(r.status,"present");
 assert.ok(r.evidence.referenceHouses.includes(2));
});
test("Sankhya is retained but suppressed by a prior Nabhasa match",()=>{
 const c=chart(1,{Sun:1,Moon:1,Mars:1,Mercury:1,Jupiter:1,Venus:1,Saturn:1});
 const r=by(c,"gola");assert.equal(r.status,"suppressed");assert.ok(r.suppressedBy.includes("rajju"));
});
test("Dala remains indeterminate unless Saravali profile and explicit natural classes supplied",()=>{
 const c=chart(1,{Sun:1,Moon:1,Mars:1,Mercury:4,Jupiter:7,Venus:10,Saturn:8});
 assert.equal(by(c,"mala").status,"indeterminate");
 const nature=Object.fromEntries(ids.map(id=>[id,["Jupiter","Venus","Mercury","Moon"].includes(id)?"benefic":"malefic"]));
 assert.equal(by(c,"mala",{dalaProfile:"saravali-santhanam-exclusive-four-kendra",naturalNature:nature}).status,"present");
});
test("Vajra/Yava never guess benefic/malefic nature",()=>{
 const c=chart(1,{Sun:4,Moon:1,Mars:10,Mercury:7,Jupiter:1,Venus:7,Saturn:4});
 assert.equal(by(c,"vajra").status,"indeterminate");
});
test("the registry exposes all 32 named formations",()=>{
 const r=analyzeNabhasaYogas(chart(1,{}));
 assert.equal(r.rules.length,32);
 assert.equal(r.rules.filter(x=>x.group==="ashraya").length,3);
 assert.equal(r.rules.filter(x=>x.group==="dala").length,2);
 assert.equal(r.rules.filter(x=>x.group==="akriti").length,20);
 assert.equal(r.rules.filter(x=>x.group==="sankhya").length,7);
});
test("invalid charts fail closed and input is not mutated",()=>{
 const c=chart(1,{}),before=JSON.stringify(c);
 assert.doesNotThrow(()=>analyzeNabhasaYogas(c));
 assert.equal(JSON.stringify(c),before);
 assert.throws(()=>analyzeNabhasaYogas({...c,graha:c.graha.slice(1)}));
 assert.throws(()=>analyzeNabhasaYogas({...c,graha:[...c.graha,c.graha[0]]}));
 const bad=chart(1,{});bad.graha[0].longitude=90;assert.throws(()=>analyzeNabhasaYogas(bad));
});
