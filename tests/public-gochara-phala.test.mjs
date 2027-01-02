import test from "node:test";
import assert from "node:assert/strict";
import {analyzeDailyGocharaByRashi,FAVORABLE} from "../src/daily-gochara.mjs";
import {publicGocharaPhala} from "../src/public-gochara-phala.mjs";
const ids=Object.keys(FAVORABLE);
function sky(rashi=1,model="Mean"){
 return {nodeModel:model,graha:ids.map(id=>({id:["Rahu","Ketu"].includes(id)?model+id:id,name:id,rashi,nakshatra:1}))};
}
const boundary=(uncertain=[])=>({signSensitive:uncertain.length>0,taraSensitive:false,byId:Object.fromEntries(ids.map(id=>[id,{rashi:uncertain.includes(id)}]))});
const all=r=>r.groups.flatMap(g=>g.findings);
test("shared public phala covers 96 classical sign clauses and omits independent Ketu claims",()=>{
 const verse=(id,h)=>({Sun:9+Math.floor((h-1)/4),Moon:12,Mars:h<=4?13:h<=6?14:h<=9?15:16,Mercury:17,Jupiter:18+Math.floor((h-1)/4),Venus:21,Saturn:h<=8?22:23,Rahu:24})[id];
 for(const model of ["Mean","True"])for(let house=1;house<=12;house++){
  const result=analyzeDailyGocharaByRashi(1,sky(house,model));
  const p=publicGocharaPhala(result,boundary());
  assert.deepEqual(p.groups.map(g=>g.id),["daily","current","long"]);
  assert.equal(all(p).length,9);
  for(const f of all(p)){
   assert.equal(f.house,house);
   if(f.id==="Ketu"){assert.equal(f.tone,"unavailable");assert.equal(f.text,null);assert.equal(f.source,null);}
   else{assert.ok(f.text);assert.equal(f.source,"फलदीपिका 26."+verse(f.id,house));}
  }
 }
});
test("vedha, unresolved node and sector boundary qualify rather than invent a verdict",()=>{
 const s=sky(1);s.graha.find(g=>g.id==="Sun").rashi=3;
 s.graha.find(g=>g.id==="Mars").rashi=9;
 let r=analyzeDailyGocharaByRashi(1,s);
 assert.equal(all(publicGocharaPhala(r,boundary())).find(f=>f.id==="Sun").tone,"qualified");
 s.graha.find(g=>g.id==="Mars").rashi=1;
 r=analyzeDailyGocharaByRashi(1,s);
 assert.equal(all(publicGocharaPhala(r,boundary())).find(f=>f.id==="Sun").tone,"supportive");
 s.graha.find(g=>g.id==="MeanRahu").rashi=9;
 r=analyzeDailyGocharaByRashi(1,s);
 assert.equal(all(publicGocharaPhala(r,boundary())).find(f=>f.id==="Sun").tone,"qualified");
 const p=publicGocharaPhala(r,boundary(["Sun"]));
 assert.equal(all(p).find(f=>f.id==="Sun").tone,"uncertain");
 assert.equal(all(p).find(f=>f.id==="Sun").text,null);
 assert.equal(p.practice,null);
});
test("stable factual inputs produce identical text; only a general optional practice is selected",()=>{
 const r=analyzeDailyGocharaByRashi(1,sky(1));
 const p=publicGocharaPhala(r,boundary());
 assert.deepEqual(p,publicGocharaPhala(structuredClone(r),boundary()));
 assert.equal(p.practice.kind,"general-practice");
 assert.equal(p.practice.source,"फलदीपिका 26.49–50");
 const allFavorable=analyzeDailyGocharaByRashi(1,sky(11));
 assert.equal(publicGocharaPhala(allFavorable,boundary()).practice,null);
 const invalid=structuredClone(r);invalid.rows.pop();assert.throws(()=>publicGocharaPhala(invalid,boundary()));
 assert.throws(()=>publicGocharaPhala(r,null));
});

test("public practice is immediate, optional and general in both node models, with no planet-specific prescription",()=>{
 for(const nodeModel of ["Mean","True"])for(let sign=1;sign<=12;sign++){
  const result=analyzeDailyGocharaByRashi(1,sky(sign,nodeModel));
  const p=publicGocharaPhala(result,boundary());
  const caution=all(p).some(f=>f.tone==="caution");
  assert.equal(Boolean(p.practice),caution);
  if(p.practice){
   assert.equal(p.practice.text,"अभी कुछ क्षण श्रद्धापूर्वक अपने इष्टदेव का स्मरण करें। अवसर मिले तो किसी की निःस्वार्थ सहायता करें।");
   assert.equal(p.practice.kind,"general-practice");
   assert.doesNotMatch(p.practice.text,/रत्न|उपवास|हवन|अनुष्ठान|अनिवार्य|जप संख्या/);
  }
  assert.equal(publicGocharaPhala(result,boundary(["Moon"])).practice,null);
 }
});
