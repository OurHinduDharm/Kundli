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
