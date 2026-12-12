import {readFileSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {createObservedUt1Provider,parseC04Daily} from "../src/observed-ut1.mjs";
import {createHistoricalUt1Provider} from "../src/pre1972-time.mjs";
import {parseHistoricalDeltaT,createHistoricalDeltaTProvider} from "../src/historical-delta-t.mjs";
import {nakshatraTimeBalance} from "../src/nakshatra-time-balance.mjs";
import {calculateSripati,sripatiPlacement} from "../src/sripati.mjs";
import {birthLunarLimbs} from "../src/birth-panchang.mjs";
import {LEAP_HISTORY} from "../src/time-scales.mjs";
import {createChartEngine} from "../src/chart-engine.mjs";
import {createSphutaCore} from "../.provider/core/sphuta-v1.mjs";
const require=createRequire(import.meta.url);
const astronomy=require("astronomy-engine"),panchang=require("@ishubhamx/panchangam-js");
const [input,output,deltaFile]=process.argv.slice(2);
if(!input||!output||!deltaFile)throw new Error("Usage: node scripts/lagna-observed-samples.mjs C04_FILE OUTPUT HISTORIC_DELTAT");
const observed=createObservedUt1Provider(parseC04Daily(readFileSync(input,"utf8")),{source:"IERS observed C04"});
const historical=createHistoricalUt1Provider(parseC04Daily(readFileSync(input,"utf8"),{firstYear:1962,lastYear:1972}).filter(r=>r.mjd<=41317),{source:"IERS C04 historical + USNO drift"});
const reconstructed=createHistoricalDeltaTProvider(parseHistoricalDeltaT(readFileSync(deltaFile,"utf8")),{source:"USNO historical Delta T reconstruction"});
const timeAt=utc=>+utc<Date.UTC(1962,0,1)?reconstructed.at(utc):+utc<Date.UTC(1972,0,1)?historical.at(utc):observed.at(utc);
const core=createSphutaCore(astronomy,panchang);
const calculate=createChartEngine({astronomy,core});
const cities=[
 ["Pithoragarh",29.5828,80.2182],["Delhi",28.6139,77.209],["Mumbai",19.076,72.8777],
 ["Varanasi",25.3176,82.9739],["Sydney",-33.8688,151.2093],["London",51.5074,-0.1278],
 ["Singapore",1.3521,103.8198],["Reykjavik",64.1466,-21.9426]
];
const epochs=[];
for(let y=1972;y<=2026;y+=3)for(const m of [0,3,6,9])for(const h of [0,12])epochs.push(Date.UTC(y,m,1,h,17,23));
epochs.push(Date.UTC(2026,10,10,23,59,59));
const samples=[];
function record(ms,city,group){
 const utc=new Date(ms),[name,latitude,longitude]=city;
 const t=timeAt(utc);
 const chart=calculate({utc,...t,observer:{latitude,longitude},nodeModel:"Mean"});
 const instant=core.at(utc,t.ttMinusUtcSeconds);
 return {utc:chart.utc,group,city:name,latitude,longitude,lagna:chart.lagna,meanAyanamsa:instant.meanAyanamsa,...chart.frames};
}
const grahaByEpoch=new Map();
const bodies=["Sun","Moon","Mercury","Venus","Mars","Jupiter","Saturn","MeanRahu","MeanKetu","TrueRahu","TrueKetu"];
function sample(ms,city,group){
 const s=record(ms,city,group);
 if(!grahaByEpoch.has(ms)){
  const utc=new Date(ms),t=timeAt(utc);
  const instant=core.at(utc,t.ttMinusUtcSeconds);
  grahaByEpoch.set(ms,Object.fromEntries(bodies.map(body=>[body,instant.position(body)])));
 }
 s.positions=grahaByEpoch.get(ms);
 s.birthPanchang=birthLunarLimbs(core.at(new Date(ms),timeAt(new Date(ms)).ttMinusUtcSeconds));
 s.sripati=calculateSripati({...s,ayanamsaDegrees:s.ayanamsaDegrees});
 s.sripatiPlacements=Object.fromEntries(bodies.map(body=>[body,sripatiPlacement(s.sripati,s.positions[body].sidereal)]));
 samples.push(s);
}
for(const ms of epochs)if(ms>=Date.parse(observed.firstUtc)&&ms<=Date.parse(observed.lastUtc))
 for(const city of cities)sample(ms,city,"grid");
for(const e of LEAP_HISTORY.slice(1))if(e.ms<=Date.parse(observed.lastUtc)){
 for(const ms of [e.ms-1000,e.ms,e.ms+1000])sample(ms,cities[0],"leap");
}
// Exercise actual chart decisions close to a D9/lagna-sign crossing.
// Locate the first observed crossing in each bounded scan; not an external date fixture.
const sector=msRecord=>Math.floor(msRecord.lagna.longitude*108/360);
for(const y of [1972,1990,2000,2026]){
 for(const city of [cities[0],cities[2],cities[4],cities[7]]){
  const start=Date.UTC(y,6,15,6);
  let lo=start, q=sector(record(lo,city,"scan")),found=false;
  for(let hi=start+60000;hi<=start+3*3600000;hi+=60000){
   if(sector(record(hi,city,"scan"))!==q){
    let a=lo,b=hi;
    while(b-a>1){
     const mid=Math.floor((a+b)/2);
     if(sector(record(mid,city,"scan"))===q)a=mid;else b=mid;
    }
    for(const offset of [-30000,-5000,-1000,-100,0,100,1000,5000,30000])
     sample(b+offset,city,"boundary");
    found=true;break;
   }
   lo=hi;
  }
  if(!found)throw new Error("No D9 crossing in bounded scan: "+y+" "+city[0]);
 }
}
// Preserve original baseline and independently group pre-1972 actual charts.
for(let y=1962;y<=1971;y++)for(const m of [0,3,6,9])for(const h of [0,12])
 for(const city of cities)sample(Date.UTC(y,m,1,h,17,23),city,"pre1972");
// Older civil-time labels use reconstructed Delta T; independently compare
// frame and ephemeris at the same supplied TT/UT1, not an independent clock.
for(const y of [...Array.from({length:13},(_,i)=>1900+5*i),1961])
 for(const m of [0,3,6,9])for(const h of [0,12])
  for(const city of cities)sample(Date.UTC(y,m,1,h,17,23),city,"reconstructed");
// Separate real lunar crossing checks, away from source coverage edges.
const sampleAt=utc=>{
 const t=timeAt(utc);
 return {longitude:core.at(utc,t.ttMinusUtcSeconds).position("Moon").sidereal,ttMinusUtcSeconds:t.ttMinusUtcSeconds};
};
const dashaSamples=[];
const day=86400000,j2000=Date.UTC(2000,0,1,12);
for(const y of [1900,1925,1950,1961,1965,1972,1985,2000,2017,2026])
 for(const m of [1,4,7,9]){
  const ms=Date.UTC(y,m,15,12,17,23),utc=new Date(ms);
  const balance=nakshatraTimeBalance({utc,sampleAt});
  const tt=label=>(label-j2000+timeAt(new Date(label)).ttMinusUtcSeconds*1000)/day;
  dashaSamples.push({utc:utc.toISOString(),birthTT:tt(ms),balance:{...balance,startTT:tt(balance.startMs),endTT:tt(balance.endMs)}});
 }
writeFileSync(output,JSON.stringify(samples));
writeFileSync(output+".dasha.json",JSON.stringify(dashaSamples));
console.log("Actual chart-engine samples:",samples.length);
