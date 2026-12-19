// Print-only Sanskrit wording. The engine's numeric indices and names are untouched.
// Locative compounds agree with the head noun: māse, pakṣe, tithau, vāsare,
// nakṣatre, yoge, karaṇe. Quoted exceptional names are not artificially declined.
const MONTHS=new Set("चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन".split(" "));
const TITHIS=new Set("प्रतिपदा द्वितीया तृतीया चतुर्थी पञ्चमी षष्ठी सप्तमी अष्टमी नवमी दशमी एकादशी द्वादशी त्रयोदशी चतुर्दशी पूर्णिमा अमावस्या".split(" "));
const VARAS=["रवि","सोम","मङ्गल","बुध","गुरु","शुक्र","शनि"];
const NAKSHATRAS="अश्विनी भरणी कृत्तिका रोहिणी मृगशीर्ष आर्द्रा पुनर्वसु पुष्य आश्लेषा मघा पूर्वाफाल्गुनी उत्तराफाल्गुनी हस्त चित्रा स्वाती विशाखा अनुराधा ज्येष्ठा मूल पूर्वाषाढा उत्तराषाढा श्रवण धनिष्ठा शतभिषा पूर्वाभाद्रपद उत्तराभाद्रपद रेवती".split(" ");
const YOGAS="विष्कम्भ प्रीति आयुष्मान् सौभाग्य शोभन अतिगण्ड सुकर्मा धृति शूल गण्ड वृद्धि ध्रुव व्याघात हर्षण वज्र सिद्धि व्यतीपात वरीयान् परिघ शिव सिद्ध साध्य शुभ शुक्ल ब्रह्म इन्द्र वैधृति".split(" ");
const KARANAS=new Set("किंस्तुघ्न बव बालव कौलव तैतिल गर वणिज विष्टि शकुनि चतुष्पद नाग".split(" "));
const PADA=["प्रथमे","द्वितीये","तृतीये","चतुर्थे"];
const missing="अनुपलब्धम्";
const monthStem=name=>name==="आषाढ़"?"आषाढ":name;
function monthPhrase(month){
 if(!month)return null;
 if(month.endsWith(" (क्षयमासः)")){
  const names=month.slice(0,-" (क्षयमासः)".length).split("–");
  if(names.every(n=>MONTHS.has(n)))return "क्षयमासे ("+names.map(monthStem).join("–")+")";
 }
 const extra=month.startsWith("अधिक "),name=extra?month.slice(5):month;
 return MONTHS.has(name)?(extra?(name.startsWith("आ")?"अधिका"+monthStem(name).slice(1):"अधिक"+monthStem(name)) : monthStem(name))+"मासे":null;
}
export function patrikaBirthProse({month,p,vara,nakshatra,pada}){
 const yoga=YOGAS[p?.yoga-1];
 const parts=[
  [monthPhrase(month),"मास"],
  [["शुक्ल","कृष्ण"].includes(p?.paksha)?p.paksha+"पक्षे":null,"पक्ष"],
  [TITHIS.has(p?.tithiName)?(p.tithiName==="प्रतिपदा"?"प्रतिपत्तिथौ":p.tithiName+"तिथौ"):null,"तिथि"],
  [vara?.available&&VARAS[vara.weekday]?VARAS[vara.weekday]+"वासरे":null,"वासर"],
  [NAKSHATRAS[nakshatra-1]?NAKSHATRAS[nakshatra-1]+"नक्षत्रे":null,"नक्षत्र"],
  [PADA[pada-1]?PADA[pada-1]+" पादे":null,"पाद"],
  [yoga?(["आयुष्मान्","वरीयान्"].includes(yoga)?"‘"+yoga+"’ इति संज्ञके योगे":(yoga==="सुकर्मा"?"सुकर्म":yoga)+"योगे"):null,"योग"],
  [KARANAS.has(p?.karanaName)?(p.karanaName==="वणिज"?"वणिक्":p.karanaName)+"करणे":null,"करण"]
 ];
 const known=parts.filter(([v])=>v).map(([v])=>v),absent=parts.filter(([v])=>!v).map(([,label])=>label);
 return (known.length?"अथ "+known.join(", ")+" जन्माभवत्।":"")+(absent.length?(known.length?" ":"")+absent.join(", ")+" — "+missing+"।":"");
}
// Preserve the seconds supplied by the birth form, and distinguish noon/midnight.
export function patrikaBirthClock(time){
 const [hour,minute,second="00"]=time.split(":"),h=Number(hour);
 const suffix=h===12&&minute==="00"&&second==="00"?"मध्याह्न":h===0&&minute==="00"&&second==="00"?"मध्यरात्रि":h<12?"पूर्वाह्न":"अपराह्ण";
 return String(h%12||12).padStart(2,"0")+":"+minute+(second==="00"?"":":"+second)+" "+suffix;
}
