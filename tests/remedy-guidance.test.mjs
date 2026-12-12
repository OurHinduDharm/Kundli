import test from "node:test";
import assert from "node:assert/strict";
import {analyzeRemedyGuidance,GRAHA_DAKSHINA} from "../src/remedy-guidance.mjs";
import {buildVimshottari} from "../src/vimshottari.mjs";
import {navamshaRashi} from "../src/kundli.mjs";
const utc=new Date("2000-01-01T00:00:00Z");
function fixture(asc=1,rahu=225,changes={}){
 const positions={Sun:15,Moon:300,Mars:130,Mercury:19,Jupiter:160,Venus:340,Saturn:220,...changes,MeanRahu:rahu,MeanKetu:(rahu+180)%360};
 const graha=Object.entries(positions).map(([id,longitude])=>{
  const q=Math.floor(longitude*108/360),nakshatra=Math.floor(q/4)+1,pada=q%4+1;
  return {id,longitude,rashi:Math.floor(longitude/30)+1,nakshatra,pada,navamshaRashi:navamshaRashi(nakshatra,pada)};
 });
 return {utc:utc.toISOString(),lagna:{rashi:asc},graha,nodeModel:"Mean"};
}
const timeline=c=>buildVimshottari({utc,moonLongitude:c.graha.find(g=>g.id==="Moon").longitude,yearDays:365.25,balanceMethod:"lunar-arc"});
const at=(t,major,sub=major)=>new Date(t.periods.find(p=>p.lord===major).antardashas.find(p=>p.lord===sub).startMs);
test("Rahu shanti gated by actual mahadasha, house condition and benefic exception",()=>{
 const c=fixture(),t=timeline(c);
 const v=analyzeRemedyGuidance(c,t,at(t,"Rahu"));
 assert.equal(v.rahuRule.status,"conditions-match");assert.equal(v.shanti.length,1);
 assert.deepEqual(v.presentation.levels.map(l=>l.id),["daily","observance"]);
 assert.equal(v.ritualCatalogue.homa.status,"qualified-reference-only");
 assert.equal(v.shanti[0].purpose,"shanti");assert.equal(v.shanti[0].options[1].name,"लौह द्रव्य");
 assert.equal(analyzeRemedyGuidance(c,t,at(t,"Sun","Rahu")).shanti.length,0);
 const ex=fixture(1,225,{Jupiter:105}),te=timeline(ex);
 const e=analyzeRemedyGuidance(ex,te,at(te,"Rahu"));
 assert.equal(e.rahuRule.status,"exception");assert.deepEqual(e.shanti,[]);assert.deepEqual(e.presentation.levels,[]);
 const absent=fixture(1,75),ta=timeline(absent);
 assert.equal(analyzeRemedyGuidance(absent,ta,at(ta,"Rahu")).shanti.length,0);
 assert.equal(analyzeRemedyGuidance(c,t,new Date(+utc-1)).rahuRule.status,"outside-timeline");
});
test("all houses and lordships; never prescribe strengthening from dignity alone",()=>{
 for(let asc=1;asc<=12;asc++)for(let h=1;h<=12;h++){
 const c=fixture(asc,(h-1)*30+5),t=timeline(c),before=JSON.stringify(c);
 const v=analyzeRemedyGuidance(c,t,at(t,"Rahu"));
 assert.equal(v.planets.length,9);
 assert.equal(v.planets.flatMap(g=>g.ownedHouses).length,12);
 assert.deepEqual(v.planets.flatMap(g=>g.ownedHouses).sort((a,b)=>a-b),Array.from({length:12},(_,i)=>i+1));
 assert.equal(v.strengthening.status,"withheld");
 assert.deepEqual(v.strengthening.recommendations,[]);
 assert.ok(v.planets.every(g=>g.strengthening==="not-determined"));
 assert.equal(v.ritualCatalogue.herbalBath.status,"review-required");
 assert.equal(JSON.stringify(c),before);
 }
 assert.equal(Object.keys(GRAHA_DAKSHINA).length,9);
 assert.equal(GRAHA_DAKSHINA.Rahu,"लौह");
});
test("mismatched timeline rejected",()=>{
 const c=fixture(),t=timeline(c);assert.throws(()=>analyzeRemedyGuidance({...c,utc:"2001-01-01T00:00:00Z"},t,at(t,"Rahu")));
});
