import {birthLunarMonth} from "./birth-panchang.mjs";
// North Indian Chaitradi lunar years, previous local sunrise day convention.
// Do not equate lunar Shaka with the Indian National solar calendar.
export function birthLunarEras({vara,at}){
 if(!vara?.available)return {available:false};
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(vara.localDate??"");
 if(!m||!Number.isFinite(vara.sunriseMs)||typeof at!=="function")throw new TypeError("Reviewed sunrise day and ephemeris required");
 const [year,month,day]=m.slice(1).map(Number),date=new Date(Date.UTC(year,month-1,day));
 if(date.toISOString().slice(0,10)!==vara.localDate)throw new RangeError("Invalid local sunrise date");
 // Supported modern range; Chaitradi year turnover falls in March/April
 // in this range. Check the actual amanta month near the turnover.
 if(year<1900||year>2040)return {available:false};
 let startYear=year-(month<3?1:0);
 if(month===3||month===4){
  const lunar=birthLunarMonth({epochMs:vara.sunriseMs,at});
  if(!lunar.available||lunar.kshaya)return {available:false};
  const name=lunar.amanta.replace(/^अधिक /,"");
  if(["माघ","फाल्गुन"].includes(name))startYear=year-1;
  else if(["चैत्र","वैशाख"].includes(name))startYear=year;
  else return {available:false};
 }
 return {available:true,method:"chaitradi-lunar-sunrise",vikram:startYear+57,shaka:startYear-78};
}
