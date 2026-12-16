const WEEKDAYS=Object.freeze(["रविवार","सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"]);
const TITHIS=Object.freeze(["प्रतिपदा","द्वितीया","तृतीया","चतुर्थी","पञ्चमी","षष्ठी","सप्तमी","अष्टमी","नवमी","दशमी","एकादशी","द्वादशी","त्रयोदशी","चतुर्दशी"]);
const YOGAS=Object.freeze(["विष्कम्भ","प्रीति","आयुष्मान्","सौभाग्य","शोभन","अतिगण्ड","सुकर्मा","धृति","शूल","गण्ड","वृद्धि","ध्रुव","व्याघात","हर्षण","वज्र","सिद्धि","व्यतीपात","वरीयान्","परिघ","शिव","सिद्ध","साध्य","शुभ","शुक्ल","ब्रह्म","इन्द्र","वैधृति"]);
const MOVABLE=Object.freeze(["बव","बालव","कौलव","तैतिल","गर","वणिज","विष्टि"]);
const DAY=86400000;
function index(angle,count){
 if(!Number.isFinite(angle)||angle<0||angle>=360)throw new RangeError("Unrounded shared angle required");
 let q=Math.floor(angle*count/360);
 if(angle>=(q+1)*360/count)q++;
 else if(angle<q*360/count)q--;
 return q;
}
export function birthLunarLimbs(instant){
 if(typeof instant?.angle!=="function")throw new TypeError("Shared sphuta instant required");
 const elongation=instant.angle("Tithi"),t=index(elongation,30),k=index(elongation,60);
 const n=index(instant.angle("Nakshatra"),108),y=index(instant.angle("Yoga"),27);
 return {tithi:t+1,paksha:t<15?"शुक्ल":"कृष्ण",tithiName:t===14?"पूर्णिमा":t===29?"अमावस्या":TITHIS[t%15],
  nakshatra:Math.floor(n/4)+1,pada:n%4+1,yoga:y+1,yogaName:YOGAS[y],
  karanaIndex:k+1,karanaName:k===0?"किंस्तुघ्न":k===57?"शकुनि":k===58?"चतुष्पद":k===59?"नाग":MOVABLE[(k-1)%7]};
}
// Most recent local sunrise at or before birth, not civil midnight.
// Inject the shared astronomy provider's rise search; no fallback to weekday.
export function birthVara({utc,timeZone,findSunrise}){
 if(!(utc instanceof Date)||!Number.isFinite(+utc)||typeof findSunrise!=="function")throw new TypeError("Resolved birth and sunrise provider required");
 const fmt=new Intl.DateTimeFormat("en-US-u-ca-iso8601",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"});
 let cursor=+utc-36*3600000,last=null;
 for(let i=0;i<4;i++){
  const event=findSunrise(new Date(cursor),1.5);
  if(event===null)break;
  if(!(event instanceof Date)||!Number.isFinite(+event)||+event<cursor||+event>cursor+1.5*DAY)throw new RangeError("Invalid sunrise event");
  if(+event>+utc)break;
  last=event;cursor=+event+60000;
 }
 if(!last||+utc-+last>30*3600000)return {available:false,reason:"no recent sunrise in reviewed window"};
 const parts=Object.fromEntries(fmt.formatToParts(last).map(p=>[p.type,p.value]));
 const localDate=parts.year+"-"+parts.month+"-"+parts.day;
 const weekday=new Date(Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day))).getUTCDay();
 return {available:true,weekday,varaName:WEEKDAYS[weekday],sunriseMs:+last,localDate};
}

