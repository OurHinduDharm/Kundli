import test from "node:test";
import assert from "node:assert/strict";
import {birthLunarEras} from "../src/birth-lunar-eras.mjs";
const D=86400000,mod=x=>((x%360)+360)%360;
function run(date,day,sun=d=>345+d){
 return birthLunarEras({vara:{available:true,localDate:date,sunriseMs:day*D},at:ms=>({angle:k=>k==="Tithi"?mod(ms/D*12):mod(sun(ms/D))})});
}
test("Chaitra new lunation changes both era numbers; purnimanta Krishna Chaitra does not",()=>{
 assert.equal(run("2026-03-18",-1).vikram,2082);
 assert.equal(run("2026-03-19",0).vikram,2083);
 assert.equal(run("2026-03-19",0).shaka,1948);
 assert.equal(run("2027-04-06",-1).shaka,1948);
 assert.equal(run("2027-04-07",1).shaka,1949);
});
test("adhika Chaitra already starts the year; regular Chaitra does not start it again",()=>{
 const sun=d=>d<30?335+d/3:345+d-30;
 assert.equal(run("2029-03-20",1,sun).vikram,2086);
 assert.equal(run("2029-04-20",31,sun).vikram,2086);
});
test("winter and summer use the civil year only on unambiguous sides",()=>{
 for(const [date,v,s] of [["1900-01-01",1956,1821],["2026-02-28",2082,1947],["2026-05-01",2083,1948],["2040-12-31",2097,1962]]){
  const r=run(date,0);assert.equal(r.vikram,v);assert.equal(r.shaka,s);
 }
 assert.equal(run("1899-12-31",0).available,false);
 assert.equal(birthLunarEras({vara:null}).available,false);
 assert.throws(()=>run("2026-02-30",0));
 assert.equal(run("2026-03-19",5,d=>30+d).available,false);
});
