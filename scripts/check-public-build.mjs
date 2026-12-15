import {readFileSync,readdirSync,lstatSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";

const normalize=p=>p.replaceAll("\\","/").replace(/^\.\//,"");
const privatePath=p=>/(?:^|\/)(?:owner-private|private-reports|customer-data|private-report|private-app|Kundli-Private)(?:[/.\-_]|$)/i.test(p)||/(?:^|\/)(?:report-data|ashtakavarga-shodhana)\.mjs$/i.test(p)||/\.(?:jks|keystore|p12|pfx|key|pem)$/i.test(p);
export function assertPublicInputs(meta){
 if(!meta?.inputs||!meta?.outputs)throw Error("Missing esbuild dependency manifest");
 const inputs=Object.keys(meta.inputs).map(normalize),outputs=Object.keys(meta.outputs).map(normalize);
 if(!inputs.includes("preview/main.mjs")||outputs.length!==1||outputs[0]!=="preview/bundle.js")throw Error("Unexpected public build shape");
 for(const p of inputs)if(privatePath(p))throw Error("Private/report input in public bundle: "+p);
}
export function assertPublicText(html,js){
 for(const marker of ["export-report-data","report-data-status","ohd-kundli-report-data-v1","OHD-Kundli-data.json","गणना डेटा सहेजें"]){
  if(html.includes(marker)||js.includes(marker))throw Error("Report export marker in public build: "+marker);
 }
 if(/sourceMappingURL\s*=/.test(js))throw Error("Unexpected public source map");
}
export function assertSiteFiles(dir){
 const allowed=[".nojekyll","bundle.js","index.html","robots.txt","style.css","devanagari-5.3.2.woff2","devanagari-LICENSE.txt"].sort();
 const actual=readdirSync(dir).sort();
 if(JSON.stringify(actual)!==JSON.stringify(allowed))throw Error("Unexpected public site files");
 for(const file of actual)if(!lstatSync(resolve(dir,file)).isFile())throw Error("Unexpected non-regular public site entry");
 assertPublicText(readFileSync(resolve(dir,"index.html"),"utf8"),readFileSync(resolve(dir,"bundle.js"),"utf8"));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 assertPublicInputs(JSON.parse(readFileSync(process.argv[2],"utf8")));
 assertPublicText(readFileSync("preview/index.html","utf8"),readFileSync("preview/bundle.js","utf8"));
 if(process.argv[3])assertSiteFiles(process.argv[3]);
 console.log("Public preview dependency and export boundary checks passed");
}
