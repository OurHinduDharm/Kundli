import {buildKundli} from "./kundli.mjs";
import {calculateLagna} from "./lagna.mjs";
import {validateBirthObserver} from "./birth-time.mjs";

const J2000=Date.UTC(2000,0,1,12);
const DAY=86400000;
// IAU Earth rotation angle rate, degrees per UT1 day.
const ERA_RATE=360*1.00273781191135448;
function normalize(x){return ((x%360)+360)%360;}

// Explicit timescale input. For pre-UTC births, the Date is a proleptic
// universal-time label, not a claim that historical UTC existed.
export function createChartEngine({astronomy,core}){
 if(typeof astronomy?.AstroTime?.FromTerrestrialTime!=="function"||
    typeof astronomy.SiderealTime!=="function"||typeof astronomy.e_tilt!=="function"||
    typeof core?.at!=="function")throw new TypeError("Supply the pinned astronomy and shared sphuta providers");
 return function calculateChart({utc,ttMinusUtcSeconds,ut1MinusUtcSeconds,observer,nodeModel,speed=false,timeSource}){
  if(!(utc instanceof Date)||!Number.isFinite(+utc)||![ttMinusUtcSeconds,ut1MinusUtcSeconds].every(Number.isFinite)||
    typeof timeSource!=="string"||!timeSource.trim())throw new TypeError("Explicit instant, TT/UT1 offsets and time provenance required");
  const location=validateBirthObserver(observer);
  const ttDays=(+utc-J2000+ttMinusUtcSeconds*1000)/DAY;
  const ut1Days=(+utc-J2000+ut1MinusUtcSeconds*1000)/DAY;
  const time=astronomy.AstroTime.FromTerrestrialTime(ttDays);
  // Hold TT fixed; correct the provider's modeled UT by the IAU ERA rate.
  // This relies on the pinned provider's GAST being ERA plus TT-only terms.
  const gast=normalize(15*astronomy.SiderealTime(time)+ERA_RATE*(ut1Days-time.ut));
  const tilt=astronomy.e_tilt(time);
  const instant=core.at(utc,ttMinusUtcSeconds);
  if(!Number.isFinite(instant.ttDaysSinceJ2000)||Math.abs(instant.ttDaysSinceJ2000-ttDays)>1e-8)
   throw new RangeError("Inconsistent shared core TT");
  const lagna=calculateLagna({greenwichApparentSiderealDegrees:gast,longitude:location.longitude,latitude:location.latitude,
   trueObliquityDegrees:tilt.tobl,ayanamsaDegrees:instant.ayanamsa});
  // Reuse the same epoch object for all nine grahas.
  const result=buildKundli({core:{at:()=>instant,provenance:core.provenance},utc,ttMinusUtcSeconds,nodeModel,lagna,speed});
  return {...result,observer:location,frames:{greenwichApparentSiderealDegrees:gast,trueObliquityDegrees:tilt.tobl,
   ayanamsaDegrees:instant.ayanamsa,ttDaysSinceJ2000:ttDays,ut1DaysSinceJ2000:ut1Days,ut1MinusUtcSeconds,timeSource},
   validation:{...result.validation,frameStatus:"draft-explicit-timescales-not-independently-certified"}};
 };
}
