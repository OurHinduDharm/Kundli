import test from "node:test";
import assert from "node:assert/strict";
import {publicPersonalGocharaPhala,personalTransitSignal,applyPersonalSignal} from "../src/public-personal-gochara.mjs";
import {calculateAshtakavarga,PLANETS} from "../src/ashtakavarga.mjs";
import {buildVimshottari,activeDashaPeriods} from "../src/vimshottari.mjs";
import {publicGocharaPhala} from "../src/public-gochara-phala.mjs";
import {analyzeDailyGocharaByRashi} from "../src/daily-gochara.mjs";
import {transitBoundaryReview,transitBoundaryFlags} from "../src/gochara-boundary.mjs";
const ids=[...PLANETS,"Rahu","Ketu"];
const row=(id,longitude)=>({id,name:id,longitude,rashi:Math.floor(longitude/30)+1,nakshatra:Math.floor(longitude*27/360)+1,retrograde:false});
const chart=(longitudes,utc,lagna=291)=>({utc,nodeModel:"Mean",lagna:row("Lagna",lagna),graha:ids.map((id,i)=>row(["Rahu","Ketu"].includes(id)?"Mean"+id:id,longitudes[i]))});
const natal=chart([128,42,101,76,105,352,191,231,51],"1992-07-29T00:00:00Z");
const sky=chart([252,43,101,244,105,352,191,231,51],"2027-01-02T00:00:00Z");
const all=p=>p.groups.flatMap(g=>g.findings);
const baseline=()=>publicGocharaPhala(analyzeDailyGocharaByRashi(2,sky),transitBoundaryReview(sky),sky);
const timeline=buildVimshottari({utc:new Date(natal.utc),moonLongitude:42,yearDays:365.25,balanceMethod:"lunar-arc"});
test("SAV threshold and positive current kakshya: all seven planets and all sign/kakshya cells",()=>{
 const raw=calculateAshtakavarga(natal);
 for(const id of PLANETS)for(let r=0;r<12;r++)for(let k=0;k<8;k++){
  const g=row(id,r*30+k*3.75+1),flag=transitBoundaryFlags(g.longitude);
  const s=personalTransitSignal(raw,g,flag);
  const lord=["Saturn","Jupiter","Mars","Sun","Venus","Mercury","Moon","Lagna"][k];
  const mark=raw.bav[id].contributions[lord][r]===1;
  const expected=raw.sav[r]<28?(mark?"qualified":"caution"):raw.sav[r]>28||mark?"supportive":null;
  assert.equal(s?.tone??null,expected);
  const withoutKakshya=personalTransitSignal(raw,g,{...flag,kakshya:true});
  assert.equal(withoutKakshya?.tone??null,raw.sav[r]<28?"caution":raw.sav[r]>28?"supportive":null);
  assert.equal(personalTransitSignal(raw,g,{...flag,rashi:true}),null);
 }
 for(const id of ["Rahu","Ketu"])assert.equal(personalTransitSignal(raw,row(id,44),transitBoundaryFlags(44)),null);
});
test("contradiction retains base text and only qualifies, no extra adverse outcome",()=>{
 for(const tone of ["supportive","caution","qualified","uncertain","unavailable"]){
  const f={tone,text:["uncertain","unavailable"].includes(tone)?null:"मूल फल"};
  for(const signal of ["supportive","caution","qualified"]){
   const out=applyPersonalSignal(f,{tone:signal,text:"जन्म विवरण"});
   assert.equal(out.text,f.text);
   assert.equal(out.tone,["uncertain","unavailable"].includes(tone)||tone===signal?tone:"qualified");
  }
 }
});
test("same Moon sign, different natal details can yield different personal notes; sign-only unchanged",()=>{
 const base=baseline(),personal=publicPersonalGocharaPhala(natal,sky,timeline);
 assert.ok(all(personal).some(f=>f.personalText));
 assert.ok(all(base).every(f=>!f.personalText));
 assert.deepEqual(all(personal).map(f=>f.text),all(base).map(f=>f.text));
 const other=structuredClone(natal);other.lagna=row("Lagna",21);other.graha[0]=row("Sun",34);
 const changed=publicPersonalGocharaPhala(other,sky);
 assert.notDeepEqual(all(personal).map(f=>f.personalText),all(changed).map(f=>f.personalText));
 assert.ok(all(personal).filter(f=>["Rahu","Ketu"].includes(f.id)).every(f=>!f.personalText));
 assert.equal(Boolean(personal.practice),all(personal).some(f=>f.tone==="caution"));
 assert.deepEqual(personal,publicPersonalGocharaPhala(natal,sky,timeline));
});
test("period focus uses exact active MD/AD only; unavailable, old, or wrong-birth timeline omitted",()=>{
 const active=activeDashaPeriods(timeline,new Date(sky.utc));
 const p=publicPersonalGocharaPhala(natal,sky,timeline);
 assert.deepEqual(p.focus,[...new Set([active.mahadasha.lord,active.antardasha.lord])].filter(id=>PLANETS.includes(id)));
 assert.deepEqual(publicPersonalGocharaPhala(natal,sky).focus,[]);
 assert.deepEqual(publicPersonalGocharaPhala(natal,sky,{...timeline,birthMs:timeline.birthMs-1}).focus,[]);
 const old=structuredClone(sky);old.utc="2200-01-01T00:00:00Z";
 assert.deepEqual(publicPersonalGocharaPhala(natal,old,timeline).focus,[]);
});
test("near natal or transit sign boundaries withhold AV; near natal nakshatra withholds focus",()=>{
 const n=structuredClone(natal);n.lagna=row("Lagna",30);
 assert.ok(all(publicPersonalGocharaPhala(n,sky)).every(f=>!f.personalText));
 const s=structuredClone(sky);s.graha[0]=row("Sun",30);
 assert.ok(all(publicPersonalGocharaPhala(natal,s,timeline)).every(f=>!f.personalText));
 assert.deepEqual(publicPersonalGocharaPhala(natal,s,timeline).focus,[]);
 const n2=structuredClone(natal);n2.graha[1]=row("Moon",40);
 assert.deepEqual(publicPersonalGocharaPhala(n2,sky,timeline).focus,[]);
 const earlier=structuredClone(sky);earlier.utc="1990-01-01T00:00:00Z";
 assert.throws(()=>publicPersonalGocharaPhala(natal,earlier));
});
