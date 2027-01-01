// Source-tagged Nabhasa formation detector. Formation is independent of
// strength, bhanga, dasha activation and interpretation.
const IDS=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const MODALITY={1:"movable",2:"fixed",3:"dual",4:"movable",5:"fixed",6:"dual",7:"movable",8:"fixed",9:"dual",10:"movable",11:"fixed",12:"dual"};
const KENDRAS=[1,4,7,10],PANAPHARA=[2,5,8,11],APOKLIMA=[3,6,9,12];
const HALA_SETS=[[2,6,10],[3,7,11],[4,8,12]];
const relative=(from,to)=>(to-from+12)%12+1;
const uniq=a=>[...new Set(a)];
const source=(text,chapter,verse,edition)=>({text,chapter,verse,edition});
function validate(chart){
 const asc=chart?.lagna?.rashi;
 if(!Number.isInteger(asc)||asc<1||asc>12||!Array.isArray(chart?.graha))throw new TypeError("Complete calculated chart required");
 const planets=new Map();
 for(const g of chart.graha){
  if(!IDS.includes(g.id))continue;
  if(planets.has(g.id))throw new RangeError("Duplicate classical graha");
  if(!Number.isInteger(g.rashi)||g.rashi<1||g.rashi>12||!Number.isFinite(g.longitude)||g.longitude<0||g.longitude>=360||Math.floor(g.longitude/30)+1!==g.rashi)throw new RangeError("Inconsistent graha sign");
  planets.set(g.id,{id:g.id,rashi:g.rashi,house:relative(asc,g.rashi)});
 }
 if(IDS.some(id=>!planets.has(id)))throw new RangeError("Seven classical grahas required");
 return {asc,planets,all:[...planets.values()]};
}
function result(id,name,group,formed,sourceRef,evidence,extra={}) {
 return {id,name,group,status:formed?"present":"absent",source:[sourceRef],evidence,...extra};
}
// BPHS 35/36.13–15 and Sārāvalī 21.11–13,16 describe the
// numbered sets of houses/signs; a proper subset is not the stated shape.
// Sanskrit digital witnesses (printed-image check and integration still pending):
// https://sanskritdocuments.org/doc_z_misc_sociology_astrology/par3140.html
// https://www.csu-lucknow.edu.in/e-books/saravali/p22.html
function exactHouseSet(houses,allowed){
 return houses.every(h=>allowed.includes(h))&&allowed.every(h=>houses.includes(h));
}
function windowMatch(houses,start,length){
 const allowed=Array.from({length},(_,i)=>(start-1+i)%12+1);
 return exactHouseSet(houses,allowed);
}
function natureMap(input){
 if(input===undefined)return null;
 const allowed=["benefic","malefic","neutral"],out={};
 for(const id of IDS){
  const v=input[id];
  if(!allowed.includes(v))throw new TypeError("Explicit natural graha nature required for all seven classical grahas");
  out[id]=v;
 }
 return out;
}
function classPattern(planets,natures,beneficHouses,maleficHouses){
 if(!natures)return {status:"indeterminate",reason:"इस योग के लिए प्राकृतिक शुभ-पाप वर्गीकरण स्पष्ट रूप से देना आवश्यक है।"};
 if(planets.some(p=>natures[p.id]==="neutral"))return {status:"indeterminate",reason:"तटस्थ ग्रह की योग-विशिष्ट गणना का स्रोत-नियम अभी निश्चित नहीं है।"};
 const all=planets.every(p=>natures[p.id]==="benefic"?beneficHouses.includes(p.house):natures[p.id]==="malefic"?maleficHouses.includes(p.house):false);
 const occupied=uniq(planets.map(p=>p.house));
 const bothAxesOccupied=[...beneficHouses,...maleficHouses].every(h=>occupied.includes(h));
 return {status:all&&bothAxesOccupied?"present":"absent",evidence:{natures:Object.fromEntries(planets.map(p=>[p.id,natures[p.id]])),occupiedHouses:occupied,bothAxesOccupied}};
}
// Bhattotpala's Jagaccandrika on Bṛhat Jātaka 12.2 quotes Garga's
// named triads in three distinct kendras and Badarayana's no-opposing
// planets in kendras. Evaluate these digital-text-supported conditions
// separately; the generic Dala result remains indeterminate pending review.
// https://vishvasa.github.io/jyotiSham/observation/history/hindu/prakIrNam/varAhamihiraH/bRhajjAtakam/bhaTTotpala-jagachchandrikA/01/
// Iyer 1885 Jostir Press XII.2 notes pp.122–123 and revised 1905
// Thompson & Co. p.127, indexed scan text (not page-image checked):
// https://wilbourhall.org/pdfs/The_Brihat_Jataka_of_Varaha_Mihira.pdf#page=171
// https://www.rarebooksocietyofindia.org/book_archive/196174216674_10151670519936675.pdf#page=171
// Moon's omission is corroborated by the Garga quotation in Hora Ratnam,
// not a universal rule for other yogas. No general Moon override.
function dalaEvidence(id,planets){
 const mala=id==="mala",target=mala?"benefic":"malefic",contrary=mala?"malefic":"benefic";
 const benefics=["Mercury","Jupiter","Venus"],malefics=["Sun","Mars","Saturn"];
 const targetIds=mala?benefics:malefics,contraryIds=mala?malefics:benefics;
 const targetHouses=targetIds.map(p=>planets.get(p).house);
 const oppositeInKendras=contraryIds.filter(p=>KENDRAS.includes(planets.get(p).house));
 const distinctThree=targetHouses.every(h=>KENDRAS.includes(h))&&uniq(targetHouses).length===3;
 const commonEvidence={targetGrahas:targetIds,targetHouses,oppositeGrahas:contraryIds,oppositeInKendras,distinctThree,moonHouse:planets.get("Moon").house,moonCounted:false};
 return {
  sourceProfiles:[
   {id:"bphs-root-kendratraya",status:"indeterminate",source:"BPHS 35/36.8",known:"तीन केन्द्र; मूल श्लोक में ग्रहवर्ग, चौथे केन्द्र और चन्द्रमा के व्यवहार का स्वतंत्र निर्णय शेष।"},
   {id:"brihat-jataka-garga",status:distinctThree?"present":"absent",source:"Bṛhat Jātaka 12.2, Bhattotpala's Jagaccandrika (Garga quotation); Iyer notes",evidenceStatus:"corroborated-digital-text",scope:"quoted-condition-only",known:"गर्ग के नामित तीन ग्रह तीन पृथक् केन्द्रों में; इस उद्धरण में विरोधी ग्रह का निषेध नहीं कहा गया।",evidence:commonEvidence},
   {id:"brihat-jataka-badarayana",status:distinctThree&&oppositeInKendras.length===0?"present":"absent",source:"Bṛhat Jātaka 12.2, Bhattotpala's Jagaccandrika (Badarayana quotation and commentary); Iyer notes",evidenceStatus:"corroborated-digital-text",scope:"commentarial-synthesis-condition-only",known:"भट्टोत्पल का व्याख्यात्मक मत: तीन नामित ग्रह पृथक् केन्द्रों में और चारों केन्द्रों में विपरीत वर्ग का कोई नामित ग्रह नहीं। चन्द्रगणना इस मत में नहीं।",evidence:commonEvidence},
   {id:"saravali-root",status:"indeterminate",source:"Sārāvalī 21.18",known:"मूल पाठ केन्द्रों में शुभ/पाप ग्रह कहता है; इससे exclusive four-kendra rule सिद्ध नहीं होता।"}
  ],
  targetClass:target,contraryClass:contrary
 };
}
export function analyzeNabhasaYogas(chart,{naturalNature}={}){
 const {asc,all,planets}=validate(chart),houses=all.map(p=>p.house),signs=all.map(p=>p.rashi);
 const natures=natureMap(naturalNature),out=[],add=r=>out.push(r);
 for(const [id,name,modality] of [["rajju","रज्जु","movable"],["musala","मुसल","fixed"],["nala","नल","dual"]]){
  add(result(id,name,"ashraya",signs.every(s=>MODALITY[s]===modality),source("BPHS","35/36",7),{modalities:signs.map(s=>MODALITY[s]),required:modality}));
 }
 for(const [id,name] of [["mala","माला"],["sarpa","सर्प"]]){
  add({id,name,group:"dala",status:"indeterminate",source:[source("BPHS","35/36",8),source("Bṛhat Jātaka","12",2,"N. Chidambaram Iyer, Jostir Press, 1885"),source("Sārāvalī","21",18)],evidence:dalaEvidence(id,planets),reason:"गर्ग/बादरायण की स्रोत-विशिष्ट शर्तें उपलब्ध हैं; मूल पराशर/सारावली और समग्र फल-प्रयोग की समीक्षा तक सामान्य गठन अनिर्णीत है।"});
 }
 const fixed=[
  ["gada","गदा",h=>[[1,4],[4,7],[7,10],[10,1]].some(pair=>pair.every(x=>h.includes(x))&&h.every(x=>pair.includes(x)))],
  ["shakata","शकट",h=>h.every(x=>[1,7].includes(x))&&[1,7].every(x=>h.includes(x))],
  ["vihaga","विहंग",h=>h.every(x=>[4,10].includes(x))&&[4,10].every(x=>h.includes(x))],
  ["shringataka","शृंगाटक",h=>h.every(x=>[1,5,9].includes(x))&&[1,5,9].every(x=>h.includes(x))],
  ["kamala","कमल",h=>h.every(x=>KENDRAS.includes(x))&&KENDRAS.every(x=>h.includes(x))],
  ["yupa","यूप",h=>windowMatch(h,1,4)],
  ["shara","शर",h=>windowMatch(h,4,4)],
  ["shakti","शक्ति",h=>windowMatch(h,7,4)],
  ["danda","दण्ड",h=>windowMatch(h,10,4)],
  ["nauka","नौका",h=>windowMatch(h,1,7)],
  ["kuta","कूट",h=>windowMatch(h,4,7)],
  ["chatra","छत्र",h=>windowMatch(h,7,7)],
  ["chapa","चाप",h=>windowMatch(h,10,7)],
  ["chakra","चक्र",h=>exactHouseSet(h,[1,3,5,7,9,11])],
  ["samudra","समुद्र",h=>exactHouseSet(h,[2,4,6,8,10,12])]
 ];
 for(const [id,name,fn] of fixed)add(result(id,name,"akriti",fn(houses),source("BPHS","35/36",id==="gada"||id==="shakata"||id==="vihaga"?9:id==="shringataka"?10:id==="kamala"?12:id==="yupa"||id==="shara"||id==="shakti"||id==="danda"?13:id==="nauka"||id==="kuta"||id==="chatra"||id==="chapa"?14:15),{houses}));
 const halaMatches=HALA_SETS.filter(set=>houses.every(h=>set.includes(h))&&set.every(h=>houses.includes(h)));
 add({id:"hala",name:"हल",group:"akriti",status:halaMatches.length?"present":"absent",source:[source("BPHS","35/36",10),source("Bṛhat Jātaka","12",4,"N. Chidambaram Iyer, Jostir Press, 1885")],evidence:{matchingHouseSets:halaMatches.map(set=>[...set]),allowedHouseSets:HALA_SETS.map(set=>[...set]),planetHouses:houses},note:"हल केवल 2/6/10, 3/7/11 या 4/8/12 में; 1/5/9 शृंगाटक है।"});
 const vapiVariants=[
  {id:"bphs-non-kendra",source:source("BPHS","35/36",12),status:houses.every(h=>!KENDRAS.includes(h))?"present":"absent",rule:"सभी ग्रह केन्द्रों से बाहर; Panaphara/Apoklima मिश्रण स्वीकार।"},
  {id:"brihat-jataka-panaphara",source:source("Bṛhat Jātaka","12",5,"N. Chidambaram Iyer, Jostir Press, 1885"),status:houses.every(h=>PANAPHARA.includes(h))?"present":"absent",rule:"सभी ग्रह Panaphara समूह 2/5/8/11 में।"},
  {id:"brihat-jataka-apoklima",source:source("Bṛhat Jātaka","12",5,"N. Chidambaram Iyer, Jostir Press, 1885"),status:houses.every(h=>APOKLIMA.includes(h))?"present":"absent",rule:"सभी ग्रह Apoklima समूह 3/6/9/12 में।"},
  {id:"saravali-panaphara",source:source("Sārāvalī","21",14),status:houses.every(h=>PANAPHARA.includes(h))?"present":"absent",rule:"सभी ग्रह Panaphara समूह 2/5/8/11 में।"},
  {id:"saravali-apoklima",source:source("Sārāvalī","21",14),status:houses.every(h=>APOKLIMA.includes(h))?"present":"absent",rule:"सभी ग्रह Apoklima समूह 3/6/9/12 में।"}
 ];
 add({id:"vapi",name:"वापी",group:"akriti",status:vapiVariants.some(v=>v.status==="present")?"present":"absent",source:[source("BPHS","35/36",12),source("Bṛhat Jātaka","12",5,"N. Chidambaram Iyer, Jostir Press, 1885"),source("Sārāvalī","21",14)],evidence:{planetHouses:houses,variants:vapiVariants}});
 for(const [id,name,bh,mh] of [["vajra","वज्र",[1,7],[4,10]],["yava","यव",[4,10],[1,7]]]){
  const c=classPattern(all,natures,bh,mh);
  add({id,name,group:"akriti",status:c.status,source:[source("BPHS","35/36",11)],evidence:{coordinateSystem:"whole-sign houses derived from lagna rashi",relatedBrihatJatakaBhavaChakra:{status:"indeterminate",source:"Bṛhat Jātaka 12.6 and 1885 commentary pp.125–126",reason:"इस input में Bhava Chakra placements उपलब्ध नहीं हैं।"},requiredBeneficHouses:bh,requiredMaleficHouses:mh,...(c.evidence??{})},reason:c.reason});
 }
 const ardhStarts=[2,3,5,6,8,9,11,12].filter(start=>windowMatch(houses,start,7));
 add({id:"ardhachandra",name:"अर्धचन्द्र",group:"akriti",status:ardhStarts.length?"present":"absent",source:[source("Sārāvalī","21",13)],evidence:{nonKendraStartHouses:ardhStarts,planetHouses:houses},note:"BPHS नाम-सूची में है; यहाँ formation केवल Sārāvalī 21.13 के आधार पर है।"});
 const prior=out.filter(x=>x.group!=="sankhya"&&x.status==="present").map(x=>x.id);
 const occupied=uniq(signs).length;
 const sankhya=[["gola","गोल"],["yuga","युग"],["shula","शूल"],["kedara","केदार"],["pasha","पाश"],["dama","दाम"],["veena","वीणा"]];
 for(let i=0;i<sankhya.length;i++){
  const [id,name]=sankhya[i],raw=occupied===i+1;
  add({id,name,group:"sankhya",status:raw?(prior.length?"suppressed":"present"):"absent",source:[source("BPHS","35/36",16,"verse 17 precedence")],evidence:{occupiedSigns:occupied,requiredSigns:i+1},suppressedBy:raw?prior:[]});
 }
 return {method:"nabhasa-seven-classical-grahas-whole-sign-v1",countedBodies:[...IDS],excludedBodies:["Rahu","Ketu","Lagna"],ascendantRashi:asc,rules:out,matches:out.filter(x=>x.status==="present").map(x=>x.id),indeterminate:out.filter(x=>x.status==="indeterminate").map(x=>x.id),precedence:{sankhyaSuppressedBy:prior,ashrayaToAkriti:"pairwise interpretive note only; raw formation matches preserved",universalClassPriority:false},interpretation:"नाभस योग ग्रहों के समग्र स्थान-विन्यास हैं; गठन, बल और फल-व्याख्या अलग-अलग रखे गए हैं।"};
}
