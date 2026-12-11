// Resolve civil birth times without guessing a repeated or skipped clock time.
// IANA rules are supplied by the host Intl/ICU tzdata; historical data is
// provisional and future rules can change. This does not determine TT or UT1.
const fields=['year','month','day','hour','minute','second'];
const HOUR=3600000;
function nominal(parts){
  const {year,month,day,hour,minute,second}=parts;
  if(!fields.every(k=>Number.isInteger(parts[k]))||year<1900||year>2040||
    month<1||month>12||day<1||day>31||hour<0||hour>23||minute<0||minute>59||second<0||second>59)
    throw new RangeError('Invalid birth date/time; supported input years 1900–2040; leap seconds require separate handling');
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
