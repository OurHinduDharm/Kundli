import test from "node:test";
import assert from "node:assert/strict";
import {analyzeEclipseBirth} from "../src/eclipse-birth.mjs";
const birth=Date.parse("2000-01-01T12:00:00Z"),day=86400000;
const at=tt=>({tt,date:new Date(birth+tt*day)});
function fixture({global=0,solarStart=-.05,solarEnd=.05,lunarPeak=30,partial=60,penum=120,sunAltitude=40,moonAltitude=20,fail=false}={}){
 let localCalls=0;
 const astronomy={
  Observer:class {},
  AstroTime:{FromTerrestrialTime:at},
  SearchGlobalSolarEclipse:()=>({peak:at(global)}),
  SearchLocalSolarEclipse:()=>{localCalls++;if(fail)throw Error("failure");return {kind:"partial",partial_begin:{time:at(solarStart)},partial_end:{time:at(solarEnd)}}},
  SearchLunarEclipse:()=>({kind:partial?"partial":"penumbral",peak:at(lunarPeak),sd_partial:partial,sd_penum:penum}),
  Equator:body=>({ra:body==="Sun"?1:2,dec:0}),
  Horizon:(t,o,ra)=>({altitude:ra===1?sunAltitude:moonAltitude})
 };
 const result=analyzeEclipseBirth({chart:{utc:new Date(birth).toISOString(),frames:{ttDaysSinceJ2000:0}},observer:{latitude:29.5,longitude:80.2},astronomy});
 return {result,localCalls};
}
test("real contact interval and local horizon determine solar outcome",()=>{
 assert.equal(fixture().result.solar.status,"present");
 assert.equal(fixture({sunAltitude:-10}).result.solar.status,"below-horizon");
 assert.equal(fixture({sunAltitude:.5}).result.solar.status,"boundary");
 assert.equal(fixture({solarStart:0}).result.solar.status,"boundary");
 assert.equal(fixture({solarStart:1,solarEnd:1.1}).result.solar.status,"absent");
 assert.equal(fixture({global:30}).localCalls,0);
 assert.equal(fixture({global:30}).result.solar.status,"absent");
 assert.equal(fixture({fail:true}).result.solar.status,"unavailable");
});
test("main shadow not penumbral-only; lunar visibility independent of solar",()=>{
 assert.equal(fixture({global:30,lunarPeak:0}).result.lunar.status,"present");
 assert.equal(fixture({global:30,lunarPeak:0,moonAltitude:-20}).result.lunar.status,"below-horizon");
 assert.equal(fixture({global:30,lunarPeak:0,partial:0}).result.lunar.status,"absent");
 assert.equal(fixture({global:30,lunarPeak:0,partial:0}).result.lunar.penumbral,true);
 assert.equal(fixture({global:30,lunarPeak:60/1440}).result.lunar.status,"boundary");
 assert.equal(fixture({global:30,lunarPeak:90/1440}).result.lunar.penumbral,true);
 assert.equal(fixture({global:30,lunarPeak:90/1440}).result.lunar.status,"absent");
 assert.equal(fixture({global:30,lunarPeak:30}).result.lunar.status,"absent");
});
test("invalid contact data and invalid birth fail closed",()=>{
 assert.equal(fixture({solarStart:1,solarEnd:0}).result.solar.status,"unavailable");
 assert.throws(()=>analyzeEclipseBirth({chart:{utc:"bad"},observer:{},astronomy:{}}));
});
