import {buildKundli} from "./kundli.mjs";
import {atomicTimeOffset,VALID_UNTIL_EXCLUSIVE} from "./time-scales.mjs";
export const GOCHARA_FIRST="2026-01-01",GOCHARA_LAST="2040-12-31";
// Geocentric noon snapshot; UT1 and birthplace are irrelevant to this epoch.
// Beyond reviewed leap-second history use the last known TT−UTC as a planning
// assumption, not a prediction of future UTC policy.
export function gocharaEpoch(date){
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<GOCHARA_FIRST||date>GOCHARA_LAST)throw new RangeError("2026–2040 की तिथि चुनें।");
 const utc=new Date(date+"T12:00:00+05:30");
 if(!Number.isFinite(+utc)||utc.toISOString().slice(0,10)!==date)throw new RangeError("वैध तिथि चुनें।");
 const limit=Date.parse(VALID_UNTIL_EXCLUSIVE),planned=+utc>=limit;
 const ttMinusUtcSeconds=atomicTimeOffset(planned?new Date(limit-1):utc).ttMinusUtcSeconds;
 return {utc,ttMinusUtcSeconds,planned};
}
export function buildGocharaSnapshot({core,date,nodeModel}){
 const {utc,ttMinusUtcSeconds,planned}=gocharaEpoch(date);
 return {chart:buildKundli({core,utc,ttMinusUtcSeconds,nodeModel}),utc,ttMinusUtcSeconds,planned};
}

// Do not request an unsupported previous snapshot on the first covered date.
export function previousGocharaDate(date){
 const {utc}=gocharaEpoch(date);
 return date===GOCHARA_FIRST?null:new Date(+utc-86400000).toISOString().slice(0,10);
}

// Public UI: evaluate the actual device-clock instant, not an editable date,
// and use only reviewed UTC coverage. The noon research API above stays intact.
export function currentGocharaEpoch(now=new Date()){
 if(!(now instanceof Date)||!Number.isFinite(+now))throw new TypeError("Valid current instant required");
 const utc=new Date(+now);
 const date=new Date(+utc+330*60000).toISOString().slice(0,10);
 if(date<GOCHARA_FIRST||date>GOCHARA_LAST)throw new RangeError("Current date outside gochara range");
 const {ttMinusUtcSeconds}=atomicTimeOffset(utc);
 return {utc,date,ttMinusUtcSeconds};
}
export function buildCurrentGocharaSnapshot({core,now=new Date(),nodeModel}){
 const {utc,date,ttMinusUtcSeconds}=currentGocharaEpoch(now);
 return {chart:buildKundli({core,utc,ttMinusUtcSeconds,nodeModel,speed:true}),utc,date,ttMinusUtcSeconds};
}
