import test from "node:test";
import assert from "node:assert/strict";
import {analyzeClassicalDoshas} from "../src/classical-doshas.mjs";
import {navamshaRashi} from "../src/kundli.mjs";
const base={Sun:15,Moon:100,Mars:130,Mercury:19,Jupiter:40,Venus:340,Saturn:220,MeanRahu:75,MeanKetu:255};
const chart=(asc=1,positions={})=>({nodeModel:"Mean",lagna:{rashi:asc},graha:Object.entries({...base,...positions}).map(([id,longitude])=>{
 const q=Math.floor(longitude*108/360),nakshatra=Math.floor(q/4)+1,pada=q%4+1;
 return {id,longitude,rashi:Math.floor(longitude/30)+1,nakshatra,pada,navamshaRashi:navamshaRashi(nakshatra,pada)};
})});
const pitri=(c,v)=>analyzeClassicalDoshas(c).pitri.rules.find(r=>r.id==="pitri-"+v);
test("all ascendants and Mars positions, five versus six houses without conflating conventions",()=>{
 for(let asc=1;asc<=12;asc++)for(let m=1;m<=12;m++){
 const c=chart(asc,{Mars:(m-1)*30+5}),before=JSON.stringify(c),r=analyzeClassicalDoshas(c).mangala;
 const h=(m-asc+12)%12+1;
 assert.equal(r.house,h);assert.equal(r.candidate,[1,4,7,8,12].includes(h));
 assert.equal(r.popularScreen[0].flag,[1,2,4,7,8,12].includes(h));
 assert.equal(r.status,!r.candidate?"absent":r.benefics.length?"exception":r.uncertain.length?"indeterminate":"conditions-match");
 assert.equal(JSON.stringify(c),before);
 }
});
test("benefic conjunction and full aspects, and uncertain Moon not silently benefic",()=>{
 const a=analyzeClassicalDoshas(chart(1,{Mars:15,Jupiter:18})).mangala;
 assert.equal(a.status,"exception");assert.ok(a.benefics.some(x=>x.id==="Jupiter"&&x.conjunction));
 const b=analyzeClassicalDoshas(chart(1,{Mars:15,Jupiter:250})).mangala;
 assert.equal(b.status,"exception");assert.ok(b.benefics.some(x=>x.id==="Jupiter"&&x.aspect));
 const c=analyzeClassicalDoshas(chart(1,{Mars:15,Sun:15,Moon:15,Jupiter:40,Venus:340,Mercury:19})).mangala;
 assert.equal(c.status,"indeterminate");
 const d=analyzeClassicalDoshas(chart(1,{Mars:15,Sun:15,Moon:250,Jupiter:40,Venus:340,Mercury:19})).mangala;
 assert.equal(d.status,"conditions-match");
});
test("83.20 requires all five conditions; Saturn navamsha and both sides, not just Sun Rahu",()=>{
 const p={Sun:192,Mars:160,Saturn:220};
 assert.equal(pitri(chart(3,p),20).status,"conditions-match");
 for(const [asc,change] of [[4,{}],[3,{Sun:182}],[3,{Mars:130}],[3,{Saturn:250}]]){
 assert.notEqual(pitri(chart(asc,{...p,...change}),20).status,"conditions-match");
 }
 const r=analyzeClassicalDoshas(chart(1,{Sun:75,MeanRahu:75}));
 assert.ok(r.pitri.rules.every(x=>x.status==="no-match"));
});
test("83.28 requires eighth Sun, fifth Saturn, fifth lord with Rahu, malefic in lagna",()=>{
 // Taurus lagna; Virgo fifth lord Mercury; Sagittarius eighth.
 const p={Sun:250,Saturn:160,Mercury:75,MeanRahu:75,MeanKetu:255,Mars:40,Jupiter:310,Moon:100,Venus:340};
 assert.equal(pitri(chart(2,p),28).status,"conditions-match");
 for(const change of [{Sun:220},{Saturn:130},{Mercury:105},{Mars:10}]){
  assert.notEqual(pitri(chart(2,{...p,...change}),28).status,"conditions-match");
 }
});
test("incomplete node pair and invalid Sun navamsha fail closed",()=>{
 const c=chart();assert.throws(()=>analyzeClassicalDoshas({...c,graha:c.graha.slice(0,7)}));
 c.graha[0].navamshaRashi=12;assert.throws(()=>analyzeClassicalDoshas(c));
});
