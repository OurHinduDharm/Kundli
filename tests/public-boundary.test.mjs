import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {assertPublicInputs,assertPublicText,assertSiteFiles} from "../scripts/check-public-build.mjs";
const meta=(extra=[])=>({inputs:Object.fromEntries(["preview/main.mjs","src/kundli.mjs",...extra].map(x=>[x,{}])),outputs:{"preview/bundle.js":{}}});
test("public build excludes detailed report entry point and private material",()=>{
 assert.doesNotThrow(()=>assertPublicInputs(meta()));
 for(const p of ["src/report-data.mjs","src/ashtakavarga-shodhana.mjs","Kundli-Private/src/report.mjs","owner-private/report.mjs","customer-data/birth.json","private-app/signing.jks","src/key.pem"])assert.throws(()=>assertPublicInputs(meta([p])));
 assert.throws(()=>assertPublicInputs({inputs:{},outputs:{}}));
 assert.throws(()=>assertPublicInputs({...meta(),outputs:{"preview/bundle.js":{},"preview/bundle.js.map":{}}}));
 for(const m of ["export-report-data","report-data-status","ohd-kundli-report-data-v1","OHD-Kundli-data.json","//# sourceMappingURL=bundle.js.map"])assert.throws(()=>assertPublicText("",m));
});
test("public site permits exactly the reviewed regular files",()=>{
 const dir=mkdtempSync(join(tmpdir(),"ohd-public-"));
 try{
  for(const f of [".nojekyll","index.html","style.css","bundle.js","robots.txt","devanagari-5.3.2.woff2","devanagari-LICENSE.txt"])writeFileSync(join(dir,f),"");
  assert.doesNotThrow(()=>assertSiteFiles(dir));
  writeFileSync(join(dir,"private-report.pdf"),"synthetic");
  assert.throws(()=>assertSiteFiles(dir));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
