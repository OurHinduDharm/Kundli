// UTC leap-second era. Effective UTC midnights, TAI minus UTC in seconds.
// Source: USNO leap-second history and IERS Bulletin C 72 (2026-07-06).
// The table is historical reference data, not a fitted astronomical model.
const entries=[
 ["1972-01-01",10],["1972-07-01",11],["1973-01-01",12],
 ["1974-01-01",13],["1975-01-01",14],["1976-01-01",15],
 ["1977-01-01",16],["1978-01-01",17],["1979-01-01",18],
 ["1980-01-01",19],["1981-07-01",20],["1982-07-01",21],
 ["1983-07-01",22],["1985-07-01",23],["1988-01-01",24],
 ["1990-01-01",25],["1991-01-01",26],["1992-07-01",27],
 ["1993-07-01",28],["1994-07-01",29],["1996-01-01",30],
 ["1997-07-01",31],["1999-01-01",32],["2006-01-01",33],
 ["2009-01-01",34],["2012-07-01",35],["2015-07-01",36],
 ["2017-01-01",37]
];
export const LEAP_HISTORY=Object.freeze(entries.map(([date,taiMinusUtcSeconds])=>Object.freeze({date,taiMinusUtcSeconds,ms:Date.parse(date+"T00:00:00Z")})));
// IERS Leap_Second.dat, Bulletin 72: file expires 28 June 2027.
// Conservative exclusive cutoff; review the next bulletin before extending.
export const VALID_UNTIL_EXCLUSIVE="2027-06-28T00:00:00.000Z";
const limit=Date.parse(VALID_UNTIL_EXCLUSIVE);
const source="USNO TAI-UTC history; IERS Bulletin C 72 (2026-07-06); TT = TAI + 32.184 s";
export function atomicTimeOffset(utc){
 if(!(utc instanceof Date)||!Number.isFinite(+utc))throw new TypeError("Valid UTC Date required");
 if(+utc<LEAP_HISTORY[0].ms||+utc>=limit)throw new RangeError("UTC epoch outside reviewed leap-second history");
 const record=LEAP_HISTORY.findLast(e=>e.ms<=+utc);
 return {taiMinusUtcSeconds:record.taiMinusUtcSeconds,ttMinusUtcSeconds:record.taiMinusUtcSeconds+32.184,
  effectiveDate:record.date,source,validUntilExclusive:VALID_UNTIL_EXCLUSIVE};
}
// No implicit UT1 approximation. Supply an observed/interpolated DUT1 value
// with its source, or explicitly choose the bounded UTC approximation.
export function resolveTimeScales(utc,{dut1Seconds,dut1Source,approximateUt1=false}={}){
 const atomic=atomicTimeOffset(utc);
 if(typeof approximateUt1!=="boolean")throw new TypeError("Invalid UT1 policy");
 let ut1MinusUtcSeconds,ut1Status;
 if(approximateUt1){
  if(dut1Seconds!==undefined||dut1Source!==undefined)throw new TypeError("Choose one UT1 policy");
  ut1MinusUtcSeconds=0;ut1Status="UTC approximation";
 }else{
  if(!Number.isFinite(dut1Seconds)||Math.abs(dut1Seconds)>0.9||
    typeof dut1Source!=="string"||!dut1Source.trim())throw new RangeError("Source-labelled DUT1 within 0.9 seconds required");
  ut1MinusUtcSeconds=dut1Seconds;ut1Status=dut1Source;
 }
 return {...atomic,ut1MinusUtcSeconds,deltaTSeconds:atomic.ttMinusUtcSeconds-ut1MinusUtcSeconds,
  ut1Approximation:approximateUt1,timeSource:source+"; UT1: "+ut1Status};
}
