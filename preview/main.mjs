import * as astronomy from "astronomy-engine";
import {getAyanamsa} from "@ishubhamx/panchangam-js/dist/ephemeris/ayanamsa.js";
import {getRahuPosition} from "@ishubhamx/panchangam-js/dist/core/planetary.js";
import {createSphutaCore} from "../.provider/core/sphuta-v1.mjs";
import {createChartEngine} from "../src/chart-engine.mjs";
import {resolveBirthTime,selectBirthInstant} from "../src/birth-time.mjs";
import {chartHouses,HOUSE_CENTERS} from "../src/chart-layout.mjs";
import {RASHI} from "../src/kundli.mjs";
import {matchPlaces} from "../.provider/annual-tara-place-search.mjs";
import cityIndex from "../.provider/data/tara-india-places.json";
import {locations} from "../.provider/annual-tara-locations.mjs";
const calculate=createChartEngine({astronomy,core:createSphutaCore(astronomy,{getAyanamsa,getRahuPosition})});
const $=id=>document.getElementById(id);
const NAK=["अश्विनी","भरणी","कृत्तिका","रोहिणी","मृगशिरा","आर्द्रा","पुनर्वसु","पुष्य","आश्लेषा","मघा","पूर्वाफाल्गुनी","उत्तराफाल्गुनी","हस्त","चित्रा","स्वाती","विशाखा","अनुराधा","ज्येष्ठा","मूल","पूर्वाषाढ़ा","उत्तराषाढ़ा","श्रवण","धनिष्ठा","शतभिषा","पूर्वाभाद्रपद","उत्तराभाद्रपद","रेवती"];
const svgNS="http://www.w3.org/2000/svg";
function svg(tag,attrs={},text){
 const e=document.createElementNS(svgNS,tag);
 for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));
 if(text!==undefined)e.textContent=text;
 return e;
}
function draw(target,chart,kind){
 const s=svg("svg",{viewBox:"0 0 400 400",role:"img","aria-label":kind==="D1"?"उत्तर भारतीय जन्म कुण्डली":"उत्तर भारतीय नवांश कुण्डली"});
 s.append(svg("rect",{x:1,y:1,width:398,height:398,fill:"#fff9ee",stroke:"#a8521a","stroke-width":2}));
 s.append(svg("path",{d:"M0 0L400 400M400 0L0 400M200 0L400 200L200 400L0 200Z",fill:"none",stroke:"#a8521a","stroke-width":1.5}));
 for(const h of chartHouses(chart,kind)){
  const [x,y]=HOUSE_CENTERS[h.house-1];
  const group=svg("g",{"data-house":h.house,"data-rashi":h.rashi});
  group.append(svg("title",{},`भाव ${h.house}, ${h.rashiName}: ${h.grahas.map(g=>g.name).join(", ")||"कोई ग्रह नहीं"}`));
  group.append(svg("text",{x,y:y-12,"text-anchor":"middle","font-size":14,fill:"#9b4d1a","font-weight":700},(h.house===1?"ल ":"")+h.rashi));
  for(let i=0;i<h.grahas.length;i+=3){
   group.append(svg("text",{x,y:y+3+Math.floor(i/3)*13,"text-anchor":"middle","font-size":11,fill:"#38281b"},h.grahas.slice(i,i+3).map(g=>g.short).join(" ")));
  }
  s.append(group);
 }
 target.replaceChildren(s);
}
function render(chart){
 draw($("d1"),chart,"D1");draw($("d9"),chart,"D9");
 $("summary").textContent=[$("place").value.trim(), "लग्न: "+RASHI[chart.lagna.rashi-1],"नवांश लग्न: "+RASHI[chart.lagna.navamshaRashi-1]].filter(Boolean).join(" • ");
 const rows=chart.graha.map(g=>{
  const tr=document.createElement("tr");
  for(const v of [g.name,g.rashiName,g.longitude.toFixed(4),NAK[g.nakshatra-1],g.pada,g.navamshaRashiName,g.retrograde===null?"—":g.retrograde?"वक्री":"मार्गी"]){
   const td=document.createElement("td");td.textContent=v;tr.append(td);
  }
  return tr;
 });
 $("grahas").replaceChildren(...rows);
 const entries=[["UTC जन्मक्षण",chart.utc],["अयनांश (°)",chart.frames.ayanamsaDegrees.toFixed(6)],["TT–UTC (सेकंड)",chart.ttMinusUtcSeconds],["UT1–UTC (परीक्षण अनुमान)",chart.frames.ut1MinusUtcSeconds],["भाव पद्धति","राशि आधारित (whole sign)"],["इंजन",chart.provenance?.version??"draft"]];
 $("details").replaceChildren(...entries.flatMap(([k,v])=>{const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=k;dd.textContent=v;return [dt,dd]}));
 $("results").hidden=false;
}
function clearResults(){
 $("results").hidden=true;
 for(const id of ["d1","d9","grahas","details","summary"])$(id).replaceChildren();
}
function resetFold(){
 $("fold-label").hidden=true;
 $("fold").replaceChildren(new Option("चुनें",""));
}
let foldKey="";
let cityResults=[],selectedCity=null;
function resetCityList(){
 cityResults=[];$("place-results").replaceChildren(new Option("शहर चुनें",""));
 $("place-results-label").hidden=true;
}
$("place").addEventListener("input",()=>{
 // A changed city name must never keep another selected city's coordinates.
 if(selectedCity){$("lat").value="";$("lon").value="";$("zone").value="";selectedCity=null;foldKey="";resetFold();}
 resetCityList();$("place-status").textContent="";
 const q=$("place").value.trim();
 if(q.length<2)return;
 cityResults=matchPlaces(cityIndex,q);
 if(!cityResults.length){$("place-status").textContent="शहर नहीं मिला; निर्देशांक और समय क्षेत्र स्वयं भर सकते हैं।";return;}
 for(const [i,c] of cityResults.entries())$("place-results").append(new Option(c.name,String(i)));
 $("place-results-label").hidden=false;
 $("place-status").textContent="सही जिला/राज्य वाला शहर चुनें।";
});
$("place-results").addEventListener("change",()=>{
 const choice=$("place-results").value;
 if(choice==="")return;
 const c=cityResults[Number(choice)];
 if(!c)return;
 // Reuse the project's canonical Pithoragarh profile by stable GeoNames ID.
 const profile=String(c.id)==="1259503"?locations["pithoragarh-project-target"]:c;
 selectedCity=c.id;
 $("place").value=c.name;
 $("lat").value=String(profile.latitude);
 $("lon").value=String(profile.longitude);
 $("zone").value=c.timeZone;
 resetCityList();foldKey="";resetFold();clearResults();
 $("place-status").textContent="शहर चुना गया। ये शहर-केंद्र के निर्देशांक हैं।";
});
for(const id of ["lat","lon","zone"])$(id).addEventListener("input",()=>{
 if(selectedCity!==null){selectedCity=null;$("place").value="";resetCityList();$("place-status").textContent="स्थान स्वयं संशोधित किया गया है।";}
});

