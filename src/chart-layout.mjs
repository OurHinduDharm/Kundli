import {RASHI,wholeSignHouse} from "./kundli.mjs";
// North Indian fixed houses; signs rotate counterclockwise from the ascendant.
export const HOUSE_CENTERS=Object.freeze([[200,100],[100,33],[33,100],[100,200],[33,300],[100,367],[200,300],[300,367],[367,300],[300,200],[367,100],[300,33]].map(Object.freeze));
export const SHORT=Object.freeze({Sun:"सू",Moon:"चं",Mars:"मं",Mercury:"बु",Jupiter:"गु",Venus:"शु",Saturn:"श",MeanRahu:"रा",TrueRahu:"रा",MeanKetu:"के",TrueKetu:"के"});
export function chartHouses(chart,kind="D1"){
 if(!["D1","D9"].includes(kind))throw new RangeError("Unknown chart");
 const d9=kind==="D9", asc=d9?chart?.lagna?.navamshaRashi:chart?.lagna?.rashi;
 if(!Number.isInteger(asc)||asc<1||asc>12||!Array.isArray(chart.graha))throw new RangeError("Calculated lagna required");
 const houses=Array.from({length:12},(_,i)=>({house:i+1,rashi:(asc-1+i)%12+1,grahas:[]}));
 const seen=new Set();
 for(const g of chart.graha){
  if(!Object.hasOwn(SHORT,g.id)||seen.has(g.id))throw new RangeError("Invalid or duplicate graha");
  seen.add(g.id);
  const sign=d9?g.navamshaRashi:g.rashi, h=wholeSignHouse(sign,asc);
  houses[h-1].grahas.push({id:g.id,name:g.name,short:SHORT[g.id]});
 }
 return houses.map(h=>({...h,rashiName:RASHI[h.rashi-1]}));
}
