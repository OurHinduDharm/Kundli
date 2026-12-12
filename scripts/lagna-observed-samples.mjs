import {readFileSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {createObservedUt1Provider,parseC04Daily} from "../src/observed-ut1.mjs";
import {LEAP_HISTORY} from "../src/time-scales.mjs";
import {createChartEngine} from "../src/chart-engine.mjs";
import {createSphutaCore} from "../.provider/core/sphuta-v1.mjs";
const require=createRequire(import.meta.url);
const astronomy=require("astronomy-engine"),panchang=require("@ishubhamx/panchangam-js");
const [input,output]=process.argv.slice(2);
if(!input||!output)throw new Error("Usage: node scripts/lagna-observed-samples.mjs C04_FILE OUTPUT");
const observed=createObservedUt1Provider(parseC04Daily(readFileSync(input,"utf8")),{source:"IERS observed C04"});
const calculate=createChartEngine({astronomy,core:createSphutaCore(astronomy,panchang)});
const cities=[
 ["Pithoragarh",29.5828,80.2182],["Delhi",28.6139,77.209],["Mumbai",19.076,72.8777],
 ["Varanasi",25.3176,82.9739],["Sydney",-33.8688,151.2093],["London",51.5074,-0.1278],
 ["Singapore",1.3521,103.8198],["Reykjavik",64.1466,-21.9426]
];
const epochs=[];
for(let y=1972;y<=2026;y+=3)for(const m of [0,3,6,9])for(const h of [0,12])epochs.push(Date.UTC(y,m,1,h,17,23));
epochs.push(Date.UTC(2026,10,10,23,59,59));
const samples=[];
function sample(ms,city,group){
 const utc=new Date(ms),[name,latitude,longitude]=city;
 const t=observed.at(utc);
 const chart=calculate({utc,...t,observer:{latitude,longitude},nodeModel:"Mean"});
 samples.push({utc:chart.utc,group,city:name,latitude,longitude,lagna:chart.lagna,...chart.frames});
}
for(const ms of epochs)if(ms>=Date.parse(observed.firstUtc)&&ms<=Date.parse(observed.lastUtc))
 for(const city of cities)sample(ms,city,"grid");
for(const e of LEAP_HISTORY.slice(1))if(e.ms<=Date.parse(observed.lastUtc)){
 for(const ms of [e.ms-1000,e.ms,e.ms+1000])sample(ms,cities[0],"leap");
}
writeFileSync(output,JSON.stringify(samples));
console.log("Actual chart-engine samples:",samples.length);
