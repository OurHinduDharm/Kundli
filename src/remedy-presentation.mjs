// Categories organize evidence; they do not authorize a remedy.
export const REMEDY_CATEGORIES=Object.freeze([
 ["mantra","मन्त्र, जप एवं स्तोत्र"],["dana","दान एवं जीव-सेवा"],["puja","व्रत एवं देवपूजन"],
 ["herbal","औषधिस्नान एवं वनस्पति"],["gem","रत्न एवं उपरत्न"],["yantra","यन्त्र एवं कवच"],
 ["ritual","हवन एवं अनुष्ठान"],["conduct","सदाचार एवं जीवनशैली"],["vastu","वास्तु एवं दिशा"]
].map(([id,label])=>Object.freeze({id,label})));
export const REMEDY_LEVELS=Object.freeze([
 {id:"daily",label:"सरल दैनिक उपासना"},
 {id:"observance",label:"व्रत, दान एवं साधना"},
 {id:"specialist",label:"आचार्य के मार्गदर्शन में विशेष विधान"}
].map(Object.freeze));
// Yajnavalkya Smriti 1.302–303, in the context of Grahayajna.
// Reference only, not a home bath, ingestion or fire ritual recipe.
export const GRAHA_SAMIDHA=Object.freeze(Object.fromEntries(
 ["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu","Ketu"].map((id,i)=>[id,
 ["अर्क","पलाश","खदिर","अपामार्ग","पिप्पल","उदुम्बर","शमी","दूर्वा","कुश"][i]])
));
export function presentRemedies(shanti){
 if(!Array.isArray(shanti))throw new TypeError("Matched shanti rules required");
 const items=[],seen=new Set();
 for(const rule of shanti){
  // Do not convert an unknown or strengthening rule into a recommendation.
  if(rule.purpose!=="shanti"||!Array.isArray(rule.sources)||!rule.sources.length||!Array.isArray(rule.options))continue;
  for(const option of rule.options){
   if(!option.name||!option.scope)continue;
   const mapping=option.type==="stotra"?["mantra","daily","optional"]:option.type==="dakshina-reference"?["dana","observance","reference-only"]:null;
   if(!mapping)continue;
   const [category,level,kind]=mapping,key=rule.id+":"+option.type+":"+option.name;
   if(seen.has(key))continue;
   seen.add(key);
   items.push({category,level,kind,purpose:"shanti",name:option.name,scope:option.scope,graha:rule.graha,ruleId:rule.id,reason:rule.reason,sources:[...new Set([...rule.sources,...(option.source?[option.source]:[])])]});
  }
 }
 return {levels:REMEDY_LEVELS.map(l=>({...l,categories:REMEDY_CATEGORIES.map(c=>({...c,items:items.filter(i=>i.level===l.id&&i.category===c.id)})).filter(c=>c.items.length)})).filter(l=>l.categories.length),
  policy:"केवल लागू नियमों के प्रमाणित विकल्प। संदर्भ-सामग्री व्यक्तिगत दानादेश या बलवर्धन नहीं है।"};
}
