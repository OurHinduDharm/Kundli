import test from "node:test";
import assert from "node:assert/strict";
import {analyzeDevotionalIndications} from "../src/devotional-guidance.mjs";
import {analyzeDevotionalOptions,rashiAspects,fifthHouseDevotionalIndications} from "../src/devotional-options.mjs";
import {grahaAvatarWorshipOption} from "../src/dasha-devotion.mjs";
import {navamshaRashi} from "../src/kundli.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu","Ketu"];
const position=(id,longitude)=>{const q=Math.floor(longitude*108/360),nakshatra=Math.floor(q/4)+1,pada=q%4+1;return {id,longitude,rashi:Math.floor(longitude/30)+1,nakshatra,pada,navamshaRashi:navamshaRashi(nakshatra,pada)};};
const chart=(lons,lagna=6,model="Mean")=>({nodeModel:model,lagna:{rashi:lagna},graha:ids.map((id,i)=>position(i>=7?model+id:id,lons[i]))});
test("reported lone Saturn D9 pattern: strict rules remain empty, fifth Venus gives Gauri, extended Saturn gives Kurma",()=>{
 // An anonymized, rounded planetary-placement regression; no birth metadata.
 const c=chart([244.2,152.63,217.43,263.69,73.14,280.97,260.46,295.38,115.38]);
 const before=JSON.stringify(c),r=analyzeDevotionalOptions(c);
 assert.deepEqual(r.classical,analyzeDevotionalIndications(c));
 for(const m of r.classical){assert.equal(m.atmakaraka.id,"Mercury");assert.equal(m.karakamsha,8);assert.equal(m.twelfth,7);assert.deepEqual(m.occupants,["Saturn"]);assert.deepEqual(m.indications,[]);assert.deepEqual(m.jaiminiIndications,[]);}
 assert.deepEqual(r.fifth.indications.map(v=>[v.id,v.graha,v.relation]),[["gauri","Venus","occupancy"]]);
 assert.equal(r.fifth.fifth,10);
 assert.ok(r.fifth.unnamed.some(v=>v.graha==="Rahu"));
 assert.equal(r.extended.length,2);
 for(const m of r.extended){assert.equal(m.basis,"occupancy");assert.deepEqual(m.options.map(v=>[v.graha,v.id]),[["Saturn","kurma"]]);}
 assert.equal(JSON.stringify(c),before);
});
test("12 sign aspects exactly match the expected symmetric scheme",()=>{
 const targets=[[5,8,11],[4,7,10],[6,9,12],[2,8,11],[1,7,10],[3,9,12],[2,5,11],[1,4,10],[3,6,12],[2,5,8],[1,4,7],[3,6,9]];
 for(let from=1;from<=12;from++)for(let to=1;to<=12;to++){
  assert.equal(rashiAspects(from,to),targets[from-1].includes(to));
  assert.equal(rashiAspects(from,to),rashiAspects(to,from));
 }
 assert.throws(()=>rashiAspects(0,1));
});
test("fifth house named options by occupation and seven-graha full aspects; unnamed nodes never assigned",()=>{
 const c=chart([10,40,180+2,95,125,155,215,305,125],1);
 const f=fifthHouseDevotionalIndications(c);
 assert.equal(f.fifth,5);
 assert.ok(f.indications.some(x=>x.graha==="Jupiter"&&x.id==="shiva"&&x.relation==="occupancy"));
 // Mars in Libra casts its 4th, 7th and 8th full aspects, not a Leo aspect.
 assert.ok(!f.indications.some(x=>x.graha==="Mars"));
 assert.ok(f.unnamed.some(x=>x.graha==="Ketu"));
 assert.ok(f.indications.every(v=>!["Rahu","Ketu","Saturn"].includes(v.graha)));
 assert.ok(fifthHouseDevotionalIndications(chart([10,40,2,95,245,155,215,305,125],1)).indications.some(x=>x.graha==="Jupiter"&&x.relation==="aspect"));
});
test("all nine have reviewed choices; Mercury uses owner-approved Vishnu, no automated Buddha worship",()=>{
 assert.deepEqual(ids.map(id=>grahaAvatarWorshipOption(id).id),["rama","krishna","narasimha","vishnu","vamana","parashurama","kurma","varaha","matsya"]);
});
test("ties retain conditional candidates; 2000 deterministic charts get direct or additional options without invented strict matches",()=>{
 let seed=17,last={};const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 let seen=new Set();
 for(let i=0;i<2000;i++){
  const p=Array.from({length:8},()=>rand()*360);p.push((p[7]+180)%360);
  if(i===0){p[0]=29;p[1]=59;p[2]=104;p[3]=133;p[4]=163;p[5]=194;p[6]=214;p[7]=285;p[8]=105;}
  const c=chart(p,i%12+1,i%2?"True":"Mean"),r=analyzeDevotionalOptions(c);
  assert.equal(r.classical.length,2);
  for(const m of r.classical){
   const extra=r.extended.filter(v=>v.count===m.count);
   assert.ok(m.indications.length||m.jaiminiIndications.length||extra.length);
   if(m.status==="ambiguous"){assert.equal(extra.length,m.tied.length);assert.ok(extra.every(v=>v.conditional));seen.add("tie");}
   for(const v of extra){
    seen.add(v.basis);
    assert.ok(v.options.length);
    const expected=v.occupied.length?v.occupied:v.aspected.length?v.aspected:v.lords;
    assert.deepEqual(v.options.map(g=>g.graha),expected);
    assert.equal(v.basis,v.occupied.length?"occupancy":v.aspected.length?"rashi-aspect":"lord");
    assert.ok(v.options.every(g=>g.id!=="buddha"));
   }
  }
 }
 assert.deepEqual([...seen].sort(),["lord","occupancy","rashi-aspect","tie"]);
});
