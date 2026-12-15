import test from "node:test";
import assert from "node:assert/strict";
import {transitBoundaryFlags,transitBoundaryReview} from "../src/gochara-boundary.mjs";
test("review margins cover either side of every sector boundary including zero",()=>{
 for(const [key,n] of [["rashi",12],["nakshatra",27],["pada",108],["kakshya",96]]){
  for(let i=0;i<n;i++){
   const b=i*360/n;
   for(const shift of [-24,0,24])assert.equal(transitBoundaryFlags((b+shift/3600+360)%360)[key],true);
   for(const shift of [-26,26])assert.equal(transitBoundaryFlags((b+shift/3600+360)%360)[key],false);
  }
 }
 for(const v of [-1,360,NaN,Infinity])assert.throws(()=>transitBoundaryFlags(v));
});
test("node sign review propagates to vedha but not unrelated Moon tara",()=>{
 const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","TrueRahu","TrueKetu"];
 const chart={graha:ids.map(id=>({id,longitude:id==="TrueRahu"?209.999: id==="TrueKetu"?29.999:12}))};
 const r=transitBoundaryReview(chart);
 assert.equal(r.signSensitive,true);
 assert.equal(r.byId.Rahu.rashi,true);
 assert.equal(r.byId.Ketu.rashi,true);
 assert.equal(r.taraSensitive,false);
 chart.graha[1].longitude=360/27;
 assert.equal(transitBoundaryReview(chart).taraSensitive,true);
});
