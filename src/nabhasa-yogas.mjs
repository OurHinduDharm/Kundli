// Source-tagged Nabhasa formation detector. Formation is independent of
// strength, bhanga, dasha activation and interpretation.
const IDS=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const MODALITY={1:"movable",2:"fixed",3:"dual",4:"movable",5:"fixed",6:"dual",7:"movable",8:"fixed",9:"dual",10:"movable",11:"fixed",12:"dual"};
const KENDRAS=[1,4,7,10];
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
function windowMatch(houses,start,length){
 const allowed=Array.from({length},(_,i)=>(start-1+i)%12+1);
 return houses.every(h=>allowed.includes(h));
}
function anyReferenceTrine(houses){
 const references=[];
 for(let start=1;start<=12;start++){
  const allowed=[start,(start+3)%12+1,(start+7)%12+1];
  if(houses.every(h=>allowed.includes(h)))references.push(start);
 }
 return references;
}
function natureMap(input,planets){
 if(input===undefined)return null;
 const allowed=["benefic","malefic","neutral"];
 const out={};
 for(const id of IDS){
  const v=input[id];
  if(!allowed.includes(v))throw new TypeError("Explicit natural graha nature required for all seven classical grahas");
  out[id]=v;
 }
 return out;
}
function classPattern(planets,natures,beneficHouses,maleficHouses){
 if(!natures)return {status:"indeterminate",reason:"इस योग के लिए प्राकृतिक शुभ-पाप वर्गीकरण स्पष्ट रूप से देना आवश्यक है।"};
 const all=planets.every(p=>natures[p.id]==="benefic"?beneficHouses.includes(p.house):natures[p.id]==="malefic"?maleficHouses.includes(p.house):false);
 return {status:all?"present":"absent",evidence:{natures:Object.fromEntries(planets.map(p=>[p.id,natures[p.id]]))}};
}
export function analyzeNabhasaYogas(chart,{dalaProfile="none",naturalNature}={}){
 const {asc,planets,all}=validate(chart),houses=all.map(p=>p.house),signs=all.map(p=>p.rashi);
 const natures=natureMap(naturalNature,planets),out=[];
 const add=(r)=>out.push(r);
 // Ashraya — BPHS Nabhasa chapter 35/36, verse 7.
 for(const [id,name,modality] of [["rajju","रज्जु","movable"],["musala","मुसल","fixed"],["nala","नल","dual"]]){
  add(result(id,name,"ashraya",signs.every(s=>MODALITY[s]===modality),source("BPHS","35/36",7),{modalities:signs.map(s=>MODALITY[s]),required:modality}));
 }
 // Dala profiles are intentionally not guessed. The BPHS/Garga three-kendra
 // reading remains indeterminate pending a fixed printed commentary.
 for(const [id,name] of [["mala","माला"],["sarpa","सर्प"]]){
  if(dalaProfile==="saravali-santhanam-exclusive-four-kendra"){
   if(!natures){add({id,name,group:"dala",status:"indeterminate",source:[source("Sārāvalī","21",18,"R. Santhanam")],reason:"प्राकृतिक शुभ-पाप वर्गीकरण आवश्यक है।"});continue;}
   const occupants=all.filter(p=>KENDRAS.includes(p.house));
   const occupied=uniq(occupants.map(p=>p.house));
   const target=id==="mala"?"benefic":"malefic",other=id==="mala"?"malefic":"benefic";
   const formed=occupied.length===4&&occupants.length>0&&occupants.every(p=>natures[p.id]===target);
   add({id,name,group:"dala",status:formed?"present":"absent",source:[source("Sārāvalī","21",18,"R. Santhanam")],evidence:{occupiedKendras:occupied,occupants:Object.fromEntries(occupants.map(p=>[p.id,natures[p.id]])),requiredClass:target,contraryClass:other}});
  } else {
   add({id,name,group:"dala",status:"indeterminate",source:[source("BPHS","35/36",8),source("Bṛhat Jātaka","12",2,"Garga/Bādarāyaṇa variants")],reason:"तीन-केन्द्र नियम की सटीक occupancy/exclusion शर्त चुनी हुई मुद्रित टीका से तय करनी बाकी है; कोई अनुमानित formation नहीं दिखाया गया।"});
  }
 }
 // Akriti — BPHS 35/36, verses 9–15; Ardhachandra from Saravali 21.13.
 const fixed=[
  ["gada","गदा",h=>[[1,4],[4,7],[7,10],[10,1]].some(pair=>h.every(x=>pair.includes(x)))],
  ["shakata","शकट",h=>h.every(x=>[1,7].includes(x))],
  ["vihaga","विहंग",h=>h.every(x=>[4,10].includes(x))],
  ["shringataka","शृंगाटक",h=>h.every(x=>[1,5,9].includes(x))],
  ["kamala","कमल",h=>h.every(x=>KENDRAS.includes(x))&&KENDRAS.every(x=>h.includes(x))],
  ["vapi","वापी",h=>h.every(x=>!KENDRAS.includes(x))],
  ["yupa","यूप",h=>windowMatch(h,1,4)],
  ["shara","शर",h=>windowMatch(h,4,4)],
  ["shakti","शक्ति",h=>windowMatch(h,7,4)],
  ["danda","दण्ड",h=>windowMatch(h,10,4)],
  ["nauka","नौका",h=>windowMatch(h,1,7)],
  ["kuta","कूट",h=>windowMatch(h,4,7)],
  ["chatra","छत्र",h=>windowMatch(h,7,7)],
  ["chapa","चाप",h=>windowMatch(h,10,7)],
  ["chakra","चक्र",h=>h.every(x=>[1,3,5,7,9,11].includes(x))],
  ["samudra","समुद्र",h=>h.every(x=>[2,4,6,8,10,12].includes(x))]
 ];
 for(const [id,name,fn] of fixed)add(result(id,name,"akriti",fn(houses),source("BPHS","35/36",id==="gada"||id==="shakata"||id==="vihaga"?9:id==="shringataka"?10:id==="kamala"||id==="vapi"?12:id==="yupa"||id==="shara"||id==="shakti"||id==="danda"?13:id==="nauka"||id==="kuta"||id==="chatra"||id==="chapa"?14:15),{houses}));
 const halaRefs=anyReferenceTrine(houses);
 add({id:"hala",name:"हल",group:"akriti",status:halaRefs.length?"present":"absent",source:[source("BPHS","35/36",10)],evidence:{referenceHouses:halaRefs,planetHouses:houses},note:"सभी ग्रह किसी एक reference house से 1/5/9 में; reference लग्न तक सीमित नहीं।"});
 // Vajra/Yava need an explicit, auditable natural benefic/malefic map.
 for(const [id,name,bh,mh] of [["vajra","वज्र",[1,7],[4,10]],["yava","यव",[4,10],[1,7]]]){
  const c=classPattern(all,natures,bh,mh);
  add({id,name,group:"akriti",status:c.status,source:[source("BPHS","35/36",11)],evidence:{requiredBeneficHouses:bh,requiredMaleficHouses:mh,...(c.evidence??{})},reason:c.reason});
 }
 // Ardhachandra: Saravali-specific, not an explicit BPHS formation verse.
 const ardhStarts=[2,3,5,6,8,9,11,12].filter(start=>windowMatch(houses,start,7));
 add({id:"ardhachandra",name:"अर्धचन्द्र",group:"akriti",status:ardhStarts.length?"present":"absent",source:[source("Sārāvalī","21",13)],evidence:{nonKendraStartHouses:ardhStarts,planetHouses:houses},note:"BPHS नाम-सूची में है; यहाँ formation केवल Sārāvalī 21.13 के आधार पर है।"});
 // Sankhya — BPHS 35/36.16–17; retain raw evidence but mark ineligible
 // whenever a non-Sankhya Nabhasa formation is already established.
 const prior=out.filter(x=>x.group!=="sankhya"&&x.status==="present").map(x=>x.id);
 const occupied=uniq(signs).length;
 const sankhya=[["gola","गोल"],["yuga","युग"],["shula","शूल"],["kedara","केदार"],["pasha","पाश"],["dama","दाम"],["veena","वीणा"]];
 for(let i=0;i<sankhya.length;i++){
  const [id,name]=sankhya[i],raw=occupied===i+1;
  add({id,name,group:"sankhya",status:raw?(prior.length?"suppressed":"present"):"absent",source:[source("BPHS","35/36",16, "verse 17 precedence")],evidence:{occupiedSigns:occupied,requiredSigns:i+1},suppressedBy:raw?prior:[]});
 }
 return {method:"nabhasa-seven-classical-grahas-whole-sign-v1",countedBodies:IDS,excludedBodies:["Rahu","Ketu","Lagna"],ascendantRashi:asc,rules:out,matches:out.filter(x=>x.status==="present").map(x=>x.id),indeterminate:out.filter(x=>x.status==="indeterminate").map(x=>x.id),precedence:{sankhyaSuppressedBy:prior,ashrayaToAkriti:"pairwise interpretive note only; raw formation matches preserved",universalClassPriority:false},interpretation:"नाभस योग ग्रहों के समग्र स्थान-विन्यास हैं; गठन, बल और फल-व्याख्या अलग-अलग रखे गए हैं।"};
}
