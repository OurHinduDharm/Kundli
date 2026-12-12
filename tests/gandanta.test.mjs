import test from "node:test";
import assert from "node:assert/strict";
import {analyzeGandanta} from "../src/gandanta.mjs";
const T=Date.parse("2000-01-01T00:00:00Z"),M=60000;
const norm=x=>((x%360)+360)%360;
function fixture({moonTarget=240,tithiTarget=60,lagnaTarget=120,moonOffset=0,tithiOffset=0,lagnaOffset=0,clockShift=0,fail}={}){
 const sampleAt=(date,kind)=>{
  if(fail===kind&&+date!==T)throw Error("outside coverage");
  const minutes=(+date-T)/M,ttMinusUtcSeconds=64+(minutes>0?clockShift:0);
  const elapsed=minutes+(ttMinusUtcSeconds-64)/60;
  const [target,offset,rate]=kind==="moon"?[moonTarget,moonOffset,.009]:kind==="tithi"?[tithiTarget,tithiOffset,.008]:[lagnaTarget,lagnaOffset,.25];
  return {longitude:norm(target+(elapsed+offset)*rate),ttMinusUtcSeconds};
 };
 const longitude=sampleAt(new Date(T),"moon").longitude;
 const q=Math.floor(longitude*108/360);
 const chart={utc:new Date(T).toISOString(),graha:[{id:"Moon",longitude,nakshatra:Math.floor(q/4)+1,pada:q%4+1}],lagna:{longitude:sampleAt(new Date(T),"lagna").longitude}};
 return analyzeGandanta({chart,sampleAt});
}
const get=(r,id)=>r.rules.find(x=>x.id===id);
test("three junction types and abhuktamula are distinct",()=>{
 for(const target of [0,120,240]){
  const r=fixture({moonTarget:target,lagnaTarget:target});
  assert.equal(r.gandamula.member,true);
  assert.equal(get(r,"nakshatra").status,"present");
  assert.equal(get(r,"lagna").status,"present");
  assert.equal(get(r,"abhuktamula").status,target===240?"present":"absent");
 }
 for(const target of [0,60,120,180,240,300])assert.equal(get(fixture({tithiTarget:target}),"tithi").status,"present");
 assert.equal(get(fixture({tithiTarget:12}),"tithi").status,"absent");
});
test("inside, outside and numerical boundary for each temporal rule",()=>{
 for(const [id,key,before,after] of [["tithi","tithiOffset",48,48],["nakshatra","moonOffset",48,48],["lagna","lagnaOffset",12,12],["abhuktamula","moonOffset",120,192]]){
  for(const [offset,status] of [[-before-1,"absent"],[-before+1,"present"],[-before,"boundary"],[0,"present"],[after-1,"present"],[after,"boundary"],[after+1,"absent"]]){
   assert.equal(get(fixture({[key]:offset}),id).status,status,id+" "+offset);
  }
 }
});
test("Gandamula membership is not a time-window verdict",()=>{
 for(let n=1;n<=27;n++){
  const r=fixture({moonTarget:(n-.5)*360/27});
  assert.equal(r.gandamula.nakshatra,n);
  assert.equal(r.gandamula.member,[1,9,10,18,19,27].includes(n));
  assert.equal(get(r,"nakshatra").status,"absent");
 }
});
test("coverage failure is not absence; elapsed TT across an offset step",()=>{
 const r=fixture({fail:"lagna"});
 assert.equal(get(r,"lagna").status,"unavailable");
 assert.equal(get(r,"tithi").status,"present");
 const s=fixture({moonOffset:-47.99,clockShift:1});
 assert.equal(get(s,"nakshatra").status,"present");
 assert.ok(Math.abs(get(s,"nakshatra").offsetSeconds+47.99*60)<.002);
});
