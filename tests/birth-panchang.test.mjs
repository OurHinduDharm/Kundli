import test from "node:test";
import assert from "node:assert/strict";
import {birthLunarLimbs,birthVara,birthLunarMonth} from "../src/birth-panchang.mjs";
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

test("lunar month: normal, purnimanta Krishna, adhika and boundary behavior",()=>{
 const D=86400000,mod=x=>((x%360)+360)%360;
 const run=(day,sun)=>birthLunarMonth({epochMs:day*D,at:ms=>({angle:k=>k==="Tithi"?mod(ms/D*12):mod(sun(ms/D))})});
 const normal=d=>345+d;
 assert.deepEqual(run(0,normal),{available:true,amanta:"चैत्र",purnimanta:"चैत्र"});
 assert.deepEqual(run(14,normal),{available:true,amanta:"चैत्र",purnimanta:"चैत्र"});
 assert.deepEqual(run(15,normal),{available:true,amanta:"चैत्र",purnimanta:"वैशाख"});
 assert.deepEqual(run(30,normal),{available:true,amanta:"वैशाख",purnimanta:"वैशाख"});
 // A synthetic slow solar motion produces an intercalary month.
 const adhik=d=>d<30?35+d/3:45+(d-30);
 assert.deepEqual(run(20,adhik),{available:true,amanta:"अधिक ज्येष्ठ",purnimanta:"अधिक ज्येष्ठ"});
 // Krishna preceding the intercalary month belongs to the regular month.
 const pre=d=>d<0?35+d:adhik(d);
 assert.deepEqual(run(-10,pre),{available:true,amanta:"वैशाख",purnimanta:"ज्येष्ठ"});
 const double=d=>5+2*d;
 for(const [day,month,half] of [[5.25,"वैशाख",1],[5.75,"ज्येष्ठ",2],[20.25,"वैशाख",1],[20.75,"ज्येष्ठ",2]]){
  assert.deepEqual(run(day,double),{available:true,amanta:"वैशाख–ज्येष्ठ",purnimanta:null,birthMonth:month,kshaya:true,half});
 }
 // The two definitions of tithi half differ with non-uniform lunar motion.
 const nonlinear=day=>{const n=Math.floor(day),x=day-n;return 12*(n+x*x);};
 const uncertain=birthLunarMonth({epochMs:5.6*D,at:ms=>({angle:k=>k==="Tithi"?mod(nonlinear(ms/D)):mod(double(ms/D))})});
 assert.equal(uncertain.half,null);assert.equal(uncertain.birthMonth,"वैशाख–ज्येष्ठ");

 assert.equal(run(5,d=>30+d).available,false);
});
