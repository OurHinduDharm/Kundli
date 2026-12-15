// Sample-based birth-time sensitivity, not rectification or a proof of stability.
// A caller supplies a reviewed chart calculator and resolves time scales per instant.
const MIN=60000;
const MAX_RADIUS=120;
const MAX_SAMPLES=241;
const sectors=[["lagnaRashi",c=>c.lagna?.rashi,12],["lagnaNavamsha",c=>c.lagna?.navamshaRashi,12],
 ["moonRashi",c=>c.graha?.find(g=>g.id==="Moon")?.rashi,12],
 ["moonNakshatra",c=>c.graha?.find(g=>g.id==="Moon")?.nakshatra,27],
 ["moonPada",c=>c.graha?.find(g=>g.id==="Moon")?.pada,4],
 ["moonNavamsha",c=>c.graha?.find(g=>g.id==="Moon")?.navamshaRashi,12]];
function valueFor(chart,read,max){
 const v=read(chart);
 return Number.isInteger(v)&&v>=1&&v<=max?v:null;
}
export function analyzeBirthSensitivity({utc,radiusMinutes=10,stepMinutes=1,calculateChart}){
 if(!(utc instanceof Date)||!Number.isFinite(+utc)||typeof calculateChart!=="function")throw new TypeError("Resolved UTC instant and chart calculator required");
 if(!Number.isInteger(radiusMinutes)||radiusMinutes<1||radiusMinutes>MAX_RADIUS||
    !Number.isInteger(stepMinutes)||stepMinutes<1||stepMinutes>radiusMinutes)throw new RangeError("Invalid sampling interval");
 const offsets=new Set([-radiusMinutes,0,radiusMinutes]);
 for(let i=stepMinutes;i<radiusMinutes;i+=stepMinutes){offsets.add(-i);offsets.add(i);}
 const ordered=[...offsets].sort((a,b)=>a-b);
 if(ordered.length>MAX_SAMPLES)throw new RangeError("Too many samples");
 const samples=ordered.map(offsetMinutes=>{
  const date=new Date(+utc+offsetMinutes*MIN);
  if(!Number.isFinite(+date))throw new RangeError("Sample exceeds supported date range");
  // Never reuse a central TT offset or lagna at a different instant.
  const chart=calculateChart(date);
  if(!chart||typeof chart!=="object"||chart instanceof Promise||chart.utc!==date.toISOString())
   throw new TypeError("Calculator must return a synchronous chart for the requested instant");
  return {offsetMinutes,utc:date.toISOString(),values:Object.fromEntries(sectors.map(([key,read,max])=>[key,valueFor(chart,read,max)]))};
 });
 const features=Object.fromEntries(sectors.map(([key])=>{
  const known=samples.filter(s=>s.values[key]!==null);
  const values=[...new Set(known.map(s=>s.values[key]))];
  const changes=[];
  for(let i=1;i<samples.length;i++){
   const a=samples[i-1],b=samples[i];
   if(a.values[key]!==null&&b.values[key]!==null&&a.values[key]!==b.values[key])
    changes.push({from:a.values[key],to:b.values[key],bracketStart:a.utc,bracketEnd:b.utc});
  }
  const status=values.length>1?"variation-observed":known.length<samples.length?"unavailable":"no-variation-observed";
  return [key,{status,values,knownSamples:known.length,changes}];
 }));
 return {method:"bounded-sampling",radiusMinutes,stepMinutes,sampleCount:samples.length,samples,features,
  limitation:"Samples cannot exclude intervening crossings; brackets are not exact transition times. This is not birth-time rectification."};
}

// Describe differences from the recorded birth instant, not from the
// earliest sample. A nearest differing sample is not an exact crossing.
export function summarizeBirthSensitivity(result){
 const center=result.samples.find(s=>s.offsetMinutes===0);
 if(!center)throw new RangeError("Central sample required");
 return Object.keys(result.features).map(key=>{
  const baseline=center.values[key];
  const sides={earlier:null,later:null};
  if(baseline!==null){
   for(const [side,sign] of [["earlier",-1],["later",1]]){
    const nearest=result.samples.filter(s=>Math.sign(s.offsetMinutes)===sign&&s.values[key]!==null&&s.values[key]!==baseline)
      .sort((a,b)=>Math.abs(a.offsetMinutes)-Math.abs(b.offsetMinutes))[0];
    if(nearest)sides[side]={minutes:Math.abs(nearest.offsetMinutes),value:nearest.values[key]};
   }
  }
  return {key,baseline,...sides,complete:baseline!==null&&result.features[key].knownSamples===result.sampleCount};
 });
}
