import {analyzeKartari} from "./kartari-yogas.mjs";
import {wholeSignHouse} from "./kundli.mjs";
import {fullGrahaAspects} from "./graha-classical.mjs";

const idOf=id=>id.replace(/^(Mean|True)(?=Rahu|Ketu)/,"");
const separation=(a,b)=>{const d=Math.abs(a-b);return Math.min(d,360-d);};
const verses={Sun:1,Moon:2,Mars:3,Mercury:4,Jupiter:5,Venus:6,Saturn:7,Rahu:8,Ketu:9};

// BPHS 44.24: own dasha of Rahu in 6/8/12; benefic conjunction/aspect exception.
// Do not extend that exception to Ketu, to a generic named dosha, or to other dashas.
// Neutral angular separation is longitude difference, not physical sky separation.
export function analyzeNodeContext(chart){
 const context=analyzeKartari(chart);
 if(context.status==="incomplete")throw new RangeError("Complete nine-graha chart required");
 const planets=chart.graha.map(g=>({...g,id:idOf(g.id)}));
 const nodes=planets.filter(g=>["Rahu","Ketu"].includes(g.id));
 const classical=planets.filter(g=>!["Rahu","Ketu"].includes(g.id));
 const house=g=>wholeSignHouse(g.rashi,chart.lagna.rashi);
 const links=target=>classical.filter(g=>g.id!==target.id).map(g=>({
  id:g.id,nature:context.classification[g.id],conjunction:g.rashi===target.rashi,
  aspect:fullGrahaAspects(g.id,g.rashi).some(a=>a.targetRashi===target.rashi)
 })).filter(g=>g.conjunction||g.aspect);
 const placements=nodes.map(node=>({
  id:node.id,rashi:node.rashi,house:house(node),longitude:node.longitude,
  source:node.id==="Rahu"?"फलदीपिका 8.25–27":"फलदीपिका 8.28–33",
  relations:links(node)
 }));
 const r=placements.find(g=>g.id==="Rahu"),candidate=[6,8,12].includes(r.house);
 const benefics=r.relations.filter(g=>g.nature==="benefic"),uncertain=r.relations.filter(g=>g.nature==="uncertain");
 const rahuDashaRule={house:r.house,candidate,benefics,uncertain,
  status:!candidate?"absent":benefics.length?"exception":uncertain.length?"indeterminate":"conditions-match",
  source:"बृहत्पाराशर होराशास्त्र 44.24",
  scope:"यह राहु की अपनी महादशा से संबंधित निर्दिष्ट नियम है। शुभ युति या दृष्टि का अपवाद इसी नियम तक सीमित है; सम्पूर्ण ग्रहफल या वर्तमान दशा का निष्कर्ष नहीं।"};
 const conjunctions=nodes.flatMap(node=>classical.map(g=>({
  node:node.id,graha:g.id,house:house(node),sameSign:node.rashi===g.rashi,
  separationDegrees:separation(node.longitude,g.longitude),
  nodeRelations:links(node),grahaRelations:links(g)
 })));
 const relevant=new Set();
 for(const c of conjunctions.filter(c=>c.sameSign)){relevant.add(c.node);relevant.add(c.graha);}
 if(rahuDashaRule.status==="conditions-match")relevant.add("Rahu");
 const worship=relevant.size?{name:"नवग्रह स्तोत्र (परम्परागत व्यासकृत)",source:"नवग्रह स्तोत्र, 1–9 एवं फलश्रुति",verses:[...relevant].map(id=>({id,verse:verses[id]})).sort((a,b)=>a.verse-b.verse),
  url:"https://sanskritdocuments.org/doc_z_misc_navagraha/navanew.html",
  scope:"सामान्य ग्रह-उपासना का वैकल्पिक स्तोत्रपाठ; किसी विशिष्ट युति का सिद्ध शास्त्रोक्त परिहार नहीं। सम्पूर्ण स्तोत्र श्रद्धापूर्वक पढ़ सकते हैं।"}:null;
 return {method:"node-context-v1",nodeModel:chart.nodeModel,placements,rahuDashaRule,conjunctions,worship,
  scope:"राशिगत युति एवं पूर्ण राशिगत ग्रहदृष्टि का प्रमाण-आधारित विवरण। अंशात्मक दूरी निरयण देशान्तरों की है; बिना प्रमाण दोष-नाम, अंश-सीमा या तीव्रता नहीं गढ़ी गई है।"};
}
