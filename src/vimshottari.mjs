// Traditional period arithmetic. No deterministic predictions.
// The birth balance and year length are explicit model conventions.
export const LORDS=Object.freeze(["Ketu","Venus","Sun","Moon","Mars","Rahu","Jupiter","Saturn","Mercury"]);
export const YEARS=Object.freeze([7,20,6,10,7,18,16,19,17]);
const DAY=86400000;
export function lunarArcBalance(longitude){
 if(!Number.isFinite(longitude)||longitude<0||longitude>=360)throw new RangeError("Expected unrounded sidereal longitude in [0,360)");
 let n=Math.floor(longitude*27/360);
 if(longitude>=(n+1)*360/27)n++;
 else if(longitude<n*360/27)n--;
 const start=n*360/27,end=(n+1)*360/27;
 return {nakshatra:n+1,lord:LORDS[n%9],elapsedFraction:(longitude-start)/(end-start),method:"lunar-arc"};
}
// Each full mahadasha contains nine antardashas starting with its own lord.
// Clip the already-running first antardasha at birth; never restart it at birth.
export function buildVimshottari({utc,moonLongitude,yearDays,balanceMethod,elapsedFraction}){
 if(!(utc instanceof Date)||!Number.isFinite(+utc))throw new TypeError("Resolved birth instant required");
 if(!Number.isFinite(yearDays)||yearDays<360||yearDays>366)throw new RangeError("Explicit year length, 360–366 days, required");
 const arc=lunarArcBalance(moonLongitude);
 let fraction;
 if(balanceMethod==="lunar-arc"){
  if(elapsedFraction!==undefined)throw new TypeError("Do not override lunar arc balance");
  fraction=arc.elapsedFraction;
 }else if(balanceMethod==="nakshatra-time"){
  if(!Number.isFinite(elapsedFraction)||elapsedFraction<0||elapsedFraction>=1)throw new RangeError("Supply verified elapsed nakshatra time fraction");
  fraction=elapsedFraction;
 }else throw new TypeError("Explicit balance method required");
 const first=(arc.nakshatra-1)%9,birth=+utc,unit=yearDays*DAY;
 const origin=-fraction*YEARS[first];
 const stamp=y=>{const v=Math.round(birth+y*unit);if(!Number.isFinite(+new Date(v)))throw new RangeError("Period outside Date range");return v};
 const horizon=stamp(120),periods=[];
 let startYears=origin;
 for(let k=0;k<10;k++){
  const i=(first+k)%9,years=YEARS[i],endYears=startYears+years;
  const fullStart=stamp(startYears),fullEnd=stamp(endYears);
  const start=Math.max(birth,fullStart),end=Math.min(horizon,fullEnd);
  if(end>start){
   const antardashas=[];
   let cumulative=0;
   for(let j=0;j<9;j++){
    const a=(i+j)%9;
    const subStart=stamp(startYears+years*cumulative/120);
    cumulative+=YEARS[a];
    const subEnd=j===8?fullEnd:stamp(startYears+years*cumulative/120);
    const lo=Math.max(start,subStart),hi=Math.min(end,subEnd);
    if(hi>lo){
     // Subdivide the full antardasha, not the birth-clipped interval.
     // Use the same unrounded origin as the parent to avoid accumulated rounding.
     const pratyantardashas=[];
     let pc=0;
     const adOrigin=startYears+years*(cumulative-YEARS[a])/120;
     const adYears=years*YEARS[a]/120;
     for(let z=0;z<9;z++){
      const lord=(a+z)%9;
      const ps=z===0?subStart:stamp(adOrigin+adYears*pc/120);
      pc+=YEARS[lord];
      const pe=z===8?subEnd:stamp(adOrigin+adYears*pc/120);
      const clippedStart=Math.max(lo,ps),clippedEnd=Math.min(hi,pe);
      if(clippedEnd>clippedStart)pratyantardashas.push({lord:LORDS[lord],startMs:clippedStart,endMs:clippedEnd,fullStartMs:ps,fullEndMs:pe});
     }
     antardashas.push({lord:LORDS[a],startMs:lo,endMs:hi,fullStartMs:subStart,fullEndMs:subEnd,pratyantardashas});
    }
   }
   periods.push({lord:LORDS[i],years,startMs:start,endMs:end,fullStartMs:fullStart,fullEndMs:fullEnd,antardashas});
  }
  startYears=endYears;
 }
 return {birthMs:birth,yearDays,balanceMethod,nakshatra:arc.nakshatra,birthLord:arc.lord,elapsedFraction:fraction,
  balanceYears:YEARS[first]*(1-fraction),horizonMs:horizon,periods,validation:"draft-convention-explicit"};
}
// Return the actual clipped intervals, not restarted periods at lookup time.
export function activeDashaPeriods(timeline,instant){
 if(!(instant instanceof Date)||!Number.isFinite(+instant))throw new TypeError("Valid instant required");
 const t=+instant,m=timeline.periods.find(p=>p.startMs<=t&&t<p.endMs);
 if(!m)return null;
 const a=m.antardashas.find(p=>p.startMs<=t&&t<p.endMs);
 if(!a)throw new RangeError("Incomplete antardasha coverage");
 const p=a.pratyantardashas.find(p=>p.startMs<=t&&t<p.endMs);
 if(!p)throw new RangeError("Incomplete pratyantardasha coverage");
 return {mahadasha:m,antardasha:a,pratyantardasha:p,asOfMs:t};
}
export function activeDasha(timeline,instant){
 const active=activeDashaPeriods(timeline,instant);
 return active?{mahadasha:active.mahadasha.lord,antardasha:active.antardasha.lord}:null;
}
