import test from "node:test";
import assert from "node:assert/strict";
import {buildVimshottari,LORDS} from "../src/vimshottari.mjs";
import {dashaDevotionalChoices} from "../src/dasha-devotion.mjs";
test("all nine current dashas use the calculated lords and retain source evidence",()=>{
 const utc=new Date("2000-01-01T00:00:00Z");
 const avatars={Sun:"rama",Moon:"krishna",Mars:"narasimha",Mercury:"buddha",Jupiter:"vamana",Venus:"parashurama",Saturn:"kurma",Rahu:"varaha",Ketu:"matsya"};
 const r=buildVimshottari({utc,moonLongitude:0,yearDays:365.25,balanceMethod:"lunar-arc"});
 assert.equal(dashaDevotionalChoices(r,new Date(+utc-1)),null);
 assert.equal(dashaDevotionalChoices(r,new Date(r.horizonMs)),null);
 const seen=new Set();
 for(const m of r.periods)for(const a of m.antardashas){
  const v=dashaDevotionalChoices(r,new Date(a.startMs));
  assert.equal(v.periods[0].lord,m.lord);assert.equal(v.periods[1].lord,a.lord);
  assert.equal(v.yearDays,365.25);assert.equal(v.balanceMethod,"lunar-arc");
  assert.equal(v.choices.length,new Set(v.choices.map(x=>x.id)).size);
  for(const [level,p] of [["mahadasha",m],["antardasha",a]]){
   seen.add(p.lord);
   assert.ok(!v.choices.some(x=>x.id==="buddha"));
   if(p.lord==="Mercury")assert.ok(v.choices.some(x=>x.id==="vishnu"&&x.reasons.some(z=>z.level===level&&z.lord===p.lord&&z.source.includes("3.18"))));
   else assert.ok(v.choices.some(x=>x.id===avatars[p.lord]&&x.reasons.some(z=>z.level===level&&z.lord===p.lord&&z.source.includes("2."))));
  }
  if(m.lord===a.lord)assert.ok(v.choices.every(x=>x.reasons.length===2));
 }
 assert.deepEqual([...seen].sort(),[...LORDS].sort());
 assert.throws(()=>dashaDevotionalChoices(r,new Date(NaN)));
});
