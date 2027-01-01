import test from "node:test";
import assert from "node:assert/strict";
import {analyzeDailyGochara,analyzeDailyGocharaByRashi,FAVORABLE,VEDHA} from "../src/daily-gochara.mjs";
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
  assert.equal(r.vedhaEvaluated,true);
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

test("all source-specific vedha pairs cover exactly the favorable signs of seven grahas",()=>{
 const expected={Sun:[5,9,4,12],Moon:[2,5,12,8,4,9],Mars:[12,5,9],Saturn:[12,5,9],Mercury:[5,3,9,1,8,12],Jupiter:[12,8,10,4,3],Venus:[8,7,1,10,9,5,11,6,3]};
 const order={Sun:[11,3,10,6],Moon:[7,1,6,11,10,3],Mars:[3,11,6],Saturn:[3,11,6],Mercury:[2,4,6,8,10,11],Jupiter:[2,11,9,5,7],Venus:[1,2,3,4,5,8,9,12,11]};
 for(const [id,houses] of Object.entries(order)){
  assert.deepEqual(houses.map(h=>VEDHA[id][h]),expected[id]);
  assert.deepEqual([...houses].sort((a,b)=>a-b),[...FAVORABLE[id]].sort((a,b)=>a-b));
  for(const h of houses){
   const sky=chart(h);sky.graha.find(g=>g.id===id).rashi=h;
   const other=sky.graha.find(g=>g.id==="Jupiter"&&id!=="Jupiter")??sky.graha.find(g=>g.id==="Mars");
   other.rashi=VEDHA[id][h];
   const r=analyzeDailyGochara(chart(),sky).rows.find(g=>g.id===id);
   assert.ok(r.vedha.blockers.includes(other.id));
  }
 }
});
test("reciprocal exceptions and unresolved node blockers are not silently declared obstructed or clear",()=>{
 for(const [id,except,house] of [["Sun","Saturn",3],["Saturn","Sun",3],["Moon","Mercury",7],["Mercury","Moon",2]]){
  const target=VEDHA[id][house],sky=chart(target===1?2:1);
  sky.graha.find(g=>g.id===id).rashi=house;
  sky.graha.find(g=>g.id===except).rashi=target;
  let r=analyzeDailyGochara(chart(),sky).rows.find(g=>g.id===id);
  assert.equal(r.vedha.status,"clear");
  sky.graha.find(g=>g.id==="MeanRahu").rashi=target;
  r=analyzeDailyGochara(chart(),sky).rows.find(g=>g.id===id);
  assert.equal(r.vedha.status,"node-scope-unresolved");
  assert.deepEqual(r.vedha.nodeCandidates,["Rahu"]);
 }
});

test("sign-only mode matches complete-chart Moon-relative evidence without inventing Tara",()=>{
 for(const model of ["Mean","True"])for(let birth=1;birth<=12;birth++)for(let move=1;move<=12;move++){
  const sky=chart(move,27,model);
  // Mix positions so the comparison exercises vedha and node candidates.
  sky.graha.forEach((g,i)=>g.rashi=(move+i-1)%12+1);
  const full=analyzeDailyGochara(chart(birth,13,model),sky);
  const signOnly=analyzeDailyGocharaByRashi(birth,sky);
  assert.deepEqual(signOnly,{...full,birthNakshatra:null,tara:null});
  assert.notEqual(full.tara,null);
 }
});
test("sign-only mode rejects invalid or absent Moon sign and snapshot",()=>{
 for(const r of [0,13,1.5,"1",null,undefined,NaN])assert.throws(()=>analyzeDailyGocharaByRashi(r,chart()));
 for(const model of ["",null,"unknown"])assert.throws(()=>analyzeDailyGocharaByRashi(1,chart(1,1,model)));
 const incomplete=chart();incomplete.graha.pop();assert.throws(()=>analyzeDailyGocharaByRashi(1,incomplete));
 const duplicate=chart();duplicate.graha[1].id="Sun";assert.throws(()=>analyzeDailyGocharaByRashi(1,duplicate));
 assert.throws(()=>analyzeDailyGocharaByRashi(1,null));
});
