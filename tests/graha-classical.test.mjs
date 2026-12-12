import test from "node:test";
import assert from "node:assert/strict";
import {grahaDignity,fullGrahaAspects,analyzeClassicalPlacements,moolatrikonaPosition,naturalRelationship,compoundRelationship} from "../src/graha-classical.mjs";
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

test("Parashari moolatrikona intervals and exact boundaries",()=>{
 const rules=[["Sun",5,0,20],["Moon",2,3,30],["Mars",1,0,12],["Mercury",6,15,20],["Jupiter",9,0,10],["Venus",7,0,15],["Saturn",11,0,20]];
 for(const [id,sign,lo,hi] of rules){
  const base=(sign-1)*30;
  assert.equal(moolatrikonaPosition(id,base+(lo+hi)/2).present,true);
  assert.equal(moolatrikonaPosition(id,base+lo).present,!["Moon","Mercury"].includes(id));
  assert.equal(moolatrikonaPosition(id,base+hi-1e-8).present,true);
  assert.equal(moolatrikonaPosition(id,base+hi).present,false);
  assert.equal(moolatrikonaPosition(id,base+lo-1e-8<0?360-1e-8:base+lo-1e-8).present,false);
 }
 assert.equal(moolatrikonaPosition("MeanRahu",45),null);
});
test("derive all 42 directed natural relations from sign lords; compare traditional table",()=>{
 const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
 const matrix=[
  [null,1,1,0,1,-1,-1],
  [1,null,0,1,0,0,0],
  [1,1,null,-1,1,0,0],
  [1,-1,0,null,0,1,0],
  [1,1,1,-1,null,-1,0],
  [-1,-1,0,1,0,null,1],
  [-1,-1,-1,1,0,1,null]
 ];
 ids.forEach((from,i)=>ids.forEach((to,j)=>assert.equal(naturalRelationship(from,to),matrix[i][j],from+" → "+to)));
 assert.equal(naturalRelationship("MeanRahu","Sun"),null);
});
test("all relative signs, directional natural and symmetric temporary relations",()=>{
 const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
 const labels=["अधिशत्रु","शत्रु","सम","मित्र","अधिमित्र"];
 for(const from of ids)for(const to of ids)if(from!==to)for(let a=1;a<=12;a++)for(let b=1;b<=12;b++){
  const v=compoundRelationship(from,to,a,b),distance=(b-a+12)%12+1;
  assert.equal(v.temporary,[2,3,4,10,11,12].includes(distance)?1:-1);
  assert.equal(v.temporary,compoundRelationship(to,from,b,a).temporary);
  assert.equal(v.score,naturalRelationship(from,to)+v.temporary);
  assert.equal(v.label,labels[v.score+2]);
 }
 assert.equal(compoundRelationship("Sun","Sun",1,1),null);
 assert.throws(()=>compoundRelationship("Sun","Moon",0,1));
});