const MONTHS=Object.freeze(["वैशाख","ज्येष्ठ","आषाढ़","श्रावण","भाद्रपद","आश्विन","कार्तिक","मार्गशीर्ष","पौष","माघ","फाल्गुन","चैत्र"]);
// at() supplies angles on a continuous ephemeris time axis. The roots are
// internal only: no civil timestamp is inferred from this coordinate.
export function birthLunarMonth({epochMs,at}){
 if(!Number.isFinite(epochMs)||typeof at!=="function")throw new TypeError("Ephemeris epoch and angle provider required");
 const elong=ms=>{const a=at(ms).angle("Tithi");index(a,30);return a;};
 const phase=elong(epochMs);
 function newMoon(start,direction){
  let a=start,pa=elong(a);
  if(direction<0&&pa===0)return a;
  for(let i=0;i<35;i++){
   const b=a+direction*DAY,pb=elong(b);
   if(direction>0?pb<pa:pb>pa){
    let lo=Math.min(a,b),hi=Math.max(a,b);
    while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(elong(mid)>=180)lo=mid;else hi=mid;}
    return hi;
   }
   a=b;pa=pb;
  }
  throw new RangeError("New moon not bracketed");
 }
 function lunation(begin,end){
  const solar=ms=>index(at(ms).angle("Sun"),12);
  const s=solar(begin),e=solar(end);
  // A conjunction at a solar sign boundary needs independent precision review.
  if(solar(begin-1000)!==solar(begin+1000)||solar(end-1000)!==solar(end+1000))
   return {available:false,reason:"conjunction at solar ingress"};
  const crossings=(e-s+12)%12;
  if(crossings>2)return {available:false,reason:"unusual lunation requires review"};
  if(crossings===2)return {available:true,name:MONTHS[s],second:MONTHS[(s+1)%12],kshaya:true};
  return {available:true,name:MONTHS[s],adhika:crossings===0};
 }
 const begin=newMoon(epochMs,-1),end=newMoon(epochMs,1);
 const current=lunation(begin,end);
 if(!current.available)return current;
 if(current.kshaya){
  // Muhurta Chintamani, Sankranti 20; Dharma Sindhu, Malamasa:
  // both names apply to every tithi, first and second half respectively.
  // Sources do not settle angular vs elapsed-time half at sub-minute scale.
  // Compare both; when they disagree report the pair, not an invented choice.
  const sector=index(phase,30),startAngle=sector*12;
  const signed=(x,target)=>((x-target+540)%360)-180;
  function tithiEdge(target,direction){
   if(direction<0&&signed(phase,target)===0)return epochMs;
   let a=epochMs;
   for(let i=0;i<12;i++){
    const b=a+direction*DAY/4;
    let lo=Math.min(a,b),hi=Math.max(a,b);
    if(signed(elong(lo),target)<=0&&signed(elong(hi),target)>=0){
     while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(signed(elong(mid),target)<0)lo=mid;else hi=mid;}
     return hi;
    }
    a=b;
   }
   throw new RangeError("Tithi edge not bracketed");
  }
  const left=tithiEdge(startAngle,-1),right=tithiEdge((startAngle+12)%360,1);
  const angularSecond=index(phase,60)%2===1;
  const timeSecond=epochMs>=(left+right)/2;
  const pair=current.name+"–"+current.second;
  const boundary=angularSecond!==timeSecond;
  const name=boundary?pair:angularSecond?current.second:current.name;
  return {available:true,amanta:pair,purnimanta:null,birthMonth:name,kshaya:true,half:boundary?null:angularSecond?2:1};
 }
 // An intercalary month retains its amanta boundaries in both conventions.
 // Otherwise Krishna paksha takes the following regular month's name.
 let purnimanta=current;
 if(phase>=180&&!current.adhika){
  const next=lunation(end,newMoon(end+DAY,1));
  if(!next.available)return next;
  // The preceding Krishna fortnight is outside the two-ingress lunation.
  // Use the first name of the upcoming combined month as the ordinary label.
  purnimanta={...next,adhika:false};
 }
 const label=x=>(x.adhika?"अधिक ":"")+x.name;
 return {available:true,amanta:label(current),purnimanta:label(purnimanta)};
}
