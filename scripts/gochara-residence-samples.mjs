// Independent event audit input: actual pinned public provider.
import * as astronomy from "astronomy-engine";
import {getAyanamsa} from "@ishubhamx/panchangam-js/dist/ephemeris/ayanamsa.js";
import {getRahuPosition} from "@ishubhamx/panchangam-js/dist/core/planetary.js";
import {createSphutaCore} from "../.provider/core/sphuta-v1.mjs";
import {currentGrahaResidence} from "../src/gochara-residence.mjs";
import {currentGocharaEpoch} from "../src/gochara-epoch.mjs";
const core=createSphutaCore(astronomy,{getAyanamsa,getRahuPosition});
const epochs=["2026-01-02T06:00:00Z","2026-07-01T06:00:00Z","2027-01-02T06:00:00Z","2027-04-01T06:00:00Z","2027-06-27T06:00:00Z"];
const bodies=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","MeanRahu","MeanKetu","TrueRahu","TrueKetu"];
const rows=[];
for(const iso of epochs){
 const now=new Date(iso),e=currentGocharaEpoch(now),instant=core.at(e.utc,e.ttMinusUtcSeconds);
 for(const body of bodies){
  const result=currentGrahaResidence({core,now,body});
  rows.push({iso,body,initialLongitude:instant.position(body).sidereal,...result});
 }
}
console.log(JSON.stringify(rows));
