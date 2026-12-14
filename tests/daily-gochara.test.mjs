import test from "node:test";
import assert from "node:assert/strict";
import {analyzeDailyGochara,FAVORABLE} from "../src/daily-gochara.mjs";
const ids=Object.keys(FAVORABLE);
function chart(rashi=1,nakshatra=1,nodeModel="Mean"){
 return {nodeModel,graha:ids.map(id=>({id:["Rahu","Ketu"].includes(id)?nodeModel+id:id,name:id,rashi,nakshatra}))};
}
test("all twelve birth signs and transit signs use inclusive counting",()=>{
 for(let natal=1;natal<=12;natal++)for(let moving=1;moving<=12;moving++){
  const r=analyzeDailyGochara(chart(natal),chart(moving));
  const house=(moving-natal+12)%12+1;
  assert.equal(r.moonHouse,house);
  assert.equal(r.rows.length,9);
  for(const g of r.rows){
   assert.equal(g.house,house);
   assert.equal(g.baseFavorable,FAVORABLE[g.id].includes(house));
  }
  assert.equal(r.vedhaEvaluated,false);
 }
});
test("traditional Tara cycle starts at birth star and wraps 27 to 1",()=>{
 const names=["जन्म","सम्पत्","विपत्","क्षेम","प्रत्यरि","साधक","नैधन","मित्र","परममित्र"];
 for(let b=1;b<=27;b++)for(let m=1;m<=27;m++){
  const r=analyzeDailyGochara(chart(1,b),chart(1,m)),count=(m-b+27)%27+1;
  assert.equal(r.tara.count,count);
  assert.equal(r.tara.name,names[(count-1)%9]);
 }
});
test("Saturn phases distinguish 12, 1, 2 and 4, 8 from natal Moon",()=>{
 const expected={12:"साढ़ेसाती — प्रथम चरण",1:"साढ़ेसाती — मध्य चरण",2:"साढ़ेसाती — अन्तिम चरण",4:"चतुर्थ शनि (ढैया)",8:"अष्टम शनि (ढैया)"};
 for(let house=1;house<=12;house++)assert.equal(analyzeDailyGochara(chart(),chart(house)).saturnPhase,expected[house]??null);
});
test("invalid and inconsistent birth/transit data fail closed",()=>{
 assert.throws(()=>analyzeDailyGochara(chart(),chart(1,1,"True")));
 assert.throws(()=>analyzeDailyGochara(chart(),chart(13)));
 const c=chart();c.graha.pop();assert.throws(()=>analyzeDailyGochara(c,chart()));
 const d=chart();d.graha[1].id="Sun";assert.throws(()=>analyzeDailyGochara(d,chart()));
});
