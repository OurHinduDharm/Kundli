import {activeDashaPeriods,LORDS} from "./vimshottari.mjs";
// BPHS 2.5–7: graha/avatara association; 3.18: presiding deities.
// Association is not a claim that an active period is adverse or a prescription.
const AVATARA=Object.freeze({
 Sun:["rama","श्रीराम",5],Moon:["krishna","श्रीकृष्ण",5],Mars:["narasimha","श्रीनृसिंह",5],
 Mercury:["buddha","भगवान् बुद्ध (पाराशरी अवतार-सन्दर्भ)",5],Jupiter:["vamana","श्रीवामन",6],
 Venus:["parashurama","श्रीपरशुराम",6],Saturn:["kurma","श्रीकूर्म",6],
 Rahu:["varaha","श्रीवराह",6],Ketu:["matsya","श्रीमत्स्य",7]
});
const DEITY=Object.freeze({
 Sun:["agni","अग्निदेव"],Moon:["varuna","वरुणदेव"],Mars:["skanda","श्रीस्कन्द"],
 Mercury:["vishnu","श्रीविष्णु"],Jupiter:["indra","इन्द्रदेव"],Venus:["shachi","शचीदेवी"],Saturn:["brahma","ब्रह्मा"]
});
export function dashaDevotionalChoices(timeline,instant){
 if(!timeline||!Array.isArray(timeline.periods))throw new TypeError("Calculated Vimshottari timeline required");
 const active=activeDashaPeriods(timeline,instant);
 if(!active)return null;
 const groups=new Map(),periods=[];
 for(const level of ["mahadasha","antardasha"]){
  const p=active[level],lord=p.lord;
  if(!LORDS.includes(lord))throw new RangeError("Invalid period lord");
  periods.push({level,lord,startMs:p.startMs,endMs:p.endMs});
  const [id,name,verse]=AVATARA[lord],related=DEITY[lord];
  // Owner policy: retain the textual Buddha association above for provenance,
  // but do not turn it into a worship recommendation. Mercury retains Vishnu.
  const choices=id==="buddha"?[]:[{id,name,kind:"avatara-association",source:"बृहत्पाराशर होराशास्त्र 2."+verse}];
  if(related)choices.push({id:related[0],name:related[1],kind:"presiding-deity",source:"बृहत्पाराशर होराशास्त्र 3.18"});
  for(const c of choices){
   if(!groups.has(c.id))groups.set(c.id,{id:c.id,name:c.name,reasons:[]});
   groups.get(c.id).reasons.push({level,lord,kind:c.kind,source:c.source});
  }
 }
 return {asOfMs:active.asOfMs,yearDays:timeline.yearDays,balanceMethod:timeline.balanceMethod,periods,
  choices:[...groups.values()],scope:"ग्रह–देवता और अवतार संबंध पर आधारित वैकल्पिक उपासना; यह विशेष दशा-शान्ति का विधान नहीं है।"};
}


// Reuse the reviewed graha associations for a separate devotional-options
// feature. The owner excludes Buddha as an automated worship suggestion;
// Mercury instead uses its explicit presiding deity from BPHS 3.18.
export function grahaAvatarWorshipOption(lord){
 if(!Object.hasOwn(AVATARA,lord))throw new RangeError("Unknown graha");
 const [id,name,verse]=AVATARA[lord];
 return id==="buddha"
  ?{id:"vishnu",name:"श्रीविष्णु",source:"बृहत्पाराशर होराशास्त्र 3.18",kind:"presiding-deity"}
  :{id,name:name+" (विष्णु अवतार)",source:"बृहत्पाराशर होराशास्त्र 2."+verse,kind:"avatara-association"};
}
