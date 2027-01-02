import test from "node:test";
import assert from "node:assert/strict";
import {findCurrentRashiExit,currentGrahaResidence,currentGrahaResidenceDate} from "../src/gochara-residence.mjs";
const DAY=86400000, wrap=x=>((x%360)+360)%360;
const run=(fn,days=4,maxRate=20,maxSamples)=>findCurrentRashiExit({startMs:0,limitMs:days*DAY,longitudeAt:ms=>wrap(fn(ms/DAY)),maxRate,...(maxSamples===undefined?{}:{maxSamples})});
function bracket(r,expected,direction,target){
 assert.equal(r.status,"candidate");
 assert.ok(r.beforeMs<=expected*DAY&&r.afterMs>=expected*DAY,JSON.stringify(r));
 assert.ok(r.afterMs-r.beforeMs<=15000);
 assert.ok(r.firstPossibleMs<=r.beforeMs);
 assert.equal(r.direction,direction);assert.equal(r.targetLongitude,target);
}
test("direct and retrograde first exits, including the 360/0 wrap",()=>{
 bracket(run(d=>25+5*d),1,1,30);
 bracket(run(d=>35-5*d),1,-1,30);
 bracket(run(d=>355+5*d),1,1,0);
 bracket(run(d=>5-5*d),1,-1,0);
});
test("detect an exit and return between same-sign daily endpoints",()=>{
 // Peak outside sign, then returns; both endpoints are initially inside.
 const fn=d=>29+2*Math.sin(Math.PI*d);
 const expected=Math.asin(.5)/Math.PI;
 bracket(run(fn,1,10),expected,1,30);
});
test("near tangent earlier than a later confirmed exit is withheld",()=>{
 // Touching the lower edge without leaving the current sign may not be
 // resolved from finite samples; never silently claim the later exit.
 const fn=d=>d<1?1- Math.sin(Math.PI*d):1+15*(d-1);
 const r=run(fn,4,20);
 assert.notEqual(r.status,"candidate");
 const upper=run(d=>29+Math.sin(Math.PI*d),1,10);
 assert.equal(upper.status,"earlier-exit-unresolved");
});
test("no fabricated date when coverage, initial boundary or budget blocks search",()=>{
 assert.equal(run(()=>15).status,"no-exit-in-coverage");
 assert.equal(run(()=>29.999).status,"start-boundary-review");
 assert.equal(run(d=>15+d/10,4,2,2).status,"search-unavailable");
 assert.equal(run(d=>15+25*d,1,2).status,"search-unavailable");
 assert.throws(()=>run(()=>15,4,31));
});
test("actual wrapper passes exact UTC and reviewed TT offset to shared provider; refuses beyond coverage",()=>{
 const now=new Date("2027-06-26T00:00:00Z"),seen=[];
 const core={at(utc,offset){seen.push([+utc,offset]);return {position(body){assert.equal(body,"Moon");return {sidereal:wrap(25+5*(+utc-+now)/DAY)};}}}};
 const r=currentGrahaResidence({core,now,body:"Moon"});
 assert.equal(r.status,"candidate");assert.ok(r.beforeMs<=+now+DAY&&r.afterMs>=+now+DAY);
 assert.ok(seen.every(([ms,tt])=>ms<Date.parse("2027-06-28T00:00:00Z")&&tt===69.184));
 assert.throws(()=>currentGrahaResidence({core,now:new Date("2027-06-28T00:00:00Z"),body:"Moon"}));
 assert.throws(()=>currentGrahaResidence({core,now,body:"Ketu"}));
});

test("public residence date is robust to angular perturbations and uses IST, not precise minutes",()=>{
 const now=new Date("2027-06-26T00:00:00Z");
 const core={at(utc){return {position(){return {sidereal:wrap(25+5*(+utc-+now)/DAY)};}}}};
 assert.equal(currentGrahaResidenceDate({core,now,body:"Moon",expectedRashi:1}),"2027-06-27");
 assert.equal(currentGrahaResidenceDate({core,now,body:"Moon",expectedRashi:2}),null);
});
test("public residence date is withheld near local midnight, uncertain initial boundary and no coverage exit",()=>{
 const now=new Date("2027-06-25T18:30:00Z");
 const core=fn=>({at(utc){return {position(){return {sidereal:wrap(fn((+utc-+now)/DAY))};}}}});
 assert.equal(currentGrahaResidenceDate({core:core(d=>25+5*d),now,body:"Moon",expectedRashi:1}),null);
 assert.equal(currentGrahaResidenceDate({core:core(d=>29.999+5*d),now,body:"Moon",expectedRashi:1}),null);
 assert.equal(currentGrahaResidenceDate({core:core(()=>15),now,body:"Moon",expectedRashi:1}),null);
});
test("public date withheld when either shifted first exit has a different direction",()=>{
 const now=new Date("2027-06-24T00:00:00Z");
 // A shallow reverse excursion only approaches the lower boundary;
 // a later upward exit exists, but perturbation may expose the earlier exit.
 const core={at(utc){const d=(+utc-+now)/DAY,x=d<1?1-0.999*Math.sin(Math.PI*d):1+15*(d-1);return {position(){return {sidereal:wrap(x)};}}}};
 assert.equal(currentGrahaResidenceDate({core,now,body:"Moon",expectedRashi:1}),null);
});
