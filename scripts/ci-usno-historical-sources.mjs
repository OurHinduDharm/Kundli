// Deterministic historical inputs for PR-only CI. Publication and live audits
// still download the official sources. The fixture preserves source values,
// not the raw server-file whitespace or bytes.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from "node:fs";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";

// Local output filenames are part of the verifier interface. USNO uses an
// underscore instead of a hyphen in the remote historical Delta-T filename.
const sourceUrls = Object.freeze({
  "tai-utc.dat": "https://maia.usno.navy.mil/ser7/tai-utc.dat",
  "historic-deltat.data": "https://maia.usno.navy.mil/ser7/historic_deltat.data"
});
const names = Object.keys(sourceUrls);
export function officialHistoricalSourceUrl(name) {
  assert.ok(Object.hasOwn(sourceUrls,name),"Unknown historical source: "+name);
  return sourceUrls[name];
}
const sha256 = Object.freeze({
  "tai-utc.dat":"2ac9c207e9c3fc5311c3d46131043936dc108ebdd659eb05e3a90ddc9ade721d",
  "historic-deltat.data":"ae7e7fd324573aaa69fe2d989795faeb5f7510a5dda64220777710b02375ddd9"
});
export function atomicRows(text) {
  const rows = text.split(/\r?\n/).filter(line=>/^\s*196[1-8]\s/.test(line)).map(line=>{
    const m=line.match(/^\s*(196[1-8])\s+([A-Z]{3})\s+(\d+)\s+=JD\s+([\d.]+)\s+TAI-UTC=\s*([\d.]+)\s*S\s*\+\s*\(MJD\s*-\s*([\d.]+)\)\s*X\s*([\d.]+)\s*S\s*$/);
    if(!m) throw Error("Malformed USNO historical atomic row");
    return [Number(m[1]),m[2],...m.slice(3).map(Number)];
  });
  assert.equal(rows.length,13,"Historical atomic source coverage incomplete");
  assert.ok(rows.every((r,i)=>i===0||r[3]>rows[i-1][3]),"Historical atomic row ordering invalid");
  return rows;
}
export function deltaRows(text) {
  const lines=text.trim().split(/\r?\n/);
  assert.match(lines[0],/^\s*Year\s+TDT-UT1\s+error\s+LOD\s+error\s*$/);
  assert.match(lines[1],/^\s*\(s\)\s+\(s\)\s+\(ms\)\s+\(ms\)\s*$/);
  const rows = lines.slice(2).filter(line=>line.trim()).map(line=>{
    const fields=line.trim().split(/\s+/);
    assert.ok(fields.length===5&&fields.every(x=>/^[-+]?\d+(?:\.\d+)?$/.test(x)),"Malformed USNO delta T row");
    return fields.map(Number);
  }).filter(row=>row[0]>=1899.5&&row[0]<=1962);
  assert.equal(rows.length,126,"Historical Delta T coverage incomplete");
  assert.ok(rows.every((r,i)=>r[0]===1899.5+i*.5&&r[2]>=0&&r[4]>=0),"Historical Delta T row ordering/error invalid");
  return rows;
}
export function compareHistoricalInputs(pinned,live) {
  assert.deepEqual(atomicRows(live["tai-utc.dat"]),atomicRows(pinned["tai-utc.dat"]),"Historical atomic data changed upstream; review the fixture");
  assert.deepEqual(deltaRows(live["historic-deltat.data"]),deltaRows(pinned["historic-deltat.data"]),"Historical Delta T/LOD data changed upstream; review the fixture");
}
export function readFixtures() {
  const out={};
  for(const name of names) {
    const bytes=readFileSync(new URL("../tests/fixtures/usno-historical/"+name,import.meta.url));
    assert.equal(createHash("sha256").update(bytes).digest("hex"),sha256[name],"Historical fixture digest mismatch: "+name);
    out[name]=bytes.toString("utf8");
  }
  atomicRows(out[names[0]]);deltaRows(out[names[1]]);
  return out;
}
function main(dir,mode) {
  if(!dir||(mode!==undefined&&mode!=="--live"))throw Error("Usage: ci-usno-historical-sources.mjs OUTPUT_DIR [--live]");
  const pinned=readFixtures();
  if(mode!=="--live") {
    for(const name of names)writeFileSync(join(dir,name),pinned[name]);
    console.log("Using pinned, normalized official USNO historical subset (PR verification only).");
    return;
  }
  const staging=mkdtempSync(join(resolve(dir),"usno-live-"));
  try {
    const live={};
    for(const name of names) {
      const file=join(staging,name);
      execFileSync("curl",["--fail","--location","--retry","2","--connect-timeout","15","--max-time","90","--proto","=https","--proto-redir","=https",officialHistoricalSourceUrl(name),"-o",file],{stdio:"inherit"});
      live[name]=readFileSync(file,"utf8");
    }
    compareHistoricalInputs(pinned,live);
    for(const name of names)writeFileSync(join(dir,name),readFileSync(join(staging,name)));
    console.log("Live official USNO historical sources agree with the pinned historical subset; using raw downloaded bytes.");
  } finally {rmSync(staging,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main(process.argv[2],process.argv[3]);
