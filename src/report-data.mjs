import {analyzeBhavaContext} from "./bhava-context.mjs";
import {chartHouses} from "./chart-layout.mjs";
import {analyzeClassicalPlacements} from "./graha-classical.mjs";
import {analyzeRemedyGuidance} from "./remedy-guidance.mjs";
import {analyzeNodeContext} from "./node-context.mjs";
import {analyzeClassicalDoshas} from "./classical-doshas.mjs";
import {analyzeKartari} from "./kartari-yogas.mjs";
import {analyzeClassicalYogas} from "./classical-yogas.mjs";
import {analyzeDevotionalIndications} from "./devotional-guidance.mjs";
import {calculateSripati,sripatiPlacement} from "./sripati.mjs";
import {activeDashaPeriods} from "./vimshottari.mjs";
import {dashaDevotionalChoices} from "./dasha-devotion.mjs";
import {conditionalDashaStotras} from "./dasha-stotra.mjs";

// Generic calculation-data transfer only; no private report template,
// contact/payment information, storage, network, or access control.
export function buildReportData({chart,observer,localBirth,place,zone,panchang,vara,gandanta=null,eclipseBirth=null,timeline,asOf}){
 if(!chart?.lagna||chart.graha?.length!==9||!Number.isFinite(Date.parse(chart.utc)))throw new TypeError("Calculated chart required");
 if(!observer||!Number.isFinite(observer.latitude)||!Number.isFinite(observer.longitude))throw new TypeError("Calculated observer required");
 if(typeof localBirth?.date!=="string"||typeof localBirth?.time!=="string"||typeof zone!=="string"||typeof place!=="string")throw new TypeError("Resolved local birth fields required");
 if(!panchang||!Number.isInteger(panchang.tithi))throw new TypeError("Calculated birth Panchang required");
 if(timeline?.birthMs!==Date.parse(chart.utc))throw new RangeError("Dasha timeline does not match chart");
 if(!(asOf instanceof Date)||!Number.isFinite(+asOf))throw new TypeError("Explicit report instant required");
 const bhava=calculateSripati({...chart.frames,longitude:observer.longitude,latitude:observer.latitude});
 const active=activeDashaPeriods(timeline,asOf);
 const period=p=>p?{lord:p.lord,startMs:p.startMs,endMs:p.endMs}:null;
 return {
  schema:"ohd-kundli-report-data-v1",generatedAt:asOf.toISOString(),version:chart.version,
  birth:{date:localBirth.date,time:localBirth.time,zone,place:place.slice(0,100),utc:chart.utc,latitude:observer.latitude,longitude:observer.longitude},
  calculation:{nodeModel:chart.nodeModel,ayanamsa:chart.frames.ayanamsaDegrees,timeSource:chart.frames.timeSource,engine:chart.provenance?.version??"draft",houseSystem:chart.houseSystem},
  lagna:chart.lagna,graha:chart.graha,
  houses:{D1:chartHouses(chart,"D1"),D9:chartHouses(chart,"D9")},
  panchang,vara:vara?.available?{available:true,varaName:vara.varaName,localDate:vara.localDate,sunriseMs:vara.sunriseMs,model:"standard horizon, sea-level reference, native Astronomy Engine time model"}:{available:false},
  sripati:{method:bhava.method,houses:bhava.houses,placements:chart.graha.map(g=>({id:g.id,...sripatiPlacement(bhava,g.longitude)}))},
  bhavaContext:analyzeBhavaContext(chart),
  classical:analyzeClassicalPlacements(chart),
  yogas:analyzeClassicalYogas(chart),
  kartari:analyzeKartari(chart),
  doshas:analyzeClassicalDoshas(chart),
  nodeContext:analyzeNodeContext(chart),
  remedyGuidance:analyzeRemedyGuidance(chart,timeline,asOf),
  gandanta,
  eclipseBirth,
  devotional:analyzeDevotionalIndications(chart),
  dasha:{yearDays:timeline.yearDays,balanceMethod:timeline.balanceMethod,birthLord:timeline.birthLord,balanceYears:timeline.balanceYears,asOfMs:+asOf,periods:timeline.periods.map(p=>({...period(p),antardashas:p.antardashas.map(period)})),active:active?{mahadasha:period(active.mahadasha),antardasha:period(active.antardasha),pratyantardasha:period(active.pratyantardasha)}:null},
  dashaDevotion:dashaDevotionalChoices(timeline,asOf),
  stotras:conditionalDashaStotras(chart,timeline,asOf)
 };
}
