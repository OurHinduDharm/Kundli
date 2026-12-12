// Sripatipaddhati III.14 (Sastri 1937, pp40–43).
// Traditional ahargana epoch; not a Gregorian calendar calculation.
import {SHADBALA_GRAHAS} from "./shadbala.mjs";
const weekdays=Object.freeze(["Saturn","Sun","Moon","Mars","Mercury","Jupiter","Venus"]);
const horaOrder=Object.freeze(["Saturn","Jupiter","Mars","Sun","Venus","Mercury","Moon"]);
export function sripatiKalaLords({ahargana,horaIndex}={}){
 if(!Number.isSafeInteger(ahargana)||ahargana<0)
  throw new RangeError("Explicit nonnegative integer traditional ahargana required");
 if(!Number.isInteger(horaIndex)||horaIndex<1||horaIndex>24)
  throw new RangeError("Explicit hora index 1–24 required");
 const year=Math.floor(ahargana/360),month=Math.floor(ahargana/30);
 const yearLord=weekdays[(3*year+1)%7],monthLord=weekdays[(2*month+1)%7],dayLord=weekdays[ahargana%7];
 const horaLord=horaOrder[(horaOrder.indexOf(dayLord)+horaIndex-1)%7];
 return {method:"sripati-III-14",yearLord,monthLord,dayLord,horaLord};
}
export function sripatiKalaLordBala(id,input){
 if(!SHADBALA_GRAHAS.includes(id))throw new RangeError("Seven classical grahas only");
 const lords=sripatiKalaLords(input);
 const yearVirupas=id===lords.yearLord?15:0,monthVirupas=id===lords.monthLord?30:0;
 const dayVirupas=id===lords.dayLord?45:0,horaVirupas=id===lords.horaLord?60:0;
 return {...lords,yearVirupas,monthVirupas,dayVirupas,horaVirupas,virupas:yearVirupas+monthVirupas+dayVirupas+horaVirupas};
}
