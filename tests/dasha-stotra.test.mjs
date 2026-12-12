import test from "node:test";
import assert from "node:assert/strict";
import {buildVimshottari} from "../src/vimshottari.mjs";
import {conditionalDashaStotras} from "../src/dasha-stotra.mjs";
const utc=new Date("2000-01-01T00:00:00Z");
const timeline=buildVimshottari({utc,moonLongitude:0,yearDays:365.25,balanceMethod:"lunar-arc"});
const at=(major,sub)=>new Date(timeline.periods.find(p=>p.lord===major).antardashas.find(p=>p.lord===sub).startMs);
const fixture=(asc,house)=>({utc:utc.toISOString(),lagna:{rashi:asc},graha:[{id:"Mercury",rashi:(asc+house-2)%12+1}]});
test("all 144 chart positions in each of two period combinations",()=>{
 for(let asc=1;asc<=12;asc++)for(let h=1;h<=12;h++){
  const chart=fixture(asc,h),before=JSON.stringify(chart);
  const sun=conditionalDashaStotras(chart,timeline,at("Sun","Mercury"));
  const moon=conditionalDashaStotras(chart,timeline,at("Moon","Mercury"));
  assert.equal(sun.length,[9,12].includes(asc)&&h===2?1:0);
  assert.equal(moon.length,[2,5,9,12].includes(asc)?1:0);
  for(const s of [...sun,...moon])assert.equal(s.id,"vishnu-sahasranama");
  assert.deepEqual(conditionalDashaStotras(chart,timeline,at("Mercury","Moon")),[]);
  assert.deepEqual(conditionalDashaStotras(chart,timeline,new Date(+utc-1)),[]);
  assert.equal(JSON.stringify(chart),before);
 }
});
test("reject mismatched birth instant or missing required placement",()=>{
 const c=fixture(9,2);
 assert.throws(()=>conditionalDashaStotras({...c,utc:"2001-01-01T00:00:00Z"},timeline,at("Sun","Mercury")));
 assert.throws(()=>conditionalDashaStotras({...c,graha:[]},timeline,at("Sun","Mercury")));
});
