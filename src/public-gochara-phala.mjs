import {gocharaModifierContext,qualifyGocharaFinding} from "./gochara-modifiers.mjs";
import {selectPublicPractice} from "./public-gochara-practice.mjs";
import {transitBoundaryReview} from "./gochara-boundary.mjs";
// Concise public reading from Phaladipika 26.9–24. These are independently
// worded broad traditional themes, not private report prose, clinical or
// event predictions, or a composite natal/dasha/strength judgement.
const THEMES=Object.freeze(Object.fromEntries(Object.entries({
 Sun:[
  "थकान या आवेश महसूस हो तो विश्राम लें और खर्च में संयम रखें",
  "लेन-देन में सावधानी रखें और अपनी बात पर अनावश्यक हठ न करें",
  "पद, काम और आर्थिक अवसरों में अनुकूलता रह सकती है",
  "सुख-सुविधाओं से जुड़े कामों में कुछ व्यवधान आ सकते हैं",
  "मन उलझा रहे तो धैर्य से काम लें",
  "विरोध और क्लेश में कुछ कमी आ सकती है",
  "यात्रा और लोगों से व्यवहार में अतिरिक्त धैर्य रखें",
  "विवाद से बचें और अधिकारियों से संयमपूर्वक व्यवहार करें",
  "प्रियजनों से दूरी या मन में उलझन महसूस हो सकती है",
  "महत्त्वपूर्ण काम पूरे करने के लिए अनुकूल संकेत हैं",
  "मान-सम्मान और आर्थिक अवसरों के लिए अनुकूलता रह सकती है",
  "खर्च और मित्रों से बातचीत में सावधानी रखें"
],
 Moon:[
  "मन के अनुकूल अवसर मिल सकते हैं",
  "व्यय और धन के लेन-देन में विवेक रखें",
  "अपने प्रयासों में अनुकूलता रह सकती है",
  "चिन्ता होने पर शांत और स्थिर रहकर काम करें",
  "मन थोड़ा उदास या अशांत रह सकता है; शांत रहकर धैर्य रखें",
  "कुछ परेशानियों से राहत मिलने के पारम्परिक संकेत हैं",
  "सुख और सहजता के लिए अनुकूल संकेत हैं",
  "कठिनाई आने पर जल्दबाजी में निर्णय न लें",
  "दिनचर्या में सामान्य सावधानी और संयम रखें",
  "इच्छित काम में अनुकूलता रह सकती है",
  "मन प्रसन्न रहने के संकेत हैं",
  "खर्च करते समय संयम रखें"
],
 Mars:[
  "स्वजनों से दूरी या मन की खिन्नता में धैर्य रखें",
  "कटु वाणी और अनावश्यक खर्च से बचें",
  "साहस के साथ किए गए प्रयासों में सफलता के अनुकूल संकेत हैं",
  "काम और परिवार से जुड़े विषयों में सावधानी रखें",
  "विचारों और पारिवारिक मतभेदों में संयम रखें",
  "प्रतिस्पर्धा और काम में अनुकूलता रह सकती है",
  "जीवनसाथी से संवेदनशीलता और सम्मान के साथ बात करें",
  "धन और प्रतिष्ठा से जुड़े व्यवहार में सावधानी रखें",
  "आर्थिक निर्णय सोच-समझकर लें और विलम्ब होने पर धैर्य रखें",
  "काम में कुछ रुकावट या अधिक परिश्रम हो सकता है",
  "संसाधन और भूमि के विषयों में अनुकूलता रह सकती है",
  "खर्च और परिश्रम में विवेक रखें"
],
 Mercury:[
  "धन के लेन-देन में सावधानी रखें",
  "समृद्धि और आर्थिक अवसरों के लिए अनुकूल संकेत हैं",
  "विरोध करने वालों से सोच-समझकर व्यवहार करें",
  "आर्थिक विषयों में अनुकूलता रह सकती है",
  "घर में बातचीत करते समय संयम रखें",
  "अपने प्रयासों में अनुकूलता रह सकती है",
  "बातचीत या साझेदारी में मतभेद हो सकते हैं; सोच-समझकर बोलें",
  "परिवार और आर्थिक विषयों में अनुकूलता रह सकती है",
  "काम में कुछ व्यवधान आ सकते हैं",
  "सुख-सुविधाओं से जुड़े कामों में अनुकूलता रह सकती है",
  "समृद्धि की दिशा में अनुकूल संकेत हैं",
  "प्रतिष्ठा से जुड़े व्यवहार में सावधानी रखें"
],
 Jupiter:[
  "स्थान बदलने, व्यय और विरोध से जुड़े विषयों में विवेक रखें",
  "परिवार, धन और बातचीत के लिए अनुकूल संकेत हैं",
  "प्रियजनों से दूरी या काम में व्यवधान का अनुभव हो सकता है",
  "पारिवारिक विषयों को धैर्यपूर्वक सुलझाएँ",
  "सज्जनों के संग और सहयोग के लिए अनुकूल संकेत हैं",
  "विरोध और स्वजनों से व्यवहार करते समय संयम रखें",
  "शुभ प्रयोजन की यात्रा और दाम्पत्य के लिए अनुकूलता रह सकती है",
  "यात्रा और आर्थिक विषयों में सावधानी रखें",
  "शुभ अवसरों के लिए अनुकूल संकेत हैं",
  "काम, पद और संसाधनों से जुड़े विषयों में सावधानी रखें",
  "पद और प्रतिष्ठा के लिए अनुकूल अवसर मिल सकते हैं",
  "आर्थिक चिन्ता होने पर संयम से निर्णय लें"
],
 Venus:[
  "सुख-सुविधाओं में अनुकूलता रह सकती है",
  "आर्थिक अवसरों के अनुकूल संकेत हैं",
  "समृद्धि की दिशा में अनुकूल संकेत हैं",
  "मित्रों का साथ और सुख के अवसर अनुकूल रह सकते हैं",
  "परिवार से जुड़े विषयों में अनुकूलता रह सकती है",
  "कुछ अड़चन या मनमुटाव हो सकता है; शांत रहकर धैर्य रखें",
  "दाम्पत्य में संवेदनशीलता और आपसी सम्मान बनाए रखें",
  "संसाधनों से जुड़े विषयों में अनुकूलता रह सकती है",
  "सुख और सहजता के लिए अनुकूल संकेत हैं",
  "मतभेद हों तो संयम से बात करें",
  "मन में निश्चिन्तता रहने के पारम्परिक संकेत हैं",
  "आर्थिक विषयों में अनुकूलता रह सकती है"
],
 Saturn:[
  "दिनचर्या में संयम और सावधानी रखें",
  "परिवार और संसाधनों से जुड़े विषयों में धैर्य रखें",
  "कार्य, सेवा और आर्थिक अवसरों के लिए अनुकूल संकेत हैं",
  "परिवार, संबंध और धन के विषयों में सावधानी रखें",
  "पारिवारिक और आर्थिक विषयों में संयम रखें",
  "सुख-सुविधाओं में अनुकूलता रह सकती है",
  "यात्रा और दाम्पत्य के विषयों में धैर्य रखें",
  "संसाधनों और स्वजनों से जुड़े विषयों में सावधानी रखें",
  "आर्थिक और धर्मकार्य में बाधा आए तो धैर्य रखें",
  "काम ईमानदारी से करें और अपनी प्रतिष्ठा का ध्यान रखें",
  "प्रगति, सुख और प्रतिष्ठा के लिए अनुकूल संकेत हैं",
  "परिश्रम का फल अपेक्षित न मिले तो धैर्य रखें और खर्च में विवेक बरतें"
],
 Rahu:[
  "दिनचर्या में सामान्य सावधानी रखें",
  "धन के लेन-देन में संयम रखें",
  "सुख के लिए अनुकूल संकेत हैं",
  "मन खिन्न रहे तो शांत होकर धैर्य रखें",
  "आर्थिक निर्णय सोच-समझकर लें",
  "सुख के लिए अनुकूलता रह सकती है",
  "हानि से बचने के लिए विवेक से काम लें",
  "व्यवहार में संयम और सामान्य सावधानी रखें",
  "संसाधनों के उपयोग में हानि से बचने के लिए सावधानी रखें",
  "लाभ के पारम्परिक संकेत हैं",
  "सौभाग्य के लिए अनुकूल संकेत हैं",
  "खर्च में संयम रखें"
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
 const practice=selectPublicPractice(groups,review);
 return {groups,practice,context,scope:context?"native-moon-sign-baseline with classical qualifications; no composite verdict":"native-moon-sign-baseline; no composite verdict"};
}

// Human-readable factual qualification separate from the base sign clause.
// No implicit positive result when an indication simply remains unresolved.
export function publicGocharaExplanation(f,row,review){
 if(!f?.text||!row)return [];
 const notes=[];
 if(review?.signSensitive)notes.push("कुछ ग्रह राशियों की सीमा के पास हैं; पूरा संयुक्त संकेत स्पष्ट नहीं है।");
 if(row.baseFavorable){
  if(row.vedha.status==="obstructed")notes.push("अन्य ग्रहों की स्थिति से इस अनुकूलता में बाधा का संकेत है।");
  else if(row.vedha.status==="node-scope-unresolved")notes.push("राहु-केतु के संभावित प्रभाव का अंतिम निर्णय स्पष्ट नहीं है।");
  else if(row.vedha.status==="unreviewed")notes.push("इस अनुकूल संकेत पर अन्य ग्रहों के प्रभाव का पूरा निर्णय उपलब्ध नहीं है।");
 }
 for(const note of f.modifier?.publicNotes??[])notes.push(note);
 return [...new Set(notes)];
}
