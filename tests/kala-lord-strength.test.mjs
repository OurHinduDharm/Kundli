import test from "node:test";
import assert from "node:assert/strict";
import {sripatiKalaLords,sripatiKalaLordBala} from "../src/kala-lord-strength.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
test("Sripati III.14 printed pp41–43: year, month, day and hora",()=>{
 const input={ahargana:714404106135,horaIndex:24};
 assert.deepEqual(sripatiKalaLords(input),{method:"sripati-III-14",yearLord:"Jupiter",monthLord:"Venus",dayLord:"Venus",horaLord:"Moon"});
 const expected={Sun:0,Moon:60,Mars:0,Mercury:0,Jupiter:15,Venus:75,Saturn:0};
 for(const id of ids)assert.equal(sripatiKalaLordBala(id,input).virupas,expected[id]);
});
test("Month 30-day and year 360-day boundaries, not misprinted 350",()=>{
 assert.equal(sripatiKalaLords({ahargana:29,horaIndex:1}).monthLord,"Sun");
 assert.equal(sripatiKalaLords({ahargana:30,horaIndex:1}).monthLord,"Mars");
 for(const ahargana of [349,350,359])assert.equal(sripatiKalaLords({ahargana,horaIndex:1}).yearLord,"Sun");
 assert.equal(sripatiKalaLords({ahargana:360,horaIndex:1}).yearLord,"Mercury");
});
test("Each weekday first hora, 7-hour periodicity, and conserved 150 virupas",()=>{
 for(let ahargana=0;ahargana<730;ahargana+=1){
  const first=sripatiKalaLords({ahargana,horaIndex:1});
  assert.equal(first.dayLord,first.horaLord);
  for(const horaIndex of [1,2,7,8,24]){
   const input={ahargana,horaIndex};
   assert.equal(ids.reduce((s,id)=>s+sripatiKalaLordBala(id,input).virupas,0),150);
  }
  assert.equal(sripatiKalaLords({ahargana,horaIndex:8}).horaLord,first.horaLord);
 }
});
test("Reject unknown epoch input, noninteger and out-of-range hora, and nodes",()=>{
 for(const ahargana of [-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,"123",null])
  assert.throws(()=>sripatiKalaLords({ahargana,horaIndex:1}));
 for(const horaIndex of [0,25,1.5,NaN,Infinity,"1",null])
  assert.throws(()=>sripatiKalaLords({ahargana:1,horaIndex}));
 assert.throws(()=>sripatiKalaLordBala("Rahu",{ahargana:1,horaIndex:1}));
});
