// Keep a rounded value on the same side of the sign boundary as the chart.
export function formatLongitude(degrees){
 const rounded=degrees.toFixed(4);
 if(Math.floor(Number(rounded)/30)!==Math.floor(degrees/30))return "< "+rounded;
 return rounded;
}

export function formatDashaTime(ms,timeZone="UTC"){
 const date=new Date(ms);
 if(!Number.isFinite(+date))throw new RangeError("Invalid dasha instant");
 const parts=new Intl.DateTimeFormat("en-GB",{timeZone,calendar:"gregory",numberingSystem:"latn",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(date);
 const p=Object.fromEntries(parts.map(v=>[v.type,v.value]));
 return p.day+"-"+p.month+"-"+p.year+" "+p.hour+":"+p.minute+":"+p.second;
}

// Free presentation only: retain true period endpoints, never restart or clip them.
export function freeDashaPeriods(timeline,asOf){
 const start=+asOf;
 if(!(asOf instanceof Date)||!Number.isFinite(start)||!Array.isArray(timeline?.periods))throw new TypeError("Valid timeline and instant required");
 const end=start+365*86400000;
 const overlaps=p=>p.endMs>start&&p.startMs<end;
 return timeline.periods.filter(overlaps).map(p=>({...p,antardashas:p.antardashas.filter(overlaps).map(a=>({...a,pratyantardashas:a.pratyantardashas.filter(overlaps)}))}));
}

// Nearest arcsecond within the already-selected rashi, never round across it.
export function formatRashiDms(longitude){
 if(!Number.isFinite(longitude)||longitude<0||longitude>=360)throw new RangeError("Invalid sidereal longitude");
 const local=longitude-Math.floor(longitude/30)*30;
 const seconds=Math.min(107999,Math.round(local*3600));
 const degree=Math.floor(seconds/3600),minute=Math.floor(seconds%3600/60),second=seconds%60;
 return degree+"°"+String(minute).padStart(2,"0")+"′"+String(second).padStart(2,"0")+"″";
}

// Display-only helpers: normalized calendar dates and civil time stay unchanged.
export function formatCivilDate(date){
 const [y,m,d]=date.split("-");
 return d+"-"+m+"-"+y;
}
export function formatBirthTime(time){
 const [hour,minute,second="00"]=time.split(":");
 const h=Number(hour),suffix=h<12?"AM":"PM";
 return String(h%12||12).padStart(2,"0")+":"+minute+(second==="00"?"":":"+second)+" "+suffix;
}
export function formatBirthEntry(entry){
 return formatCivilDate(entry.date)+" · "+formatBirthTime(entry.time);
}
export function formatGrahaDignity(value){
 const d=value.dignity,labels=[];
 if(d?.moolatrikona?.present&&d.exaltedSign)labels.push("मूलत्रिकोण (उच्च राशि)");
 else if(d?.exaltedSign)labels.push("उच्च राशि");
 if(d?.debilitatedSign)labels.push("नीच राशि");
 if(d?.moolatrikona?.present&&!d.exaltedSign)labels.push("मूलत्रिकोण");
 if(d?.ownSign)labels.push("स्वराशि");
 if(value.vargottama)labels.push("वर्गोत्तम");
 return labels.join(" · ")||"—";
}
export function formatPitriCheck(check,ruleStatus){
 return check.status==="yes"
  ?ruleStatus==="conditions-match"?"शर्त उपस्थित":"शर्त उपस्थित (अकेले पर्याप्त नहीं)"
  :check.status==="no"?"शर्त अनुपस्थित":"स्थिति स्पष्ट नहीं";
}

// Include the civil date and offset at each endpoint, even across a DST fold.
export function localBirthFormatter(timeZone){
 const formatter=new Intl.DateTimeFormat("en-GB",{timeZone,day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",timeZoneName:"shortOffset",hourCycle:"h23"});
 return instant=>{
  const p=Object.fromEntries(formatter.formatToParts(instant).map(({type,value})=>[type,value]));
  return formatBirthEntry({date:p.year+"-"+p.month+"-"+p.day,time:p.hour+":"+p.minute+":"+p.second})+" ("+p.timeZoneName+")";
 };
}
