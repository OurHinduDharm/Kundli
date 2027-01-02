import {grahaDignity,LORDS,naturalRelationship,compoundRelationship,fullGrahaAspects} from "./graha-classical.mjs";
import {analyzeClassicalAsta} from "./classical-asta.mjs";
import {transitBoundaryReview,TRANSIT_REVIEW_ARCSEC} from "./gochara-boundary.mjs";

const VISIBLE=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const IDS=[...VISIBLE,"Rahu","Ketu"];
const benefics=new Set(["Jupiter","Venus"]),malefics=new Set(["Sun","Mars","Saturn"]);
const nature=id=>benefics.has(id)?"benefic":malefics.has(id)?"malefic":"conditional";
const canonical=id=>id.replace(/^(Mean|True)(?=Rahu$|Ketu$)/,"");
function checked(chart){
 if(!["Mean","True"].includes(chart?.nodeModel)||chart?.graha?.length!==9)throw new RangeError("Complete transit snapshot required");
 const sky=new Map();
 for(const g of chart.graha){
  const id=canonical(g.id);
  if(!IDS.includes(id)||sky.has(id)||((id==="Rahu"||id==="Ketu")&&g.id!==chart.nodeModel+id)||!Number.isFinite(g.longitude)||g.longitude<0||g.longitude>=360||g.rashi!==Math.floor(g.longitude/30)+1)throw new RangeError("Invalid transit position");
  sky.set(id,g);
 }
 return sky;
}
// The existing traditional longitude-proximity convention does not measure
// heliacal visibility. Guard both contributing longitudes near its limits.
export function gocharaAsta(chart){
 checked(chart);
 return analyzeClassicalAsta(chart).map(a=>{
  const near=a.possibleLimitsDegrees.some(limit=>Math.abs(a.separationDegrees-limit)*3600<=2*TRANSIT_REVIEW_ARCSEC);
  return {...a,status:near||a.status==="boundary"||a.status==="indeterminate"?"uncertain":a.status};
 });
}
function relationship(from,to,sky,review){
 if(from===to)return null;
 const a=sky.get(from),b=sky.get(to);
 const natural=naturalRelationship(from,to);
 const compound=review.byId[from].rashi||review.byId[to].rashi?null:compoundRelationship(from,to,a.rashi,b.rashi);
 return {natural,compound:compound?.score??null};
}
const enemyCandidate=r=>r!==null&&(r.natural<0||r.compound!==null&&r.compound<0);
// PD 26.30–32 evidence; use existing conventions, never calculate nodes'
// dignity/aspects/combustion or assume the Moon/Mercury's natural polarity.
export function gocharaModifierContext(chart){
 const sky=checked(chart),review=transitBoundaryReview(chart),asta=new Map(gocharaAsta(chart).map(a=>[a.id,a]));
 return VISIBLE.map(id=>{
  const g=sky.get(id),sandhi=review.byId[id].rashi,d=grahaDignity(id,g.longitude);
  const lord=LORDS[g.rashi-1],rel=sandhi?null:relationship(id,lord,sky,review);
  const dignity=sandhi?"uncertain":d.exaltedSign&&d.ownSign?"exalted-own":d.exaltedSign?"exalted":d.ownSign?"own":d.debilitatedSign?"debilitated":"other";
  const aspects=[];
  if(!sandhi)for(const from of VISIBLE){
   if(from===id||review.byId[from].rashi)continue;
   const source=sky.get(from);
   if(fullGrahaAspects(from,source.rashi).some(a=>a.targetRashi===g.rashi)){
    const r=relationship(id,from,sky,review);
    aspects.push({from,nature:nature(from),enemyCandidate:enemyCandidate(r),relationship:r});
   }
  }
  return {id,rashi:g.rashi,dignity,asta:asta.get(id)??null,
   lord:sandhi?null:lord,relationship:rel,enemyCandidate:enemyCandidate(rel),aspects,
   aspectReview:sandhi||VISIBLE.some(g=>review.byId[g].rashi)};
 });
}
const dignityNames={"exalted-own":"उच्च एवं स्वराशि","exalted":"उच्च राशि","own":"स्वराशि","debilitated":"नीच राशि"};
// Keep the base clause/vedha intact; surface qualifications, not a numeric
// score or a rule-precedence hierarchy not stated in the source.
export function qualifyGocharaFinding(finding,row,context){
 if(!context||finding.tone==="uncertain"||finding.tone==="unavailable")return finding;
 const d=context.dignity,strong=["exalted","own","exalted-own"].includes(d);
 const weak=[...(d==="debilitated"?["नीच राशि"]:[]),...(context.asta?.status==="asta"?["अस्त"]:[])];
 const unclearAsta=context.asta?.status==="uncertain",notes=[],publicNotes=[],sources=new Set();
 let tone=finding.tone;
 if(strong&&weak.length){
  notes.push(dignityNames[d]+" और "+weak.join(" व ")+" के मिश्रित संकेत हैं; संयुक्त फल निश्चित नहीं।");
  publicNotes.push("ग्रह की स्थिति में अनुकूलता और सावधानी, दोनों का आधार है।");
  sources.add("फलदीपिका 26.31–32");tone="qualified";
 }else if(strong){
  notes.push(dignityNames[d]+(row.baseFavorable?" से मूल अनुकूलता को समर्थन; वेध का विचार अलग है।":" से मूल प्रतिकूलता के शमन का पारम्परिक संकेत है।"));
  publicNotes.push(row.baseFavorable?"ग्रह की अनुकूल राशि-स्थिति मूल संकेत को समर्थन देती है।":"ग्रह की अनुकूल राशि-स्थिति से कुछ राहत का संकेत भी है।");
  sources.add("फलदीपिका 26.31");if(!row.baseFavorable)tone="qualified";
 }else if(weak.length){
  notes.push(weak.join(" व ")+(row.baseFavorable?" होने से मूल अनुकूल फल पर सीमा का संकेत है।":" होने से मूल सावधानी का अतिरिक्त आधार है।"));
  publicNotes.push(row.baseFavorable?"ग्रह की वर्तमान स्थिति इस अनुकूलता को सीमित कर सकती है।":"ग्रह की वर्तमान स्थिति अतिरिक्त सावधानी का भी संकेत देती है।");
  sources.add("फलदीपिका 26.32");if(row.baseFavorable)tone="qualified";
 }
 if(unclearAsta){
  notes.push("अस्त का निर्णय सीमा अथवा गति के कारण स्पष्ट नहीं है।");publicNotes.push("सूर्य के समीप ग्रह की स्थिति का पूरा प्रभाव स्पष्ट नहीं है।");tone="qualified";sources.add("फलदीपिका 26.32");
 }
 if(context.enemyCandidate){
  notes.push("शत्रुक्षेत्र के विचार में मैत्री-पद्धति का अंतिम निर्णय शेष है।");publicNotes.push("ग्रह जिस राशि में है, उसके प्रभाव का अंतिम निर्णय स्पष्ट नहीं है।");tone="qualified";sources.add("फलदीपिका 26.32");
 }
 const aspectCandidates=context.aspects.filter(a=>a.enemyCandidate||(row.baseFavorable?a.nature==="malefic":a.nature==="benefic"));
 if(aspectCandidates.length){
  notes.push("पूर्ण-राशि दृष्टि से फल-संशोधन का विचार भी उपस्थित है; स्वतः फल-निरस्तीकरण नहीं।");
  publicNotes.push(row.baseFavorable?"अन्य ग्रहों के प्रभाव से इस अनुकूलता में कुछ सीमा हो सकती है।":"अन्य ग्रहों का प्रभाव भी है; मूल सावधानी पूरी तरह समाप्त नहीं मानी जाती।");
  sources.add("फलदीपिका 26.30");tone="qualified";
 }
 return notes.length?{...finding,tone,modifier:{notes,publicNotes,sources:[...sources]}}:finding;
}
