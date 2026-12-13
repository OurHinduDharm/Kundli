import test from "node:test";
import assert from "node:assert/strict";
import {baladiAvastha,jagradadiAvastha} from "../src/graha-avastha.mjs";
const states=["bala","kumara","yuva","vriddha","mrita"];
const grahas=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
test("all seven grahas, twelve signs and all five exact boundaries",()=>{
 for(const id of grahas)for(let s=0;s<12;s++)for(let p=0;p<5;p++){
  const start=s*30+p*6,expected=states[s%2===0?p:4-p];
  assert.equal(baladiAvastha(id,start).state,expected);
  assert.equal(baladiAvastha(id,start+5.999999).state,expected);
  assert.equal(baladiAvastha(id,start+3).rashi,s+1);
 }
});
test("own/exaltation and debility take precedence over supplied relationship",()=>{
 assert.equal(jagradadiAvastha("Sun",120,{relationship:"enemy"}).state,"jagrat");
 assert.equal(jagradadiAvastha("Sun",10).state,"jagrat");
 assert.equal(jagradadiAvastha("Sun",190,{relationship:"friend"}).state,"sushupta");
});
test("friend, neutral, enemy and unknown remain distinct without a hidden default",()=>{
 for(const relationship of ["friend","neutral"])assert.equal(jagradadiAvastha("Sun",65,{relationship}).state,"swapna");
 assert.equal(jagradadiAvastha("Sun",65,{relationship:"enemy"}).state,"sushupta");
 assert.deepEqual(jagradadiAvastha("Sun",65),{method:"BPHS-46-5-6",id:"Sun",rashi:3,state:null,status:"indeterminate"});
});
test("reject unsupported grahas, longitudes and relationships",()=>{
 for(const x of [-1,360,NaN,Infinity])assert.throws(()=>baladiAvastha("Sun",x),RangeError);
 assert.throws(()=>baladiAvastha("MeanRahu",10),RangeError);
 assert.throws(()=>jagradadiAvastha("TrueKetu",10),RangeError);
 assert.throws(()=>jagradadiAvastha("Sun",65,{relationship:"invented"}),RangeError);
});
