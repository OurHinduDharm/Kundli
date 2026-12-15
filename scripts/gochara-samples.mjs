// Runs only in CI/development; uses the exact public snapshot path.
import * as astronomy from "astronomy-engine";
import {getAyanamsa} from "@ishubhamx/panchangam-js/dist/ephemeris/ayanamsa.js";
import {getRahuPosition} from "@ishubhamx/panchangam-js/dist/core/planetary.js";
import {createSphutaCore} from "../.provider/core/sphuta-v1.mjs";
import {transitBoundaryFlags} from "../src/gochara-boundary.mjs";
import {buildGocharaSnapshot} from "../src/gochara-epoch.mjs";
const core=createSphutaCore(astronomy,{getAyanamsa,getRahuPosition});
const rows=[];
for(let ms=Date.UTC(2026,0,1);ms<Date.UTC(2041,0,1);ms+=86400000){
 const date=new Date(ms).toISOString().slice(0,10);
 const mean=buildGocharaSnapshot({core,date,nodeModel:"Mean"}),truth=buildGocharaSnapshot({core,date,nodeModel:"True"});
 const instant=core.at(mean.utc,mean.ttMinusUtcSeconds);
 const positions={};
 for(const g of [...mean.chart.graha,...truth.chart.graha.slice(-2)]){
  positions[g.id]={longitude:g.longitude,rashi:g.rashi,nakshatra:g.nakshatra,pada:g.pada,review:transitBoundaryFlags(g.longitude)};
 }
 rows.push({date,ms:+mean.utc,offset:mean.ttMinusUtcSeconds,tt:instant.ttDaysSinceJ2000,aya:instant.ayanamsa,positions});
}
process.stdout.write(JSON.stringify(rows));
