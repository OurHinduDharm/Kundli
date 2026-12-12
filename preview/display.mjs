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
