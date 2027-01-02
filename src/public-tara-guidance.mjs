// A deliberately narrow current Moon supplement, not a muhurta verdict.
// Narada Samhita 13.3–5; Narada Purana 1.56.285–287; compare
// Muhurta Chintamani 4.12–13 (cycle exceptions in electional context).
import {transitBoundaryFlags} from "./gochara-boundary.mjs";

const width=360/27;
function stableNakshatra(g){
 if(!g||g.id!=="Moon"||!Number.isFinite(g.longitude)||g.longitude<0||g.longitude>=360||
    !Number.isInteger(g.nakshatra)||g.nakshatra<1||g.nakshatra>27)return false;
 const lo=(g.nakshatra-1)*width,hi=g.nakshatra*width;
 return g.longitude>=lo&&g.longitude<hi&&!transitBoundaryFlags(g.longitude).nakshatra;
}
export function currentTaraSignal(result,natalMoon,transitMoon,review){
 // Only actual birth nakshatra and current Moon; no fabricated sign-only
 // Tara. Withhold near sector boundaries, including a natal review guard.
 if(review?.taraSensitive!==false||review.signSensitive!==false||
    !stableNakshatra(natalMoon)||!stableNakshatra(transitMoon)||
    result?.birthNakshatra!==natalMoon.nakshatra)return null;
 const count=(transitMoon.nakshatra-natalMoon.nakshatra+27)%27+1,index=(count-1)%9+1;
 if(result.tara?.count!==count||result.tara.index!==index)return null;
 // Janma has differing treatments. Later adverse cycles have special
 // muhurta exceptions; do not transfer those timings to daily predictions.
 // No harmful events, specific fortune claim or standalone remedy.
 if([2,4,6,8,9].includes(index)){
  const text={
   2:"जन्म नक्षत्र की तुलना में वर्तमान चन्द्रमा अनुकूल संकेत देता है; अवसरों का विवेकपूर्ण उपयोग करें।",
   4:"जन्म नक्षत्र के आधार पर इस समय सहजता और संतुलन के अनुकूल संकेत हैं।",
   6:"जन्म नक्षत्र की तुलना से प्रयासों में अनुकूलता का संकेत है।",
   8:"जन्म नक्षत्र की तुलना से सहयोग और सद्भाव के अनुकूल संकेत हैं।",
   9:"जन्म नक्षत्र से भी वर्तमान चन्द्रमा के अनुकूल संकेत हैं।"
  }[index];
  return {tone:"supportive",text};
 }
 if(count<=9&&[3,5,7].includes(index))
  return {tone:"caution",text:"जन्म नक्षत्र की तुलना से इस समय धैर्य रखें और जल्दबाजी से बचें।"};
 return null;
}

export function applyTaraSignal(f,signal){
 if(f.id!=="Moon"||!signal||!f.text||["uncertain","unavailable"].includes(f.tone))return f;
 return {...f,tone:f.tone===signal.tone?f.tone:"qualified",taraText:signal.text};
}
