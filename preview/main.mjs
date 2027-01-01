import {setupAppPrint,requestPrint} from "./app-print.mjs";
import * as astronomy from "astronomy-engine";
import {getAyanamsa} from "@ishubhamx/panchangam-js/dist/ephemeris/ayanamsa.js";
import {getRahuPosition} from "@ishubhamx/panchangam-js/dist/core/planetary.js";
import {createSphutaCore} from "../.provider/core/sphuta-v1.mjs";
import {createChartEngine} from "../src/chart-engine.mjs";
import {resolveBirthTime,selectBirthInstant,normalizeBirthClock} from "../src/birth-time.mjs";
import {analyzeDevotionalIndications} from "../src/devotional-guidance.mjs";
import {analyzeEclipseBirth} from "../src/eclipse-birth.mjs";
import {analyzeGandanta} from "../src/gandanta.mjs";
import {analyzeRemedyGuidance} from "../src/remedy-guidance.mjs";
import {analyzeNodeContext} from "../src/node-context.mjs";
import {analyzeRashiConjunctions} from "../src/rashi-conjunctions.mjs";
import {analyzeClassicalAsta} from "../src/classical-asta.mjs";
import {analyzeClassicalDoshas} from "../src/classical-doshas.mjs";
import {analyzeKartari} from "../src/kartari-yogas.mjs";
import {analyzeClassicalYogas} from "../src/classical-yogas.mjs";
import {analyzeBhavaContext,publicBhavaSummary} from "../src/bhava-context.mjs";
import {analyzeClassicalPlacements,LORDS as signLords} from "../src/graha-classical.mjs";
import {birthLunarLimbs,birthVara,birthLunarMonth} from "../src/birth-panchang.mjs";
import {birthSunriseDurations} from "../src/birth-sunrise-durations.mjs";
import {birthLunarEras} from "../src/birth-lunar-eras.mjs";
import {patrikaBirthProse,patrikaBirthClock} from "../src/patrika-language.mjs";
import {patrikaRegional} from "../src/patrika-regional.mjs";
import {patrikaAvakahada} from "../src/patrika-avakahada.mjs";
import {avakahadaFromMoon} from "../src/avakahada.mjs";
import {calculateSripati,sripatiPlacement} from "../src/sripati.mjs";
import {chartHouses,HOUSE_CENTERS,SHORT,southChartSigns,southBhavaHouses,PUBLIC_CHART_NAMES} from "../src/chart-layout.mjs";
import {RASHI} from "../src/kundli.mjs";
import {gocharaEpoch,buildGocharaSnapshot,previousGocharaDate} from "../src/gochara-epoch.mjs";
import {gocharaTiming,compareGocharaSnapshots} from "../src/gochara-change.mjs";
import {transitBoundaryReview} from "../src/gochara-boundary.mjs";
import {analyzeDailyGochara,analyzeDailyGocharaByRashi} from "../src/daily-gochara.mjs";
import {publicGocharaPhala} from "../src/public-gochara-phala.mjs";
import {ashtakavargaTransit} from "../src/ashtakavarga-transit.mjs";
import {calculateAshtakavarga,PLANETS as ASHTAKA_PLANETS} from "../src/ashtakavarga.mjs";
import {formatLongitude,formatDashaTime,freeDashaPeriods,formatRashiDms,formatCivilDate,formatBirthTime,formatBirthEntry,localBirthFormatter,formatGrahaDignity,formatPitriCheck} from "./display.mjs";
import {analyzeBirthSensitivity,summarizeBirthSensitivity} from "../src/birth-sensitivity.mjs";
import {conditionalDashaStotras} from "../src/dasha-stotra.mjs";
import {dashaDevotionalChoices} from "../src/dasha-devotion.mjs";
import {buildVimshottari,activeDashaPeriods,LORDS as dashaLords} from "../src/vimshottari.mjs";
import {nakshatraTimeBalance} from "../src/nakshatra-time-balance.mjs";
import {matchPlaces} from "../.provider/annual-tara-place-search.mjs";
import cityIndex from "../.provider/data/tara-india-places.json";
import {locations} from "../.provider/annual-tara-locations.mjs";
import {createPreviewTimeProvider} from "../src/preview-timescales.mjs";
import dut1Bytes from "../.provider/data/observed-dut1.bin";
import dut1Manifest from "../.provider/data/observed-dut1.json";
import earlyBytes from "../.provider/data/early-dut1.bin";
import earlyManifest from "../.provider/data/early-time.json";
import {permitPublicWidget} from "./public-host-guard.mjs";
if(!permitPublicWidget(window,document,"main","https://ourhindudharm.blogspot.com/p/janam-kundli.html"))throw new Error("Unauthorized Kundli host");
import ganeshaArtwork from "./patrika-ganesha-line.png.bin";
// Embedded original illustration; no external network request or text in the artwork.
document.getElementById("patrika-ganesha").src="data:image/png;base64,"+btoa(String.fromCharCode(...ganeshaArtwork));
const timeProvider=createPreviewTimeProvider(dut1Bytes,dut1Manifest,earlyBytes,earlyManifest);
const core=createSphutaCore(astronomy,{getAyanamsa,getRahuPosition});
const calculate=createChartEngine({astronomy,core});
const $=id=>document.getElementById(id);
// Allow the adjacent local civil date; the resolved UTC instant remains strictly checked.
$("date").max=timeProvider.endUtcExclusive.slice(0,10);
if($("birth-coverage"))$("birth-coverage").textContent="जन्मवर्ष 1900–"+new Date(Date.parse(timeProvider.endUtcExclusive)-1).getUTCFullYear();
const NAK=["अश्विनी","भरणी","कृत्तिका","रोहिणी","मृगशिरा","आर्द्रा","पुनर्वसु","पुष्य","आश्लेषा","मघा","पूर्वाफाल्गुनी","उत्तराफाल्गुनी","हस्त","चित्रा","स्वाती","विशाखा","अनुराधा","ज्येष्ठा","मूल","पूर्वाषाढ़ा","उत्तराषाढ़ा","श्रवण","धनिष्ठा","शतभिषा","पूर्वाभाद्रपद","उत्तराभाद्रपद","रेवती"];
const svgNS="http://www.w3.org/2000/svg";
function svg(tag,attrs={},text){
 const e=document.createElementNS(svgNS,tag);
 for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));
 if(text!==undefined)e.textContent=text;
 return e;
}
// Use actual SVG glyph bounds: Devanagari matras extend beyond the baseline.
function stackChartLabels(nodes,{top,bottom,left=2,right=398,center}){
 if(!nodes.length)return;
 const boxes=nodes.map(n=>n.getBBox());
 if(boxes.some(b=>!b.height))return; // A hidden chart will be laid out when displayed.
 const gap=2,total=boxes.reduce((sum,b)=>sum+b.height,0)+gap*(nodes.length-1);
 let cursor=Math.max(top,Math.min(bottom-total,center-total/2));
 for(const [i,n] of nodes.entries()){
  const b=boxes[i];
  n.setAttribute("y",String(Number(n.getAttribute("y"))+cursor-b.y));
  const dx=b.x<left?left-b.x:b.x+b.width>right?right-b.x-b.width:0;
  if(dx)n.setAttribute("x",String(Number(n.getAttribute("x"))+dx));
  cursor+=b.height+gap;
 }
}
function draw(target,chart,kind,houses=chartHouses(chart,kind)){
 const bhava=kind==="Sripati";
 const s=svg("svg",{viewBox:"0 0 400 400",role:"img","aria-label":bhava?"श्रीपति भाव चलित":"उत्तर भारतीय "+PUBLIC_CHART_NAMES[kind]});
 s.append(svg("rect",{x:1,y:1,width:398,height:398,fill:"#fff9ee",stroke:"#a8521a","stroke-width":2}));
 s.append(svg("path",{d:"M0 0L400 400M400 0L0 400M200 0L400 200L200 400L0 200Z",fill:"none",stroke:"#a8521a","stroke-width":1.5}));
 for(const h of houses){
  const [x,y]=HOUSE_CENTERS[h.house-1];
  const group=svg("g",bhava?{"data-house":h.house}:{"data-house":h.house,"data-rashi":h.rashi});
  group.append(svg("title",{},`भाव ${h.house}${bhava?"":", "+h.rashiName}: ${h.grahas.map(g=>g.name).join(", ")||"कोई ग्रह नहीं"}`));
  // Use larger, medium-bold Devanagari labels; keep crowded triangles readable.
  const side=x===33||x===367, top=y===33, bottom=y===367;
  const perRow=side?2:3, count=h.grahas.length;
  const rows=Math.ceil(count/perRow), font=count>4?18:22, step=count>4?21:25;
  const signY=rows===0?y:(top?(rows>=3?15:19):bottom?(rows>=3?337:rows===2?350:355):y-12-Math.max(0,rows-1)*step/2);
  group.append(svg("text",{x,y:signY,"data-rashi-label":"","text-anchor":"middle","font-size":18,fill:"#9b4d1a","font-weight":700},bhava?String(h.house):(h.house===1?(kind==="Chandra"?"चं ":"ल "):"")+h.rashi));
  for(let i=0;i<count;i+=perRow){
   const row=Math.floor(i/perRow);
   const baseline=signY+(rows>=3?20:23)+row*step;
   group.append(svg("text",{x,y:baseline,"data-graha-label":"","text-anchor":"middle","font-size":font,"font-weight":600,fill:"#38281b"},h.grahas.slice(i,i+perRow).map(g=>g.short).join(" ")));
  }
  s.append(group);
 }
 target.replaceChildren(s);
 for(const h of houses){
  const [x,y]=HOUSE_CENTERS[h.house-1],g=s.querySelector('[data-house="'+h.house+'"]');
  const nodes=[...g.querySelectorAll("text")];
  stackChartLabels(nodes,{top:3,bottom:397,center:y===33?38:y===367?362:y});
 }
}
function drawSouth(target,chart,kind,houses){
 const bhava=kind==="Sripati";
 const s=svg("svg",{viewBox:"0 0 400 400",role:"img","aria-label":bhava?"दक्षिण भारतीय शैली में श्रीपति भाव चलित":"दक्षिण भारतीय "+PUBLIC_CHART_NAMES[kind]});
 s.append(svg("rect",{x:1,y:1,width:398,height:398,fill:"#fff9ee",stroke:"#a8521a","stroke-width":2}));
 s.append(svg("rect",{x:100,y:100,width:200,height:200,fill:"#fffdf7",stroke:"#a8521a"}));
 s.append(svg("text",{x:200,y:190,"text-anchor":"middle","font-size":20,"font-weight":700,fill:"#803614"},bhava?"भाव चलित":PUBLIC_CHART_NAMES[kind]));
 s.append(svg("text",{x:200,y:216,"text-anchor":"middle","font-size":16,fill:"#705b45"},bhava?"श्रीपति":kind==="Chandra"?"चन्द्र लग्न":target.id.startsWith("patrika-")?RASHI[(kind==="D9"?chart.lagna.navamshaRashi:chart.lagna.rashi)-1]+" लग्न":kind));
 for(const h of bhava?southBhavaHouses(houses,chart.lagna.rashi):southChartSigns(chart,kind)){
  const [col,r]=h.cell,x=col*100,y=r*100;
  const g=svg("g",{"data-house":h.house,...(bhava?{}:{"data-rashi":h.rashi}),"data-cell":h.cell.join(",")});
  g.append(svg("title",{},(bhava?"":h.rashiName+" · ")+"भाव "+h.house+": "+(h.grahas.map(p=>p.name).join(", ")||"कोई ग्रह नहीं")));
  g.append(svg("rect",{x:x+1,y:y+1,width:98,height:98,fill:h.house===1?"#f8e4be":"#fff9ee",stroke:"#a8521a","stroke-width":1}));
  g.append(svg("text",{x:x+7,y:y+18,"font-size":18,"font-weight":700,fill:"#9b4d1a","data-rashi-label":""},String(bhava?h.house:h.rashi)));
  if(h.house===1&&!bhava)g.append(svg("text",{x:x+91,y:y+18,"text-anchor":"end","font-size":18,"font-weight":700,fill:"#803614","data-asc-label":""},kind==="Chandra"?"चं":"ल"));
  const count=h.grahas.length,perRow=3,font=count>6?18:22;
  for(let i=0;i<count;i+=perRow){
   g.append(svg("text",{x:x+50,y:y+43+Math.floor(i/perRow)*24,"text-anchor":"middle","font-size":font,"font-weight":600,fill:"#38281b","data-graha-label":""},h.grahas.slice(i,i+perRow).map(p=>p.short).join(" ")));
  }
  s.append(g);
 }
 target.replaceChildren(s);
 for(const g of s.querySelectorAll("[data-cell]")){
  const [col,row]=g.dataset.cell.split(",").map(Number),x=col*100,y=row*100;
  const headers=[...g.querySelectorAll("[data-rashi-label],[data-asc-label]")];
  const headerBottom=Math.max(y+22,...headers.map(n=>{const b=n.getBBox();return b.y+b.height;}));
  const nodes=[...g.querySelectorAll("[data-graha-label]")];
  // Keep headers fixed and fit the planet rows inside their own sign cell.
  stackChartLabels(nodes,{top:headerBottom+2,bottom:y+98,left:x+2,right:x+98,center:(headerBottom+y+100)/2});
 }
}
function renderChartStyle(chart){
 const south=$("chart-style").value==="south",drawChart=south?drawSouth:draw;
 drawChart($("d1"),chart,"D1");drawChart($("d9"),chart,"D9");
 const target=$("bhava-chart");
 if(target&&current?.bhavaHouses)drawChart(target,chart,"Sripati",current.bhavaHouses);
 renderExtraChart();
 $("chart-style-note").textContent=south?"राशियों के स्थान स्थिर हैं; ल = लग्न।":"भावों के स्थान स्थिर हैं; अंक राशि संख्या हैं।";
}
function renderExtraChart(){
 const kind=$("extra-chart-kind").value,figure=$("extra-chart-figure"),target=$("extra-chart");
 target.replaceChildren();figure.hidden=true;
 if(!current||!kind)return;
 try{
  $("extra-chart-title").textContent=PUBLIC_CHART_NAMES[kind]+(kind==="Chandra"?" · चन्द्र लग्न":" · "+kind);
  figure.hidden=false;
  ($("chart-style").value==="south"?drawSouth:draw)(target,current.chart,kind);
  $("extra-chart-status").textContent=kind==="Chandra"?"चन्द्रमा की जन्म राशि को प्रथम भाव माना गया है।":"पाराशरी वर्ग गणना; वर्ग का लग्न और ग्रह अलग-अलग स्फुट से निकाले गए हैं।";
 }catch(e){figure.hidden=true;target.replaceChildren();$("extra-chart-status").textContent="कुण्डली चित्र प्रदर्शित नहीं हो सका।";}
}
$("extra-chart-kind").addEventListener("change",()=>{$("extra-chart-status").textContent="";renderExtraChart();});
$("chart-style").addEventListener("change",()=>{if(current){renderChartStyle(current.chart);renderJanmaPatrika(...(current.patrikaContext??[]));}});
function syncChartZoomHint(){
 const zoom=$("chart-zoom").getAttribute("aria-pressed")==="true";
 const overflow=zoom&&[...$("results").querySelectorAll(".chart-viewport")].some(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+1);
 $("chart-zoom-note").hidden=!overflow;
}
if(typeof ResizeObserver==="function"){
 const zoomObserver=new ResizeObserver(syncChartZoomHint);
 zoomObserver.observe($("results"));
}
window.addEventListener("resize",syncChartZoomHint);
$("chart-zoom").addEventListener("click",()=>{
 const zoom=$("chart-zoom").getAttribute("aria-pressed")!=="true";
 $("results").classList.toggle("large-charts",zoom);
 $("chart-zoom").setAttribute("aria-pressed",String(zoom));
 $("chart-zoom").textContent=zoom?"सामान्य आकार":"बड़ा चित्र देखें";
 syncChartZoomHint();
});

