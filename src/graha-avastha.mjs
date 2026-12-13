// BPHS Padmanabha Sharma, ch.46 vv.3–6 (printed pp227–229).
// Descriptive classical states, not prediction multipliers or probabilities.
import {grahaDignity} from "./graha-classical.mjs";
import {SHADBALA_GRAHAS} from "./shadbala.mjs";
const BALADI=Object.freeze(["bala","kumara","yuva","vriddha","mrita"]);
function requireLongitude(id,longitude){
 if(!SHADBALA_GRAHAS.includes(id))throw new RangeError("Seven classical grahas only");
 if(!Number.isFinite(longitude)||longitude<0||longitude>=360)throw new RangeError("Unrounded longitude required");
}
export function baladiAvastha(id,longitude){
 requireLongitude(id,longitude);
 const signIndex=Math.floor(longitude/30);
 // Use absolute degree boundaries to preserve half-open intervals.
 const part=Math.floor(longitude/6)%5;
 const index=signIndex%2===0?part:4-part;
 return {method:"BPHS-46-3-4",id,rashi:signIndex+1,state:BALADI[index]};
}
// Relationship is explicitly supplied by the caller's reviewed dignity profile.
// No inference about natural versus compound friendship here.
export function jagradadiAvastha(id,longitude,{relationship}={}){
 requireLongitude(id,longitude);
 const dignity=grahaDignity(id,longitude);
 if(relationship!==undefined&&!["friend","neutral","enemy"].includes(relationship))
  throw new RangeError("Explicit friend, neutral or enemy relationship required");
 const state=dignity.ownSign||dignity.exaltedSign?"jagrat":dignity.debilitatedSign?"sushupta":
  relationship==="enemy"?"sushupta":relationship==="friend"||relationship==="neutral"?"swapna":null;
 return {method:"BPHS-46-5-6",id,rashi:dignity.rashi,state,status:state===null?"indeterminate":"calculated"};
}
