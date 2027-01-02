import {currentGocharaEpoch} from "./gochara-epoch.mjs";
import {VALID_UNTIL_EXCLUSIVE} from "./time-scales.mjs";
import {TRANSIT_REVIEW_ARCSEC} from "./gochara-boundary.mjs";

const DAY=86400000;
// Generous search-envelope assumptions (deg/day), NOT certified ephemeris
// bounds. Independent event audit and UI release gate remain separate.
const RATES=Object.freeze({Sun:2,Moon:20,Mars:2,Mercury:4,Jupiter:1,Venus:3,Saturn:1,MeanRahu:1,MeanKetu:1,TrueRahu:2,TrueKetu:2});
const MAX_SAMPLES=12000;
const RESOLUTION=15000;
const MAX_POSSIBLE_WINDOW=2*3600000;
const normalized=x=>((x%360)+360)%360;
const signed=x=>normalized(x+180)-180;

// Search only the exit from the *current* sign; no subsequent sign/phala.
// An interval with two same-sign samples can be pruned only if a crossing
// and return would require more angular travel than the supplied envelope.
// A near-tangent or unresolved interval is never silently skipped.
export function findCurrentRashiExit({startMs,limitMs,longitudeAt,maxRate,maxSamples=MAX_SAMPLES}){
 if(!Number.isSafeInteger(startMs)||!Number.isSafeInteger(limitMs)||limitMs<=startMs||
    typeof longitudeAt!=="function"||!Number.isFinite(maxRate)||maxRate<=0||maxRate>30||
    !Number.isInteger(maxSamples)||maxSamples<2||maxSamples>MAX_SAMPLES)
  throw new RangeError("Invalid residence search");
 const cache=new Map();
 const sample=ms=>{
  if(cache.has(ms))return cache.get(ms);
  if(cache.size>=maxSamples)throw new RangeError("Residence search sample budget");
  const p=longitudeAt(ms);
  if(!Number.isFinite(p)||p<0||p>=360)throw new RangeError("Invalid normalized longitude");
  cache.set(ms,p);return p;
 };
 const initial=sample(startMs),rashi=Math.floor(initial/30)+1,lower=(rashi-1)*30;
 const coordinate=lon=>signed(lon-(lower+15))+15;
 // Exact boundary contact alone is not an observed exit; require an outside sample.
 const inside=u=>u>=0&&u<=30;
 const begin=coordinate(initial);
 const result=(status,extra={})=>({status,rashi,samples:cache.size,...extra});
 if(Math.min(begin,30-begin)*3600<=TRANSIT_REVIEW_ARCSEC)return result("start-boundary-review");
 let earliestPossible=null;
 const remember=ms=>{if(earliestPossible===null)earliestPossible=ms;};
 function visit(a,pa,b,pb){
  const ua=coordinate(pa),ub=coordinate(pb),travel=maxRate*(b-a)/DAY;
  if(Math.abs(signed(pb-pa))>travel+1e-8)throw new RangeError("Observed motion exceeds search envelope");
  if(!inside(ua))throw new RangeError("Search lost inside endpoint");
  // Crossing either boundary and returning requires at least this much
  // angular travel. At equality do not prune.
  if(inside(ub)&&Math.min(ua+ub,60-ua-ub)>travel+1e-8)return null;
  if(b-a<=RESOLUTION){
   remember(a);
   if(inside(ub))return null;
   return {beforeMs:a,afterMs:b,direction:ub<0?-1:1};
  }
  const mid=a+Math.floor((b-a)/2),pm=sample(mid);
  const left=visit(a,pa,mid,pm);
  if(left)return left;
  return visit(mid,pm,b,pb);
 }
 try{
  let a=startMs,pa=initial;
  while(a<limitMs){
   const b=Math.min(a+DAY,limitMs),pb=sample(b),found=visit(a,pa,b,pb);
   if(found){
    const possibleWidth=found.afterMs-earliestPossible;
    if(possibleWidth>MAX_POSSIBLE_WINDOW)return result("earlier-exit-unresolved");
    return result("candidate",{...found,firstPossibleMs:earliestPossible,
     candidateMs:found.beforeMs+Math.floor((found.afterMs-found.beforeMs)/2),
     targetLongitude:normalized(found.direction===1?lower+30:lower)});
   }
   a=b;pa=pb;
  }
  return result(earliestPossible===null?"no-exit-in-coverage":"earlier-exit-unresolved");
 }catch(e){
  if(e instanceof RangeError)return result("search-unavailable");
  throw e;
 }
}

// Same pinned provider and reviewed TT–UTC only. Reuse longitude samples
// across the date-sensitivity searches; no future leap-second extrapolation.
function residenceInput({core,now,body}){
 if(!core||typeof core.at!=="function"||!Object.hasOwn(RATES,body))throw new RangeError("Invalid residence provider/body");
 const {utc}=currentGocharaEpoch(now),startMs=+utc,limitMs=Date.parse(VALID_UNTIL_EXCLUSIVE)-1;
 if(limitMs<=startMs)return null;
 const cache=new Map();
 return {startMs,limitMs,maxRate:RATES[body],longitudeAt(ms){
  if(cache.has(ms))return cache.get(ms);
  const e=currentGocharaEpoch(new Date(ms)),lon=core.at(e.utc,e.ttMinusUtcSeconds).position(body).sidereal;
  if(!Number.isFinite(lon)||lon<0||lon>=360)throw new RangeError("Invalid residence longitude");
  cache.set(ms,lon);return lon;
 }};
}
export function currentGrahaResidence({core,now=new Date(),body}){
 const input=residenceInput({core,now,body});
 return input?findCurrentRashiExit(input):{status:"no-exit-in-coverage",rashi:null,samples:0};
}
const istDate=ms=>new Date(ms+330*60000).toISOString().slice(0,10);
const DATE_REVIEW_ARCSEC=40;
// Approximate date only. The observed time residual depends on graha speed;
// do not convert the sampled angular tolerance into a universal time bound.
// Perturb BOTH ways to test whether the first exit date is insensitive to a
// conservative angular shift. This is a display guard, not an error proof.
export function currentGrahaResidenceDate({core,now=new Date(),body,expectedRashi}){
 if(!Number.isInteger(expectedRashi)||expectedRashi<1||expectedRashi>12)throw new RangeError("Expected current sign required");
 const input=residenceInput({core,now,body});
 if(!input)return null;
 const center=findCurrentRashiExit(input);
 if(center.status!=="candidate"||center.rashi!==expectedRashi)return null;
 const date=istDate(center.candidateMs);
 function matches(r){
  return r.status==="candidate"&&r.rashi===center.rashi&&r.direction===center.direction&&
    istDate(r.firstPossibleMs)===date&&istDate(r.afterMs)===date;
 }
 if(!matches(center))return null;
 for(const delta of [-DATE_REVIEW_ARCSEC,DATE_REVIEW_ARCSEC]){
  const r=findCurrentRashiExit({...input,longitudeAt:ms=>normalized(input.longitudeAt(ms)+delta/3600)});
  if(!matches(r))return null;
 }
 return date;
}
