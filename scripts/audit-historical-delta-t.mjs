import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {parseHistoricalDeltaT,createHistoricalDeltaTProvider} from "../src/historical-delta-t.mjs";
import {parseC04Daily} from "../src/observed-ut1.mjs";
import {createHistoricalUt1Provider} from "../src/pre1972-time.mjs";
const [file,c04,out]=process.argv.slice(2);
const bytes=readFileSync(file),rows=parseHistoricalDeltaT(bytes.toString("utf8"));
const source="USNO McCarthy-Babcock (1986) historical Delta T";
const p=createHistoricalDeltaTProvider(rows,{source});
const observed=createHistoricalUt1Provider(parseC04Daily(readFileSync(c04,"utf8"),{firstYear:1962,lastYear:1962}),{source:"IERS C04"});
const samples=[];
for(const row of rows){
 const y=Math.floor(row.year),start=Date.UTC(y,0,1),end=Date.UTC(y+1,0,1);
 const ms=start+(row.year-y)*(end-start);
 assert.equal(p.deltaTAt(new Date(ms)).deltaTSeconds,row.deltaTSeconds);
}
for(let y=1900;y<=1961;y++)for(let m=0;m<12;m++){
 const label=new Date(Date.UTC(y,m,15,12));
 const t=p.at(label);
 assert.ok(Number.isFinite(t.deltaTSeconds));
 assert.ok(Math.abs(t.ttMinusUtcSeconds-t.ut1MinusUtcSeconds-t.deltaTSeconds)<1e-10);
 samples.push({label:label.toISOString(),ut1DaysSinceJ2000:(+label-Date.UTC(2000,0,1,12)+t.ut1MinusUtcSeconds*1000)/86400000,deltaTSeconds:t.deltaTSeconds});
}
const seam=new Date(Date.UTC(1962,0,1)),old=p.deltaTAt(seam).deltaTSeconds,modern=observed.at(seam).deltaTSeconds;
assert.throws(()=>p.at(seam));
assert.throws(()=>p.at(new Date("1899-01-01T00:00:00Z")));
writeFileSync(out,JSON.stringify(samples));
console.log(JSON.stringify({source,sha256:createHash("sha256").update(bytes).digest("hex"),sourceRows:rows.length,monthlySamples:samples.length,sourceSeamSeconds:old-modern,maxEndpointReportedErrorSeconds:Math.max(...rows.map(r=>r.sourceErrorSeconds)),limitations:"Half-year interpolation; source error is not total uncertainty; civil-clock convention separate."},null,2));
