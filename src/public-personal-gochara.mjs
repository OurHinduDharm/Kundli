// Public-only personal context. No future period, score, or private report.
import {calculateAshtakavarga,PLANETS} from "./ashtakavarga.mjs";
import {ashtakavargaTransit} from "./ashtakavarga-transit.mjs";
import {transitBoundaryFlags,transitBoundaryReview} from "./gochara-boundary.mjs";
import {analyzeDailyGochara} from "./daily-gochara.mjs";
import {selectPublicPractice} from "./public-gochara-practice.mjs";
import {publicGocharaPhala} from "./public-gochara-phala.mjs";
import {activeDashaPeriods} from "./vimshottari.mjs";
import {currentTaraSignal,applyTaraSignal} from "./public-tara-guidance.mjs";

const validSign=g=>g&&Number.isFinite(g.longitude)&&g.longitude>=0&&g.longitude<360&&Math.floor(g.longitude/30)+1===g.rashi;
const stableSign=g=>validSign(g)&&!transitBoundaryFlags(g.longitude).rashi;

// PD 23.20: compare unreduced SAV with 28; equality has no stated
// direction. PD 23.16–19: a present benefic kakshya mark is supportive;
// absence of a mark is not a new adverse prediction.
export function personalTransitSignal(raw,g,flag){
 if(!PLANETS.includes(g.id)||!validSign(g)||flag?.rashi!==false)return null;
 const t=ashtakavargaTransit(raw,g.id,g.longitude);
 const sign=t.sav>28?"supportive":t.sav<28?"caution":null;
 const local=flag.kakshya===false&&t.kakshya.beneficMark;
 if(!sign&&!local)return null;
 if(sign==="caution"&&local)return {tone:"qualified",text:"जन्म विवरण में इस राशि के लिए सावधानी का संकेत है, लेकिन ग्रह की वर्तमान स्थिति कुछ राहत भी दर्शाती है।"};
 if(sign==="caution")return {tone:"caution",text:"जन्म विवरण से इस राशि में अनुकूलता सीमित दिखती है; अतिरिक्त संयम रखें।"};
 return {tone:"supportive",text:sign==="supportive"?(local?"जन्म विवरण से इस राशि और ग्रह की वर्तमान स्थिति, दोनों में अनुकूलता के अतिरिक्त संकेत हैं।":"जन्म विवरण से इस राशि में अतिरिक्त अनुकूलता के संकेत हैं।"):"जन्म विवरण से ग्रह की वर्तमान स्थिति कुछ अतिरिक्त अनुकूलता दर्शाती है।"};
}
export function applyPersonalSignal(f,signal){
 if(!signal||!f.text||["uncertain","unavailable"].includes(f.tone))return f;
 // Preserve the original clause and any existing qualification. Conflicting
 // evidence changes only the label to mixed, never cancels a prediction.
 const tone=signal.tone===f.tone?f.tone:"qualified";
 return {...f,tone,personalText:signal.text};
}

export function publicPersonalGocharaPhala(natal,sky,timeline=null){
 const result=analyzeDailyGochara(natal,sky),review=transitBoundaryReview(sky);
 const now=new Date(sky.utc),birth=new Date(natal.utc);
 if(!Number.isFinite(+now)||!Number.isFinite(+birth)||now<birth)throw new RangeError("Valid current and birth instants required");
 const base=publicGocharaPhala(result,review,sky);
 const moon=natal.graha.find(g=>g.id==="Moon");
 const natalVisible=natal.graha.filter(g=>PLANETS.includes(g.id));
 // Existing natal sectors are not independently certified by the transit
 // ephemeris audit. Use the same conservative near-boundary review as an
 // additional withholding heuristic, not a claimed natal uncertainty bound.
 const raw=stableSign(natal.lagna)&&natalVisible.length===7&&natalVisible.every(stableSign)?calculateAshtakavarga(natal):null;
 const byId=new Map(sky.graha.map(g=>[g.id,g]));
 const tara=currentTaraSignal(result,moon,byId.get("Moon"),review);
 const groups=base.groups.map(group=>({...group,findings:group.findings.map(f=>{
  const withAV=raw&&!review.signSensitive&&PLANETS.includes(f.id)
   ?applyPersonalSignal(f,personalTransitSignal(raw,byId.get(f.id),review.byId[f.id])):f;
  return applyTaraSignal(withAV,tara);
 })}));
 // PD 20.34–38 explicitly considers the active period/subperiod lords'
 // transits. This selects current items to read, not their dasha outcome:
 // natal strength and competing conditions are not adjudicated here.
 let focus=[];
 if(timeline&&timeline.birthMs===+birth&&validSign(moon)&&
    !transitBoundaryFlags(moon.longitude).nakshatra&&!review.signSensitive){
  const active=activeDashaPeriods(timeline,now);
  if(active){
   const visible=new Set(groups.flatMap(g=>g.findings).filter(f=>f.text&&PLANETS.includes(f.id)).map(f=>f.id));
   focus=[...new Set([active.mahadasha.lord,active.antardasha.lord])].filter(id=>visible.has(id));
  }
 }
 return {...base,groups,focus,practice:selectPublicPractice(groups,review)};
}
