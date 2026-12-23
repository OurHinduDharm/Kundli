import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import * as astronomy from "astronomy-engine";
import {parseC04Daily,createObservedUt1Provider} from "../src/observed-ut1.mjs";
import {createChartEngine} from "../src/chart-engine.mjs";

const [sourceFile,outputFile] = process.argv.slice(2);
if(!sourceFile||!outputFile)throw new Error("Usage: node scripts/export-sofa-reference-cases.mjs C04_FILE OUTPUT_JSON");
const bytes=readFileSync(sourceFile),sha256=createHash("sha256").update(bytes).digest("hex");
const rows=parseC04Daily(bytes.toString("utf8"));
const provider=createObservedUt1Provider(rows,{source:"IERS C04; sha256="+sha256});
const DAY=86400000,J2000=Date.UTC(2000,0,1,12);
const cases=[];
// Exercise the actual production chart-engine path. A neutral, deterministic
// sphuta fixture isolates sidereal frame and horizon geometry from graha ephemerides.
const auditCore={provenance:"SOFA frame audit fixture",at:(utc,ttMinusUtcSeconds)=>({
 ttDaysSinceJ2000:(+utc-J2000+ttMinusUtcSeconds*1000)/DAY,ayanamsa:0,
 position:()=>({sidereal:0,rashi:1,nakshatra:1,pada:1})
})};
const calculateChart=createChartEngine({astronomy,core:auditCore});
// 1024 stratified epochs cover the full source interval at roughly 20-day spacing.
const count=Math.min(1024,rows.length-1);
for(let i=0;i<count;i++){
 const index=Math.round(i*(rows.length-2)/(count-1));
 const row=rows[index],hour=(i*7)%24,minute=(i*17)%60,second=(i*29)%60;
 const utc=new Date((row.mjd-40587)*DAY+((hour*60+minute)*60+second)*1000);
 const scales=provider.at(utc);
 const latitude=[29.5828,28.6139,-33.8688,51.5074,0,66][i%6];
 const longitude=[80.2182,77.2090,151.2093,-0.1278,0,18][i%6];
 const chart=calculateChart({utc,ttMinusUtcSeconds:scales.ttMinusUtcSeconds,
  ut1MinusUtcSeconds:scales.ut1MinusUtcSeconds,observer:{latitude,longitude},
  nodeModel:"Mean",timeSource:"IERS C04 independent frame audit"});
 cases.push({utc:utc.toISOString(),ttMinusUtcSeconds:scales.ttMinusUtcSeconds,ut1MinusUtcSeconds:scales.ut1MinusUtcSeconds,
  latitude,longitude,astronomyEngineGastDegrees:chart.frames.greenwichApparentSiderealDegrees,
  astronomyEngineTrueObliquityDegrees:chart.frames.trueObliquityDegrees,
  astronomyEngineTropicalAscendantDegrees:chart.lagna.longitude});
}
writeFileSync(outputFile,JSON.stringify({source:"IERS C04 daily 0h UTC interpolated by audited provider",sourceSha256:sha256,
 rowCount:rows.length,firstUtc:provider.firstUtc,lastUtc:provider.lastUtc,
 sampling:"1024 deterministic stratified epochs across all daily source rows; varying UTC clock times",
 testedPath:"src/chart-engine.mjs createChartEngine; neutral sphuta fixture; ayanamsa zero isolates tropical frame",
 caseCount:cases.length,cases},null,2)+"\n");
