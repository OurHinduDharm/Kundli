import {RASHI,wholeSignHouse} from "./kundli.mjs";
import {vargaRashi} from "./shodashavarga.mjs";
export const PUBLIC_CHART_NAMES=Object.freeze({D1:"जन्म कुण्डली",D9:"नवांश कुण्डली",D2:"होरा",D3:"द्रेष्काण",D4:"चतुर्थांश",D7:"सप्तांश",D10:"दशमांश",D12:"द्वादशांश",Chandra:"चन्द्र कुण्डली"});
// North Indian fixed houses; signs rotate counterclockwise from the ascendant.
export const HOUSE_CENTERS=Object.freeze([[200,100],[100,33],[33,100],[100,200],[33,300],[100,367],[200,300],[300,367],[367,300],[300,200],[367,100],[300,33]].map(Object.freeze));
export const SHORT=Object.freeze({Sun:"सू",Moon:"चं",Mars:"मं",Mercury:"बु",Jupiter:"गु",Venus:"शु",Saturn:"श",MeanRahu:"रा",TrueRahu:"रा",MeanKetu:"के",TrueKetu:"के"});
export function chartHouses(chart,kind="D1"){
 if(!Object.hasOwn(PUBLIC_CHART_NAMES,kind))throw new RangeError("Unknown chart");
 const d9=kind==="D9", extra=kind!=="D1"&&kind!=="D9"&&kind!=="Chandra";
 const division=extra?Number(kind.slice(1)):null;
 const asc=d9?chart?.lagna?.navamshaRashi:kind==="Chandra"?chart?.graha?.find(g=>g.id==="Moon")?.rashi:extra?vargaRashi(chart?.lagna?.longitude,division):chart?.lagna?.rashi;
 if(!Number.isInteger(asc)||asc<1||asc>12||!Array.isArray(chart.graha))throw new RangeError("Calculated lagna required");
 const houses=Array.from({length:12},(_,i)=>({house:i+1,rashi:(asc-1+i)%12+1,grahas:[]}));
 const seen=new Set();
 for(const g of chart.graha){
  if(!Object.hasOwn(SHORT,g.id)||seen.has(g.id))throw new RangeError("Invalid or duplicate graha");
  seen.add(g.id);
  const sign=d9?g.navamshaRashi:extra?vargaRashi(g.longitude,division):g.rashi, h=wholeSignHouse(sign,asc);
  houses[h-1].grahas.push({id:g.id,name:g.name,short:SHORT[g.id]});
 }
 return houses.map(h=>({...h,rashiName:RASHI[h.rashi-1]}));
}

// South Indian fixed signs: Pisces, Aries, Taurus, Gemini on top,
// Cancer/Leo on right, Virgo–Sagittarius on bottom (right to left),
// Capricorn/Aquarius on left. The central four cells are empty.
export const SOUTH_SIGN_CELLS=Object.freeze([[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1],[0,0]].map(Object.freeze));
export function southChartSigns(chart,kind="D1"){
 return chartHouses(chart,kind).sort((a,b)=>a.rashi-b.rashi).map(h=>({...h,cell:SOUTH_SIGN_CELLS[h.rashi-1]}));
}

// The southern grid is a presentation of calculated Sripati houses, not a
// second sign chart. Anchor house 1 to the natal ascendant sign's grid cell.
export function southBhavaHouses(houses,asc){
 if(!Number.isInteger(asc)||asc<1||asc>12||!Array.isArray(houses)||houses.length!==12)throw new RangeError("Twelve calculated houses and ascendant required");
 const seen=new Set();
 return houses.map(h=>{
  if(!Number.isInteger(h.house)||h.house<1||h.house>12||seen.has(h.house)||!Array.isArray(h.grahas))throw new RangeError("Invalid Sripati house");
  seen.add(h.house);
  return {house:h.house,grahas:h.grahas,cell:SOUTH_SIGN_CELLS[(asc+h.house-2)%12]};
 });
}
