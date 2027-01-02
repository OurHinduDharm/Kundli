import test from "node:test";
import assert from "node:assert/strict";
import {currentTaraSignal,applyTaraSignal} from "../src/public-tara-guidance.mjs";
import {publicPersonalGocharaPhala} from "../src/public-personal-gochara.mjs";
import {analyzeDailyGochara,analyzeDailyGocharaByRashi} from "../src/daily-gochara.mjs";
import {publicGocharaPhala} from "../src/public-gochara-phala.mjs";
import {transitBoundaryReview} from "../src/gochara-boundary.mjs";

const width=360/27;
const g=(id,longitude)=>({id,name:id,longitude,rashi:Math.floor(longitude/30)+1,nakshatra:Math.floor(longitude*27/360)+1,retrograde:false});
const moon=(n)=>g("Moon",(n-1)*width+1);
const review={taraSensitive:false,signSensitive:false};
const result=(birth,transit)=>{const count=(transit-birth+27)%27+1;return {birthNakshatra:birth,tara:{count,index:(count-1)%9+1}};};
test("all 729 actual birth/current star combinations; favorable set, first-cycle caution, contested cases withheld",()=>{
 let counts={supportive:0,caution:0,withheld:0};
 for(let b=1;b<=27;b++)for(let t=1;t<=27;t++){
  const r=result(b,t),s=currentTaraSignal(r,moon(b),moon(t),review);
  const expected=[2,4,6,8,9].includes(r.tara.index)?"supportive":r.tara.count<=9&&[3,5,7].includes(r.tara.index)?"caution":"withheld";
  assert.equal(s?.tone??"withheld",expected);
  counts[expected]++;
  if(s)assert.doesNotMatch(s.text,/मृत्यु|हानि निश्चित|अनुष्ठान|दान|ताराबल|नैधन/);
 }
 assert.deepEqual(counts,{supportive:405,caution:81,withheld:243});
});
test("no fabricated birth star, mismatched count, invalid longitude, or uncertain sector",()=>{
 const r=result(2,3),b=moon(2),s=moon(3);
 assert.equal(currentTaraSignal(r,b,s,review).tone,"supportive");
 assert.equal(currentTaraSignal({...r,birthNakshatra:null,tara:null},b,s,review),null);
 assert.equal(currentTaraSignal({...r,tara:{count:3,index:3}},b,s,review),null);
 assert.equal(currentTaraSignal(r,{...b,longitude:width+1/3600},s,review),null);
 assert.equal(currentTaraSignal(r,b,{...s,longitude:2*width+1/3600},review),null);
 assert.equal(currentTaraSignal(r,b,s,{...review,taraSensitive:true}),null);
 assert.equal(currentTaraSignal(r,b,s,{...review,signSensitive:true}),null);
});
test("never overrides base or AV, does not create new caution from supportive or mixed; Moon only",()=>{
 for(const tone of ["supportive","qualified","caution","uncertain","unavailable"])for(const extra of ["supportive","caution"]){
  const f={id:"Moon",tone,text:["uncertain","unavailable"].includes(tone)?null:"मूल",personalText:"जन्म विवरण"};
  const x=applyTaraSignal(f,{tone:extra,text:"चन्द्र"});
  assert.equal(x.text,f.text);assert.equal(x.personalText,f.personalText);
  assert.equal(x.tone,["uncertain","unavailable"].includes(tone)||tone===extra?tone:"qualified");
  if(!f.text)assert.equal(x.taraText,undefined);
  else assert.equal(x.taraText,"चन्द्र");
  assert.equal(applyTaraSignal({...f,id:"Sun"},{tone:extra,text:"चन्द्र"}).taraText,undefined);
 }
});
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","MeanRahu","MeanKetu"];
function chart(lons,utc){return {utc,nodeModel:"Mean",lagna:g("Lagna",291),graha:ids.map((id,i)=>g(id,lons[i]))};}
test("two births of same Moon sign, different actual stars, different lunar guidance; no sign-only leak",()=>{
 const a=chart([128,31,101,76,105,352,191,231,51],"1992-07-29T00:00:00Z");
 const b=structuredClone(a);b.graha[1]=g("Moon",44);
 const sky=chart([252,55,101,244,105,352,191,231,51],"2027-01-02T00:00:00Z");
 const pa=publicPersonalGocharaPhala(a,sky),pb=publicPersonalGocharaPhala(b,sky);
 const all=p=>p.groups.flatMap(g=>g.findings),lunar=p=>all(p).find(f=>f.id==="Moon");
 assert.equal(a.graha[1].rashi,b.graha[1].rashi);
 assert.match(lunar(pa).taraText,/धैर्य/);assert.match(lunar(pb).taraText,/अनुकूल/);
 assert.ok(all(pa).filter(f=>f.id!=="Moon").every(f=>!f.taraText));
 const base=publicGocharaPhala(analyzeDailyGocharaByRashi(2,sky),transitBoundaryReview(sky),sky);
 assert.ok(all(base).every(f=>!f.taraText));
 assert.deepEqual(all(pa).map(f=>f.text),all(base).map(f=>f.text));
 assert.deepEqual(all(pb).map(f=>f.text),all(base).map(f=>f.text));
 assert.ok(!pa.practice||all(pa).some(f=>f.tone==="caution"));
 assert.ok(!pb.practice||all(pb).some(f=>f.tone==="caution"));
});
