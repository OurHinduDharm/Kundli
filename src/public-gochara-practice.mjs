// PD 26.49–50 is a basis for general devotion and good conduct, not a
// graha-specific stotra or Mahavidya assignment. The following are editorial
// optional devotional/ethical suggestions, not prescribed shanti or outcomes.
// Never suggest initiation-dependent texts, bija, ritual counts, gems or fees.
export const STOTRA_COLLECTION="https://ourhindudharm.blogspot.com/p/stotra.html?m=1";
const priority=["Moon","Saturn","Jupiter","Rahu","Mars","Sun","Mercury","Venus"];
const suggestions=Object.freeze({
 Sun:["सूर्य","वरिष्ठों से विनम्रता रखें और अनावश्यक विवाद टालें।","श्रद्धानुसार आदित्य हृदय स्तोत्र या सूर्य की सामान्य स्तुति"],
 Moon:["चन्द्र","शांत बैठकर मन को स्थिर करें और निर्णय लेने में जल्दबाजी न करें।","शिव की सामान्य स्तुति या चन्द्रशेखराष्टकम्"],
 Mars:["मंगल","क्रोध और तीखी प्रतिक्रिया से बचें; धैर्य से संवाद करें।","हनुमान चालीसा या श्री हनुमान की सामान्य स्तुति"],
 Mercury:["बुध","बातचीत, लिखित संदेश और धन के निर्णय सोच-समझकर लें।","श्री गणेश की सामान्य स्तुति"],
 Jupiter:["गुरु","गुरुजनों तथा बड़े-बुजुर्गों का आदर करें और यथाशक्ति सेवा करें।","श्री विष्णु की सामान्य स्तुति"],
 Venus:["शुक्र","रिश्तों में सम्मान और संवेदनशीलता रखें; अनावश्यक खर्च से बचें।","महालक्ष्मी (कमला) की सामान्य स्तुति या कनकधारा स्तोत्र"],
 Saturn:["शनि","काम में ईमानदारी और नियमबद्धता रखें; जरूरतमंद की यथाशक्ति सहायता करें।","शनिदेव की सामान्य स्तुति या हनुमान चालीसा"],
 Rahu:["राहु","भ्रम, अफवाह और जल्दबाजी से बचें; शांत मन से काम लें।","माँ दुर्गा की सामान्य स्तुति"]
});
export function selectPublicPractice(groups,review){
 if(review?.signSensitive!==false)return null;
 const caution=new Set(groups.flatMap(g=>g.findings).filter(f=>f.tone==="caution"&&f.text).map(f=>f.id));
 const id=priority.find(p=>caution.has(p));
 if(!id)return null;
 const [label,advice,devotion]=suggestions[id];
 return {kind:"general-practice",id,label,text:label+" के वर्तमान फल के अनुसार — "+advice,
  devotion,collectionUrl:STOTRA_COLLECTION,source:"फलदीपिका 26.49–50",
  reason:"सामान्य सत्कर्म और ऐच्छिक भक्ति; किसी ग्रह की विशेष शान्ति का विधान नहीं।"};
}
