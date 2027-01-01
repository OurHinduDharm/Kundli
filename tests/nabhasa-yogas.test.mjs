import test from "node:test";
import assert from "node:assert/strict";
import {analyzeNabhasaYogas} from "../src/nabhasa-yogas.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const chart=(asc,signs)=>({lagna:{rashi:asc},graha:ids.map(id=>({id,rashi:signs[id]??1,longitude:((signs[id]??1)-1)*30+5}))});
const by=(c,id,options)=>analyzeNabhasaYogas(c,options).rules.find(x=>x.id===id);
const nature=(benefics,malefics)=>Object.fromEntries(ids.map(id=>[id,benefics.includes(id)?"benefic":malefics.includes(id)?"malefic":"neutral"]));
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
test("Hala is limited to the three non-lagna trines; Shringataka is separate",()=>{
 for(const set of [[2,6,10],[3,7,11],[4,8,12]]){
  const signs=Object.fromEntries(ids.map((id,i)=>[id,set[i%3]]));
  assert.equal(by(chart(1,signs),"hala").status,"present");
 }
 const shringataka=chart(1,{Sun:1,Moon:5,Mars:9,Mercury:1,Jupiter:5,Venus:9,Saturn:1});
 assert.equal(by(shringataka,"hala").status,"absent");
 assert.equal(by(shringataka,"shringataka").status,"present");
 const incomplete=chart(1,{Sun:2,Moon:6,Mars:2,Mercury:6,Jupiter:2,Venus:6,Saturn:2});
 assert.equal(by(incomplete,"hala").status,"absent");
});
test("Gada, Shakata and Vihaga require both named houses occupied",()=>{
 const oneHouse=chart(1,{Sun:1,Moon:1,Mars:1,Mercury:1,Jupiter:1,Venus:1,Saturn:1});
 assert.equal(by(oneHouse,"gada").status,"absent");
 assert.equal(by(oneHouse,"shakata").status,"absent");
 const bothGada=chart(1,{Sun:1,Moon:1,Mars:1,Mercury:4,Jupiter:4,Venus:4,Saturn:4});
 assert.equal(by(bothGada,"gada").status,"present");
 const bothShakata=chart(1,{Sun:1,Moon:1,Mars:1,Mercury:7,Jupiter:7,Venus:7,Saturn:7});
 assert.equal(by(bothShakata,"shakata").status,"present");
 const bothVihaga=chart(1,{Sun:4,Moon:4,Mars:4,Mercury:10,Jupiter:10,Venus:10,Saturn:10});
 assert.equal(by(bothVihaga,"vihaga").status,"present");
});
test("Vapi preserves BPHS non-kendra and BJ/Saravali exclusive-set variants",()=>{
 const mixed=chart(1,{Sun:2,Moon:3,Mars:5,Mercury:6,Jupiter:8,Venus:9,Saturn:11});
 let variants=by(mixed,"vapi").evidence.variants;
 assert.equal(variants.find(x=>x.id==="bphs-non-kendra").status,"present");
 assert.equal(variants.find(x=>x.id==="brihat-jataka-panaphara").status,"absent");
 assert.equal(variants.find(x=>x.id==="brihat-jataka-apoklima").status,"absent");
 const panaphara=chart(1,{Sun:2,Moon:5,Mars:8,Mercury:11,Jupiter:2,Venus:5,Saturn:8});
 variants=by(panaphara,"vapi").evidence.variants;
 assert.equal(variants.find(x=>x.id==="brihat-jataka-panaphara").status,"present");
 assert.equal(variants.find(x=>x.id==="saravali-panaphara").status,"present");
 assert.equal(variants.find(x=>x.id==="brihat-jataka-apoklima").status,"absent");
 const apoklima=chart(1,{Sun:3,Moon:6,Mars:9,Mercury:12,Jupiter:3,Venus:6,Saturn:9});
 variants=by(apoklima,"vapi").evidence.variants;
 assert.equal(variants.find(x=>x.id==="brihat-jataka-apoklima").status,"present");
 assert.equal(variants.find(x=>x.id==="saravali-apoklima").status,"present");
});
test("Dala source traditions remain separately indeterminate",()=>{
 const c=chart(1,{Sun:1,Moon:4,Mars:7,Mercury:10,Jupiter:2,Venus:5,Saturn:8});
 for(const id of ["mala","sarpa"]){
  const r=by(c,id);
  assert.equal(r.status,"indeterminate");
  assert.ok(r.evidence.sourceProfiles.some(x=>x.id==="brihat-jataka-badarayana"));
  assert.ok(r.evidence.sourceProfiles.some(x=>x.id==="brihat-jataka-garga"));
 }
});
test("Vajra/Yava require explicit nature and occupancy of both houses on both axes",()=>{
 const c=chart(1,{Sun:4,Moon:1,Mars:10,Mercury:7,Jupiter:1,Venus:7,Saturn:4});
 assert.equal(by(c,"vajra").status,"indeterminate");
 const classes=nature(["Moon","Mercury","Jupiter","Venus"],["Sun","Mars","Saturn"]);
 assert.equal(by(c,"vajra",{naturalNature:classes}).status,"present");
 const missingAxis=chart(1,{Sun:4,Moon:1,Mars:4,Mercury:1,Jupiter:1,Venus:1,Saturn:4});
 assert.equal(by(missingAxis,"vajra",{naturalNature:classes}).status,"absent");
 const neutral={...classes,Moon:"neutral"};
 assert.equal(by(c,"vajra",{naturalNature:neutral}).status,"indeterminate");
});
test("Sankhya is retained but suppressed by a prior Nabhasa match",()=>{
 const c=chart(1,{Sun:1,Moon:1,Mars:1,Mercury:1,Jupiter:1,Venus:1,Saturn:1});
 const r=by(c,"gola");assert.equal(r.status,"suppressed");assert.ok(r.suppressedBy.includes("rajju"));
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

test("result evidence cannot mutate the next calculation's classical grahas or Hala sets",()=>{
 const c=chart(1,Object.fromEntries(ids.map((id,i)=>[id,[2,6,10][i%3]])));
 const expected=analyzeNabhasaYogas(c);
 const copy=analyzeNabhasaYogas(c);
 const evidence=copy.rules.find(x=>x.id==="hala").evidence;
 evidence.allowedHouseSets[0][0]=1;
 evidence.matchingHouseSets[0][1]=5;
 copy.countedBodies.pop();
 assert.deepEqual(analyzeNabhasaYogas(c),expected);
 assert.deepEqual(analyzeNabhasaYogas(c).countedBodies,ids);
 assert.throws(()=>analyzeNabhasaYogas({...c,graha:c.graha.slice(0,-1)}));
});

test("numbered Akriti shapes require every named house, not a subset",()=>{
 const cases=[["yupa",1,4],["shara",4,4],["shakti",7,4],["danda",10,4],["nauka",1,7],["kuta",4,7],["chatra",7,7],["chapa",10,7],["ardhachandra",2,7],["ardhachandra",3,7],["ardhachandra",5,7],["ardhachandra",6,7],["ardhachandra",8,7],["ardhachandra",9,7],["ardhachandra",11,7],["ardhachandra",12,7],["chakra",1,6,2],["samudra",2,6,2]];
 for(let asc=1;asc<=12;asc++){
  for(const [id,start,count,step=1] of cases){
   const hs=Array.from({length:count},(_,i)=>(start-1+i*step)%12+1);
   const positions=houses=>Object.fromEntries(ids.map((g,i)=>[g,(asc+houses[i%houses.length]-2)%12+1]));
   assert.equal(by(chart(asc,positions(hs)),id).status,"present");
   for(let missing=0;missing<count;missing++){
    const subset=hs.filter((_,i)=>i!==missing);
    assert.equal(by(chart(asc,positions(subset)),id).status,"absent");
   }
  }
 }
});

test("Dala named-triad source profiles distinguish Garga and Badarayana without guessing a global formation",()=>{
 const triples={mala:["Mercury","Jupiter","Venus"],sarpa:["Sun","Mars","Saturn"]};
 const axes=[1,4,7,10];
 const profile=(r,key)=>r.evidence.sourceProfiles.find(x=>x.id==="brihat-jataka-"+key);
 for(let asc=1;asc<=12;asc++){
  for(const [id,target] of Object.entries(triples)){
   const opposite=triples[id==="mala"?"sarpa":"mala"];
   const toSign=h=>(asc+h-2)%12+1;
   const fromHouses=hs=>chart(asc,Object.fromEntries(Object.entries(hs).map(([g,h])=>[g,toSign(h)])));
   for(const h1 of axes)for(const h2 of axes)for(const h3 of axes){
    if(new Set([h1,h2,h3]).size!==3)continue;
    const houses=Object.fromEntries([...target.map((g,i)=>[g,[h1,h2,h3][i]]),...opposite.map((g,i)=>[g,[2,3,5][i]])]);
    for(let moon=1;moon<=12;moon++){
     const c=fromHouses({...houses,Moon:moon});
     const r=by(c,id);
     assert.equal(r.status,"indeterminate");
     assert.equal(profile(r,"garga").status,"present");
     assert.equal(profile(r,"badarayana").status,"present");
     assert.equal(profile(r,"garga").evidence.moonCounted,false);
     assert.equal(profile(r,"garga").evidence.moonHouse,moon);
     assert.ok(!analyzeNabhasaYogas(c).precedence.sankhyaSuppressedBy.includes(id));
    }
    for(const oppositeGraha of opposite)for(const axis of axes){
     const mixed=by(fromHouses({...houses,[oppositeGraha]:axis,Moon:1}),id);
     assert.equal(profile(mixed,"garga").status,"present");
     assert.equal(profile(mixed,"badarayana").status,"absent");
    }
    const sameKendra=by(fromHouses({...houses,[target[2]]:h1,Moon:10}),id);
    const outsideKendra=by(fromHouses({...houses,[target[2]]:2,Moon:10}),id);
    for(const r of [sameKendra,outsideKendra])for(const key of ["garga","badarayana"])assert.equal(profile(r,key).status,"absent");
   }
  }
 }
 const c=chart(1,{Mercury:1,Jupiter:4,Venus:7,Sun:2,Moon:10,Mars:3,Saturn:5});
 const classes=nature(["Sun","Mars","Saturn"],["Mercury","Jupiter","Venus","Moon"]);
 assert.deepEqual(by(c,"mala").evidence,by(c,"mala",{naturalNature:classes}).evidence);
});
