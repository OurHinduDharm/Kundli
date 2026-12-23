import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import * as astronomy from "astronomy-engine";
import {parseC04Daily,createObservedUt1Provider} from "../src/observed-ut1.mjs";
import {createHistoricalUt1Provider} from "../src/pre1972-time.mjs";
import {createChartEngine} from "../src/chart-engine.mjs";

const [sourceFile,outputFile] = process.argv.slice(2);
if(!sourceFile||!outputFile)throw new Error("Usage: node scripts/export-sofa-reference-cases.mjs C04_FILE OUTPUT_JSON");
const bytes=readFileSync(sourceFile),sha256=createHash("sha256").update(bytes).digest("hex");
const sourceText=bytes.toString("utf8");
const earlyRows=parseC04Daily(sourceText,{firstYear:1962,lastYear:1971});
const modernRows=parseC04Daily(sourceText,{firstYear:1972});
const earlyProvider=createHistoricalUt1Provider(earlyRows,{source:"IERS C04 1962-1971; USNO historical UTC drift"});
const modernProvider=createObservedUt1Provider(modernRows,{source:"IERS C04 1972+; sha256="+sha256});
const DAY=86400000,J2000=Date.UTC(2000,0,1,12);
const cases=[];
// Exercise the actual chart-engine frame path. A neutral deterministic sphuta
// fixture isolates UT1/TT, GAST, true obliquity and horizon geometry.
const auditCore={provenance:"SOFA frame audit fixture",at:(utc,ttMinusUtcSeconds)=>({
 ttDaysSinceJ2000:(+utc-J2000+ttMinusUtcSeconds*1000)/DAY,ayanamsa:0,
 position:()=>({sidereal:0,rashi:1,nakshatra:1,pada:1})
})};
const calculateChart=createChartEngine({astronomy,core:auditCore});
const latitudes=[29.5828,28.6139,-33.8688,51.5074,0,66];
const longitudes=[80.2182,77.2090,151.2093,-0.1278,0,18];
function sample(rows,provider,count,era,offset){
 const n=Math.min(count,rows.length-1);
 for(let i=0;i<n;i++){
  const index=Math.round(i*(rows.length-2)/(n-1));
  const row=rows[index],sequence=i+offset;
  const hour=(sequence*7)%24,minute=(sequence*17)%60,second=(sequence*29)%60;
  const utc=new Date((row.mjd-40587)*DAY+((hour*60+minute)*60+second)*1000);
  const scales=provider.at(utc);
  const latitude=latitudes[sequence%latitudes.length],longitude=longitudes[sequence%longitudes.length];
  const chart=calculateChart({utc,ttMinusUtcSeconds:scales.ttMinusUtcSeconds,
   ut1MinusUtcSeconds:scales.ut1MinusUtcSeconds,observer:{latitude,longitude},
   nodeModel:"Mean",timeSource:"IERS C04 "+era+" independent frame audit"});
  cases.push({era,utc:utc.toISOString(),ttMinusUtcSeconds:scales.ttMinusUtcSeconds,
   ut1MinusUtcSeconds:scales.ut1MinusUtcSeconds,latitude,longitude,
   astronomyEngineGastDegrees:chart.frames.greenwichApparentSiderealDegrees,
   astronomyEngineTrueObliquityDegrees:chart.frames.trueObliquityDegrees,
   astronomyEngineTropicalAscendantDegrees:chart.lagna.longitude});
 }
}
// 256 epochs cover the observed 1962-1971 interval; 1024 cover 1972 onward.
sample(earlyRows,earlyProvider,256,"pre-1972-observed-C04-with-UTC-drift",0);
sample(modernRows,modernProvider,1024,"post-1972-observed-C04",256);
writeFileSync(outputFile,JSON.stringify({source:"IERS C04 daily 0h UTC; separate pre/post-1972 time-scale providers",
 sourceSha256:sha256,rowCount:earlyRows.length+modernRows.length,
 firstUtc:earlyProvider.firstUtc,lastUtc:modernProvider.lastUtc,
 sampling:"256 stratified pre-1972 observed C04 epochs plus 1024 stratified post-1972 epochs; varying UTC clock times",
 testedPath:"src/chart-engine.mjs createChartEngine; neutral sphuta fixture; ayanamsa zero isolates tropical frame",
 caseCount:cases.length,eraCounts:{"pre-1972":cases.filter(x=>x.era.startsWith("pre-")).length,"post-1972":cases.filter(x=>x.era.startsWith("post-")).length},cases},null,2)+"\n");
