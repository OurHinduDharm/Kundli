import {presentRemedies,GRAHA_SAMIDHA} from "./remedy-presentation.mjs";
import {activeDashaPeriods} from "./vimshottari.mjs";
import {analyzeNodeContext} from "./node-context.mjs";
import {analyzeClassicalPlacements} from "./graha-classical.mjs";
import {analyzeNeechaBhanga} from "./neecha-bhanga.mjs";
import {wholeSignHouse} from "./kundli.mjs";
const LORDS=["Mars","Venus","Mercury","Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn","Saturn","Jupiter"];
const idOf=id=>id.replace(/^(Mean|True)(?=Rahu|Ketu)/,"");

// Source catalogue is not a prescription. The original dakshina is in a
// grahayajna context, not a requirement to purchase expensive goods.
export const GRAHA_DAKSHINA=Object.freeze(Object.fromEntries(
 ["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu","Ketu"].map((id,i)=>[id,
 ["धेनु","शंख","वृषभ","स्वर्ण","वस्त्र","अश्व","कृष्णवर्णा गौ","लौह","छाग"][i]])
));
export function analyzeRemedyGuidance(chart,timeline,instant){
 if(!Number.isFinite(Date.parse(chart?.utc))||timeline?.birthMs!==Date.parse(chart.utc))throw new RangeError("Timeline must correspond to chart");
 const nc=analyzeNodeContext(chart),classical=analyzeClassicalPlacements(chart),bhanga=analyzeNeechaBhanga(chart);
 const active=activeDashaPeriods(timeline,instant),asc=chart.lagna.rashi;
 const planets=chart.graha.map(g=>{
  const id=idOf(g.id),d=classical.find(v=>v.id===g.id)?.dignity;
  const houses=Array.from({length:12},(_,i)=>i+1).filter(h=>LORDS[(asc+h-2)%12]===id);
  return {id,house:wholeSignHouse(g.rashi,asc),ownedHouses:houses,
   dignity:d?{ownSign:d.ownSign,exaltedSign:d.exaltedSign,debilitatedSign:d.debilitatedSign}:null,
   neechaBhanga:bhanga.find(v=>v.graha===id)?.status??null,
   activeLevels:active?["mahadasha","antardasha","pratyantardasha"].filter(k=>active[k].lord===id):[],
   strengthening:"not-determined",reason:"समग्र भावाधिपत्य, षड्बल, अस्तादि और फल-विरोध का परीक्षण पूर्ण हुए बिना बलवर्धन निर्धारित नहीं।"};
 });
 const r=nc.rahuDashaRule,applicable=active?.mahadasha.lord==="Rahu";
 const status=!active?"outside-timeline":!applicable?"inactive":r.status;
 const shanti=[];
 if(applicable&&r.status==="conditions-match"){
  shanti.push({id:"rahu-own-dasha-shanti",graha:"Rahu",purpose:"shanti",
   reason:"राहु की महादशा सक्रिय है; षष्ठ, अष्टम या द्वादश राशि-भाव में राहु और परीक्षित शुभ दृष्टि/युति का अपवाद नहीं मिला।",
   sources:["बृहत्पाराशर होराशास्त्र 44.24","बृहत्पाराशर होराशास्त्र 84.26","याज्ञवल्क्य स्मृति 1.307"],
   options:[{type:"stotra",name:"नवग्रह स्तोत्र — राहु श्लोक 8",scope:"सामान्य सुलभ ग्रह-उपासना; विशिष्ट मन्त्रानुष्ठान का विकल्प होने का दावा नहीं।"},
   {type:"dakshina-reference",name:"लौह द्रव्य",source:"याज्ञवल्क्य स्मृति 1.306; पाराशर 84.25",scope:"मूल ग्रहयज्ञ की दक्षिणा का संदर्भ; अनिवार्य वस्तु या खरीदारी नहीं। यथाशक्ति दान, योग्य आचार्य से विधि समझें।"}]});
 }
 return {schema:"remedy-guidance-v1",asOfMs:+instant,active:active?{mahadasha:active.mahadasha.lord,antardasha:active.antardasha.lord}:null,
  planets,rahuRule:{status,house:r.house,exception:r.benefics},shanti,
  presentation:presentRemedies(shanti),
  strengthening:{status:"withheld",recommendations:[]},
  ritualCatalogue:{dakshina:{source:"याज्ञवल्क्य स्मृति 1.306; पाराशर 84.25",items:GRAHA_DAKSHINA,scope:"ग्रहयज्ञ की मूल दक्षिणा सूची, व्यक्तिगत दानादेश नहीं; मिताक्षरा में सामर्थ्य के अनुसार अल्प दान भी स्वीकार।"},
   homa:{status:"qualified-reference-only",source:"याज्ञवल्क्य स्मृति 1.302–303",items:GRAHA_SAMIDHA,scope:"ग्रहयज्ञ की समिधा-सूची; आचार्य-निर्देशित विधान का सन्दर्भ, स्वतः हवन या औषधिस्नान का नुस्खा नहीं।"},
   japa:{status:"review-required",source:"याज्ञवल्क्य स्मृति 1.300–301; पाराशर 84",reason:"मन्त्र का अधिकार, पाठ, संख्या और विधि की पृथक समीक्षा।"},
   herbalBath:{status:"review-required",reason:"विशिष्ट मूल पाठ, सही वनस्पति पहचान, प्रसंग और त्वचा-सुरक्षा के बिना नुस्खा नहीं।"}},
  scope:"पारंपरिक धार्मिक मार्गदर्शन; ग्रहशक्ति में भौतिक परिवर्तन या स्वास्थ्य/जीवन परिणाम का प्रमाणित दावा नहीं। कोई अनिवार्य महँगा उपाय नहीं। अभी केवल एक दशा-सापेक्ष शान्ति नियम लागू है।"};
}
