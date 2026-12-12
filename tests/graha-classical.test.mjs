import test from "node:test";
import assert from "node:assert/strict";
import {grahaDignity,fullGrahaAspects,analyzeClassicalPlacements} from "../src/graha-classical.mjs";
const rules=[
 ["Sun",[5],1,10,5,[7]],["Moon",[4],2,3,2,[7]],["Mars",[1,8],10,28,1,[4,7,8]],
 ["Mercury",[3,6],6,15,6,[7]],["Jupiter",[9,12],4,5,9,[5,7,9]],
 ["Venus",[2,7],12,27,7,[7]],["Saturn",[10,11],7,20,11,[3,7,10]]
];
test("seven grahas across all 12 signs preserve independent dignity flags",()=>{
 for(const [id,own,exalt,peak,moola] of rules)for(let r=1;r<=12;r++){
  const d=grahaDignity(id,(r-1)*30+peak);
  assert.equal(d.rashi,r);assert.equal(d.ownSign,own.includes(r));
  assert.equal(d.exaltedSign,r===exalt);assert.equal(d.debilitatedSign,r===(exalt+5)%12+1);
  assert.equal(d.moolatrikonaSign,r===moola);assert.equal(d.degree,peak);
  assert.equal(d.exaltationPoint,(exalt-1)*30+peak);
  assert.equal((d.debilitationPoint-d.exaltationPoint+360)%360,180);
 }
 const m=grahaDignity("Mercury",165);
 assert.ok(m.exaltedSign&&m.ownSign&&m.moolatrikonaSign);
 assert.equal(grahaDignity("MeanRahu",45),null);
 assert.equal(grahaDignity("TrueKetu",225),null);
 assert.throws(()=>grahaDignity("Sun",360));
});
test("all full graha drishti positions are inclusive ordinal counts",()=>{
 for(const [id,,,,,distances] of rules)for(let r=1;r<=12;r++){
  assert.deepEqual(fullGrahaAspects(id,r),distances.map(distance=>({distance,targetRashi:(r+distance-2)%12+1})));
 }
 assert.equal(fullGrahaAspects("TrueRahu",1),null);
 assert.throws(()=>fullGrahaAspects("Sun",0));
});
test("analysis maps target house and grahas without changing D1 or D9",()=>{
 const chart={lagna:{rashi:12},graha:[
  {id:"Mars",name:"मंगल",longitude:5,rashi:1,navamshaRashi:1},
  {id:"Moon",name:"चन्द्र",longitude:100,rashi:4,navamshaRashi:7},
  {id:"MeanRahu",name:"राहु",longitude:200,rashi:7,navamshaRashi:7}]};
 const original=JSON.stringify(chart),r=analyzeClassicalPlacements(chart);
 assert.equal(r[0].vargottama,true);
 assert.deepEqual(r[0].aspects[0],{distance:4,targetRashi:4,targetHouse:5,targetGrahas:["Moon"]});
 assert.deepEqual(r[0].aspects[1].targetGrahas,["MeanRahu"]);
 assert.equal(r[2].aspects,null);
 assert.equal(JSON.stringify(chart),original);
 assert.throws(()=>analyzeClassicalPlacements({...chart,graha:[...chart.graha,chart.graha[0]]}));
});
