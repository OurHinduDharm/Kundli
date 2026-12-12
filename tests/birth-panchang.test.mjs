import test from "node:test";
import assert from "node:assert/strict";
import {birthLunarLimbs,birthVara} from "../src/birth-panchang.mjs";
const at=(elongation,moon=0,yoga=0)=>birthLunarLimbs({angle:k=>({Tithi:elongation,Nakshatra:moon,Yoga:yoga})[k]});
test("all tithi and karana boundaries use incoming half-open sectors",()=>{
 const movable=["बव","बालव","कौलव","तैतिल","गर","वणिज","विष्टि"];
 for(let k=0;k<60;k++){
  const r=at(k*6);
  assert.equal(r.karanaIndex,k+1);
  assert.equal(r.tithi,Math.floor(k/2)+1);
  assert.equal(r.karanaName,k===0?"किंस्तुघ्न":k===57?"शकुनि":k===58?"चतुष्पद":k===59?"नाग":movable[(k-1)%7]);
  if(k)assert.equal(at(k*6-1e-8).karanaIndex,k);
 }
 assert.equal(at(168).tithiName,"पूर्णिमा");
 assert.equal(at(180).paksha,"कृष्ण");
 assert.equal(at(348).tithiName,"अमावस्या");
});
test("all unrounded nakshatra pada and yoga boundaries",()=>{
 for(let q=0;q<108;q++){
  const r=at(0,q*360/108,Math.floor(q/4)*360/27);
  assert.equal(r.nakshatra,Math.floor(q/4)+1);
  assert.equal(r.pada,q%4+1);
  assert.equal(r.yoga,Math.floor(q/4)+1);
 }
 assert.throws(()=>at(360));
});
test("vara belongs to preceding sunrise before dawn and changes at sunrise",()=>{
 const rises=["2026-12-11T01:00:00Z","2026-12-12T01:01:00Z","2026-12-13T01:02:00Z"].map(v=>new Date(v));
 const findSunrise=(start,days)=>rises.find(v=>+v>=+start&&+v<=+start+days*86400000)??null;
 const run=utc=>birthVara({utc:new Date(utc),timeZone:"Asia/Kolkata",findSunrise});
 assert.equal(run("2026-12-12T00:59:59Z").varaName,"शुक्रवार");
 assert.equal(run("2026-12-12T01:01:00Z").varaName,"शनिवार");
 assert.equal(run("2026-12-12T01:01:00Z").localDate,"2026-12-12");
 assert.equal(run("2026-12-12T01:01:00Z").sunriseMs,+rises[1]);
 assert.equal(birthVara({utc:rises[1],timeZone:"Asia/Kolkata",findSunrise:()=>null}).available,false);
 assert.throws(()=>birthVara({utc:rises[1],timeZone:"Asia/Kolkata",findSunrise:start=>new Date(+start-1)}));
});
