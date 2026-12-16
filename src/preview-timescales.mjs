import {decodeDailyDut1} from "./compact-dut1.mjs";
import {createObservedUt1Provider} from "./observed-ut1.mjs";
import {resolveTimeScales,VALID_UNTIL_EXCLUSIVE} from "./time-scales.mjs";
import {createHistoricalUt1Provider} from "./pre1972-time.mjs";
import {createHistoricalDeltaTProvider} from "./historical-delta-t.mjs";

// The build audits and packages observed data. A short, explicitly labelled
// post-observation tail preserves recent preview dates, not historical gaps.
export function createPreviewTimeProvider(bytes,manifest,earlyBytes,earlyManifest){
 if(!manifest||typeof manifest.source!=="string"||!/^[a-f0-9]{64}$/i.test(manifest.sha256)||!/^[a-f0-9]{64}$/i.test(manifest.compactSha256))throw new TypeError("Identified audited DUT1 snapshot required");
 const rows=decodeDailyDut1(bytes);
 const observed=createObservedUt1Provider(rows,{source:manifest.source+"; compact sha256="+manifest.compactSha256});
 if(observed.firstUtc!=="1972-01-01T00:00:00.000Z"||observed.firstUtc!==manifest.firstUtc||observed.lastUtc!==manifest.lastUtc||rows.length!==manifest.observedRows||bytes.byteLength!==manifest.compactBytes)throw new RangeError("DUT1 manifest mismatch");
 const modernStart=Date.parse(observed.firstUtc),last=Date.parse(observed.lastUtc);
 let early=null,reconstructed=null;
 if(earlyBytes!==undefined||earlyManifest!==undefined){
  const m=earlyManifest;
  if(!m||typeof m.source!=="string"||!["c04Sha256","compactSha256","deltaTSha256"].every(k=>/^[a-f0-9]{64}$/i.test(m[k]))||m.c04Sha256!==manifest.sha256)throw new TypeError("Invalid early snapshot identity");
  const rows=decodeDailyDut1(earlyBytes,{historical:true});
  if(rows.length!==3653||rows.length!==m.observedRows||earlyBytes.byteLength!==m.compactBytes)throw new RangeError("Invalid early snapshot length");
  early=createHistoricalUt1Provider(rows,{source:"IERS C04; compact sha256="+m.compactSha256});
  if(early.firstUtc!=="1962-01-01T00:00:00.000Z"||early.lastUtc!==observed.firstUtc)throw new RangeError("Early coverage does not join modern data");
  reconstructed=createHistoricalDeltaTProvider(m.deltaTRows,{source:"USNO historic Delta T; sha256="+m.deltaTSha256});
 }
 const start=reconstructed?Date.parse(reconstructed.firstLabel):modernStart;
 // Cap at the reviewed leap-second horizon as well as the bounded recent tail.
 const end=Math.min(Date.parse(VALID_UNTIL_EXCLUSIVE),last+45*86400000);
 function at(utc){
  if(!(utc instanceof Date)||!Number.isFinite(+utc)||+utc<start||+utc>=end)throw new RangeError("जन्मक्षण उपलब्ध ऐतिहासिक समय-सीमा से बाहर है।");
  if(early&&+utc<Date.parse(early.firstUtc))return reconstructed.at(utc);
  if(early&&+utc<modernStart)return early.at(utc);
  if(+utc<=last)return observed.at(utc);
  return resolveTimeScales(utc,{approximateUt1:true});
 }
 return Object.freeze({at,firstUtc:new Date(start).toISOString(),lastObservedUtc:observed.lastUtc,endUtcExclusive:new Date(end).toISOString()});
}
