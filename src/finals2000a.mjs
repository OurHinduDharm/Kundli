// USNO/IERS finals2000A fixed-width parser. Blank columns and provenance flags are significant.
const number=(line,start,end)=>{const s=line.slice(start,end).trim();if(!s||s==="-")return null;const n=Number(s);return Number.isFinite(n)?n:null;};
const yearFrom=(yy,mjd)=>yy+(mjd<=51543?1900:2000);
const isoDate=(year,month,day)=>{const d=new Date(Date.UTC(year,month-1,day));if(d.getUTCFullYear()!==year||d.getUTCMonth()+1!==month||d.getUTCDate()!==day)throw new RangeError("Invalid finals2000A calendar date");return d.toISOString().slice(0,10);};
export function parseFinals2000A(text){
 if(typeof text!=="string")throw new TypeError("finals2000A text required");
 const rows=[];let previousMjd=null;
 for(const [index,raw] of text.split(/\r?\n/).entries()){
  if(!raw.trim())continue;const line=raw.replace(/\r$/,"");
  if(line.length<165)throw new RangeError("Short finals2000A record at line "+(index+1));
  const yy=number(line,0,2),month=number(line,2,4),day=number(line,4,6),mv=number(line,7,15);
  if(yy===null||month===null||day===null||mv===null)throw new RangeError("Malformed finals2000A date at line "+(index+1));
  const mjd=Math.round(mv);if(Math.abs(mv-mjd)>1e-7)throw new RangeError("Non-midnight finals2000A epoch at line "+(index+1));
  const year=yearFrom(yy,mjd),date=isoDate(year,month,day);
  if(Math.round(Date.parse(date+"T00:00:00Z")/86400000+40587)!==mjd)throw new RangeError("MJD/date mismatch at line "+(index+1));
  if(previousMjd!==null&&mjd<=previousMjd)throw new RangeError("Duplicate or reversed finals2000A epoch at line "+(index+1));previousMjd=mjd;
  const flag=line.slice(57,58).trim().toUpperCase(),rapid=number(line,58,68),error=number(line,68,78),final=number(line,154,165);
  let classification,dut1Seconds,uncertaintySeconds=null;
  if(final!==null){classification="bulletin-b-final";dut1Seconds=final;}
  else if(flag==="I"&&rapid!==null){classification="rapid";dut1Seconds=rapid;uncertaintySeconds=error;}
  else if(flag==="P"&&rapid!==null){classification="predicted";dut1Seconds=rapid;uncertaintySeconds=error;}
  else if(flag===""&&rapid===null&&final===null)continue; // trailing calendar rows beyond the published solution horizon\n  else throw new RangeError("No classified UT1-UTC value at "+date);
  if(Math.abs(dut1Seconds)>0.9)throw new RangeError("UT1-UTC outside sanity bound at "+date);
  if(uncertaintySeconds!==null&&uncertaintySeconds<0)throw new RangeError("Negative UT1 uncertainty at "+date);
  rows.push(Object.freeze({date,mjd,dut1Seconds,classification,uncertaintySeconds}));
 }
 if(!rows.length)throw new RangeError("No finals2000A records found");return rows;
}
export function summarizeFinals2000A(rows){const counts={"bulletin-b-final":0,rapid:0,predicted:0};for(const row of rows)counts[row.classification]++;return Object.freeze({recordCount:rows.length,firstDate:rows[0].date,lastDate:rows.at(-1).date,counts});}
