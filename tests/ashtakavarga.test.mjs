import test from "node:test";
import assert from "node:assert/strict";
import {calculateAshtakavarga,PLANETS,CONTRIBUTORS,BENEFIC_PLACES,EXPECTED_TOTALS} from "../src/ashtakavarga.mjs";
const birth=(signs=[9,2,9,9,3,9,12,12])=>({lagna:{rashi:signs[7]},graha:PLANETS.map((id,i)=>({id,rashi:signs[i]}))});
test("all 56 contribution rows are unique valid places; totals are fixed",()=>{
 for(const id of PLANETS){
  assert.equal(Object.keys(BENEFIC_PLACES[id]).length,8);
  for(const places of Object.values(BENEFIC_PLACES[id])){
   assert.equal(places.length,new Set(places).size);
   assert.ok(places.every(x=>Number.isInteger(x)&&x>=1&&x<=12));
  }
 }
 assert.deepEqual(Object.values(EXPECTED_TOTALS),[48,49,39,54,56,52,39]);
});
test("all 144 target/contributor signs via inverse inclusive counting",()=>{
 for(let n=1;n<=12;n++){
  const chart=birth(Array.from({length:8},(_,i)=>(n+i*3-1)%12+1));
  const r=calculateAshtakavarga(chart);
  for(let target=1;target<=12;target++){
   let sav=0;
   for(const id of PLANETS){
    let score=0;
    for(const c of CONTRIBUTORS){
     const natal=c==="Lagna"?chart.lagna.rashi:chart.graha.find(g=>g.id===c).rashi;
     const house=1+(target-natal+12)%12;
     const expected=Number(BENEFIC_PLACES[id][c].includes(house));
     assert.equal(r.bav[id].contributions[c][target-1],expected);
     score+=expected;
    }
    assert.equal(r.bav[id].points[target-1],score);
    assert.ok(score>=0&&score<=8);
    sav+=score;
   }
   assert.equal(r.sav[target-1],sav);
  }
  assert.equal(r.total,337);
  assert.equal(r.reduced,false);
 }
});
test("one-sign rotation shifts every BAV and SAV without changing totals",()=>{
 const a=birth(),b=birth([10,3,10,10,4,10,1,1]),r=calculateAshtakavarga(a),s=calculateAshtakavarga(b);
 const rotate=x=>[x[11],...x.slice(0,11)];
 for(const id of PLANETS)assert.deepEqual(s.bav[id].points,rotate(r.bav[id].points));
 assert.deepEqual(s.sav,rotate(r.sav));
});
test("source-specific Venus from Sun and lunar variant rows",()=>{
 assert.deepEqual(BENEFIC_PLACES.Venus.Sun,[8,11,12]);
 assert.deepEqual(BENEFIC_PLACES.Venus.Mars,[3,5,6,9,11,12]);
 assert.deepEqual(BENEFIC_PLACES.Moon.Moon,[1,3,6,7,10,11]);
 assert.deepEqual(BENEFIC_PLACES.Moon.Mars,[2,3,5,6,9,10,11]);
 assert.deepEqual(BENEFIC_PLACES.Moon.Jupiter,[1,4,7,8,10,11,12]);
});
test("nodes do not contribute and incomplete or invalid natal charts fail closed",()=>{
 const c=birth(),r=calculateAshtakavarga(c);
 c.graha.push({id:"MeanRahu",rashi:11},{id:"MeanKetu",rashi:5});
 assert.deepEqual(calculateAshtakavarga(c),r);
 assert.throws(()=>calculateAshtakavarga({...c,lagna:null}));
 assert.throws(()=>calculateAshtakavarga(birth([0,2,9,9,3,9,12,12])));
 assert.throws(()=>calculateAshtakavarga({...c,graha:c.graha.filter(g=>g.id!=="Moon")}));
 assert.throws(()=>calculateAshtakavarga({...c,graha:[...c.graha,c.graha[0]]}));
});

// Aiyar's worked Mars example, independently reported in the Mokshology chapter.
test("published Mars example: Capricorn five, Scorpio one",()=>{
 const r=calculateAshtakavarga(birth([1,2,10,2,4,12,7,12]));
 assert.equal(r.bav.Mars.points[9],5);
 assert.equal(r.bav.Mars.points[7],1);
 assert.equal(r.bav.Mars.total,39);
});

test("Aiyar's published Mars worked example, Brihat Jataka IX.8 note (b), printed p.100",()=>{
 // Published chart: Sun Aries; Moon and Mercury Taurus; Mars Capricorn;
 // Jupiter Cancer; Venus and Lagna Pisces; Saturn Libra.
 const chart=birth([1,2,10,2,4,12,7,12]);
 const expected=[3,3,3,4,5,2,5,1,2,5,3,3];
 assert.deepEqual(calculateAshtakavarga(chart).bav.Mars.points,expected);
});
