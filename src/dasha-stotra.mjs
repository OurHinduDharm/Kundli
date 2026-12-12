import {activeDashaPeriods} from "./vimshottari.mjs";
import {wholeSignHouse} from "./kundli.mjs";
const SIGN_LORDS=["Mars","Venus","Mercury","Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn","Saturn","Jupiter"];
// Only the accessible hymn component of the cited passage, not the full ritual.
// A matched textual condition does not establish affliction or necessity.
export function conditionalDashaStotras(chart,timeline,instant){
 if(!Number.isInteger(chart?.lagna?.rashi)||chart.lagna.rashi<1||chart.lagna.rashi>12)throw new RangeError("Valid lagna required");
 if(!Array.isArray(chart.graha)||Date.parse(chart.utc)!==timeline?.birthMs)throw new RangeError("Timeline must correspond to birth chart");
 const active=activeDashaPeriods(timeline,instant);
 if(!active||active.antardasha.lord!=="Mercury"||!["Sun","Moon"].includes(active.mahadasha.lord))return [];
 const budha=chart.graha.filter(g=>g.id==="Mercury");
 if(budha.length!==1||!Number.isInteger(budha[0].rashi)||budha[0].rashi<1||budha[0].rashi>12)throw new RangeError("Valid Mercury placement required");
 const asc=chart.lagna.rashi,house=wholeSignHouse(budha[0].rashi,asc);
 const owned=[2,7].filter(h=>SIGN_LORDS[(asc+h-2)%12]==="Mercury");
 let source,reason;
 if(active.mahadasha.lord==="Sun"){
  // BPHS 52.56: dvitīye dyūnanāthe — narrow literal reading: seventh lord in second.
  if(!owned.includes(7)||house!==2)return [];
  source="बृहत्पाराशर होराशास्त्र 52.48, 56–57";
  reason="सूर्य महादशा, बुध अन्तर्दशा; सप्तमेश बुध द्वितीय राशि-भाव में है।";
 }else{
  // BPHS 53.46: dvitīya-dyūna-nāthe; read as either lord, not a claim of weakness.
  if(!owned.length)return [];
  source="बृहत्पाराशर होराशास्त्र 53.39, 46";
  reason="चन्द्र महादशा, बुध अन्तर्दशा; बुध "+owned.map(h=>h===2?"द्वितीयेश":"सप्तमेश").join(" एवं ")+" है।";
 }
 return [{id:"vishnu-sahasranama",name:"श्रीविष्णु सहस्रनाम",source,reason,
  scope:"यह उद्धृत शास्त्रीय स्थिति से संबंधित वैकल्पिक स्तोत्रपाठ है; सम्पूर्ण ग्रहबल, योगभंग या दशाफल का निर्णय नहीं।",
  evidence:{mahadasha:active.mahadasha.lord,antardasha:"Mercury",house,owned}}];
}
