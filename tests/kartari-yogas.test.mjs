import test from "node:test";
import assert from "node:assert/strict";
import {analyzeKartari} from "../src/kartari-yogas.mjs";
const base={Sun:10,Moon:100,Mars:130,Mercury:190,Jupiter:40,Venus:340,Saturn:220,MeanRahu:75,MeanKetu:255};
const chart=(asc=1,positions={},nodeModel="Mean")=>({nodeModel,lagna:{rashi:asc},graha:Object.entries({...base,...positions}).map(([id,longitude])=>({id:id.replace(/^Mean/,nodeModel),longitude,rashi:Math.floor(longitude/30)+1}))});
test("pure beneficial/malefic, mixed, empty and complete nodes",()=>{
 const c=chart(),before=JSON.stringify(c);
 const r=analyzeKartari(c);
 assert.equal(r.status,"shubha");
 assert.deepEqual(r.second,[{id:"Jupiter",nature:"benefic"}]);
 assert.deepEqual(r.twelfth,[{id:"Venus",nature:"benefic"}]);
 assert.equal(JSON.stringify(c),before);
 assert.equal(analyzeKartari(chart(1,{Mars:40,Saturn:340,Jupiter:130,Venus:220})).status,"papa");
 assert.equal(analyzeKartari(chart(1,{Mars:40})).status,"mixed");
 assert.equal(analyzeKartari(chart(1,{Venus:310})).status,"absent");
 assert.equal(analyzeKartari(chart(1,{MeanRahu:45,MeanKetu:225})).status,"mixed");
 assert.equal(analyzeKartari(chart(1,{},"True")).status,"shubha");
 assert.equal(analyzeKartari({...c,graha:c.graha.slice(0,7)}).status,"incomplete");
});
test("lunar phase classification and exact new/full boundary uncertainty",()=>{
 for(const [moon,nature] of [[10,"uncertain"],[10.00001,"benefic"],[189.99999,"benefic"],[190,"uncertain"],[190.00001,"malefic"],[9.99999,"malefic"]]){
  assert.equal(analyzeKartari(chart(1,{Moon:moon})).classification.Moon,nature);
 }
 assert.equal(analyzeKartari(chart(1,{Sun:350,Moon:10})).classification.Moon,"benefic");
});
test("Mercury changes nature only under stated conjunction convention; no recursive classification",()=>{
 for(const [p,n] of [[{Mercury:11},"malefic"],[{Mercury:105},"benefic"],[{Mercury:76},"malefic"],[{Mercury:195,Moon:190},"uncertain"],[{Mercury:195,Moon:195},"malefic"],[{Mercury:41},"benefic"]]){
  assert.equal(analyzeKartari(chart(1,p)).classification.Mercury,n);
 }
 const r=analyzeKartari(chart(1,{Mercury:41,Mars:42}));
 assert.deepEqual(r.mercuryMalefics,["Mars"]);
 assert.equal(r.status,"mixed");
});
test("all 12 ascendants and 12 × 12 sign positions, independent side counts",()=>{
 let count=0;
 for(let asc=1;asc<=12;asc++)for(let j=1;j<=12;j++)for(let v=1;v<=12;v++){
  const c=chart(asc,{Jupiter:(j-1)*30+5,Venus:(v-1)*30+5});
  const r=analyzeKartari(c);
  const n=id=>id.replace(/^Mean/,"");
  const side=h=>c.graha.filter(g=>(g.rashi-asc+12)%12+1===h).map(g=>n(g.id));
  assert.deepEqual(r.second.map(g=>g.id),side(2));
  assert.deepEqual(r.twelfth.map(g=>g.id),side(12));
  const a=side(2).map(id=>r.classification[id]),b=side(12).map(id=>r.classification[id]);
  const expected=!a.length||!b.length?"absent":new Set([...a,...b]).size===1&&a[0]==="benefic"?"shubha":new Set([...a,...b]).size===1&&a[0]==="malefic"?"papa":"mixed";
  assert.equal(r.status,expected);count++;
 }
 assert.equal(count,1728);
});
test("invalid and inconsistent charts rejected",()=>{
 const c=chart();
 assert.throws(()=>analyzeKartari({...c,graha:c.graha.slice(0,8)}));
 assert.throws(()=>analyzeKartari({...c,nodeModel:"True"}));
 assert.throws(()=>analyzeKartari({...c,graha:[...c.graha,c.graha[0]]}));
 assert.throws(()=>analyzeKartari({...c,lagna:{rashi:13}}));
});
