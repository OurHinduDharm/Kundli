const MIN=60000,GHATI=24*MIN;
const forward=(a,b)=>b>=a?b-a:b-a+360;
const NAK=[1,9,10,18,19,27];
const validAngle=x=>Number.isFinite(x)&&x>=0&&x<360;
const definitions=[
 {id:"tithi",angle:"tithi",targets:[0,60,120,180,240,300],before:2,after:2,step:10*MIN,source:"बृहत्पाराशर होराशास्त्र 92.2"},
 {id:"nakshatra",angle:"moon",targets:[0,120,240],before:2,after:2,step:10*MIN,source:"बृहत्पाराशर होराशास्त्र 92.3"},
 {id:"lagna",angle:"lagna",targets:[0,120,240],before:.5,after:.5,step:MIN,source:"बृहत्पाराशर होराशास्त्र 92.4"},
 {id:"abhuktamula",angle:"moon",targets:[240],before:5,after:8,step:10*MIN,source:"बृहत्पाराशर होराशास्त्र 92.5 (पञ्चाष्टघटिका पाठ)"}
];
// Search both sides of birth, using unrounded angles and explicit TT offsets.
// Use elapsed TT for fixed ghati windows, not degrees or a fixed fraction of a nakshatra.
// A one-ms numerical bracket is not a physical ephemeris error bound.
export function analyzeGandanta({chart,sampleAt}){
 const birth=Date.parse(chart?.utc),moon=chart?.graha?.find(g=>g.id==="Moon");
 if(!Number.isFinite(birth)||!validAngle(moon?.longitude)||!Number.isInteger(moon.nakshatra)||moon.nakshatra<1||moon.nakshatra>27||!Number.isInteger(moon.pada)||moon.pada<1||moon.pada>4||typeof sampleAt!=="function")throw new TypeError("Resolved chart and time sampler required");
 const q=(moon.nakshatra-1)*4+moon.pada-1;
 if(moon.longitude<q*360/108||moon.longitude>=(q+1)*360/108)throw new RangeError("Inconsistent Moon sector");
 const cache=new Map();
 function at(ms,kind){
  const key=kind+":"+ms;
  if(!cache.has(key)){
   const v=sampleAt(new Date(ms),kind);
   if(!validAngle(v?.longitude)||!Number.isFinite(v.ttMinusUtcSeconds))throw new RangeError("Invalid angle/time sample");
   cache.set(key,v);
  }
  return cache.get(key);
 }
 const elapsed=(a,b,kind)=>(b-a)+(at(b,kind).ttMinusUtcSeconds-at(a,kind).ttMinusUtcSeconds)*1000;
 function rule(d){
  const common={id:d.id,source:d.source,beforeMinutes:d.before*24,afterMinutes:d.after*24};
  try{
   const kind=d.angle,b=at(birth,kind),pre=d.before*GHATI,post=d.after*GHATI;
   if(kind==="moon"&&b.longitude!==moon.longitude)throw new RangeError("Moon sample disagrees with chart");
   if(kind==="lagna"&&b.longitude!==chart.lagna.longitude)throw new RangeError("Lagna sample disagrees with chart");
   // Small padding covers changes in time-scale offsets; verify physical elapsed span.
   const start=birth-post-2000,end=birth+pre+2000;
   if(elapsed(start,birth,kind)<post||elapsed(birth,end,kind)<pre)throw new RangeError("Incomplete time window");
   const roots=[];
   let lo=start,a=at(lo,kind).longitude;
   for(const target of d.targets)if(a===target)roots.push({ms:lo,target});
   while(lo<end){
    const hi=Math.min(end,lo+d.step),z=at(hi,kind).longitude,span=forward(a,z);
    if(!(span>0&&span<45)||elapsed(lo,hi,kind)<=0)throw new RangeError("Non-continuous angle/time scan");
    for(const target of d.targets){
     const distance=forward(a,target);
     if(distance===0||distance>span)continue;
     let l=lo,h=hi;
     while(h-l>1){const mid=l+Math.floor((h-l)/2);if(forward(a,at(mid,kind).longitude)>=distance)h=mid;else l=mid;}
     roots.push({ms:h,target});
    }
    lo=hi;a=z;
   }
   const candidates=roots.map(r=>({...r,offsetMs:elapsed(r.ms,birth,kind)}));
   // Half-open [junction-before,junction+after); numerically borderline
   // cases are reported separately instead of a false definitive verdict.
   const match=candidates.find(r=>r.offsetMs>=-pre&&r.offsetMs<post);
   const edge=candidates.find(r=>Math.abs(r.offsetMs+pre)<=1||Math.abs(r.offsetMs-post)<=1);
   const r=edge??match;
   return {...common,status:edge?"boundary":match?"present":"absent",junctionMs:r?.ms??null,junctionDegrees:r?.target??null,offsetSeconds:r?r.offsetMs/1000:null};
  }catch{return {...common,status:"unavailable",junctionMs:null,junctionDegrees:null,offsetSeconds:null};}
 }
 return {gandamula:{member:NAK.includes(moon.nakshatra),nakshatra:moon.nakshatra,pada:moon.pada,convention:"छह गण्डमूल नक्षत्रों की प्रचलित सदस्यता; संधिकाल का निर्णय अलग है।"},rules:definitions.map(rule),method:"elapsed-tt-junction-v1",scope:"पारंपरिक काल-वर्गीकरण; किसी व्यक्ति या परिवार के लिए निश्चित हानि का निर्णय नहीं। समय की ऐतिहासिक/खगोलीय अनिश्चितता लागू है।"};
}
