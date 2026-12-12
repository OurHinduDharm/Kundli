import test from "node:test";
import assert from "node:assert/strict";
import {natonnataBala,sripatiPakshaBala} from "../src/natonnata-paksha.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const day=["Sun","Jupiter","Venus"];
const benefics=["Moon","Mercury","Jupiter","Venus"];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
test("Sripati I.3 and III.9–10, sample nata 15 gh 57.5 vigh",()=>{
 const nataGhatis=15+57.5/60;
 for(const id of ids)close(natonnataBala(id,{nataGhatis}).virupas,id==="Mercury"?60:day.includes(id)?28+1/12:31+11/12);
});
test("Natonnata endpoints, complement and invalid input",()=>{
 for(const id of ids)for(const nataGhatis of [0,7.5,15,22.5,30]){
  const b=natonnataBala(id,{nataGhatis}).virupas;
  close(b,id==="Mercury"?60:day.includes(id)?60-2*nataGhatis:2*nataGhatis);
 }
 for(const x of [-1,31,NaN,Infinity,null,"15"])assert.throws(()=>natonnataBala("Sun",{nataGhatis:x}));
 assert.throws(()=>natonnataBala("Rahu",{nataGhatis:0}));
});
test("Sripati III.11–12, worked sample longitude",()=>{
 const sunLongitude=17+43/60+30/3600;
 const moonLongitude=270+14+29/60+39/3600;
 for(const id of ids){
  const r=sripatiPakshaBala(id,{sunLongitude,moonLongitude});
  close(r.elongationDegrees,93+13/60+51/3600);
  close(r.virupas,benefics.includes(id)?31.07694444444444:28.92305555555556);
 }
});
test("Paksha endpoints, both half cycles, wrap and explicit Moon convention",()=>{
 for(const sunLongitude of [0,17,350])for(const d of [0,30,90,180,270,330]){
  const moonLongitude=(sunLongitude+d)%360;
  for(const id of ids)close(sripatiPakshaBala(id,{sunLongitude,moonLongitude}).virupas,benefics.includes(id)?Math.min(d,360-d)/3:60-Math.min(d,360-d)/3);
 }
 assert.throws(()=>sripatiPakshaBala("Ketu",{sunLongitude:0,moonLongitude:0}));
 for(const x of [-1,360,NaN,Infinity,null,"15"])assert.throws(()=>sripatiPakshaBala("Moon",{sunLongitude:0,moonLongitude:x}));
});