function render(chart){
 $("results").hidden=false;
 renderChartStyle(chart);
 const moon=chart.graha.find(g=>g.id==="Moon");
 $("summary").textContent=$("place").value.trim()||"चयनित जन्मस्थान";
 const identity=[["लग्न",RASHI[chart.lagna.rashi-1]],["जन्म राशि",moon.rashiName],["जन्म नक्षत्र",NAK[moon.nakshatra-1]+" · चरण "+moon.pada],["नवांश लग्न",RASHI[chart.lagna.navamshaRashi-1]],["लग्न नक्षत्र",NAK[chart.lagna.nakshatra-1]+" · चरण "+chart.lagna.pada]];
 $("birth-identity").replaceChildren(...identity.map(([label,value])=>{
  const item=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");
  dt.textContent=label;dd.textContent=value;item.append(dt,dd);return item;
 }));
 const astaById=new Map(analyzeClassicalAsta(chart).map(a=>[a.id,a]));
 const astaLabels={asta:"अस्त","not-asta":"अनस्त",boundary:"अस्त सीमा",indeterminate:"स्थिति स्पष्ट नहीं"};
 const rows=chart.graha.map(g=>{
  const tr=document.createElement("tr");
  for(const v of [g.name,g.rashiName,formatRashiDms(g.longitude),NAK[g.nakshatra-1],g.pada,g.navamshaRashiName,g.retrograde===null?"—":g.retrograde?"वक्री":"मार्गी"]){
   const td=document.createElement("td");td.textContent=v;tr.append(td);
  }
  tr.children[2].title="निरयण देशान्तर: "+formatLongitude(g.longitude)+"°";
  const a=astaById.get(g.id);
  if(a){
   const td=tr.lastElementChild,label=el("span"," · "+astaLabels[a.status]);
   label.dataset.asta=a.status;
   td.append(label);
   td.title="सूर्य से देशान्तर का अन्तर: "+a.separationDegrees.toFixed(4)+"°; अस्तांश सीमा: "+a.possibleLimitsDegrees.join(" / ")+"°";
  }
  return tr;
 });
 $("grahas").replaceChildren(...rows);
 $("lagna-degree").textContent="लग्न स्फुट: "+RASHI[chart.lagna.rashi-1]+" "+formatRashiDms(chart.lagna.longitude);
 const entries=[[+new Date(chart.utc)<Date.UTC(1961,0,1)?"ऐतिहासिक सार्वत्रिक समय (UT1 अनुमान)":"UTC जन्मक्षण",chart.utc],["अयनांश (°)",chart.frames.ayanamsaDegrees.toFixed(6)],["TT − आधार समय (सेकंड)",chart.ttMinusUtcSeconds],["UT1 − आधार समय (सेकंड)",chart.frames.ut1MinusUtcSeconds],["समयमान का आधार",chart.frames.timeSource],["भाव पद्धति","राशि आधारित (whole sign)"],["इंजन",chart.provenance?.version??"draft"],["लग्न स्फुट (°)",formatLongitude(chart.lagna.longitude)],["अयनांश पद्धति","लाहिड़ी (चित्रापक्ष)"],["राहु-केतु",chart.nodeModel==="Mean"?"मध्यम":"स्पष्ट"],["निरयण ग्रह देशान्तर (0–360°)",chart.graha.map(g=>g.name+" "+formatLongitude(g.longitude)+"°").join(" · ")]];
 $("details").replaceChildren(...entries.flatMap(([k,v])=>{const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=k;dd.textContent=v;return [dt,dd]}));
 $("results").hidden=false;
}


