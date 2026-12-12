// Keep a rounded value on the same side of the sign boundary as the chart.
export function formatLongitude(degrees){
 const rounded=degrees.toFixed(4);
 if(Math.floor(Number(rounded)/30)!==Math.floor(degrees/30))return "< "+rounded;
 return rounded;
}

export function formatDashaTime(ms){
 const iso=new Date(ms).toISOString();
 return iso.slice(0,10).split("-").reverse().join("-")+" "+iso.slice(11,19);
}
