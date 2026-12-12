import test from "node:test";
import assert from "node:assert/strict";
import {analyzeClassicalYogas} from "../src/classical-yogas.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const chart=(asc,signs={})=>({lagna:{rashi:asc},graha:ids.map(id=>({id,rashi:signs[id]??1,longitude:((signs[id]??1)-1)*30+7}))});
const get=(c,id)=>analyzeClassicalYogas(c).rules.find(r=>r.id===id);
test("all five Mahapurusha rules independently checked against lagna and Moon",()=>{
 for(const [graha,id,valid] of [["Mars","ruchaka",[1,8,10]],["Mercury","bhadra",[3,6]],["Jupiter","hamsa",[4,9,12]],["Venus","malavya",[2,7,12]],["Saturn","shasha",[7,10,11]]]){
  for(let asc=1;asc<=12;asc++)for(let moon=1;moon<=12;moon++)for(let r=1;r<=12;r++){
   const v=get(chart(asc,{Moon:moon,[graha]:r}),id),bases=[];
   if(valid.includes(r)){
    if((r-asc+12)%3===0)bases.push("lagna");
    if((r-moon+12)%3===0)bases.push("moon");
   }
   assert.deepEqual(v.bases,bases);
   assert.equal(v.status,bases.length?"present":"absent");
  }
 }
});
test("Kesari and Sakata do not overlap; explicit lagna exception never shown as adverse",()=>{
 for(let asc=1;asc<=12;asc++)for(let moon=1;moon<=12;moon++)for(let guru=1;guru<=12;guru++){
  const c=chart(asc,{Moon:moon,Jupiter:guru}),k=get(c,"kesari"),s=get(c,"sakata");
  const d=(moon-guru+12)%12+1;
  assert.equal(k.status,(moon-guru+12)%3===0?"present":"absent");
  const status=![6,8,12].includes(d)?"absent":(moon-asc+12)%3===0?"cancelled":"present";
  assert.equal(s.status,status);
  assert.equal(Boolean(s.exception),status==="cancelled");
  assert.ok(!(k.status==="present"&&s.status==="present"));
 }
});
test("incomplete, duplicate and inconsistent chart fail closed, no mutations",()=>{
 const c=chart(1,{Moon:6,Jupiter:1}),before=JSON.stringify(c);
 assert.equal(get(c,"sakata").status,"present");
 assert.equal(JSON.stringify(c),before);
 assert.throws(()=>analyzeClassicalYogas({...c,graha:c.graha.slice(1)}));
 assert.throws(()=>analyzeClassicalYogas({...c,graha:[...c.graha,c.graha[0]]}));
 assert.throws(()=>analyzeClassicalYogas({...c,lagna:{rashi:0}}));
 const bad=chart(1);bad.graha[0].longitude=90;
 assert.throws(()=>analyzeClassicalYogas(bad));
});

test("lunar yoga formation is mutually exclusive and excludes Sun and nodes",()=>{
 for(let m=1;m<=12;m++)for(let a=1;a<=12;a++)for(let b=1;b<=12;b++){
  const c=chart(1,{Moon:m,Sun:m%12+1,Mars:a,Mercury:b,Jupiter:m,Venus:m,Saturn:m});
  c.graha.push({id:"MeanRahu",rashi:m%12+1,longitude:(m%12)*30+7});
  const r=analyzeClassicalYogas(c).rules.filter(v=>v.group==="lunar");
  const d=[a,b].map(v=>(v-m+12)%12+1),second=d.includes(2),twelfth=d.includes(12);
  const expected=second&&twelfth?"durudhura":second?"sunapha":twelfth?"anapha":null;
  assert.deepEqual(r.filter(v=>v.nature==="favorable"&&v.status==="present").map(v=>v.id),expected?[expected]:[]);
  assert.equal(r.find(v=>v.id==="kemadruma").status,expected?"absent":"cancelled");
 }
});
test("Kemadruma checks each exception and never labels Sun-only ambiguity as present",()=>{
 const base={Moon:2,Sun:4,Mars:4,Mercury:4,Jupiter:4,Venus:4,Saturn:4};
 const fixture=chart(1,base);
 // Gemini/Aries adjacent to Taurus absent; Cancer is a lagna kendra.
 assert.equal(get(fixture,"kemadruma").status,"cancelled");
 assert.match(get(fixture,"kemadruma").exception,/लग्न से केन्द्र/);
 const plain={Moon:2,Sun:6,Mars:6,Mercury:6,Jupiter:6,Venus:6,Saturn:6};
 assert.equal(get(chart(1,plain),"kemadruma").status,"present");
 assert.equal(get(chart(2,plain),"kemadruma").status,"cancelled");
 assert.match(get(chart(1,{...plain,Mars:2}),"kemadruma").exception,/चन्द्रमा के साथ/);
 assert.match(get(chart(1,{...plain,Mars:5}),"kemadruma").exception,/चन्द्र से केन्द्र/);
 assert.equal(get(chart(1,{...plain,Sun:4}),"kemadruma").status,"indeterminate");
 assert.equal(get(chart(1,{...plain,Sun:2}),"kemadruma").status,"indeterminate");
 assert.equal(get(chart(1,{...plain,Mars:3}),"kemadruma").status,"absent");
});
