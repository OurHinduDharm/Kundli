import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {parseC04Daily} from "../src/observed-ut1.mjs";
import {parseFinals2000A} from "../src/finals2000a.mjs";

const [c04Path, c04Source, finalsPath, finalsSource] = process.argv.slice(2);
if (!c04Path || !c04Source || !finalsPath || !finalsSource) {
  throw new Error("Usage: node scripts/compare-c04-bulletin-b.mjs C04_FILE C04_SOURCE FINALS_FILE FINALS_SOURCE");
}
const c04Bytes = readFileSync(c04Path);
const finalsBytes = readFileSync(finalsPath);
const c04Sha256 = createHash("sha256").update(c04Bytes).digest("hex");
const finalsSha256 = createHash("sha256").update(finalsBytes).digest("hex");
const c04 = parseC04Daily(c04Bytes.toString("utf8"));
const finals = parseFinals2000A(finalsBytes.toString("ascii"));
const bulletinB = finals.filter(row => row.classification === "bulletin-b-final");
assert.ok(bulletinB.length > 0, "No Bulletin B final rows found");

const finalByMjd = new Map(bulletinB.map(row => [row.mjd, row]));
assert.equal(finalByMjd.size, bulletinB.length, "Duplicate Bulletin B MJD");
const compared = [];
for (const row of c04) {
  const other = finalByMjd.get(row.mjd);
  if (!other) continue;
  compared.push({
    mjd: row.mjd,
    date: new Date((row.mjd - 40587) * 86400000).toISOString().slice(0, 10),
    c04: row.dut1Seconds,
    bulletinB: other.dut1Seconds,
    deltaSeconds: other.dut1Seconds - row.dut1Seconds
  });
}
assert.ok(compared.length >= 10000, "Insufficient common daily coverage for a meaningful comparison");
assert.ok(compared.every((row, i) => i === 0 || row.mjd > compared[i - 1].mjd), "Comparison dates are not strictly increasing");

const abs = compared.map(row => Math.abs(row.deltaSeconds)).sort((a, b) => a - b);
const signed = compared.map(row => row.deltaSeconds);
const percentile = p => abs[Math.min(abs.length - 1, Math.ceil(p * abs.length) - 1)];
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
const maxAbsIndex = compared.reduce((best, row, i, all) =>
  Math.abs(row.deltaSeconds) > Math.abs(all[best].deltaSeconds) ? i : best, 0);
const summary = {
  product: "Independent C04 vs USNO finals2000A Bulletin B comparison",
  comparisonRule: "Exact MJD join; C04 0h UTC daily UT1-UTC vs Bulletin B final UT1-UTC only",
  c04: {
    source: c04Source,
    sha256: c04Sha256,
    bytes: c04Bytes.length,
    rows: c04.length,
    firstDate: new Date((c04[0].mjd - 40587) * 86400000).toISOString().slice(0, 10),
    lastDate: new Date((c04.at(-1).mjd - 40587) * 86400000).toISOString().slice(0, 10)
  },
  finals2000A: {
    source: finalsSource,
    sha256: finalsSha256,
    bytes: finalsBytes.length,
    rows: finals.length,
    bulletinBFinalRows: bulletinB.length,
    rapidRowsExcluded: finals.filter(row => row.classification === "rapid").length,
    predictedRowsExcluded: finals.filter(row => row.classification === "predicted").length
  },
  overlap: {
    count: compared.length,
    firstDate: compared[0].date,
    lastDate: compared.at(-1).date,
    c04RowsWithoutBulletinBMatch: c04.length - compared.length,
    bulletinBRowsWithoutC04Match: bulletinB.length - compared.length
  },
  deltaDefinition: "Bulletin B UT1-UTC minus C04 UT1-UTC, seconds",
  signedDelta: {
    meanSeconds: mean(signed),
    minimumSeconds: Math.min(...signed),
    maximumSeconds: Math.max(...signed)
  },
  absoluteDeltaSeconds: {
    median: percentile(0.5),
    p90: percentile(0.9),
    p95: percentile(0.95),
    p99: percentile(0.99),
    maximum: abs.at(-1)
  },
  maximumDifferenceSample: compared[maxAbsIndex],
  interpretation: "Descriptive source comparison only. No equivalence threshold is assumed, no values are merged, and neither Bulletin B nor Bulletin A rapid/predicted values are fed into Kundli calculations."
};
console.log(JSON.stringify(summary, null, 2));
