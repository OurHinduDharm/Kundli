import {decodeDailyDut1} from "./compact-dut1.mjs";
import {createObservedUt1Provider} from "./observed-ut1.mjs";
import {resolveTimeScales} from "./time-scales.mjs";

// The build audits and packages observed data. A short, explicitly labelled
// post-observation tail preserves recent preview dates, not historical gaps.
export function createPreviewTimeProvider(bytes,manifest){
 if(!manifest||typeof manifest.source!=="string"||!/^[a-f0-9]{64}$/i.test(manifest.sha256)||!/^[a-f0-9]{64}$/i.test(manifest.compactSha256))throw new TypeError("Identified audited DUT1 snapshot required");
 const rows=decodeDailyDut1(bytes);
 const observed=createObservedUt1Provider(rows,{source:manifest.source+"; compact sha256="+manifest.compactSha256});
 if(observed.firstUtc!=="1972-01-01T00:00:00.000Z"||observed.firstUtc!==manifest.firstUtc||observed.lastUtc!==manifest.lastUtc||rows.length!==manifest.observedRows||bytes.byteLength!==manifest.compactBytes)throw new RangeError("DUT1 manifest mismatch");
 const start=Date.parse(observed.firstUtc),last=Date.parse(observed.lastUtc);
 const end=Math.min(Date.UTC(2026,11,13),last+45*86400000);
 function at(utc){
  if(!(utc instanceof Date)||!Number.isFinite(+utc)||+utc<start||+utc>=end)throw new RangeError("जन्मक्षण उपलब्ध ऐतिहासिक समय-सीमा से बाहर है।");
  if(+utc<=last)return observed.at(utc);
  return resolveTimeScales(utc,{approximateUt1:true});
 }
 return Object.freeze({at,firstUtc:observed.firstUtc,lastObservedUtc:observed.lastUtc,endUtcExclusive:new Date(end).toISOString()});
}
