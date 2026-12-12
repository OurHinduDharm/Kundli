// Sripatipaddhati III.15–18, Sastri (1937), pp. 44–50.
// Classical ecliptic kranti approximation, not modern true declination.
// Explicit compatible angular inputs only; no mean-elements or speed proxy.
import {SHADBALA_GRAHAS} from "./shadbala.mjs";
const KHANDA=Object.freeze([362,341,299,236,150,52]);
const NORTH_POSITIVE=new Set(["Sun","Mars","Jupiter","Venus"]);
const STAR_GRAHAS=new Set(["Mars","Mercury","Jupiter","Venus","Saturn"]);
function longitude(x){
 if(!Number.isFinite(x)||x<0||x>=360)throw new RangeError("Longitude must be finite in [0,360)");
 return x;
}
function signedArc(from,to){
 const d=longitude(to)-longitude(from);
 return d>180?d-360:d< -180?d+360:d;
}
export function sripatiKranti(tropicalLongitude){
 const x=longitude(tropicalLongitude);
 const half=x%180;
 const folded=Math.min(half,180-half);
 const i=Math.min(5,Math.floor(folded/15));
 const minutes=KHANDA.slice(0,i).reduce((a,b)=>a+b,0)+KHANDA[i]*(folded-i*15)/15;
 return (x>=180&&minutes!==0?-minutes:minutes)/60;
}
export function sripatiAyanaBala(id,tropicalLongitude){
 if(!SHADBALA_GRAHAS.includes(id))throw new RangeError("Seven classical grahas only");
 const krantiDegrees=sripatiKranti(tropicalLongitude);
 const effective=id==="Mercury"?Math.abs(krantiDegrees):NORTH_POSITIVE.has(id)?krantiDegrees:-krantiDegrees;
 return {method:"sripati-III-15-16",krantiDegrees,virupas:60*(24+effective)/48};
}
// Arithmetic from an already established compatible cheshtakendra.
export function sripatiCheshtaFromKendra(id,kendraDegrees){
 if(!STAR_GRAHAS.has(id))throw new RangeError("Five star grahas only");
 const x=longitude(kendraDegrees);
 return {method:"sripati-III-17-18",kendraDegrees:x,virupas:Math.min(x,360-x)/3};
}
// Caller must supply true, mean and sighrochcha longitudes in the same
// frame and cycle. Modern ephemeris construction remains independently gated.
export function sripatiCheshtaBala(id,{meanLongitude,trueLongitude,sighrochchaLongitude}={}){
 if(!STAR_GRAHAS.has(id))throw new RangeError("Five star grahas only");
 const delta=signedArc(meanLongitude,trueLongitude);
 if(Math.abs(delta)===180)throw new RangeError("Antipodal midpoint is ambiguous");
 let midpointDegrees=meanLongitude+delta/2;
 if(midpointDegrees<0)midpointDegrees+=360;
 if(midpointDegrees>=360)midpointDegrees-=360;
 longitude(sighrochchaLongitude);
 const difference=sighrochchaLongitude-midpointDegrees;
 const kendraDegrees=difference<0?difference+360:difference;
 return {...sripatiCheshtaFromKendra(id,kendraDegrees),midpointDegrees};
}
// Solar and lunar Cheshta reuse the UNDOUBLED Ayana and Paksha values,
// respectively. Do not double those components again in an aggregate.
export function sripatiLuminaryCheshta(id,componentVirupas){
 if(id!=="Sun"&&id!=="Moon")throw new RangeError("Sun or Moon required");
 if(!Number.isFinite(componentVirupas)||componentVirupas<0||componentVirupas>60)
  throw new RangeError("Undoubled component in [0,60] required");
 return {method:"sripati-III-17-18-luminary",virupas:componentVirupas};
}
