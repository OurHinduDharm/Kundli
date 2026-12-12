// Resolve civil birth times without guessing a repeated or skipped clock time.
// IANA rules are supplied by the host Intl/ICU tzdata; historical data is
// provisional and future rules can change. This does not determine TT or UT1.
const fields=['year','month','day','hour','minute','second'];
const HOUR=3600000;
function nominal(parts){
  const {year,month,day,hour,minute,second}=parts;
  if(!fields.every(k=>Number.isInteger(parts[k]))||(year<1900&&!(year===1899&&month===12&&day===31))||year>2040||
    month<1||month>12||day<1||day>31||hour<0||hour>23||minute<0||minute>59||second<0||second>59)
    throw new RangeError('Invalid birth date/time; supported civil dates 1899-12-31 to 2040-12-31; leap seconds require separate handling');
  const ms=Date.UTC(year,month-1,day,hour,minute,second);
  const d=new Date(ms);
  if(d.getUTCFullYear()!==year||d.getUTCMonth()+1!==month||d.getUTCDate()!==day)throw new RangeError('Invalid Gregorian date');
  return ms;
}
function formatter(zone){
  if(typeof zone!=='string'||!zone.trim()||/^[+-]/.test(zone))throw new RangeError('Select an IANA timezone');
  return new Intl.DateTimeFormat('en-GB-u-ca-iso8601-nu-latn',{
    timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
  });
}
function wallAt(ms,fmt){
  const p=Object.fromEntries(fmt.formatToParts(new Date(ms)).filter(x=>fields.includes(x.type)).map(x=>[x.type,Number(x.value)]));
  return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
}
// Explicit input notation only. Never infer a date rollover from AM,
// hour value, device timezone, or a guessed sunrise.
export function normalizeBirthEntry({date,time,notation="civil"}){
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||typeof time!=="string")throw new TypeError("Valid birth date and time required");
 const [year,month,day]=date.split("-").map(Number);
 if(notation==="civil"){
  if(!/^\d{2}:\d{2}(?::\d{2})?$/.test(time))throw new RangeError("Invalid civil time");
  const [hour,minute,second=0]=time.split(":").map(Number);
  nominal({year,month,day,hour,minute,second});
  return {date,time:time.length===5?time+":00":time,notation,enteredDate:date,enteredTime:time};
 }
 if(notation!=="next-morning")throw new RangeError("Unknown birth clock notation");
 const match=/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(time.trim());
 if(!match)throw new RangeError("Enter a 12-hour after-midnight time, e.g. 12:55");
 const h=Number(match[1]),minute=Number(match[2]),second=Number(match[3]??0);
 if(h<1||h>12)throw new RangeError("After-midnight hour must be 1–12");
 const hour=h%12,wall=nominal({year,month,day,hour,minute,second});
 const next=new Date(wall+86400000),resultDate=next.toISOString().slice(0,10),resultTime=next.toISOString().slice(11,19);
 nominal({year:next.getUTCFullYear(),month:next.getUTCMonth()+1,day:next.getUTCDate(),hour,minute,second});
 return {date:resultDate,time:resultTime,notation,enteredDate:date,enteredTime:time.trim()};
}
// Single 12-hour UI entry. Rollover is an explicit AM-only choice.
export function normalizeBirthClock({date,time,period,nextDay=false}){
 if(!["AM","PM"].includes(period)||typeof nextDay!=="boolean")throw new RangeError("AM या PM चुनें।");
 if(nextDay&&period!=="AM")throw new RangeError("अगली दिनांक का विकल्प केवल AM के लिए है।");
 // Accept a colon or dot as a clock separator, never a decimal hour.
 const raw=typeof time==="string"?time.trim():"";
 const canonical=raw.replaceAll(".",":");
 const m=/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(canonical);
 if(!m||Number(m[1])<1||Number(m[1])>12||Number(m[2])>59||Number(m[3]??0)>59)throw new RangeError("समय जैसे 12:55 या 12.55 भरें। मिनट और सेकंड दो अंकों में लिखें (00–59)।");
 const hour=Number(m[1])%12+(period==="PM"?12:0);
 const civil=String(hour).padStart(2,"0")+":"+m[2]+":"+(m[3]??"00");
 const entry=normalizeBirthEntry({date,time:nextDay?canonical:civil,notation:nextDay?"next-morning":"civil"});
 return {...entry,enteredTime:raw,period,nextDay};
}
export function resolveBirthTime({date,time,timeZone}){
  if(typeof date!=='string'||typeof time!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}(?::\d{2})?$/.test(time))
    throw new TypeError('Use YYYY-MM-DD and HH:mm[:ss]');
  const [year,month,day]=date.split('-').map(Number);
  const [hour,minute,second=0]=time.split(':').map(Number);
  const wall=nominal({year,month,day,hour,minute,second}),fmt=formatter(timeZone);
  const offsets=new Set();
  // Bounded discovery of offsets on both sides of normal civil transitions,
  // including whole-day jumps. Every candidate must round-trip exactly.
  for(let h=-48;h<=48;h+=3){
    const t=wall+h*HOUR;
    offsets.add(wallAt(t,fmt)-t);
  }
  const candidates=[...offsets].map(offset=>{
    const t=wall-offset;
    return {t,offset,valid:wallAt(t,fmt)===wall};
  }).filter(x=>x.valid).sort((a,b)=>a.t-b.t).map(x=>({utc:new Date(x.t).toISOString(),offsetSeconds:x.offset/1000}));
  return {status:candidates.length===1?'unique':candidates.length?'ambiguous':'nonexistent',candidates,
    localDate:date,localTime:time.length===5?time+':00':time,timeZone:fmt.resolvedOptions().timeZone,
    provenance:'host Intl/IANA tzdata; historical and future rules require validation'};
}
export function selectBirthInstant(result,choice){
  if(!result||!Array.isArray(result.candidates))throw new TypeError('Resolve birth time first');
  if(result.status==='unique'&&result.candidates.length===1&&choice===undefined)return new Date(result.candidates[0].utc);
  if(result.status==='ambiguous'&&result.candidates.length>1&&Number.isInteger(choice)&&choice>=0&&choice<result.candidates.length)
    return new Date(result.candidates[choice].utc);
  throw new RangeError('Birth time must exist and an ambiguous occurrence must be explicitly selected');
}
export function validateBirthObserver({latitude,longitude,elevationMeters=null}){
  if(!Number.isFinite(latitude)||latitude<-90||latitude>90||!Number.isFinite(longitude)||longitude<-180||longitude>180)
    throw new RangeError('Invalid coordinates');
  if(elevationMeters!==null&&!Number.isFinite(elevationMeters))throw new RangeError('Invalid elevation');
  return {latitude,longitude,elevationMeters};
}
