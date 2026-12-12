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