for(const id of ["date","time","zone","lat","lon","place","node"]){
 $(id).addEventListener("input",()=>{
  clearResults();$("status").textContent="";
  if(["date","time","zone"].includes(id)){foldKey="";resetFold();}
 });
}
$("example").addEventListener("click",()=>{
 const values={date:"2026-01-01",time:"12:00:00",place:"पिथौरागढ़ (परीक्षण)",zone:"Asia/Kolkata",lat:"29.5828",lon:"80.2182",node:"Mean"};
 for(const [id,v] of Object.entries(values))$(id).value=v;
 clearResults();foldKey="";resetFold();resetCityList();selectedCity="example";$("place-status").textContent="";$("status").textContent="परीक्षण विवरण भरे गए हैं।";
});
$("birth-form").addEventListener("submit",e=>{
 e.preventDefault();clearResults();$("status").textContent="";
 try{
  const input={date:$("date").value,time:$("time").value,timeZone:$("zone").value.trim()};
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
  if(+utc<Date.UTC(2017,0,1)||+utc>=Date.UTC(2026,11,13))throw new RangeError("इस परीक्षण की UTC समय-सीमा 2017–12 दिसंबर 2026 है।");
  const chart=calculate({utc,ttMinusUtcSeconds:69.184,ut1MinusUtcSeconds:0,timeSource:"preview only; UT1 approximated by UTC",observer:{latitude:$("lat").valueAsNumber,longitude:$("lon").valueAsNumber},nodeModel:$("node").value,speed:true});
  render(chart);$("status").textContent="परीक्षण गणना पूर्ण।";
 }catch(err){clearResults();$("status").textContent="गणना उपलब्ध नहीं: "+(err instanceof Error?err.message:"अमान्य विवरण");}
});
