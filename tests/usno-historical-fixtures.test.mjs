import test from "node:test";
import assert from "node:assert/strict";
import {readFixtures,atomicRows,deltaRows,compareHistoricalInputs,officialHistoricalSourceUrl} from "../scripts/ci-usno-historical-sources.mjs";
import {DRIFT_HISTORY} from "../src/pre1972-time.mjs";
import {parseHistoricalDeltaT} from "../src/historical-delta-t.mjs";
const pinned=readFixtures();
test("official historical fixture covers all previously audited historical inputs",()=>{
 const atomic=atomicRows(pinned["tai-utc.dat"]);
 assert.deepEqual(atomic.map(r=>[r[3]-2400000.5,...r.slice(4)]),DRIFT_HISTORY);
 const delta=deltaRows(pinned["historic-deltat.data"]);
 assert.equal(delta.length,126);
 assert.deepEqual(parseHistoricalDeltaT(pinned["historic-deltat.data"]),delta.map(r=>({year:r[0],deltaTSeconds:r[1],sourceErrorSeconds:r[2]})));
});
test("live comparison tolerates formatting only and rejects changed or missing source values",()=>{
 const spaced={...pinned,"tai-utc.dat":pinned["tai-utc.dat"].split("\n").map(s=>" "+s).join("\n"),"historic-deltat.data":pinned["historic-deltat.data"].replaceAll(" ","   ")};
 assert.doesNotThrow(()=>compareHistoricalInputs(pinned,spaced));
 assert.throws(()=>compareHistoricalInputs(pinned,{...pinned,"tai-utc.dat":pinned["tai-utc.dat"].replace("1.4228180","1.4228181")}));
 assert.throws(()=>compareHistoricalInputs(pinned,{...pinned,"historic-deltat.data":pinned["historic-deltat.data"].replace("1899.500 -3.21","1899.500 -3.20")}));
 assert.throws(()=>compareHistoricalInputs(pinned,{...pinned,"historic-deltat.data":pinned["historic-deltat.data"].replace(/^1899\.500.*\n/m,"")}));
});

test("official remote URLs match USNO filenames, not local aliases",()=>{
 assert.equal(officialHistoricalSourceUrl("tai-utc.dat"),"https://maia.usno.navy.mil/ser7/tai-utc.dat");
 assert.equal(officialHistoricalSourceUrl("historic-deltat.data"),"https://maia.usno.navy.mil/ser7/historic_deltat.data");
 assert.throws(()=>officialHistoricalSourceUrl("historic_deltat.data"));
});
