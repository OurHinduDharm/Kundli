import {analyzeNeechaBhanga} from "./neecha-bhanga.mjs";
import {grahaDignity} from "./graha-classical.mjs";
const IDS=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const kendra=n=>[1,4,7,10].includes(n);
const relative=(from,to)=>(to-from+12)%12+1;
const MAHAPURUSHA=[
 ["Mars","ruchaka","रुचक","साहस एवं नेतृत्व"],
 ["Mercury","bhadra","भद्र","बुद्धि एवं अभिव्यक्ति"],
 ["Jupiter","hamsa","हंस","धर्म एवं सदाचार"],
 ["Venus","malavya","मालव्य","सौन्दर्यबोध एवं सुख-साधन"],
 ["Saturn","shasha","शश","संगठन एवं अधिकार; आचरण का भी विचार"]
];
// Phaladeepika 6.1–4, 14, 16–17; whole-sign interpretation.
// Calculate named formations, not a total horoscope verdict or event prediction.
export function analyzeClassicalYogas(chart){
 const asc=chart?.lagna?.rashi;
 if(!Number.isInteger(asc)||asc<1||asc>12||!Array.isArray(chart?.graha))throw new TypeError("Complete calculated chart required");
 const planets=new Map();
 for(const g of chart.graha){
  if(!IDS.includes(g.id))continue;
  if(planets.has(g.id))throw new RangeError("Duplicate classical graha");
  const d=grahaDignity(g.id,g.longitude);
  if(d.rashi!==g.rashi)throw new RangeError("Inconsistent graha sign");
  planets.set(g.id,{...g,d});
 }
 if(IDS.some(id=>!planets.has(id)))throw new RangeError("Seven classical grahas required");
 const moon=planets.get("Moon"),jupiter=planets.get("Jupiter"),out=[];
 for(const [id,key,name,meaning] of MAHAPURUSHA){
  const g=planets.get(id),bases=[];
  if(g.d.ownSign||g.d.exaltedSign){
   if(kendra(relative(asc,g.rashi)))bases.push("lagna");
   if(kendra(relative(moon.rashi,g.rashi)))bases.push("moon");
  }
  out.push({id:key,name:name+" योग",group:"mahapurusha",nature:"favorable",status:bases.length?"present":"absent",bases,
   evidence:{graha:id,rashi:g.rashi,lagnaHouse:relative(asc,g.rashi),moonHouse:relative(moon.rashi,g.rashi),own:g.d.ownSign,exalted:g.d.exaltedSign},
   source:"फलदीपिका 6.1–4",meaning,scope:"मूल योग-रचना; ग्रहबल तथा अन्य योगों का समग्र विचार अलग है।"});
 }
 const moonFromJupiter=relative(jupiter.rashi,moon.rashi),moonFromLagna=relative(asc,moon.rashi);
 const evidence={moonFromJupiter,moonFromLagna};
 out.push({id:"kesari",name:"केसरी योग",nature:"favorable",status:kendra(moonFromJupiter)?"present":"absent",evidence,
  source:"फलदीपिका 6.14, 16",meaning:"बुद्धि, वाक्चातुर्य एवं प्रतिष्ठा के संकेत",scope:"फलदीपिका का केसरी योग; अन्य ग्रन्थों के गजकेसरी की अतिरिक्त शर्तें इसमें नहीं मिलाई गई हैं।"});
 const candidate=[6,8,12].includes(moonFromJupiter),exception=kendra(moonFromLagna);
 out.push({id:"sakata",name:"शकट योग",nature:"challenging",status:!candidate?"absent":exception?"cancelled":"present",evidence,
  exception:candidate&&exception?"चन्द्रमा लग्न से केन्द्र में है; इस नियम के अनुसार शकट योग नहीं बनता।":null,
  source:"फलदीपिका 6.14, 17",meaning:"पारंपरिक रूप से परिस्थितियों में उतार-चढ़ाव का संकेत",scope:"यह निश्चित आर्थिक या जीवन-घटना का फलादेश नहीं है।"});
 // Phaladeepika 6.5–7, Brihajjataka 13.3, 5–6.
 // Five visible non-luminaries for formation; Sun and nodes excluded.
 const supporting=IDS.filter(id=>id!=="Sun"&&id!=="Moon").map(id=>planets.get(id));
 const second=supporting.filter(g=>relative(moon.rashi,g.rashi)===2).map(g=>g.id);
 const twelfth=supporting.filter(g=>relative(moon.rashi,g.rashi)===12).map(g=>g.id);
 const lunarEvidence={second,twelfth,moonRashi:moon.rashi};
 for(const [id,name,present,meaning] of [
  ["sunapha","सुनफा",second.length&&!twelfth.length,"स्वप्रयत्न से अर्जन एवं बुद्धि"],
  ["anapha","अनफा",twelfth.length&&!second.length,"सदाचार एवं सुख-सुविधा"],
  ["durudhura","दुरुधरा",second.length&&twelfth.length,"उदारता एवं सुख-साधन"]
 ]){
  out.push({id,name:name+" योग",group:"lunar",nature:"favorable",status:present?"present":"absent",evidence:lunarEvidence,
   source:"फलदीपिका 6.5–7; बृहज्जातक 13.3",meaning,scope:"चन्द्र से राशिगत योग; ग्रहबल एवं सम्पूर्ण कुण्डली का विचार अलग है।"});
 }
 const empty=!second.length&&!twelfth.length;
 const exceptions=[];
 if(kendra(moonFromLagna))exceptions.push("चन्द्रमा लग्न से केन्द्र में है।");
 const conjunction=supporting.filter(g=>g.rashi===moon.rashi).map(g=>g.id);
 const lagnaKendra=supporting.filter(g=>kendra(relative(asc,g.rashi))).map(g=>g.id);
 const moonKendra=supporting.filter(g=>kendra(relative(moon.rashi,g.rashi))).map(g=>g.id);
 if(conjunction.length)exceptions.push("चन्द्रमा के साथ अन्य ग्रह है।");
 if(lagnaKendra.length)exceptions.push("लग्न से केन्द्र में अन्य ग्रह है।");
 if(moonKendra.length)exceptions.push("चन्द्र से केन्द्र में अन्य ग्रह है।");
 const sun=planets.get("Sun");
 // Texts differ on scope of "graha" in exceptions. Do not assert adverse
 // presence when only the Sun could satisfy a documented exception.
 const sunOnlyAmbiguity=empty&&!exceptions.length&&(kendra(relative(asc,sun.rashi))||kendra(relative(moon.rashi,sun.rashi)));
 const kemadrumaStatus=!empty?"absent":exceptions.length?"cancelled":sunOnlyAmbiguity?"indeterminate":"present";
 out.push({id:"kemadruma",name:"केमद्रुम योग",group:"lunar",nature:"challenging",status:kemadrumaStatus,
  evidence:{...lunarEvidence,moonFromLagna,conjunction,lagnaKendra,moonKendra,sunOnlyAmbiguity},
  exception:kemadrumaStatus==="cancelled"?exceptions.join(" "):null,
  review:kemadrumaStatus==="indeterminate"?"सूर्य के अकेले होने पर अपवाद की व्याख्या में मतभेद है; निश्चित अशुभ योग नहीं बताया गया है।":null,
  source:"फलदीपिका 6.5–7; बृहज्जातक 13.3",meaning:"पारंपरिक रूप से संसाधनों एवं सहारे में कठिनाई का संकेत",
  scope:"प्रमुख केन्द्र और युति अपवाद जाँचे गए हैं; अन्य ग्रन्थों के सभी भंग नियम अभी सम्मिलित नहीं हैं।"});
 return {method:"classical-lunar-phaladeepika-brihajjataka-v2",rules:out,neechaBhanga:analyzeNeechaBhanga(chart),interpretation:"पारंपरिक ज्योतिषीय संकेत; वैज्ञानिक रूप से प्रमाणित भविष्यवाणी नहीं।"};
}
