import {wholeSignHouse} from "./kundli.mjs";
import {analyzeKartari} from "./kartari-yogas.mjs";
import {analyzeClassicalPlacements} from "./graha-classical.mjs";
import {analyzeNeechaBhanga} from "./neecha-bhanga.mjs";
const LORDS=Object.freeze(["Mars","Venus","Mercury","Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn","Saturn","Jupiter"]);
const TOPICS=Object.freeze([
 "स्वभाव एवं ज्ञान","धन एवं कुटुम्ब","साहस एवं सहोदर","गृह, भूमि एवं वाहन",
 "विद्या एवं बुद्धि","प्रतिस्पर्धा एवं कठिनाइयाँ","दाम्पत्य एवं व्यापार","संघर्ष एवं उत्तराधिकार",
 "धर्म एवं भाग्य","आजीविका एवं प्रतिष्ठा","आय एवं वृद्धि","व्यय"
]);
const idOf=id=>id.replace(/^(Mean|True)(?=Rahu|Ketu)/,"");
// BPHS 11.2–13 topics, 14–16 contextual conditions.
// Record partial evidence, not a full prosperity/annihilation verdict:
// lord's avastha, strength and exact drishti-bala remain unimplemented.
export function analyzeBhavaContext(chart){
 const context=analyzeKartari(chart);
 if(context.status==="incomplete")throw new RangeError("Complete nine-graha chart required");
 const asc=chart.lagna.rashi,planets=chart.graha.map(g=>({...g,id:idOf(g.id)}));
 const classical=analyzeClassicalPlacements(chart),bhanga=analyzeNeechaBhanga(chart);
 const house=g=>wholeSignHouse(g.rashi,asc);
 const trikaLords=[...new Set([6,8,12].map(h=>LORDS[(asc+h-2)%12]))];
 const houses=TOPICS.map((topic,i)=>{
  const h=i+1,rashi=(asc+i-1)%12+1,lordId=LORDS[rashi-1],lord=planets.find(g=>g.id===lordId);
  const placement=classical.find(g=>g.id===lordId);
  const occupants=planets.filter(g=>g.rashi===rashi).map(g=>({id:g.id,nature:context.classification[g.id]}));
  const aspects=classical.flatMap(g=>(g.aspects??[]).filter(a=>a.targetRashi===rashi).map(a=>({id:idOf(g.id),nature:context.classification[idOf(g.id)],distance:a.distance})));
  const beneficOccupants=occupants.filter(g=>g.nature==="benefic").map(g=>g.id);
  const beneficAspects=aspects.filter(g=>g.nature==="benefic").map(g=>g.id);
  const lordAspect=aspects.some(g=>g.id===lordId);
  const trikaConjunction=planets.filter(g=>g.id!==lordId&&trikaLords.includes(g.id)&&g.rashi===lord.rashi).map(g=>g.id);
  return {house:h,rashi,topic,topicSource:"बृहत्पाराशर होराशास्त्र 11."+(h+1),
   lord:{id:lordId,rashi:lord.rashi,house:house(lord),dignity:placement.dignity,relationship:placement.relationship,vargottama:placement.vargottama,neechaBhanga:bhanga.find(b=>b.graha===lordId)??null},
   occupants,aspects,beneficOccupants,beneficAspects,lordAspect,trikaConjunction,
   evidenceSource:"बृहत्पाराशर होराशास्त्र 11.14–16",assessment:"partial-evidence"};
 });
 return {method:"parashari-bhava-evidence-v1",houseSystem:"whole-sign",houses,
  scope:"भाव-विषय, भावेश तथा शुभ दृष्टि/स्थिति का प्रारम्भिक शास्त्रीय विचार। भावेश की पूर्ण अवस्था, ग्रहबल और दृष्टिबल के बिना निश्चित शुभाशुभ फल नहीं।"};
}
// Presentation projection only, NOT authentication or private access control.
export function publicBhavaSummary(result){
 return result.houses.filter(h=>[1,2,7,10].includes(h.house)).map(h=>({
  house:h.house,topic:h.topic,lord:h.lord.id,lordHouse:h.lord.house,
  supportiveRelation:h.lordAspect||h.beneficOccupants.length>0||h.beneficAspects.length>0,
  topicSource:h.topicSource
 }));
}
