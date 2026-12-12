import test from "node:test";
import assert from "node:assert/strict";
import {sripatiKranti,sripatiAyanaBala,sripatiCheshtaFromKendra,sripatiCheshtaBala,sripatiLuminaryCheshta} from "../src/ayana-cheshta.mjs";
import {sripatiPakshaBala} from "../src/natonnata-paksha.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const close=(a,b,tolerance=1e-9)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} != ${b}`);
test("Sripati pp44–45: classical kranti knots, quadrants and printed example",()=>{
 const minutes=[0,362,703,1002,1238,1388,1440];
 for(let i=0;i<=6;i++){
  const x=i*15,k=minutes[i]/60;
  close(sripatiKranti(x),k);
  close(sripatiKranti(180-x),k);
  close(sripatiKranti(180+x),-k);
  close(sripatiKranti((360-x)%360),-k);
 }
 const sun=39+31/60+8/3600;
 // Printed rounded value differs by under 0.01 arcminute.
 close(sripatiKranti(sun)*60,892.737,0.01);
 close(sripatiKranti(7.5),181/60);
});
test("Ayana sign convention and undoubled luminary strengths",()=>{
 for(const id of ids){
  const north=["Sun","Mars","Jupiter","Venus","Mercury"].includes(id);
  close(sripatiAyanaBala(id,0).virupas,30);
  close(sripatiAyanaBala(id,180).virupas,30);
  close(sripatiAyanaBala(id,90).virupas,north?60:0);
  close(sripatiAyanaBala(id,270).virupas,id==="Mercury"||!north?60:0);
 }
 const ayana=sripatiAyanaBala("Sun",39+31/60+8/3600).virupas;
 close(sripatiLuminaryCheshta("Sun",ayana).virupas,ayana);
 const paksha=sripatiPakshaBala("Moon",{sunLongitude:0,moonLongitude:90}).virupas;
 close(paksha,30);
 close(sripatiLuminaryCheshta("Moon",paksha).virupas,30);
});
test("Sripati p50 printed kendra inputs reproduce five star graha strengths",()=>{
 for(const [id,k,v] of [["Mars",325.989,11.337],["Mercury",217.059,47.647],["Jupiter",216.760,47.747],["Venus",351.085,2.972],["Saturn",11.270,3.757]])
  close(sripatiCheshtaFromKendra(id,k).virupas,v,0.0005);
 for(const k of [0,90,180,270,359.999])
  close(sripatiCheshtaFromKendra("Mars",k).virupas,Math.min(k,360-k)/3);
});
test("Cheshta circular midpoint across zero, both arc directions and exact opposition",()=>{
 for(const [meanLongitude,trueLongitude] of [[350,10],[10,350]]){
  const r=sripatiCheshtaBala("Mars",{meanLongitude,trueLongitude,sighrochchaLongitude:90});
  close(r.midpointDegrees,0);close(r.kendraDegrees,90);close(r.virupas,30);
 }
 const r=sripatiCheshtaBala("Venus",{meanLongitude:30,trueLongitude:50,sighrochchaLongitude:10});
 close(r.midpointDegrees,40);close(r.kendraDegrees,330);close(r.virupas,10);
 assert.throws(()=>sripatiCheshtaBala("Mars",{meanLongitude:0,trueLongitude:180,sighrochchaLongitude:0}));
});
test("Invalid longitudes, unknown grahas and missing or out-of-range inputs rejected",()=>{
 for(const x of [-1,360,NaN,Infinity,null,"0",undefined]){
  assert.throws(()=>sripatiKranti(x));
  assert.throws(()=>sripatiCheshtaFromKendra("Mars",x));
  assert.throws(()=>sripatiCheshtaBala("Mars",{meanLongitude:0,trueLongitude:x,sighrochchaLongitude:0}));
 }
 assert.throws(()=>sripatiAyanaBala("Rahu",0));
 assert.throws(()=>sripatiCheshtaFromKendra("Sun",0));
 assert.throws(()=>sripatiCheshtaBala("Saturn",{}));
 assert.throws(()=>sripatiLuminaryCheshta("Jupiter",30));
 for(const x of [-1,61,NaN,Infinity,null,"30"])assert.throws(()=>sripatiLuminaryCheshta("Moon",x));
});
