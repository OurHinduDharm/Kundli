import {gocharaModifierContext,qualifyGocharaFinding} from "./gochara-modifiers.mjs";
import {transitBoundaryReview} from "./gochara-boundary.mjs";
// Concise public reading from Phaladipika 26.9–24. These are independently
// worded broad traditional themes, not private report prose, clinical or
// event predictions, or a composite natal/dasha/strength judgement.
const THEMES=Object.freeze(Object.fromEntries(Object.entries({
 Sun:[
  "थकान, आवेश और खर्च में संयम रखें","लेन-देन में सावधानी और हठ से बचने का संकेत","पद, काम और आर्थिक अवसरों में अनुकूलता","सुख-सुविधाओं में व्यवधान का संकेत",
  "मन की उलझन में धैर्य रखें","विरोध और क्लेश में कमी का संकेत","यात्रा और व्यवहार में अतिरिक्त धैर्य","विवाद तथा अधिकारियों से व्यवहार में संयम",
  "प्रियजनों से दूरी या मानसिक अवरोध का संकेत","महत्त्वपूर्ण कार्य की सिद्धि में अनुकूलता","मान-सम्मान और आर्थिक अवसर","व्यय और मित्रों से मतभेद में सावधानी"
 ],
 Moon:[
  "मनोनुकूल अवसरों का संकेत","व्यय या धन के व्यवहार में विवेक","उद्यम में अनुकूलता","चिन्ता में स्थिरता बनाए रखें","मन की उदासी में धैर्य","राहत का पारम्परिक संकेत",
  "सुख का अनुकूल संकेत","प्रतिकूलता में जल्दबाजी न करें","सामान्य सावधानी रखें","अभीष्ट कार्य में अनुकूलता","प्रसन्नता का संकेत","व्यय में संयम"
 ],
 Mars:[
  "स्वजन से दूरी या खिन्नता में धैर्य","कटु वाणी और खर्च से सावधानी","साहस, उद्यम और सफलता में अनुकूलता","कार्यस्थिति और परिवार में सावधानी",
  "विचारों तथा पारिवारिक मतभेद में संयम","प्रतिस्पर्धा और कार्य में अनुकूलता","जीवनसाथी से संवाद में संवेदनशीलता","धन और प्रतिष्ठा से जुड़े व्यवहार में सावधानी",
  "आर्थिक निर्णय और विलम्ब में धैर्य","काम में रुकावट या अधिक श्रम का संकेत","संसाधन और भूमि के विषय में अनुकूलता","खर्च और परिश्रम में विवेक"
 ],
 Mercury:[
  "धन के व्यवहार में सावधानी","समृद्धि और आर्थिक अवसर","विरोधियों से व्यवहार में सावधानी","आर्थिक विषय में अनुकूलता","घरेलू संवाद में संयम","उद्यम में अनुकूलता",
  "मतभेदों में विवेक","परिवार और अर्थ के विषय में अनुकूल संकेत","काम में व्यवधान का संकेत","सुख-सुविधाओं में अनुकूलता","समृद्धि का संकेत","प्रतिष्ठा से जुड़े व्यवहार में सावधानी"
 ],
 Jupiter:[
  "स्थान-परिवर्तन, व्यय और विरोध में विवेक","परिवार, धन और वाणी में अनुकूलता","प्रियजनों से दूरी और काम में व्यवधान","पारिवारिक विषयों में धैर्य",
  "सज्जन-संग और सहयोग का अनुकूल संकेत","विरोध और स्वजन से व्यवहार में संयम","शुभ प्रयोजन की यात्रा और दाम्पत्य में अनुकूलता","यात्रा और आर्थिक विषयों में सावधानी",
  "शुभ अवसरों की अनुकूलता","काम, पद और संसाधनों में सावधानी","पद और प्रतिष्ठा के अनुकूल अवसर","आर्थिक चिन्ता में संयम"
 ],
 Venus:[
  "सुख-सुविधाओं में अनुकूलता","आर्थिक अवसरों का संकेत","समृद्धि की अनुकूलता","मित्रों और सुख में अनुकूलता","परिवार के विषय में अनुकूल संकेत","प्रतिकूलता में धैर्य",
  "दाम्पत्य में संवेदनशीलता","संसाधनों में अनुकूलता","सुख का संकेत","मतभेदों में संयम","अभय का पारम्परिक संकेत","अर्थ के विषय में अनुकूलता"
 ],
 Saturn:[
  "दिनचर्या में संयम और सावधानी","परिवार और संसाधनों में धैर्य","कार्य, सेवा और आर्थिक अवसर","परिवार, संबंध और धन के विषय में सावधानी",
  "पारिवारिक और आर्थिक विषयों में संयम","सुख-सुविधाओं में अनुकूलता","यात्रा और दाम्पत्य में धैर्य","संसाधनों और स्वजनों के विषय में सावधानी",
  "आर्थिक और धर्मकार्य की बाधाओं में धैर्य","कार्य में सत्यनिष्ठा और प्रतिष्ठा का ध्यान","प्रगति, सुख और प्रतिष्ठा के अनुकूल संकेत","निष्फल परिश्रम और खर्च में विवेक"
 ],
 Rahu:[
  "दिनचर्या में सामान्य सावधानी","अर्थ-व्यवहार में संयम","सुख का संकेत","मन की खिन्नता में धैर्य","आर्थिक निर्णय में सावधानी","सुख की अनुकूलता",
  "हानि से बचने के लिए विवेक","सामान्य संयम और व्यावहारिक सावधानी","संसाधनों में हानि से सावधानी","लाभ का पारम्परिक संकेत","सौभाग्य की अनुकूलता","व्यय में संयम"
 ]
}).map(([id,values])=>[id,Object.freeze(values)])));
const IDS=Object.freeze(["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu","Ketu"]);
const GROUPS=Object.freeze([
 {id:"daily",title:"चन्द्रमा का दैनिक विचार",ids:Object.freeze(["Moon"])},
 {id:"current",title:"वर्तमान गोचर",ids:Object.freeze(["Sun","Mars","Mercury","Venus"])},
 {id:"long",title:"दीर्घकालिक गोचर",ids:Object.freeze(["Jupiter","Saturn","Rahu","Ketu"])}
].map(g=>Object.freeze(g)));
function verse(id,h){
 switch(id){
  case "Sun":return 9+Math.floor((h-1)/4);
  case "Moon":return 12;
  case "Mars":return h<=4?13:h<=6?14:h<=9?15:16;
  case "Mercury":return 17;
  case "Jupiter":return 18+Math.floor((h-1)/4);
  case "Venus":return 21;
  case "Saturn":return h<=8?22:23;
  case "Rahu":return 24;
  default:return null;
 }
}
const statuses=new Set(["not-applicable","unreviewed","obstructed","node-scope-unresolved","clear"]);
function checked(result,review){
 if(!Array.isArray(result?.rows)||result.rows.length!==IDS.length||
    !Number.isInteger(result.birthRashi)||result.birthRashi<1||result.birthRashi>12||
    typeof review?.signSensitive!=="boolean"||typeof review?.taraSensitive!=="boolean")
  throw new TypeError("Daily gochara result and boundary review required");
 const rows=new Map();
 for(const g of result.rows){
  if(!IDS.includes(g.id)||rows.has(g.id)||!Number.isInteger(g.house)||g.house<1||g.house>12||
     typeof g.baseFavorable!=="boolean"||!statuses.has(g.vedha?.status)||
     typeof review.byId?.[g.id]?.rashi!=="boolean")
   throw new RangeError("Invalid or incomplete transit evidence");
  if(g.baseFavorable===(g.vedha.status==="not-applicable"))throw new RangeError("Inconsistent vedha evidence");
  rows.set(g.id,g);
 }
 if(Object.values(review.byId).some(x=>x.rashi)!==review.signSensitive)throw new RangeError("Inconsistent boundary review");
 return rows;
}
function finding(g,review){
 const v=verse(g.id,g.house);
 // Phaladipika 26.2 treats nodes like Sun for the basic favourable-place
 // classification; v.24 supplies separate Rahu, not 12 detailed Ketu results.
 if(v===null)return {id:g.id,house:g.house,tone:"unavailable",text:null,source:null};
 if(review.byId[g.id].rashi)return {id:g.id,house:g.house,tone:"uncertain",text:null,source:null};
 const tone=review.signSensitive?"qualified":g.baseFavorable
  ?(g.vedha.status==="clear"?"supportive":"qualified"):"caution";
 return {id:g.id,house:g.house,tone,text:THEMES[g.id][g.house-1],source:"फलदीपिका 26."+v};
}
// Stable, deterministic output from actual sign/vedha evidence: no date-based
// randomisation or scoring. Groups are UX labels, not exact event windows.
export function publicGocharaPhala(result,review,chart=null){
 const rows=checked(result,review);
 let context=null;
 if(chart){
  const actual=transitBoundaryReview(chart);
  if(actual.signSensitive!==review.signSensitive||actual.taraSensitive!==review.taraSensitive||IDS.some(id=>actual.byId[id]?.rashi!==review.byId[id]?.rashi))throw new RangeError("Inconsistent snapshot boundary review");
  for(const planet of chart.graha){
   const id=planet.id.replace(/^(Mean|True)(?=Rahu$|Ketu$)/,""),g=rows.get(id);
   if(!g||g.rashi!==planet.rashi||g.house!==(planet.rashi-result.birthRashi+12)%12+1)throw new RangeError("Inconsistent snapshot result");
  }
  context=gocharaModifierContext(chart);
 }
 const byId=new Map((context??[]).map(c=>[c.id,c]));
 const groups=GROUPS.map(g=>({id:g.id,title:g.title,findings:g.ids.map(id=>{
  const row=rows.get(id);
  return qualifyGocharaFinding(finding(row,review),row,byId.get(id));
 })}));
 const findings=groups.flatMap(g=>g.findings);
 // PD 26.49–50 supports general prayer and meritorious conduct. This optional, no-cost
 // suggestion is NOT a planet-specific shanti prescription or event guarantee.
 // No practice based only on uncertain/obstructed or unavailable information.
 const practice=!review.signSensitive&&findings.some(f=>f.tone==="caution")?{
  kind:"general-practice",text:"अभी कुछ क्षण श्रद्धापूर्वक अपने इष्टदेव का स्मरण करें। अवसर मिले तो किसी की निःस्वार्थ सहायता करें।",
  source:"फलदीपिका 26.49–50",reason:"गोचर-विचार में सावधानी के कुछ संकेत शेष हैं। इसे सामान्य सत्कर्म समझें, ग्रह-विशेष की शान्ति का विधान नहीं।"
 }:null;
 return {groups,practice,context,scope:context?"native-moon-sign-baseline with classical qualifications; no composite verdict":"native-moon-sign-baseline; no composite verdict"};
}
