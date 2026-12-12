import {wholeSignHouse,navamshaRashi} from "./kundli.mjs";
import {analyzeKartari} from "./kartari-yogas.mjs";
import {fullGrahaAspects} from "./graha-classical.mjs";
const LORDS=["Mars","Venus","Mercury","Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn","Saturn","Jupiter"];
const idOf=id=>id.replace(/^(Mean|True)(?=Rahu|Ketu)/,"");
const signAt=(asc,h)=>(asc+h-2)%12+1;
// Separate textual conditions from popular screening. No deterministic
// mortality, fertility, marital outcome, curse diagnosis or remedy mandate.
export function analyzeClassicalDoshas(chart){
 const context=analyzeKartari(chart);
 if(context.status==="incomplete")throw new RangeError("Complete nine-graha chart required");
 const asc=chart.lagna.rashi,planets=chart.graha.map(g=>({...g,id:idOf(g.id)}));
 const get=id=>planets.find(g=>g.id===id);
 const house=g=>wholeSignHouse(g.rashi,asc);
 const nature=g=>context.classification[g.id];
 const mars=get("Mars"),sun=get("Sun"),moon=get("Moon"),venus=get("Venus");
 const relations=planets.filter(g=>g.id!==mars.id).map(g=>{
  const conjunction=g.rashi===mars.rashi;
  const aspect=(fullGrahaAspects(g.id,g.rashi)??[]).some(a=>a.targetRashi===mars.rashi);
  return {id:g.id,nature:nature(g),conjunction,aspect};
 }).filter(g=>g.conjunction||g.aspect);
 const benefics=relations.filter(g=>g.nature==="benefic"),uncertain=relations.filter(g=>g.nature==="uncertain");
 const h=house(mars),candidate=[1,4,7,8,12].includes(h);
 const mangala={
  source:"बृहत्पाराशर होराशास्त्र 80.47–48; 3.11",
  house:h,candidate,benefics,uncertain,
  status:!candidate?"absent":benefics.length?"exception":uncertain.length?"indeterminate":"conditions-match",
  popularScreen:[["lagna",asc],["moon",moon.rashi],["venus",venus.rashi]].map(([base,r])=>{
   const house=wholeSignHouse(mars.rashi,r);
   return {base,house,flag:[1,2,4,7,8,12].includes(house)};
  }),
  scope:"पाराशरी नियम में लग्न से पाँच भाव और शुभ दृष्टि/युति का अपवाद है। छह भावों की प्रचलित प्रारम्भिक जाँच अलग है; उसका पूर्ण परिहार या विवाह-मिलान अभी नहीं किया गया है।"
 };
 // 83.20: Saturn's navamsha, not merely any malefic navamsha.
 const q=Math.floor(sun.longitude*108/360);
 const n=Math.floor(q/4)+1,p=q%4+1;
 // Derive the navamsha from the already validated unrounded lunar sector.
 if(sun.nakshatra!==n||sun.pada!==p||sun.navamshaRashi!==navamshaRashi(n,p))throw new RangeError("Inconsistent Sun navamsha");
 const maleficsIn=r=>planets.filter(g=>g.rashi===r&&nature(g)==="malefic").map(g=>g.id);
 const uncertainIn=r=>planets.filter(g=>g.rashi===r&&nature(g)==="uncertain").map(g=>g.id);
 const occupancy=r=>({rashi:r,malefics:maleficsIn(r),uncertain:uncertainIn(r)});
 const prev=occupancy(signAt(sun.rashi,12)),next=occupancy(signAt(sun.rashi,2)),first=occupancy(asc);
 const sideStatus=s=>s.malefics.length?"yes":s.uncertain.length?"uncertain":"no";
 const ruleStatus=checks=>checks.includes("no")?"no-match":checks.includes("uncertain")?"indeterminate":"conditions-match";
 const yes=x=>x?"yes":"no";
 const checks20=[{label:"सूर्य पंचम भाव में",status:yes(house(sun)===5)},{label:"सूर्य तुला (नीच) राशि में",status:yes(sun.rashi===7)},{label:"सूर्य शनि के नवांश में",status:yes([10,11].includes(sun.navamshaRashi))},{label:"सूर्य से पूर्ववर्ती राशि में क्रूर ग्रह",status:sideStatus(prev),evidence:prev},{label:"सूर्य से परवर्ती राशि में क्रूर ग्रह",status:sideStatus(next),evidence:next}];
 const fifthLord=get(LORDS[signAt(asc,5)-1]),rahu=get("Rahu");
 const checks28=[{label:"सूर्य अष्टम भाव में",status:yes(house(sun)===8)},{label:"शनि पंचम भाव में",status:yes(house(get("Saturn"))===5)},{label:"पंचमेश की राहु से राशिगत युति",status:yes(fifthLord.rashi===rahu.rashi),lord:fifthLord.id},{label:"लग्न में क्रूर ग्रह",status:sideStatus(first),evidence:first}];
 const rules=[[20,checks20],[28,checks28]].map(([verse,checks])=>({id:"pitri-"+verse,source:"बृहत्पाराशर होराशास्त्र 83."+verse+" (अन्य पाठ 84."+verse+")",status:ruleStatus(checks.map(c=>c.status)),checks}));
 return {mangala,pitri:{rules,coverage:"partial",scope:"पितृशाप प्रकरण के केवल दो परीक्षित ग्रह-संयोजन। इनसे वास्तविक पितृशाप, सन्तान की स्थिति या सभी प्रकार के पितृदोष का निर्णय नहीं होता। मात्र सूर्य–राहु युति पर्याप्त नहीं मानी गई है।"}};
}
