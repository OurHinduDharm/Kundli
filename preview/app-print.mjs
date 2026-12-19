// Android supplies a document-scoped channel. The host page only transfers
// a port. No document, key, or form value is sent with window.postMessage.
const host="https://ourhindudharm.blogspot.com";
const widget="https://ourhindudharm.github.io";
const $=id=>document.getElementById(id);
const request={mode:"same-origin",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"};
let connection=null,pending=null;

function base64(bytes){
 let raw="";
 for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(raw);
}
async function pageStyle(){
 // The deployed sheet has a cache-busting ?v= hash. Match the exact origin and path.
 const target=new URL("style.css",location.href);
 const sheet=[...document.styleSheets].find(item=>{
  if(!item.href)return false;
  const url=new URL(item.href);
  return url.origin===target.origin&&url.pathname===target.pathname;
 });
 const css=Array.from(sheet.cssRules,rule=>rule.cssText).join("\n");
 const font=await fetch("./devanagari-5.3.2.woff2",{...request,cache:"force-cache"});
 if(!font.ok)throw Error("Missing font");
 const bytes=new Uint8Array(await font.arrayBuffer());
 if(String.fromCharCode(...bytes.slice(0,4))!=="wOF2")throw Error("Invalid font");
 const bundled=css.replace(/url\(["']?(?:[^)"']*\/)?devanagari-5\.3\.2\.woff2["']?\)/g,
  'url("data:font/woff2;base64,'+base64(bytes)+'")');
 if(bundled===css||/<\/style/i.test(bundled))throw Error("Missing stylesheet");
 return bundled;
}
function finish(message){
 if(!pending)return;
 clearTimeout(pending.timer);pending=null;
 $("print-kundli").disabled=false;
 $("print-font-status").textContent=message;
}
const retry="PDF तैयार नहीं हो सकी। इण्टरनेट और प्रिंट सेवा जाँचकर फिर प्रयास करें।";
async function connect(port){
 try{
  // An app-only resource, intercepted locally by the active Android WebView.
  // Never trust a port supplied by the outer page with unsealed content.
  const res=await fetch("./.ohd-print-key",{...request,cache:"no-store",headers:{"X-OHD-Print":"2"}});
  if(!res.ok||res.headers.get("X-OHD-Print")!=="2")throw Error();
  const raw=await res.arrayBuffer();
  if(raw.byteLength!==32)throw Error();
  const key=await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt"]);
  new Uint8Array(raw).fill(0);
  const next={port,key};
  if(connection)connection.port.close();
  connection=next;
  port.onmessage=({data})=>{
   if(next!==connection||!pending)return;
   if(data==="opened")finish("प्रिंटर में “Save as PDF” चुनें।");
   if(data==="failed")finish(retry);
  };
  $("print-kundli").textContent="PDF सहेजें";
 }catch{port.close();}
}
export function setupAppPrint(){
 if(window===parent||parent!==top||location.origin!==widget||!["/Kundli/","/Kundli/index.html"].includes(location.pathname))return;
 window.addEventListener("message",event=>{
  if(event.origin!==host||event.source!==parent)return;
  if(event.data==="ohd-print-probe-v2")parent.postMessage("ohd-print-ready-v2",host);
  if(event.data==="ohd-print-channel-v2"&&event.ports.length===1)void connect(event.ports[0]);
 });
}
async function prepare(job){
 // Capture exactly the two printable subtrees, without the form, site navigation or analysis panels.
 const report=$("janma-patrika").outerHTML+$("patrika-detail").outerHTML;
 const css=await pageStyle();
 const source='<style>'+css+'</style></head><body><main><section id="results">'+report+'</section></main></body></html>';
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv},job.channel.key,new TextEncoder().encode(source));
 if(job===pending&&job.channel===connection&&job.isCurrent()){
  job.channel.port.postMessage("v2."+base64(iv)+"."+base64(new Uint8Array(cipher)));
 }else if(job===pending)finish("");
}
export function requestPrint(event,isCurrent){
 if(!connection){window.print();return;}
 if(!event.isTrusted||pending)return;
 const job={channel:connection,isCurrent};
 pending=job;
 job.timer=setTimeout(()=>{if(pending===job)finish(retry);},20000);
 $("print-kundli").disabled=true;
 $("print-font-status").textContent="जन्मपत्रिका तैयार हो रही है…";
 prepare(job).catch(()=>{if(pending===job)finish(retry);});
}
