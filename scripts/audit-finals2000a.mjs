import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {parseFinals2000A,summarizeFinals2000A} from "../src/finals2000a.mjs";
const [file,source]=process.argv.slice(2);if(!file||!source)throw new Error("Usage: node scripts/audit-finals2000a.mjs FILE SOURCE_URL");
const bytes=readFileSync(file),rows=parseFinals2000A(bytes.toString("ascii")),summary=summarizeFinals2000A(rows);
for(let i=1;i<rows.length;i++)assert.ok(rows[i].mjd>rows[i-1].mjd);
assert.equal(summary.counts["bulletin-b-final"]+summary.counts.rapid+summary.counts.predicted,rows.length);
console.log(JSON.stringify({product:"IERS/USNO finals2000A",source,sha256:createHash("sha256").update(bytes).digest("hex"),bytes:bytes.length,...summary,warning:"Bulletin A rapid estimates and predictions are not C04/Bulletin B final observations. This audit does not feed these values into the Kundli time-scale provider."},null,2));
