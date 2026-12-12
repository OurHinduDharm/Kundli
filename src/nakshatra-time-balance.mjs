import {lunarArcBalance} from "./vimshottari.mjs";
const HOUR=3600000,STEP=3*HOUR,LIMIT=48*HOUR;
const signed=x=>x>180?x-360:x< -180?x+360:x;

// sampleAt returns unrounded geocentric sidereal Moon longitude and the TT
// offset from the supplied time label, from the same versioned time provider.
// No fallback to arc fraction, including near coverage edges.
export function nakshatraTimeBalance({utc,sampleAt}){
 if(!(utc instanceof Date)||!Number.isFinite(+utc)||typeof sampleAt!=="function")throw new TypeError("Resolved birth instant and sample provider required");
 const birth=+utc,cache=new Map();
 function at(ms){
  if(!cache.has(ms)){
   const v=sampleAt(new Date(ms));
   if(!v||!Number.isFinite(v.longitude)||v.longitude<0||v.longitude>=360||!Number.isFinite(v.ttMinusUtcSeconds))throw new RangeError("Invalid Moon/time sample");
   cache.set(ms,v);
  }
  return cache.get(ms);
 }
 const b=at(birth),arc=lunarArcBalance(b.longitude);
 const start=(arc.nakshatra-1)*360/27,end=arc.nakshatra*360/27;
 const delta=ms=>signed(at(ms).longitude-b.longitude);
 const startTarget=start-b.longitude,endTarget=end-b.longitude;
 function bracket(target,direction){
  if(target===0)return [birth,birth];
  let previous=birth,p=0;
  for(let distance=STEP;distance<=LIMIT;distance+=STEP){
   const t=birth+direction*distance,q=delta(t);
   if(direction*(q-p)<=0||Math.abs(q-p)>5)throw new RangeError("Moon crossing scan is not forward-continuous");
   if(direction*(q-target)>=0)return direction<0?[t,previous]:[previous,t];
   previous=t;p=q;
  }
  throw new RangeError("Nakshatra crossing not bracketed within 48 hours");
 }
 function root(target,direction){
  let [lo,hi]=bracket(target,direction);
  if(lo===hi)return hi;
  while(hi-lo>1){
   const mid=lo+Math.floor((hi-lo)/2);
   if(delta(mid)>=target)hi=mid;else lo=mid;
  }
  return hi;
 }
 const startMs=root(startTarget,-1),endMs=root(endTarget,1);
 // Date labels are not equal to uniform elapsed TT near clock adjustments.
 const elapsed=(a,z)=>(z-a)/1000+at(z).ttMinusUtcSeconds-at(a).ttMinusUtcSeconds;
 const durationSeconds=elapsed(startMs,endMs),elapsedSeconds=elapsed(startMs,birth);
 if(!(startMs<=birth&&birth<endMs&&durationSeconds>0&&elapsedSeconds>=0&&elapsedSeconds<durationSeconds))throw new RangeError("Invalid nakshatra interval");
 return {nakshatra:arc.nakshatra,lord:arc.lord,startMs,endMs,elapsedSeconds,durationSeconds,
  elapsedFraction:elapsedSeconds/durationSeconds,arcFraction:arc.elapsedFraction,samples:cache.size,
  method:"nakshatra-time",numericalBracketMs:1,validation:"draft; numerical bracket is not physical accuracy"};
}
