import test from "node:test";
import assert from "node:assert/strict";
import {analyzeBhavaContext,publicBhavaSummary} from "../src/bhava-context.mjs";
import {navamshaRashi} from "../src/kundli.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","MeanRahu","MeanKetu"];
const lords=["Mars","Venus","Mercury","Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn","Saturn","Jupiter"];
function chart(asc,shift){
 const longitudes=[15,45,75,105,135,165,195,225,45].map(v=>(v+30*shift)%360);
 return {nodeModel:"Mean",lagna:{rashi:asc},graha:ids.map((id,i)=>{
 const longitude=longitudes[i],q=Math.floor(longitude*108/360),n=Math.floor(q/4)+1,p=q%4+1;
 return {id,longitude,rashi:Math.floor(longitude/30)+1,nakshatra:n,pada:p,navamshaRashi:navamshaRashi(n,p)};
 })};
}
test("144 synthetic chart configurations preserve each of twelve houses and all nine occupants",()=>{
 for(let asc=1;asc<=12;asc++)for(let s=0;s<12;s++){
 const c=chart(asc,s),before=JSON.stringify(c),v=analyzeBhavaContext(c);
 assert.equal(v.houses.length,12);
 assert.equal(v.houses.flatMap(h=>h.occupants).length,9);
 for(const h of v.houses){
 assert.equal(h.rashi,(asc+h.house-2)%12+1);
 assert.equal(h.lord.id,lords[h.rashi-1]);
 const g=c.graha.find(g=>g.id===h.lord.id);
 assert.equal(h.lord.house,(g.rashi-asc+12)%12+1);
 assert.equal(h.lordAspect,h.aspects.some(a=>a.id===h.lord.id));
 assert.deepEqual(h.beneficAspects,h.aspects.filter(a=>a.nature==="benefic").map(a=>a.id));
 assert.equal(h.assessment,"partial-evidence");
 }
 const pub=publicBhavaSummary(v);assert.deepEqual(pub.map(h=>h.house),[1,2,7,10]);
 assert.ok(pub.every(h=>!Object.hasOwn(h,"aspects")&&!Object.hasOwn(h,"occupants")));
 assert.equal(JSON.stringify(c),before);
 }
});
test("invalid node model or missing graha rejected",()=>{
 const c=chart(1,0);assert.throws(()=>analyzeBhavaContext({...c,nodeModel:"True"}));
 assert.throws(()=>analyzeBhavaContext({...c,graha:c.graha.slice(0,7)}));
});