let current=null;
// Begin loading before birth calculation, including the weights used on the
// Sanskrit cover and SVGs. A FontFaceSet.ready promise alone can also resolve
// after a failed download, so require the actual named face to be loaded.
const printFontSample="श्रीगणेशाय नमः जन्म कुण्डली शुक्र क्र रौद्र सिद्धार्थी क्ष त्र ज्ञ ऋ ष्ट";
const printFontSpecs=[400,500,600,650,700].map(w=>w+' 18px "OHD Devanagari"');
let printFontReady=false;
async function preparePrintFont(){
 const button=$("print-kundli"),status=$("print-font-status");
 button.disabled=true;
 button.dataset.fontState="loading";
 status.textContent="देवनागरी फ़ॉन्ट लोड हो रहा है।";
 try{
  if(!document.fonts)throw Error("Font loading API unavailable");
  const faces=await Promise.all(printFontSpecs.map(spec=>document.fonts.load(spec,printFontSample)));
  await document.fonts.ready;
  if(!faces.every(list=>list.length>0&&list.every(face=>face.status==="loaded"))||
     !printFontSpecs.every(spec=>document.fonts.check(spec,printFontSample)))throw Error("Print font unavailable");
  if(current&&!$("results").hidden){
   // Chart text placement uses getBBox; repeat measurements with the actual face.
   renderChartStyle(current.chart);renderPatrikaCharts();
  }
  printFontReady=true;
  button.dataset.fontState="ready";button.disabled=false;status.textContent="";
 }catch{
  printFontReady=false;button.dataset.fontState="error";
  status.textContent="देवनागरी फ़ॉन्ट नहीं लोड हुआ। इंटरनेट जाँचकर पृष्ठ दोबारा खोलें; सही फ़ॉन्ट के बिना PDF नहीं बनेगी।";
 }
}
// The eventual print call must remain synchronous with a real mobile/iframe
// gesture; do not await a font promise inside window.print's click handler.
setupAppPrint();
$("print-kundli").addEventListener("click",event=>{
 if(!printFontReady||!current||$("results").hidden)return;
 if(!printFontSpecs.every(spec=>document.fonts.check(spec,printFontSample)))return;
 const birth=current;
 renderPatrikaPeriod(new Date());
 requestPrint(event,()=>birth===current&&!$("results").hidden);
});
window.addEventListener("beforeprint",()=>renderPatrikaPeriod(new Date()));
void preparePrintFont();
function inPreviewRange(utc){
 return +utc>=Date.parse(timeProvider.firstUtc)&&+utc<Date.parse(timeProvider.endUtcExclusive);
}
function computePreview(utc,observer,nodeModel,speed=false){
 const time=timeProvider.at(utc);
 return calculate({utc,...time,observer,nodeModel,speed});
}
const featureLabels={lagnaRashi:"लग्न राशि",lagnaNavamsha:"लग्न नवांश",moonRashi:"जन्म राशि",moonNakshatra:"जन्म नक्षत्र",moonPada:"नक्षत्र चरण",moonNavamsha:"चन्द्र नवांश"};
const statusLabels={"variation-observed":"परिवर्तन मिला","no-variation-observed":"जाँचे गए समय में स्थिर","unavailable":"परिणाम उपलब्ध नहीं"};
const bhavaNames=["","प्रथम","द्वितीय","तृतीय","चतुर्थ","पंचम","षष्ठ","सप्तम","अष्टम","नवम","दशम","एकादश","द्वादश"];
const lordLabels={Sun:"सूर्य",Moon:"चन्द्र",Mars:"मंगल",Mercury:"बुध",Jupiter:"गुरु",Venus:"शुक्र",Saturn:"शनि",Rahu:"राहु",Ketu:"केतु"};
function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
function row(values){const tr=el("tr");for(const v of values)tr.append(el("td",v));return tr;}
function makeTable(headers,rows){
 const wrap=el("div");wrap.className="table-wrap";
 const t=el("table"),head=el("thead"),h=el("tr"),body=el("tbody");
 for(const label of headers){const th=el("th",label);th.scope="col";h.append(th);}
 head.append(h);body.append(...rows);t.append(head,body);wrap.append(t);return wrap;
}
function resetFeature(key){$(key+"-output").replaceChildren();$(key+"-status").textContent="";}
$("devotion-run").addEventListener("click",()=>{
 resetFeature("devotion");if(!current)return;
 try{
  const results=analyzeDevotionalIndications(current.chart),out=$("devotion-output");
  const grouped=new Map();
  for(const r of results)for(const v of [...r.indications,...r.jaiminiIndications]){
   if(!grouped.has(v.id))grouped.set(v.id,{name:v.name,reasons:[]});
   grouped.get(v.id).reasons.push(r.count+" कारक मत: "+v.required.map(id=>lordLabels[id]).join(" एवं ")+" · "+v.source);
  }
  for(const v of grouped.values()){
   const d=el("details");d.append(el("summary",v.name),el("p","श्रद्धानुसार नामस्मरण या सुलभ स्तोत्रपाठ कर सकते हैं।"));
   for(const reason of v.reasons)d.append(el("p",reason));
   out.append(d);
  }
  const pending=results.filter(r=>r.status==="ambiguous");
  if(pending.length)out.append(el("p",pending.map(r=>r.count).join(" और ")+" कारक मत में दो या अधिक ग्रहों के अंश लगभग समान हैं। इसलिए इन आधारों पर इष्टदेवता का निर्णय नहीं किया गया।"));
  if(!grouped.size&&pending.length<results.length)out.append(el("p","जिन मतों में आत्मकारक स्पष्ट है, उनके नियमों से कोई विशिष्ट देवता-संकेत नहीं मिला। अपनी उपासना जारी रख सकते हैं।"));
  const basis=el("details");basis.append(el("summary","कारकांश एवं शास्त्रीय आधार"));
  const label=status=>status==="indications"?"संकेत प्राप्त":status==="ambiguous"?"स्पष्ट निष्कर्ष नहीं":"निर्दिष्ट शर्त नहीं मिली";
  for(const r of results){
   if(r.status==="ambiguous"){basis.append(el("p",r.count+" कारक मत: आत्मकारक के अंश लगभग समान हैं — "+r.tied.map(id=>lordLabels[id]).join(", ")));continue;}
   basis.append(el("p",r.count+" कारक मत: आत्मकारक "+lordLabels[r.atmakaraka.id]+"; कारकांश "+RASHI[r.karakamsha-1]+"; नवांश (D9) में कारकांश से द्वादश राशि "+RASHI[r.twelfth-1]+" — स्थित ग्रह: "+(r.occupants.map(id=>lordLabels[id]).join(", ")||"कोई नहीं")+"।"));
   basis.append(el("p",r.count+" कारक मत — पाराशरी: "+label(r.status)+"; जैमिनि (तत्त्वदर्श): "+label(r.jaiminiStatus)+"।"));
  }
  basis.append(el("p","बृहत्पाराशर होराशास्त्र 32.1–5 तथा 33.68–72 (अन्य पाठ में अध्याय 34)। यह द्वादश राशि आत्मकारक के नवांश (कारकांश) से है, सामान्य जन्म या नवांश लग्न से नहीं। जैमिनिसूत्र 1.2.72–79 (तत्त्वदर्श व्याख्या) के संकेत अलग हैं। उदाहरणतः पाराशरी गौरी-संकेत के लिए चन्द्र–केतु साथ चाहिए, जबकि इस जैमिनि मत में चन्द्र पर्याप्त है। बुध–शनि दोनों का योग लिया गया है, अकेला बुध पर्याप्त नहीं।"));
  out.append(basis,el("p","कुलदेवता, गुरु-प्रदत्त उपासना तथा अपनी श्रद्धा यथावत रखें।"));
  $("devotion-status").textContent="सात एवं आठ चरकारक पद्धतियों से पाराशरी और जैमिनि मत अलग-अलग; उपासना का चयन आपका है।";
 }catch(e){resetFeature("devotion");$("devotion-status").textContent="इष्टदेवता विचार अभी प्रदर्शित नहीं हो सका। कृपया पुनः प्रयास करें।";}
});
function currentGandanta(){
 const {chart,observer,zone}=current;
 return analyzeGandanta({chart,sampleAt:(date,kind)=>{
  const t=timeProvider.at(date);
  const longitude=kind==="lagna"?(+date===Date.parse(chart.utc)?chart.lagna.longitude:computePreview(date,observer,chart.nodeModel,false).lagna.longitude):core.at(date,t.ttMinusUtcSeconds).angle(kind==="moon"?"Nakshatra":"Tithi");
  return {longitude,ttMinusUtcSeconds:t.ttMinusUtcSeconds};
 }});
}
$("dosha-run").addEventListener("click",()=>{
 resetFeature("dosha");if(!current)return;
 try{
  const {mangala:m,pitri}=analyzeClassicalDoshas(current.chart),out=$("dosha-output");
  const status={"absent":"पाराशरी नियम के अनुसार नहीं",exception:"परिहार विद्यमान","conditions-match":"पाराशरी नियम के अनुसार है",indeterminate:"स्पष्ट निष्कर्ष नहीं"};
  const d=el("details");const other=m.popularScreen.filter(g=>g.flag);d.append(el("summary","मांगलिक दोष — "+status[m.status]+(other.length&&m.status==="absent"?" · अन्य पद्धति में विचारणीय": "")),el("p","लग्न से मंगल "+bhavaNames[m.house]+" राशि-भाव में है।"));
  if(m.benefics.length)d.append(el("p","शुभ संबंध: "+m.benefics.map(g=>lordLabels[g.id]+" ("+[g.conjunction?"युति":null,g.aspect?"पूर्ण दृष्टि":null].filter(Boolean).join(" एवं ")+")").join(", ")));
  const refs={lagna:"लग्न",moon:"चन्द्र",venus:"शुक्र"};
  d.append(el("p","छह-भाव पद्धति (अलग विचार): "+m.popularScreen.map(g=>refs[g.base]+" से "+bhavaNames[g.house]+" भाव — "+(g.flag?"विचारणीय":"नहीं")).join("। ")+"।"),el("p",m.scope),el("p","प्रमाण: "+m.source));out.append(d);
  const p=el("details"),matches=pitri.rules.filter(r=>r.status==="conditions-match"),unknown=pitri.rules.some(r=>r.status==="indeterminate");
  p.append(el("summary","पितृदोष — "+(matches.length?"शास्त्रीय संयोजन विद्यमान":unknown?"स्पष्ट निष्कर्ष नहीं":"इन दो नियमों के अनुसार नहीं")));
  for(const rule of pitri.rules){
   p.append(el("h4",rule.source));
   const ul=el("ul");for(const check of rule.checks)ul.append(el("li",check.label+" — "+formatPitriCheck(check,rule.status)));p.append(ul);
  }
  p.append(el("p",pitri.scope));out.append(p);
  const gandanta=currentGandanta(),g=el("details"),gm=gandanta.gandamula;
  const gUncertain=gandanta.rules.some(r=>r.status==="boundary"||r.status==="unavailable");
  g.append(el("summary","गण्डमूल एवं गण्डान्त — "+("गण्डमूल "+(gm.member?"है":"नहीं है")+"; गण्डान्त "+(gandanta.rules.some(r=>r.status==="present")?"है":gUncertain?"स्पष्ट निष्कर्ष नहीं":"नहीं है"))),el("p","जन्म नक्षत्र: "+NAK[gm.nakshatra-1]+" · चरण "+gm.pada+" — "+(gm.member?"गण्डमूल नक्षत्र समूह में":"गण्डमूल नक्षत्र समूह में नहीं")));
  const names={tithi:"तिथि गण्डान्त",nakshatra:"नक्षत्र गण्डान्त",lagna:"लग्न गण्डान्त",abhuktamula:"अभुक्तमूल"};
  const states={present:"है",absent:"नहीं है",boundary:"समय-सीमा के निकट",unavailable:"परिणाम उपलब्ध नहीं"};
  const fmt=new Intl.DateTimeFormat("hi-IN",{timeZone:current.zone,day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
  for(const rule of gandanta.rules){
   g.append(el("h4",names[rule.id]+" — "+states[rule.status]),el("p","सन्धि से पूर्व "+rule.beforeMinutes+" मिनट एवं पश्चात् "+rule.afterMinutes+" मिनट।"));
   if(rule.junctionMs!==null)g.append(el("p","गणितीय सन्धि (स्थानीय समय): "+fmt.format(new Date(rule.junctionMs))));
   g.append(el("p","प्रमाण: "+rule.source));
  }
  g.append(el("p",gm.convention),el("p",gandanta.scope));out.append(g);
  const eclipse=analyzeEclipseBirth({chart:current.chart,observer:current.observer,astronomy}),e=el("details");
  const eclipseStates=[eclipse.solar.status,eclipse.lunar.status];
  e.append(el("summary","ग्रहणजन्म विचार — "+(eclipseStates.includes("present")?"दृश्य ग्रहणकाल में जन्म":eclipseStates.some(s=>s!=="absent")?"विस्तार देखें":"ग्रहणकाल में जन्म नहीं")));
  const es={present:"ग्रहणकाल एवं मानक क्षितिज की शर्त मिली",absent:"ग्रहणकाल की शर्त नहीं मिली","below-horizon":"ग्रहणकाल, परन्तु खगोलीय पिण्ड क्षितिज के नीचे",boundary:"समय अथवा क्षितिज की सीमा के निकट",unavailable:"गणना उपलब्ध नहीं"};
  for(const [label,r] of [["सूर्यग्रहण",eclipse.solar],["चन्द्रग्रहण (मुख्य छाया)",eclipse.lunar]]){
   e.append(el("h4",label+" — "+es[r.status]));
   if(Number.isFinite(r.startMs)&&Number.isFinite(r.endMs))e.append(el("p","गणितीय संपर्क (स्थानीय समय, मानक मॉडल): "+fmt.format(new Date(r.startMs))+" से "+fmt.format(new Date(r.endMs))+"।"));
   if(r.penumbral&&r.status==="absent")e.append(el("p","उपच्छाया काल अलग है; मुख्य छाया की शर्त नहीं मिली।"));
  }
  e.append(el("p",eclipse.scope),el("p","प्रमाण: "+eclipse.source),el("p","ग्रहण की स्थानीय दृश्यता स्थान के क्षितिज और भौगोलिक स्थिति के अनुसार अलग हो सकती है।"));out.append(e);
  const nc=analyzeNodeContext(current.chart),nd=el("details");
  nd.append(el("summary","राहु–केतु की स्थिति एवं ग्रहयुति"));
  for(const n of nc.placements)nd.append(el("p",lordLabels[n.id]+" — "+bhavaNames[n.house]+" राशि-भाव, "+RASHI[n.rashi-1]+" राशि। (भावाश्रयफल: "+n.source+")"));
  const rr=nc.rahuDashaRule,rs={absent:"षष्ठ, अष्टम अथवा द्वादश भाव की शर्त नहीं मिली",exception:"शुभ दृष्टि/युति का शास्त्रोक्त अपवाद मिला",indeterminate:"शुभ संबंध स्पष्ट नहीं","conditions-match":"राहु की अपनी दशा के लिए निर्दिष्ट कष्ट-सूचक शर्त मिली"};
  nd.append(el("h4","राहु की अपनी दशा का नियम — "+rs[rr.status]));
  const relationText=r=>lordLabels[r.id]+" ("+[r.conjunction?"युति":null,r.aspect?"पूर्ण दृष्टि":null].filter(Boolean).join(" एवं ")+")";
  if(rr.benefics.length)nd.append(el("p","शुभ संबंध: "+rr.benefics.map(relationText).join(", ")));
  if(rr.uncertain.length)nd.append(el("p","जिन संबंधों का स्पष्ट वर्गीकरण नहीं हुआ: "+rr.uncertain.map(relationText).join(", ")));
  nd.append(el("p",rr.scope),el("p","प्रमाण: "+rr.source));
  const groups=analyzeRashiConjunctions(current.chart).groups;
  const conjunctions=el("section");conjunctions.id="rashi-conjunctions";
  conjunctions.append(el("h4","सभी राशिगत ग्रहयुतियाँ"));
  if(!groups.length)conjunctions.append(el("p","एक राशि में दो या अधिक ग्रह नहीं हैं।"));
  for(const group of groups){
   conjunctions.append(el("h5",RASHI[group.rashi-1]+" — "+group.grahas.map(id=>lordLabels[id]).join(", ")));
   const ul=el("ul");for(const pair of group.pairs)ul.append(el("li",lordLabels[pair.a]+"–"+lordLabels[pair.b]+" · "+pair.separationDegrees.toFixed(4)+"°"));
   conjunctions.append(ul);
  }
  conjunctions.append(el("p","एक राशि में स्थित ग्रहों का समूह; योग, अस्तत्व और ग्रहयुद्ध का निर्णय अलग है।"));
  nd.append(conjunctions);
  const pairs=nc.conjunctions.filter(x=>x.sameSign);
  if(pairs.length)nd.append(el("h4","राहु–केतु की युतियों में शुभ संबंध"));
  for(const x of pairs){
   nd.append(el("p",lordLabels[x.graha]+"–"+lordLabels[x.node]+": "+(x.sameSign?"एक राशि में":"अलग राशियों में")+"; अंशात्मक अंतर "+x.separationDegrees.toFixed(4)+"°।"));
   if(x.sameSign){
    const a=x.grahaRelations.filter(r=>r.nature==="benefic"),b=x.nodeRelations.filter(r=>r.nature==="benefic");
    nd.append(el("p",lordLabels[x.graha]+" के शुभ संबंध: "+(a.map(relationText).join(", ")||"इस पद्धति में नहीं मिले")+"। "+lordLabels[x.node]+" के शुभ संबंध: "+(b.map(relationText).join(", ")||"इस पद्धति में नहीं मिले")+"।"));
   }
  }
  nd.append(el("p",nc.scope));
  if(nc.worship)nd.append(el("h4","सुलभ स्तोत्रात्मक उपासना"),el("p",nc.worship.name+" — संबंधित श्लोक: "+nc.worship.verses.map(x=>lordLabels[x.id]+" ("+x.verse+")").join(", ")+"।"),el("p",nc.worship.scope));
  out.append(nd);
  $("dosha-status").textContent="पारंपरिक ग्रह-संयोजन और उनके अपवाद; विवाह, आयु या सन्तान का निश्चित फलादेश नहीं।";
 }catch(e){resetFeature("dosha");$("dosha-status").textContent="दोष-विचार अभी प्रदर्शित नहीं हो सका। कृपया पुनः प्रयास करें।";}
});
$("classical-yogas-run").addEventListener("click",()=>{
 resetFeature("classical-yogas");if(!current)return;
 try{
  const result=analyzeClassicalYogas(current.chart),out=$("classical-yogas-output");
  const applicable=result.rules.filter(v=>v.status!=="absent");
  const labels={lagna:"लग्न से",moon:"चन्द्र से"};
  for(const group of [["favorable","शुभ योग"],["challenging","अशुभ योग"]]){
   const entries=applicable.filter(v=>v.nature===group[0]&&v.status==="present");
   if(!entries.length)continue;
   const section=el("section");section.className="yoga-group";section.append(el("h4",group[1]));
   for(const v of entries){
    const d=el("details"),summary=el("summary",v.name);d.append(summary,el("p",v.meaning+"।"));
    const e=v.evidence;
    const reason=v.group==="mahapurusha"?v.bases.map(x=>labels[x]).join(" एवं ")+" केन्द्र में "+(e.exalted?"उच्च राशि":"स्वराशि")+" में "+lordLabels[e.graha]:v.group==="lunar"?["चन्द्र से द्वितीय: "+(e.second.map(id=>lordLabels[id]).join(", ")||"कोई पात्र ग्रह नहीं"),"चन्द्र से द्वादश: "+(e.twelfth.map(id=>lordLabels[id]).join(", ")||"कोई पात्र ग्रह नहीं")].join("। ")+"।":"गुरु से चन्द्रमा "+bhavaNames[e.moonFromJupiter]+" भाव में।";
    d.append(el("p",reason),el("p",v.scope),el("p","प्रमाण: "+v.source));section.append(d);
   }
   out.append(section);
  }
  const cancelled=applicable.filter(v=>v.status==="cancelled");
  if(cancelled.length){
   const section=el("section");section.className="yoga-group";section.append(el("h4","योग के अपवाद"));
   for(const v of cancelled){const d=el("details");d.append(el("summary",v.name+" — नहीं बनता"),el("p",v.exception),el("p","प्रमाण: "+v.source));section.append(d);}
   out.append(section);
  }
  const uncertain=applicable.filter(v=>v.status==="indeterminate");
  if(uncertain.length){
   const section=el("section");section.className="yoga-group";section.append(el("h4","मतभेद"));
   for(const v of uncertain){const d=el("details");d.append(el("summary",v.name+" — मतभेद"),el("p",v.review),el("p","प्रमाण: "+v.source));section.append(d);}
   out.append(section);
  }
  if(result.neechaBhanga.length){
   const section=el("section");section.className="yoga-group";section.id="neecha-bhanga-results";section.append(el("h4","नीच ग्रह एवं नीचभंग विचार"));
   for(const v of result.neechaBhanga){
    const name=lordLabels[v.graha],d=el("details");
    d.append(el("summary",name+" — "+(v.status==="present"?"नीचभंग राजयोग की शर्त मिली":"परीक्षित नीचभंग शर्त नहीं मिली")),el("p",name+" "+RASHI[v.rashi-1]+" राशि में है।"));
    for(const r of v.conditions){
     const text=r.id==="mutual-kendra"?r.lords.map(id=>lordLabels[id]).join(" एवं ")+" परस्पर केन्द्र में हैं।":r.id==="dispositor-aspect"?lordLabels[r.lord]+" की "+r.distance+"वीं पूर्ण राशिगत दृष्टि नीच ग्रह पर है।":(r.id==="neecha-lord-kendra"?"नीच राशि का स्वामी ":"ग्रह की उच्च राशि का स्वामी ")+lordLabels[r.lord]+" "+r.bases.map(x=>labels[x]).join(" एवं ")+" केन्द्र में है।";
     d.append(el("p",text+" ("+r.source+")"));
    }
    if(!v.conditions.length)d.append(el("p","इन नियमों के आधार पर यह योग नहीं बनता।"));
    d.append(el("p",v.scope));section.append(d);
   }
   out.append(section);
  }
  const kartari=analyzeKartari(current.chart);
  if(["shubha","papa","mixed"].includes(kartari.status)){
   const section=el("section");section.className="yoga-group";section.id="kartari-results";
   section.append(el("h4","कर्तरी योग विचार"));
   const d=el("details"),names={benefic:"शुभ",malefic:"पाप",uncertain:"स्पष्ट निर्णय नहीं"};
   d.append(el("summary",kartari.status==="shubha"?"शुभकर्तरी योग":kartari.status==="papa"?"पापकर्तरी योग":"मिश्रित कर्तरी स्थिति"));
   for(const [label,side] of [["लग्न से द्वितीय",kartari.second],["लग्न से द्वादश",kartari.twelfth]]){
    d.append(el("p",label+": "+side.map(g=>lordLabels[g.id]+" ("+names[g.nature]+")").join(", ")));
   }
   if(kartari.status==="mixed")d.append(el("p","दोनों ओर एक ही प्रकार के ग्रह नहीं हैं; शुद्ध शुभ अथवा पापकर्तरी नहीं बताई गई है।"));
   else d.append(el("p",kartari.status==="shubha"?"पारंपरिक विचार में अनुकूल परिवेश का संकेत।":"पारंपरिक विचार में बाधाओं का संकेत; यह निश्चित प्रतिकूल परिणाम नहीं है।"));
   d.append(el("p",kartari.scope),el("p","प्रमाण: "+kartari.source));section.append(d);out.append(section);
  }
  if(!applicable.length&&!result.neechaBhanga.length&&kartari.status==="absent")out.append(el("p","इन शास्त्रीय नियमों के अनुसार यह योग नहीं बनता।"));
  $("classical-yogas-status").textContent="फलदीपिका एवं बृहज्जातक के चुनिंदा योग।";
 }catch(e){resetFeature("classical-yogas");$("classical-yogas-status").textContent="योग-विचार अभी प्रदर्शित नहीं हो सका। कृपया पुनः प्रयास करें।";}
});
$("bhava-context-run").addEventListener("click",()=>{
 resetFeature("bhava-context");if(!current)return;
 try{
  const result=analyzeBhavaContext(current.chart),out=$("bhava-context-output");
  for(const h of publicBhavaSummary(result)){
   const d=el("section");d.className="yoga-group";
   d.append(el("h4",h.topic),el("p",bhavaNames[h.house]+" भाव के स्वामी "+lordLabels[h.lord]+" "+bhavaNames[h.lordHouse]+" राशि-भाव में हैं।"),el("p",h.supportiveRelation?"शुभ ग्रह अथवा भावेश का अनुकूल संबंध मिला।":"इस विशेष शुभ संबंध का योग नहीं है।"));
   out.append(d);
  }
  $("bhava-context-status").textContent="पाराशरी भाव-विवेक का संक्षिप्त विचार (पूर्ण भावबल नहीं)।";
 }catch(e){resetFeature("bhava-context");$("bhava-context-status").textContent="भाव-विचार अभी प्रदर्शित नहीं हो सका। कृपया पुनः प्रयास करें।";}
});
$("graha-classical-run").addEventListener("click",()=>{
 resetFeature("graha-classical");if(!current)return;
 try{
  const values=analyzeClassicalPlacements(current.chart);
  const rows=values.map(v=>{
   const dignity=formatGrahaDignity(v);
   const aspects=v.aspects?v.aspects.map(a=>a.targetHouse+" ("+RASHI[a.targetRashi-1]+")").join(", "):"—";
   return row([v.name,dignity,v.relationship?.label??"—",aspects]);
  });
  const out=$("graha-classical-output");
  out.append(makeTable(["ग्रह","राशिगत स्थिति","राशि स्वामी से पंचधा मैत्री","दृष्टि वाले भाव (राशि)"],rows));
  const source=el("details");
  source.append(el("summary","शास्त्रीय आधार एवं पद्धति"),el("p","बृहज्जातक 1.6, 1.13–14 तथा 2.13 के अनुसार राशि-स्वामित्व, उच्च-नीच राशि, वर्गोत्तम और पूर्ण ग्रहदृष्टि। ये राशिगत स्थितियाँ हैं, षड्बल की गणना नहीं। राहु-केतु की विवादित उच्च-नीच और दृष्टि नहीं जोड़ी गई हैं। मूलत्रिकोण और पंचधा मैत्री बृहत्पाराशर होराशास्त्र 3.51–58 के अनुसार हैं। शुक्र के लिए पाराशरी 0–15° तुला का मत लिया है; फलदीपिका में 0–5° का भिन्न मत है। मूलत्रिकोण और उच्च राशि अलग संकेत हैं; मैत्री ग्रह से राशि स्वामी की ओर है।"));
  out.append(source);
  $("graha-classical-status").textContent="राशि कुण्डली (D1) के आधार पर ग्रहों की पूर्ण दृष्टि का विचार।";
 }catch(e){resetFeature("graha-classical");$("graha-classical-status").textContent="ग्रह-विचार अभी प्रदर्शित नहीं हो सका। कृपया पुनः प्रयास करें।";}
});
// The first print page is real text and actual chart SVGs, never a raster
// form or a second independent calculation. Personal fields remain local.
function renderPatrikaCharts(){
 if(!current)return;
 const panels=[$("janma-patrika"),$("patrika-detail")];
 for(const panel of panels)panel.classList.add("patrika-measuring");
 try{
  const drawChart=$("chart-style").value==="south"?drawSouth:draw;
  drawChart($("patrika-d1"),current.chart,"D1");
  drawChart($("patrika-chandra"),current.chart,"Chandra");
  drawChart($("patrika-d9"),current.chart,"D9");
  const target=$("patrika-bhava");
  try{
   drawChart(target,current.chart,"Sripati",bhavaData().houses);
  }catch{
   target.replaceChildren(el("p","इस जन्मस्थान पर भावचलित की गणना उपलब्ध नहीं है।"));
  }
 }finally{for(const panel of panels)panel.classList.remove("patrika-measuring");}
}
function renderJanmaPatrika(p=null,vara=null,masa=null,durations=null,eras=null){
 if(!current)return;
 current.patrikaContext=[p,vara,masa,durations,eras];
 const {chart,entry,place,patrikaName,patrikaGotra,patrikaFather,patrikaMother}=current;
 // Use a more space-efficient print header for unusually long optional details.
 const printPlace=selectedCity==="example"?"पिथौरागढ़":place;
 const longPlace=printPlace.length>32;
 const compact=longPlace||[patrikaName,patrikaGotra,patrikaFather,patrikaMother].some(v=>v.length>22);
 $("janma-patrika").classList.toggle("patrika-compact",compact);
 const moon=chart.graha.find(g=>g.id==="Moon");
 let av=null;try{av=patrikaAvakahada(moon);}catch{/* retain chart even at an unreviewed sector edge */}
 const regional=patrikaRegional({style:$("chart-style").value,masa,eras});
 $("patrika-panchang").textContent=patrikaBirthProse({month:regional.month,p,vara,nakshatra:moon.nakshatra,pada:moon.pada});
 const fields=[
  ...(longPlace?[["जन्मस्थानम्",printPlace]]:[]),
  ["नाम",patrikaName],...(patrikaGotra?[["गोत्रम्",patrikaGotra]]:[]),
  ...(patrikaFather?[["पितुः नाम",patrikaFather]]:[]),...(patrikaMother?[["मातुः नाम",patrikaMother]]:[]),
  ["जन्मदिनाङ्कः",entry.date.split("-").reverse().join("-")],
  ["जन्मसमयः",patrikaBirthClock(entry.time)],...(!longPlace?[["जन्मस्थानम्",printPlace||"—"]]:[]),
  ["विक्रमसंवत्",eras?.available?eras.vikram:"—"],["शकाब्दः (चान्द्रः)",eras?.available?eras.shaka:"—"],
  ["संवत्सरः",regional.samvatsara??"—"],
  ["लग्नम्",RASHI[chart.lagna.rashi-1]],["लग्नेशः",lordLabels[signLords[chart.lagna.rashi-1]]],["जन्मराशिः",moon.rashiName],
  ["राशीशः",lordLabels[signLords[moon.rashi-1]]],
  ...["dinamana","ratrimana","ishtakala"].map((key,i)=>[["दिनमानम्","रात्रिमानम्","इष्टकालः"][i],durations?.available?durations[key].ghati+" घटी "+durations[key].pala+" पल":"—"]),
  ["नामाक्षरम्",av?.nameSyllable??"—"],["योनिः",av?.yoni??"—"],["गणः",av?.gana??"—"],["नाडी",av?.nadi??"—"],["राशिवर्णः",av?.rashiVarna??"—"],["वश्यम्",av?.vashya??"—"],["नामाक्षरवर्गः",av?.nameVarga??"—"]
 ];
 $("patrika-values").replaceChildren(...fields.map(([label,value])=>{
  const d=el("div");if(longPlace&&label==="जन्मस्थानम्")d.className="patrika-long-place";if(label==="नाम")d.className="patrika-name-field";d.append(el("dt",label),el("dd",String(value)));return d;
 }));
 renderPatrikaDetails(moon,durations);
 renderPatrikaCharts();
}
function fillDetails(id,fields){
 $(id).replaceChildren(...fields.map(([label,value])=>{
  const box=el("div");box.append(el("dt",label),el("dd",value));return box;
 }));
}
function renderPatrikaDetails(moon,durations){
 const {chart,zone,nodeModel}=current;
 const l=chart.lagna,signLord=r=>lordLabels[signLords[r-1]];
 fillDetails("patrika-lagna",[
  ["लग्न स्फुट",RASHI[l.rashi-1]+" "+formatRashiDms(l.longitude)],["लग्नेश",signLord(l.rashi)],
  ["लग्न नक्षत्र",NAK[l.nakshatra-1]+" · चरण "+l.pada],["जन्म नक्षत्र",NAK[moon.nakshatra-1]+" · चरण "+moon.pada],
  ["नवांश लग्न",RASHI[l.navamshaRashi-1]],["नवांश लग्नेश",signLord(l.navamshaRashi)],
  ["राशीश",signLord(moon.rashi)],["जन्म नक्षत्र स्वामी",lordLabels[dashaLords[(moon.nakshatra-1)%9]]]
 ]);
 // Only the existing seven-column table is copied. Keep the public and print rows identical.
 const table=$("grahas").closest("table").cloneNode(true);
 table.querySelector("tbody").id="patrika-grahas";
 for(const item of table.querySelectorAll("[title]"))item.removeAttribute("title");
 $("patrika-planets").replaceChildren(table);
 // Use the same sunrise-based day as the vara, including pre-dawn births.
 const event=ms=>formatDashaTime(ms,zone).slice(0,16);
 fillDetails("print-metadata",[
  ...(durations?.available?[["सूर्योदय",event(durations.sunriseMs)],["सूर्यास्त",event(durations.sunsetMs)]]:[]),
  ["अयनांश · लाहिड़ी",formatRashiDms(chart.frames.ayanamsaDegrees)],["राहु एवं केतु",nodeModel==="Mean"?"मध्यम":"स्पष्ट"]
 ]);
 renderPatrikaPeriod();
}
function renderPatrikaPeriod(asOf=new Date()){
 $("patrika-period").replaceChildren();
 $("patrika-current-period").replaceChildren();
 $("patrika-as-of").textContent="";
 if(!current)return;
 try{
  const {timeline:t}=selectedDashaTimeline(current.chart),first=t.periods[0];
  // Divide the selected dasha year into 12 months of 30 parts for display.
  // The local end instant comes from the full, unrounded timeline.
  const parts=Math.round(t.balanceYears*360);
  const balance=[Math.floor(parts/360),Math.floor(parts%360/30),parts%30]
   .map((n,i)=>n?n+" "+["वर्ष","मास","दिन"][i]:"").filter(Boolean).join(" ");
  fillDetails("patrika-period",[
   ["महादशा",lordLabels[t.birthLord]],["अन्तर्दशा",lordLabels[first.antardashas[0].lord]],
   ["महादशाभोग्यकाल",parts?balance:"एक दिन से कम"],["महादशा समाप्ति",formatDashaTime(first.endMs,current.zone).slice(0,16)]
  ]);
  // All dates use the same selected birth-place time zone as the existing report.
  $("patrika-as-of").textContent="पत्रिका निर्माण: "+formatDashaTime(+asOf,current.zone).slice(0,16)+" (स्थानीय समय)";
  const active=activeDashaPeriods(t,asOf);
  if(active){
   const fmt=ms=>formatDashaTime(ms,current.zone).slice(0,16);
   const rows=[["महादशा",active.mahadasha],["अन्तर्दशा",active.antardasha],["प्रत्यन्तर्दशा",active.pratyantardasha]]
    .map(([label,period])=>row([label,lordLabels[period.lord],fmt(period.fullStartMs),fmt(period.fullEndMs)]));
   $("patrika-current-period").append(makeTable(["दशा","ग्रह","आरम्भ","समाप्ति"],rows));
  }else $("patrika-current-period").textContent="पत्रिका निर्माण का समय गणितीय दशा-चक्र की सीमा से बाहर है।";
  $("patrika-dasha").hidden=false;
 }catch{
  // No invented date if the chosen convention or time history is unavailable.
  $("patrika-period").textContent="चुनी हुई पद्धति में जन्मकालीन दशा उपलब्ध नहीं।";
  $("patrika-current-period").textContent="वर्तमान दशा उपलब्ध नहीं।";
  $("patrika-dasha").hidden=false;
 }
}
function renderBirthPanchang(){
 resetFeature("birth-panchang");$("birth-panchang-run").hidden=true;if(!current)return;
 try{
  const {chart,observer,zone}=current,utc=new Date(chart.utc),t=timeProvider.at(utc);
  const p=birthLunarLimbs(core.at(utc,t.ttMinusUtcSeconds));
  const items=[["जन्म तिथि",p.paksha+" "+p.tithiName],["नक्षत्र",NAK[p.nakshatra-1]+" · चरण "+p.pada],["योग",p.yogaName],["करण",p.karanaName]];
  const birthObserver=new astronomy.Observer(observer.latitude,observer.longitude,0);
  // Same standard rise/set API as the Panchang provider; its native
  // Delta T model is not the reviewed historical TT/UT1 chart model.
  // Keep the local vara explicitly separate from the four lunar limbs.
  let vara=null;
  try{vara=birthVara({utc,timeZone:zone,findSunrise:(start,days)=>astronomy.SearchRiseSet("Sun",birthObserver,1,start,days,0)?.date??null});}catch{}
  let masa=null;
  // A fixed birth TT offset gives a continuous TT search coordinate; the
  // surrounding roots are never reported as UTC or civil event times.
  try{masa=birthLunarMonth({epochMs:+utc,at:ms=>core.at(new Date(ms),t.ttMinusUtcSeconds)});}catch{}
  items.unshift(["जन्म वार",vara?.available?vara.varaName:"उपलब्ध नहीं"],["जन्म मास",masa?.available?(masa.kshaya?masa.birthMonth+" (क्षय मास)":masa.purnimanta):"उपलब्ध नहीं"]);

  let durations=null;
  try{durations=birthSunriseDurations({utc,vara,findSunrise:(start,days)=>astronomy.SearchRiseSet("Sun",birthObserver,1,start,days,0)?.date??null,findSunset:(start,days)=>astronomy.SearchRiseSet("Sun",birthObserver,-1,start,days,0)?.date??null});}catch{}
  let eras=null;
  try{if(vara?.available){const offset=timeProvider.at(new Date(vara.sunriseMs)).ttMinusUtcSeconds;
   eras=birthLunarEras({vara,at:ms=>core.at(new Date(ms),offset)});
  }}catch{}
  renderJanmaPatrika(p,vara,masa,durations,eras);
  const out=$("birth-panchang-output"),dl=el("dl");dl.className="birth-identity";
  for(const [k,v] of items){const div=el("div");div.append(el("dt",k),el("dd",v));dl.append(div);}
  out.append(dl);
  if(vara?.available){
   const fmt=new Intl.DateTimeFormat("hi-IN",{timeZone:zone,day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
   const d=el("details");d.append(el("summary","वार का गणना आधार"),el("p","पूर्ववर्ती सूर्योदय: "+fmt.format(new Date(vara.sunriseMs))+" · सूर्योदय स्थान के भौगोलिक क्षितिज के अनुसार थोड़ा बदल सकता है।"));out.append(d);
  }
  $("birth-panchang-status").textContent=masa?.kshaya?"क्षय मास में जन्ममास तिथि के अर्ध से; वार पूर्ववर्ती सूर्योदय से।":"मास पूर्णिमान्त पद्धति से; वार पूर्ववर्ती सूर्योदय से।";
  if(masa?.kshaya&&masa.half===null)out.append(el("p","तिथि के अर्ध की सीमा के पास दोनों मास नाम दर्शाए गए हैं।"));
 }catch(e){renderJanmaPatrika();resetFeature("birth-panchang");$("birth-panchang-status").textContent="जन्म-पंचांग अभी प्रदर्शित नहीं हो सका। जन्म विवरण जाँचकर पुनः प्रयास करें।";$("birth-panchang-run").hidden=false;}
}
$("birth-panchang-run").addEventListener("click",renderBirthPanchang);
function bhavaData(){
  if(current.sripati)return current.sripati;
  const {chart,observer}=current;
  const s=calculateSripati({...chart.frames,longitude:observer.longitude,latitude:observer.latitude});
  const houses=s.houses.map(h=>({...h,grahas:[]}));
  const placements=chart.graha.map(g=>{
   const p=sripatiPlacement(s,g.longitude);
   houses[p.house-1].grahas.push({id:g.id,name:g.name,short:SHORT[g.id]});
   return {g,p};
  });
  return current.sripati={s,houses,placements};
}
$("bhava-run").addEventListener("click",()=>{
 resetFeature("bhava");if(!current)return;
 try{
  const {chart}=current,{s,houses,placements}=bhavaData();
  const out=$("bhava-output"),figure=el("figure"),target=el("div");
  target.id="bhava-chart";target.className="chart-viewport";target.tabIndex=0;target.setAttribute("aria-label","भाव चलित चित्र");figure.append(el("figcaption","श्रीपति भाव चलित"),target);
  out.append(figure,el("p","चित्र में अंक भाव संख्या हैं, राशि संख्या नहीं। दक्षिण भारतीय शैली में प्रथम भाव का स्थान जन्मलग्न की राशि से आरम्भ होता है; यह केवल चित्र की व्यवस्था है।"));
  current.bhavaHouses=houses;
  ($("chart-style").value==="south"?drawSouth:draw)(target,chart,"Sripati",houses);
  const table=makeTable(["ग्रह","मूल राशि","राशि भाव","चलित भाव"],placements.map(({g,p})=>row([g.name,g.rashiName,String((g.rashi-chart.lagna.rashi+12)%12+1),String(p.house)+(p.onSandhi?" (सन्धि)":"")])));
  table.id="bhava-placements";out.append(table);
  const fmt=v=>v.toFixed(4)+"°";
  const d=el("details");d.append(el("summary","भाव मध्य एवं सन्धि देखें"),makeTable(["भाव","आरम्भ","मध्य","समाप्ति"],s.houses.map(h=>row([h.house,fmt(h.start),fmt(h.madhya),fmt(h.end)]))));
  out.append(d);
  $("bhava-status").textContent="भाव-पद्धति: श्रीपति (भाव-मध्य एवं सन्धि)।";
 }catch(e){resetFeature("bhava");$("bhava-status").textContent="भावचलित अभी प्रदर्शित नहीं हो सका। कृपया पुनः प्रयास करें।";}
});
$("sensitivity-radius").addEventListener("change",()=>resetFeature("sensitivity"));
for(const id of ["dasha-year","dasha-method"])$(id).addEventListener("change",()=>{
 resetFeature("dasha");renderPatrikaPeriod();
});
$("sensitivity-run").addEventListener("click",()=>{
 resetFeature("sensitivity");if(!current)return;
 try{
  const {chart,observer,nodeModel}=current,utc=new Date(chart.utc),radiusMinutes=Number($("sensitivity-radius").value);
  let outside=0;
  const r=analyzeBirthSensitivity({utc,radiusMinutes,stepMinutes:1,calculateChart(date){
   if(inPreviewRange(date))return computePreview(date,observer,nodeModel);
   outside++;
   return {utc:date.toISOString()};
  }});
  const fmt=localBirthFormatter(current.zone);
  const val=(key,n)=>key==="moonNakshatra"?NAK[n-1]:key==="moonPada"?String(n):RASHI[n-1];
  const rows=Object.entries(r.features).map(([key,f])=>row([featureLabels[key],statusLabels[f.status],f.values.map(n=>val(key,n)).join(" / ")||"—"]));
  const out=$("sensitivity-output");
  const first=r.samples.find(s=>inPreviewRange(new Date(s.utc)));
  const last=[...r.samples].reverse().find(s=>inPreviewRange(new Date(s.utc)));
  if(first&&last)out.append(el("p","जाँचा गया स्थानीय समय — "+fmt(new Date(first.utc))+" से "+fmt(new Date(last.utc))+" तक।"));
  const summary=summarizeBirthSensitivity(r);
  const list=el("ul");list.className="sensitivity-summary";
  const unchanged=[],unavailable=[];
  for(const item of summary){
   const label=featureLabels[item.key];
   for(const [side,direction] of [["earlier","पहले"],["later","बाद"]]){
    const x=item[side];if(!x)continue;
    list.append(el("li","यदि जन्म "+x.minutes+" मिनट "+direction+" हुआ हो, तो "+label+" "+val(item.key,item.baseline)+" के बजाय "+val(item.key,x.value)+" होगा।"));
   }
   if(!item.complete)unavailable.push(label);
   else if(!item.earlier&&!item.later)unchanged.push(label);
  }
  if(list.children.length){out.append(el("h4","जन्मसमय बदलने पर सम्भावित अंतर"),list);}
  if(unchanged.length)out.append(el("p","चुनी गई समय-सीमा में "+unchanged.join(", ")+" के जाँचे गए समयों पर परिवर्तन नहीं मिला।"));
  if(unavailable.length)out.append(el("p","इनके परिणाम केवल उपलब्ध समय-बिंदुओं के लिए दिखाए गए हैं: "+unavailable.join(", ")+"।"));
  const detail=el("details");detail.append(el("summary","विस्तृत समय एवं गणना देखें"),makeTable(["अंग","परिणाम","देखे गए मान"],rows));out.append(detail);
  for(const [key,f] of Object.entries(r.features))if(f.changes.length){
   const list=el("ul");for(const c of f.changes)list.append(el("li",val(key,c.from)+" → "+val(key,c.to)+": "+fmt(new Date(c.bracketStart))+" – "+fmt(new Date(c.bracketEnd))));
   const d=el("details");d.append(el("summary",featureLabels[key]+" — परिवर्तन की समय-सीमा"),list);detail.append(d);
  }
  $("sensitivity-status").textContent=outside
   ? `इस जाँच में ${r.sampleCount} में से ${r.sampleCount-outside} जन्मक्षण समर्थित समय-सीमा में आए; ${outside} जन्मक्षण सीमा से बाहर रहे।`
   : r.sampleCount+" जन्मक्षणों की जाँच (प्रति मिनट)।";
 }catch(e){resetFeature("sensitivity");$("sensitivity-status").textContent="समय-संवेदनशीलता जाँच पूरी नहीं हो सकी। जन्म विवरण जाँचकर पुनः प्रयास करें।";}
});
$("ashtakavarga-run").addEventListener("click",()=>{
 resetFeature("ashtakavarga");if(!current)return;
 try{
  const r=calculateAshtakavarga(current.chart),out=$("ashtakavarga-output");
  $("ashtakavarga-status").textContent="सर्वाष्टकवर्ग का कुल योग: "+r.total+" शुभ बिन्दु";
  out.append(makeTable(["राशि","सर्वाष्टकवर्ग"],RASHI.map((name,i)=>row([name,String(r.sav[i])]))));
  const detail=el("details");detail.append(el("summary","ग्रहवार भिन्नाष्टकवर्ग देखें"));
  const headers=["राशि",...ASHTAKA_PLANETS.map(id=>lordLabels[id])];
  const rows=RASHI.map((name,i)=>row([name,...ASHTAKA_PLANETS.map(id=>String(r.bav[id].points[i]))]));
  rows.push(row(["कुल योग",...ASHTAKA_PLANETS.map(id=>String(r.bav[id].total))]));
  detail.append(makeTable(headers,rows));out.append(detail);
 }catch(e){resetFeature("ashtakavarga");$("ashtakavarga-status").textContent="अष्टकवर्ग अभी प्रदर्शित नहीं हो सका। कृपया पुनः प्रयास करें।";}
});
function selectedDashaTimeline(chart){
  if(!$("dasha-year").value)throw Error("दशा-वर्ष की अवधि चुनें।");
  const utc=new Date(chart.utc),moonLongitude=chart.graha.find(g=>g.id==="Moon").longitude;
  const balanceMethod=$("dasha-method").value;
  const balance=balanceMethod==="nakshatra-time"?nakshatraTimeBalance({utc,sampleAt:date=>{
   const t=timeProvider.at(date);
   return {longitude:core.at(date,t.ttMinusUtcSeconds).position("Moon").sidereal,ttMinusUtcSeconds:t.ttMinusUtcSeconds};
  }}):null;
  const timeline=buildVimshottari({utc,moonLongitude,yearDays:Number($("dasha-year").value),balanceMethod,...(balance?{elapsedFraction:balance.elapsedFraction}:{})});
  return {timeline,balance};

}
// Changes between noon snapshots, not a list of exact ingress times.
function renderGocharaChanges(date,sky,reference){
 const card=el("section");card.className="gochara-changes";
 card.append(el("h5","पिछली दोपहर से क्या बदला?"));
 try{
  const previous=previousGocharaDate(date);
  if(!previous||(reference.natal&&gocharaEpoch(previous).utc<new Date(reference.natal.utc))){
   card.append(el("p","इस तिथि के लिए पिछली तुलनीय दोपहर उपलब्ध नहीं है।"));return card;
  }
  const {chart:before}=buildGocharaSnapshot({core,date:previous,nodeModel:sky.nodeModel});
  const result=compareGocharaSnapshots(before,sky,reference);
  const legend=el("p",formatCivilDate(previous)+" से "+formatCivilDate(date)+" · दोनों दिन दोपहर 12 बजे (भारतीय समय)। यह ठीक परिवर्तन-समय नहीं है।");legend.className="small";card.append(legend);
  const vedha=v=>{
   const names=v.blockers.map(id=>lordLabels[id]).join(", "),nodes=v.nodeCandidates.map(id=>lordLabels[id]).join(", ");
   return ({obstructed:"वेध ("+names+")",clear:"सप्तग्रह-वेध रहित","node-scope-unresolved":"राहु-केतु से निर्णय अपूर्ण",unreviewed:"वेध नियम अपूर्ण","not-applicable":"अन्य स्थान"})[v.status]+(nodes?" · विचाराधीन: "+nodes:"");
  };
  const list=el("ul");
  for(const c of result.changes){
   const planet=lordLabels[c.id];let message;
   if(c.kind==="rashi")message=planet+" की राशि: "+RASHI[c.from-1]+" से "+RASHI[c.to-1];
   else if(c.kind==="nakshatra")message="चन्द्र नक्षत्र: "+NAK[c.from-1]+" से "+NAK[c.to-1];
   else if(c.kind==="tara")message="जन्म नक्षत्र से तारा: "+c.from+" से "+c.to;
   else if(c.kind==="vedha")message=planet+" का वेध-विचार: "+vedha(c.from)+" से "+vedha(c.to);
   else if(c.kind==="asta")message=planet+(c.to==="asta"?" पारम्परिक अस्त-सीमा के भीतर है।":" पारम्परिक अस्त-सीमा से बाहर है।");
   else message=planet+(c.to==="emphasized"?" अब राशि के शास्त्रीय फल-प्रधान भाग में है।":" अब शास्त्रीय फल-प्रधान भाग से बाहर है; मूल फल समाप्त नहीं माना जाए।");
   const item=el("li",message);item.dataset.kind=c.kind;list.append(item);
  }
  if(result.changes.length)card.append(list);
  else card.append(el("p","तुलना किए गए संकेतों में कोई स्पष्ट परिवर्तन नहीं मिला। मूल फल को केवल तिथि बदलने पर नया नहीं माना गया है।"));
  if(result.withheld.length){const n=el("p","सीमा अथवा गति-संबंधी अनिश्चितता से कुछ संकेतों का परिवर्तन निश्चित नहीं किया गया है।");n.className="small";card.append(n);}
 }catch{card.append(el("p","पिछली दोपहर की तुलना अभी उपलब्ध नहीं है। वर्तमान फल नीचे स्वतंत्र रूप से दिया गया है।"));}
 return card;
}
// One public, fruit-first presentation for both entry modes.
function renderGocharaPhala(out,r,review,changes,sky){
 let phala;
 try{phala=publicGocharaPhala(r,review,sky);}catch{phala=publicGocharaPhala(r,review);}
 const panel=el("section");panel.className="gochara-phal";
 panel.append(el("h4","गोचर फल-सार"));
 const intro=el("p","जन्मराशि से मूल शास्त्रीय संकेत, साथ में ग्रहस्थिति से प्राप्त फल-संशोधन। ये निश्चित घटनाएँ नहीं हैं।");
 intro.className="small";panel.append(intro,changes);
 if(!phala.context){const n=el("p","अतिरिक्त ग्रहस्थिति-संशोधन अभी उपलब्ध नहीं है; नीचे मूल राशि-फल दिया है।");n.className="small";panel.append(n);}
 const labels={supportive:"अनुकूल",caution:"सावधानी",qualified:"शर्तयुक्त",uncertain:"निर्णय स्थगित"};
 for(const group of phala.groups){
  const card=el("section");card.className="gochara-phal-group";
  card.append(el("h5",group.title));
  const list=el("ul");
  for(const f of group.findings){
   if(f.tone==="unavailable")continue;
   const item=el("li");item.dataset.tone=f.tone;
   item.append(el("strong",lordLabels[f.id]+" — "+labels[f.tone]+": "));
   const text=f.text??"राशि-सन्धि के कारण मूल फल अभी नहीं दिया गया है।";
   item.append(el("span",text));
   if(f.modifier){const n=el("small",f.modifier.notes.join(" "));n.className="gochara-modifier-note";item.append(n);}
   if(f.tone==="qualified")item.append(el("small"," (संयुक्त या अपूर्ण संकेत; निश्चित फल नहीं)"));
   list.append(item);
  }
  card.append(list);
  if(group.id==="daily"&&r.tara&&!review.taraSensitive)card.append(el("p","जन्म नक्षत्र से तारा: "+r.tara.name));
  panel.append(card);
 }
 const practice=el("section");practice.className="gochara-practice";
 practice.append(el("h5","आज का सरल उपाय"));
 if(phala.practice){
  practice.append(el("p",phala.practice.text));
  const reason=el("p",phala.practice.reason);reason.className="small";practice.append(reason);
 }else practice.append(el("p","इस आधार पर कोई विशेष उपाय निर्धारित नहीं किया गया है।"));
 panel.append(practice);out.append(panel);
 return phala;
}
function renderGocharaEvidence(out,r,review,planned,phala,sky){
 const detail=el("details");detail.className="gochara-evidence";detail.append(el("summary","विस्तृत ज्योतिषीय आधार देखें"));
  if(planned){const n=el("p","भविष्य की गणना में वर्तमान TT–UTC अन्तर मानकर स्फुट निकाले गए हैं।");n.className="small";detail.append(n);}
  detail.append(el("p","जन्मराशि: "+RASHI[r.birthRashi-1]+" · गोचर चन्द्र: "+(review.byId.Moon.rashi?"राशि-सन्धि":r.moonHouse+"वाँ स्थान")+(r.tara?" · तारा: "+(review.taraSensitive?"नक्षत्र-सन्धि":r.tara.name):"")));
  if(review.byId.Saturn.rashi)detail.append(el("p","शनि राशि-सन्धि पर है; चरण का निर्णय स्थगित।"));
  else if(r.saturnPhase)detail.append(el("p",r.saturnPhase+" (प्रचलित संज्ञा)"));
  const vedhaLabel=g=>!g.baseFavorable?"अन्य स्थान":g.vedha.status==="obstructed"?"वेध: "+g.vedha.blockers.map(id=>lordLabels[id]).join(", "):g.vedha.status==="clear"?"अनुकूल (सप्तग्रह-वेध रहित)":"अनुकूल स्थान · वेध का स्पष्ट निष्कर्ष नहीं";
  if(review.signSensitive)detail.append(el("p","कुछ ग्रह राशि-सन्धि के निकट हैं; इसलिए गोचर और वेध का फल सावधानी से देखें।"));
  detail.append(makeTable(["ग्रह","गोचर राशि","जन्मराशि से","गोचर / वेध"],r.rows.map(g=>row([g.name,g.rashiName+(review.byId[g.id].rashi?" (सन्धि)":""),review.byId[g.id].rashi?"—":String(g.house),review.signSensitive?"राशि-सन्धि के कारण परिणाम निश्चित नहीं":vedhaLabel(g)]))));
 const timing=el("details");timing.className="gochara-timing";timing.append(el("summary","राशि में फल-प्रधान भाग (फलदीपिका 26.25)"));
 timing.append(el("p","यह राशि के अंशों का विचार है, दिनों का नहीं। प्रधान भाग से बाहर मूल फल का निषेध नहीं है। सन्धि के निकट निर्णय स्थगित है।"));
 const timingLabels={emphasized:"प्रधान भाग में",other:"अन्य भाग में",all:"पूरी राशि",uncertain:"सन्धि — निर्णय स्थगित",unavailable:"स्वतंत्र नियम नहीं"};
 try{timing.append(el("p",gocharaTiming(sky).map(t=>lordLabels[t.id]+": "+timingLabels[t.status]).join(" · ")));}catch{timing.append(el("p","इस गणना का फलकाल निर्णय उपलब्ध नहीं है।"));}
 detail.append(timing);
 if(phala.context){
  const context=el("details");context.className="gochara-modifiers";context.append(el("summary","ग्रहस्थिति व दृष्टि का फल-संशोधन (फलदीपिका 26.30–32)"));
  context.append(el("p","सात ग्रहों के लिए मौजूदा शास्त्रीय उच्च, स्वराशि, नीच, अस्त और पूर्ण-राशि दृष्टि की गणना। अस्त केवल पारम्परिक सूर्य-देशांतर निकटता है, स्थानीय दृश्यता नहीं। शत्रुक्षेत्र/दृष्टि में अंतिम मत और विरोधी नियमों की प्राथमिकता अभी निश्चित नहीं। राहु-केतु पर ये नियम आरोपित नहीं किए गए हैं।"));
  const labels={"exalted-own":"उच्च एवं स्वराशि",exalted:"उच्च राशि",own:"स्वराशि",debilitated:"नीच राशि",other:"अन्य राशि",uncertain:"राशि-सन्धि"};
  const ast={asta:"अस्त","not-asta":"अस्त नहीं",uncertain:"अस्त निर्णय अपूर्ण"};
  const kinds={benefic:"सौम्य",malefic:"क्रूर",conditional:"स्वभाव सशर्त"};
  const list=el("ul");
  for(const m of phala.context){
   const items=[labels[m.dignity],...(m.asta?[ast[m.asta.status]+(" · सूर्य से "+m.asta.separationDegrees.toFixed(2)+"°")]:[])];
   if(m.relationship)items.push("राशि स्वामी से नैसर्गिक मैत्री: "+(["शत्रु","सम","मित्र"][m.relationship.natural+1])+"; पंचधा: "+(m.relationship.compound===null?"अपूर्ण":["अधिशत्रु","शत्रु","सम","मित्र","अधिमित्र"][m.relationship.compound+2]));
   if(m.aspects.length)items.push("पूर्ण-राशि दृष्टि: "+m.aspects.map(a=>lordLabels[a.from]+" ("+kinds[a.nature]+(a.enemyCandidate?", शत्रुता विचाराधीन":"")+")").join(", "));
   if(m.aspectReview)items.push("सीमा-संवेदनशील दृष्टि का निर्णय स्थगित");
   list.append(el("li",lordLabels[m.id]+" — "+items.join(" · ")));
  }
  context.append(list);detail.append(context);
 }
 const refs=phala.groups.flatMap(g=>g.findings).filter(f=>f.source).map(f=>lordLabels[f.id]+": "+f.source);
 const note=el("p","मूल राशि-फल का श्लोक-सन्दर्भ: "+refs.join(" · ")+". केतु के स्वतंत्र बारह राशि-फल इस चयनित पाठ में नहीं हैं।");note.className="small";detail.append(note);
 if(phala.practice){const n=el("p","सामान्य सत्कर्म का आधार: "+phala.practice.source+".");n.className="small";detail.append(n);}
 out.append(detail);return detail;
}
$("rashi-gochara-date").value=new Date(Date.now()+330*60000).toISOString().slice(0,10);
for(const id of ["rashi-gochara-sign","rashi-gochara-date","rashi-gochara-node"])
 $(id).addEventListener("change",()=>resetFeature("rashi-gochara"));
$("rashi-gochara-run").addEventListener("click",()=>{
 resetFeature("rashi-gochara");
 const selected=$("rashi-gochara-sign").value;
 if(!selected){$("rashi-gochara-status").textContent="कृपया अपनी जन्मराशि चुनें।";return;}
 try{
  const date=$("rashi-gochara-date").value,nodeModel=$("rashi-gochara-node").value;
  const {chart:sky,planned}=buildGocharaSnapshot({core,date,nodeModel});
  const r=analyzeDailyGocharaByRashi(Number(selected),sky),review=transitBoundaryReview(sky);
  const out=$("rashi-gochara-output");
  $("rashi-gochara-status").textContent=formatCivilDate(date)+" · दोपहर 12 बजे, भारतीय मानक समय · "+(nodeModel==="Mean"?"मध्यम":"स्पष्ट")+" राहु-केतु";
  const phala=renderGocharaPhala(out,r,review,renderGocharaChanges(date,sky,{birthRashi:Number(selected)}),sky);
  const detail=renderGocharaEvidence(out,r,review,planned,phala,sky);
  const note=el("p","यह जन्मराशि आधारित गोचर है। जन्म नक्षत्र के बिना तारा तथा पूरी जन्मकुण्डली के बिना दशा और अष्टकवर्ग का विचार नहीं किया गया है। फलदीपिका २६.१–८; राहु-केतु का वेध निर्णय शोधाधीन है।");note.className="small";detail.append(note);
 }catch{
  resetFeature("rashi-gochara");$("rashi-gochara-status").textContent="गोचर प्रदर्शित नहीं हो सका। समर्थित दिनांक और जन्मराशि जाँचें।";
 }
});
// Transit calculation is a single geocentric epoch, independent of birth
// observer and outside the historical birth engine's restricted time range.
$("gochara-date").value=new Date(Date.now()+330*60000).toISOString().slice(0,10);
$("gochara-date").addEventListener("change",()=>resetFeature("gochara"));
for(const id of ["dasha-year","dasha-method"])$(id).addEventListener("change",()=>resetFeature("gochara"));
$("gochara-run").addEventListener("click",()=>{
 resetFeature("gochara");if(!current)return;
 try{
  const date=$("gochara-date").value;
  const epoch=gocharaEpoch(date);
  if(epoch.utc<new Date(current.chart.utc))throw Error("जन्म के बाद की तिथि चुनें।");
  const {chart:sky,utc,planned}=buildGocharaSnapshot({core,date,nodeModel:current.chart.nodeModel});
  const r=analyzeDailyGochara(current.chart,sky),out=$("gochara-output");
  const review=transitBoundaryReview(sky);
  const natalAV=calculateAshtakavarga(current.chart);
  const avRows=r.rows.map(g=>{
   if(!ASHTAKA_PLANETS.includes(g.id))return {g,t:null,sav:natalAV.sav[g.rashi-1]};
   const transit=sky.graha.find(p=>p.id===g.id);
   const t=ashtakavargaTransit(natalAV,g.id,transit.longitude);
   if(t.rashi!==g.rashi)throw Error("गोचर राशि और अष्टकवर्ग में असंगति");
   return {g,t,sav:t.sav};
  });
  $("gochara-status").textContent=formatCivilDate(date)+" · दोपहर 12 बजे, भारतीय मानक समय";
  const phala=renderGocharaPhala(out,r,review,renderGocharaChanges(date,sky,{natal:current.chart}),sky);
  const detail=renderGocharaEvidence(out,r,review,planned,phala,sky);
  try{
   const active=activeDashaPeriods(selectedDashaTimeline(current.chart).timeline,utc);
   if(active)detail.append(el("p","चयनित दिन की दशा: "+lordLabels[active.mahadasha.lord]+" — "+lordLabels[active.antardasha.lord]));
  }catch{const n=el("p","दशा देखने के लिए ऊपर दशा-पद्धति चुनें।");n.className="small";detail.append(n);}
  const av=el("details");av.id="gochara-ashtakavarga";av.append(el("summary","गोचर में अष्टकवर्ग और कक्ष्या देखें"));
  av.append(el("p","गोचर की राशि में जन्मकालीन अशोधित शुभ बिन्दु। कक्ष्या उस राशि के आठ समान भागों में वर्तमान भाग है।"));
  av.append(makeTable(["ग्रह","राशि","भिन्नाष्टकवर्ग (०–८)","सर्वाष्टकवर्ग","कक्ष्या स्वामी","कक्ष्या का शुभ बिन्दु"],avRows.map(({g,t,sav})=>{const b=review.byId[g.id];return row([g.name,g.rashiName+(b.rashi?" (सन्धि)":""),t&&!b.rashi?String(t.bav):"—",b.rashi?"—":String(sav),t?(b.kakshya?"कक्ष्या-सन्धि":t.kakshya.lord==="Lagna"?"लग्न":lordLabels[t.kakshya.lord]):"—",t&&!b.kakshya?(t.kakshya.beneficMark?"प्राप्त":"प्राप्त नहीं"):"—"]);})));
  if(review.signSensitive||avRows.some(({g,t})=>t&&review.byId[g.id].kakshya))av.append(el("p","सन्धि के निकट शुभ बिन्दु का निश्चित निर्णय नहीं दिया गया है।"));
  av.append(el("p","राहु-केतु का पृथक् भिन्नाष्टकवर्ग नहीं है। उनके सामने केवल गोचर राशि का सर्वाष्टकवर्ग दिया गया है, ग्रह का निजी बल नहीं।"));
  detail.append(av);
  const note=el("p","बृहज्जातक ९.१–७; फलदीपिका २३.१६–१९, २६.१–८, २६.४१। गोचर, वेध, दशा और शुभ बिन्दु पृथक् संकेत हैं; संयुक्त निश्चित फलादेश नहीं।");note.className="small";detail.append(note);
 }catch(e){resetFeature("gochara");$("gochara-status").textContent="गोचर-विचार अभी प्रदर्शित नहीं हो सका। कृपया पुनः प्रयास करें।";}
});
$("dasha-run").addEventListener("click",()=>{
 resetFeature("dasha");if(!current)return;
 if(!$("dasha-year").value){$("dasha-status").textContent="कृपया दशा-वर्ष की अवधि चुनें।";return;}
 try{
  const {chart}=current;
  const {timeline:r,balance}=selectedDashaTimeline(chart);
  const fmt=ms=>formatDashaTime(ms,current.zone);
  $("dasha-status").textContent="जन्मकालीन महादशा: "+lordLabels[r.birthLord]+" • शेष "+r.balanceYears.toFixed(3)+" वर्ष";
  const out=$("dasha-output");
  const asOf=new Date(),active=activeDashaPeriods(r,asOf);
  const activeCard=el("section");activeCard.className="active-dasha";
  activeCard.setAttribute("aria-label","वर्तमान दशा");
  activeCard.append(el("h4","वर्तमान दशा"),el("p","गणना दिनांक: "+fmt(+asOf).slice(0,10)));
  if(active){
   const grid=el("div");grid.className="active-dasha-grid";
   for(const [label,period] of [["महादशा",active.mahadasha],["अन्तर्दशा",active.antardasha],["प्रत्यन्तर्दशा",active.pratyantardasha]]){
    const item=el("div");item.append(el("span",label),el("strong",lordLabels[period.lord]),el("small",fmt(period.startMs)+" से "+fmt(period.endMs)));
    grid.append(item);
   }
   activeCard.append(grid,el("p","समय क्षेत्र: "+(current.zone==="Asia/Kolkata"?"भारत (Asia/Kolkata)":current.zone)));
   const worship=el("details");worship.id="dasha-devotion";worship.append(el("summary","वर्तमान दशा के अनुसार उपासना"));
   const suggestions=dashaDevotionalChoices(r,asOf);
   worship.append(el("p",suggestions.scope));
   for(const v of suggestions.choices){
    const item=el("div");item.append(el("strong",v.name),el("p",v.reasons.map(z=>(z.level==="mahadasha"?"महादशा":"अन्तर्दशा")+" — "+lordLabels[z.lord]+" ("+(z.kind==="avatara-association"?"अवतार-संबंध":"अधिदेवता-संबंध")+", "+z.source+")").join(" • ")));
    worship.append(item);
   }
   const stotras=conditionalDashaStotras(chart,r,asOf);
   if(stotras.length){
    const specific=el("section");specific.id="conditional-dasha-stotra";
    specific.append(el("h4","दशा एवं ग्रहस्थिति से संबंधित स्तोत्र"));
    for(const s of stotras)specific.append(el("strong",s.name),el("p",s.reason),el("p","प्रमाण: "+s.source),el("p",s.scope));
    worship.append(specific);
   }
   worship.append(el("p","श्रद्धानुसार नामस्मरण या सुलभ स्तोत्रपाठ चुन सकते हैं।"));
   activeCard.append(worship);
   const remedies=analyzeRemedyGuidance(chart,r,asOf),panel=el("details");
   panel.id="remedy-guidance";panel.append(el("summary","ग्रहशान्ति एवं बलवर्धन विचार"));
   for(const level of remedies.presentation.levels){
    panel.append(el("h4",level.label));
    for(const category of level.categories){
     panel.append(el("h5",category.label));
     for(const v of category.items){
      panel.append(el("strong",v.name+(v.kind==="reference-only"?" (शास्त्रीय सन्दर्भ)": "")),el("p",v.reason),el("p",v.scope),el("p","प्रमाण: "+v.sources.join("; ")));
     }
    }
   }
   if(!remedies.shanti.length)panel.append(el("p","वर्तमान दशा के जाँचे गए नियमों में विशेष ग्रहशान्ति का विधान नहीं मिला। सामान्य उपासना अलग है।"));
   if(remedies.rahuRule.status==="exception")panel.append(el("p","राहु के निर्दिष्ट दशा-नियम में शुभ दृष्टि अथवा युति का अपवाद मिला है।"));
   panel.append(el("h4","ग्रहबल-वृद्धि"),el("p","रत्न या अन्य बलवर्धक उपाय इस सामान्य कुण्डली में निर्धारित नहीं किए जाते।"));
   panel.append(makeTable(["ग्रह","स्थिति (राशि-भाव)","स्वामित्व के भाव"],remedies.planets.map(v=>row([lordLabels[v.id],String(v.house),v.ownedHouses.join(", ")||"—"]))));
   panel.append(el("p",remedies.scope));activeCard.append(panel);
  }else activeCard.append(el("p","वर्तमान दिनांक चुनी गई दशा-सारणी की सीमा से बाहर है।"));
  out.append(activeCard);
  if(balance){const d=el("details");d.append(el("summary","जन्म नक्षत्र का भयात–भभोग"),el("p","भुक्त अवधि: "+(balance.elapsedSeconds/3600).toFixed(3)+" घंटे • पूर्ण अवधि: "+(balance.durationSeconds/3600).toFixed(3)+" घंटे"));out.append(d);}
  const complete=el("details");complete.id="mahadasha-overview";
  complete.append(el("summary","सम्पूर्ण महादशा सारणी · जन्म से 120 दशा-वर्ष"),el("p","पहली महादशा में जन्म के बाद की शेष अवधि और अंतिम महादशा में इस सारणी की सीमा तक की अवधि दिखाई गई है।"));
  const overviewRows=r.periods.map((p,i)=>row([lordLabels[p.lord],fmt(p.startMs),fmt(p.endMs),
   active?.mahadasha===p?"वर्तमान":p.startMs>+asOf?"आगामी":"गत",
   [p.startMs>p.fullStartMs?"जन्मकालीन शेष":null,p.endMs<p.fullEndMs?"सीमा तक":null].filter(Boolean).join(" · ")||"पूर्ण"]));
  complete.append(makeTable(["महादशा","आरम्भ","समाप्ति","स्थिति","अवधि"],overviewRows),el("p","चुनी गई दशा-वर्ष अवधि: "+r.yearDays+" दिन। यह गणितीय दशा-चक्र है, आयु का निर्धारण नहीं।"));
  out.append(complete);
  const freePeriods=freeDashaPeriods(r,asOf);
  if(freePeriods.length)out.append(el("h4","वर्तमान एवं आगामी 365 दिनों की दशाएँ"));
  for(const p of freePeriods){
   const d=el("details");d.className="dasha-period";
   d.append(el("summary",lordLabels[p.lord]+" — "+fmt(p.startMs).slice(0,10)+" से "+fmt(p.endMs).slice(0,10)),el("p",fmt(p.startMs)+" से "+fmt(p.endMs)),makeTable(["अन्तर्दशा","आरम्भ","समाप्ति"],p.antardashas.map(a=>row([lordLabels[a.lord],fmt(a.startMs),fmt(a.endMs)]))));
   // Render third-level tables only when requested.
   const picker=el("details");picker.className="pratyantar-panel";
   picker.append(el("summary","प्रत्यन्तर्दशा देखें"));
   picker.addEventListener("toggle",()=>{
    if(!picker.open||picker.querySelector("select"))return;
    const label=el("label","अन्तर्दशा चुनें"),select=el("select"),result=el("div");
    p.antardashas.forEach((a,i)=>{const option=el("option",lordLabels[a.lord]+" · "+fmt(a.startMs));option.value=String(i);select.append(option);});
    const show=()=>{const a=p.antardashas[Number(select.value)];result.replaceChildren(makeTable(["प्रत्यन्तर्दशा","आरम्भ","समाप्ति"],a.pratyantardashas.map(v=>row([lordLabels[v.lord],fmt(v.startMs),fmt(v.endMs)]))));};
    label.append(select);picker.append(label,result);select.addEventListener("change",show);show();
   });
   d.append(picker);
   out.append(d);
  }
  if(freePeriods.length)out.append(el("p","इस संक्षिप्त सारणी में केवल वर्तमान और अगले 365 दिनों में लागू दशाएँ हैं। उनकी वास्तविक आरम्भ और समाप्ति तिथियाँ दिखाई गई हैं।"));
 }catch(e){resetFeature("dasha");$("dasha-status").textContent="दशा-विवरण अभी प्रदर्शित नहीं हो सका। जन्म विवरण जाँचकर पुनः प्रयास करें।";}
});

for(const id of ["patrika-name","patrika-gotra","patrika-father","patrika-mother"])$(id).addEventListener("input",()=>{clearResults();$("status").textContent="";});
function clearResults(){
 current=null;resetFeature("gochara");resetFeature("ashtakavarga");$("extra-chart-kind").value="";$("extra-chart-status").textContent="";renderExtraChart();resetFeature("sensitivity");resetFeature("dasha");resetFeature("bhava");resetFeature("birth-panchang");$("birth-panchang-run").hidden=true;resetFeature("graha-classical");resetFeature("classical-yogas");resetFeature("devotion");resetFeature("dosha");resetFeature("bhava-context");
 $("results").hidden=true;
 for(const id of ["patrika-panchang","patrika-values","patrika-d1","patrika-chandra","patrika-bhava","patrika-d9","patrika-lagna","patrika-planets","patrika-period","patrika-current-period","patrika-as-of","d1","d9","grahas","details","summary","birth-identity","lagna-degree","birth-clock-summary","print-metadata"])$(id).replaceChildren();
}
function resetFold(){
 $("fold-label").hidden=true;
 $("fold").replaceChildren(new Option("चुनें",""));
}
$("fold").addEventListener("change",()=>{clearResults();$("status").textContent="";});
let foldKey="";
let cityResults=[],selectedCity=null;
let manualPlaceBound=false;
// Native validation must be able to focus a field inside the collapsed advanced section.
$("advanced-birth").addEventListener("invalid",()=>{$("advanced-birth").open=true;},true);
function resetCityList(){
 cityResults=[];$("place-results").replaceChildren();
 $("place-results").hidden=true;
}
$("place").addEventListener("input",()=>{
 // A changed city name must never keep another selected city's coordinates.
 if(selectedCity!==null || manualPlaceBound){
  $("lat").value="";$("lon").value="";$("zone").value="";
  selectedCity=null;manualPlaceBound=false;foldKey="";resetFold();
 }
 resetCityList();$("place-status").textContent="";
 const q=$("place").value.trim();
 if(q.length<2)return;
 cityResults=matchPlaces(cityIndex,q);
 if(!cityResults.length){$("place-status").textContent="शहर नहीं मिला। दूसरा नाम खोजें या नीचे के अतिरिक्त विकल्प खोलकर स्थान भरें।";return;}
 for(const [i,c] of cityResults.entries()){
  const button=document.createElement("button");
  button.type="button";button.className="place-choice";button.dataset.index=String(i);
  button.textContent=c.name;
  $("place-results").append(button);
 }
 $("place-results").hidden=false;
 $("place-status").textContent="सही जिला/राज्य वाला शहर चुनें।";
});
$("place-results").addEventListener("click",event=>{
 const button=event.target.closest("button.place-choice");
 if(!button||!$("place-results").contains(button))return;
 const c=cityResults[Number(button.dataset.index)];
 if(!c)return;
 // Reuse the project's canonical Pithoragarh profile by stable GeoNames ID.
 const profile=String(c.id)==="1259503"?locations["pithoragarh-project-target"]:c;
 selectedCity=c.id;
 manualPlaceBound=false;
 $("place").value=c.name;
 $("lat").value=String(profile.latitude);
 $("lon").value=String(profile.longitude);
 $("zone").value=c.timeZone;
 resetCityList();foldKey="";resetFold();clearResults();
 $("place-status").textContent="शहर चुना गया।";
 $("place").focus();
});
$("place").addEventListener("keydown",event=>{
 if(event.key==="Enter"&&!event.isComposing&&!$("place-results").hidden){event.preventDefault();$("place-results").querySelector("button")?.focus();}
 if(event.key==="Escape")resetCityList();
});
for(const id of ["lat","lon","zone"])$(id).addEventListener("input",()=>{
 if(selectedCity!==null){selectedCity=null;$("place").value="";resetCityList();$("place-status").textContent="स्थान स्वयं संशोधित किया गया है।";}
 manualPlaceBound=Boolean($("place").value.trim());
});

function birthEntry(){
 return normalizeBirthClock({date:$("date").value,time:$("clock-hour").value+":"+$("clock-minute").value+":"+$("clock-second").value,period:$("clock-period").value,nextDay:$("clock-next-day").checked});
}

function updateClockFields(){
 const isAM=$("clock-period").value==="AM",next=$("clock-next-day");
 next.disabled=!isAM;if(!isAM)next.checked=false;
 try{$("clock-normalized").textContent="गणना हेतु स्थानीय दिनांक व समय: "+formatBirthEntry(birthEntry())+(next.checked?" (अगला दिन)":"");}
 catch{$("clock-normalized").textContent="";}
}
for(const id of ["date","clock-hour","clock-minute","clock-second","clock-period","clock-next-day","zone","lat","lon","place","node"]){
 const onEdit=()=>{
  clearResults();$("status").textContent="";
  if(["date","clock-hour","clock-minute","clock-second","clock-period","clock-next-day","zone"].includes(id)){foldKey="";resetFold();updateClockFields();}
 };
 $(id).addEventListener("input",onEdit);
 // Native mobile pickers and restored form controls may deliver change only.
 if(["date","clock-hour","clock-minute","clock-second","clock-period","clock-next-day"].includes(id))$(id).addEventListener("change",onEdit);
}
updateClockFields();
window.addEventListener("pageshow",updateClockFields);
// Only known result section hashes are deferred. Never calculate a default
// chart or expose birth data just because a section link was opened.
function requestedResultSection(){
 const id=location.hash.slice(1);
 return [...document.querySelectorAll(".kundli-jump a")].some(a=>a.getAttribute("href")==="#"+id)?$(id):null;
}
let pendingResultSection=requestedResultSection();
window.addEventListener("hashchange",()=>{if($("results").hidden)pendingResultSection=requestedResultSection();});
function scrollToResultSection(target){
 if(!target)return;
 if(!target.hasAttribute("tabindex"))target.setAttribute("tabindex","-1");
 target.focus({preventScroll:true});
 target.scrollIntoView({block:"start",inline:"nearest",behavior:"instant"});
 // An expanded, cross-origin iframe may not move the outer Android WebView.
 // Send only the target's viewport offset to the trusted Blogger parent.
 if(window.parent!==window)requestAnimationFrame(()=>{
  const top=target.getBoundingClientRect().top;
  if(Number.isFinite(top))window.parent.postMessage({type:"ohd-kundli-jump",top},"https://ourhindudharm.blogspot.com");
 });
}
for(const link of document.querySelectorAll(".kundli-jump a,.kundli-back-top")){
 link.addEventListener("click",event=>{
  if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||$("results").hidden)return;
  const hash=link.getAttribute("href");
  const target=$(hash.slice(1));
  if(!target)return;
  event.preventDefault();
  try{history.replaceState(history.state,"",hash);}catch{/* Explicit scrolling still works. */}
  scrollToResultSection(target);
 });
}
$("example").addEventListener("click",()=>{
 const values={"patrika-name":"उदाहरण जातक","patrika-gotra":"","patrika-father":"","patrika-mother":"","clock-period":"PM",date:"2026-01-01","clock-hour":"12","clock-minute":"00","clock-second":"00",place:"पिथौरागढ़ (उदाहरण)",zone:"Asia/Kolkata",lat:"29.5828",lon:"80.2182",node:"Mean"};
 for(const [id,v] of Object.entries(values))$(id).value=v;
 $("clock-next-day").checked=false;updateClockFields();
 clearResults();foldKey="";resetFold();resetCityList();selectedCity="example";manualPlaceBound=false;$("place-status").textContent="";$("status").textContent="उदाहरण जन्म-विवरण भरे गए हैं।";
 const requested=pendingResultSection;
 $("birth-form").requestSubmit();
 if(!$("results").hidden&&!requested)scrollToResultSection($("result-top"));
});
$("clear-birth").addEventListener("click",()=>{
 $("birth-form").reset();$("advanced-birth").open=false;updateClockFields();
 clearResults();foldKey="";resetFold();resetCityList();selectedCity=null;manualPlaceBound=false;
 $("place-status").textContent="";$("status").textContent="जन्म विवरण हटा दिए गए हैं।";
 $("date").focus();
});
$("birth-form").addEventListener("submit",e=>{
 e.preventDefault();clearResults();$("status").textContent="";
 // Bind manually supplied coordinates to the submitted birthplace.
 if(selectedCity===null)manualPlaceBound=true;
 try{
  if(!$("patrika-name").value.trim())throw new Error("जातक का नाम लिखें।");
  const entry=birthEntry();
  const input={date:entry.date,time:entry.time,timeZone:$("zone").value.trim()};
  if(input.date<$("date").min||input.date>$("date").max)throw new RangeError("परिवर्तित जन्म दिनांक समर्थित अवधि से बाहर है।");
  const r=resolveBirthTime(input),key=JSON.stringify(input);
  if(r.status==="nonexistent"){resetFold();foldKey="";$("status").textContent="यह स्थानीय समय अस्तित्व में नहीं था। कृपया जन्म समय जाँचें।";return;}
  let choice;
  if(r.status==="ambiguous"){
   if(foldKey!==key){
    resetFold();foldKey=key;
    for(const [i,c] of r.candidates.entries())$("fold").append(new Option(c.utc+" (UTC offset "+c.offsetSeconds+" s)",String(i)));
   }
   $("fold-label").hidden=false;
   if($("fold").value===""){$("status").textContent="इस स्थानीय समय के दो जन्मक्षण हैं। सही विकल्प चुनें।";return;}
   choice=Number($("fold").value);
  }else{resetFold();foldKey="";}
  const utc=selectBirthInstant(r,choice);
  const observer={latitude:$("lat").valueAsNumber,longitude:$("lon").valueAsNumber},nodeModel=$("node").value;
  const chart=computePreview(utc,observer,nodeModel,true);
  current={chart,observer,nodeModel,zone:input.timeZone,entry,place:$("place").value.trim(),patrikaName:$("patrika-name").value.trim(),patrikaGotra:$("patrika-gotra").value.trim(),patrikaFather:$("patrika-father").value.trim(),patrikaMother:$("patrika-mother").value.trim()};
  render(chart);
  renderBirthPanchang();
  $("birth-clock-summary").textContent="जन्मक्षण (स्थानीय): "+formatBirthEntry(entry)+" · "+input.timeZone+(entry.notation==="next-morning"?" | दी गई रात: "+formatCivilDate(entry.enteredDate)+" · "+formatBirthTime(entry.time):"");$("status").textContent="कुण्डली तैयार है।";
  if(pendingResultSection){const target=pendingResultSection;pendingResultSection=null;scrollToResultSection(target);}
 }catch(err){
  clearResults();
  const reason=String(err?.message??"");
  if(reason.includes("Polar-circle ascendant convention"))
   $("status").textContent="इस ध्रुवीय क्षेत्र के लिए लग्न गणना अभी उपलब्ध नहीं है। कृपया ध्रुवीय वृत्तों से बाहर का स्थान चुनें।";
  else if(reason.includes("Outside observed EOP coverage")||reason.includes("समर्थित अवधि से बाहर")||reason.includes("ऐतिहासिक समय-सीमा से बाहर"))
   $("status").textContent="यह जन्म-समय समर्थित अवधि की समय-सीमा से बाहर है। कृपया समर्थित अवधि के भीतर दिनांक और समय चुनें।";
  else if(reason.includes("Invalid coordinates"))
   $("status").textContent="अक्षांश और देशान्तर सही सीमा में भरें।";
  else if(reason.includes("IANA timezone")||reason.includes("Invalid time zone"))
   $("status").textContent="कृपया जन्मस्थान का मान्य समय-क्षेत्र चुनें।";
  else if(reason.includes("जातक का नाम"))
   $("status").textContent="कृपया जातक का नाम लिखें।";
  else
   $("status").textContent="जन्म दिनांक, समय, स्थान और समय-क्षेत्र जाँचकर पुनः प्रयास करें।";
 }
});

// The Blogger host may resize the cross-origin iframe. Send only layout height,
// never birth fields, URLs, dates, or chart contents. Standalone pages send nothing.
if(window.parent!==window&&typeof ResizeObserver==="function"){
 const host="https://ourhindudharm.blogspot.com";
 const root=document.querySelector("main");
 let last=0;
 const observer=new ResizeObserver(()=>{
  const height=Math.max(300,Math.ceil(root.getBoundingClientRect().height)+4);
  if(height!==last&&height<=20000){
   last=height;
   window.parent.postMessage({type:"ohd-kundli-height",height},host);
  }
 });
 observer.observe(root);
}
