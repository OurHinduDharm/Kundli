import test from "node:test";
import assert from "node:assert/strict";
import {digBala,tribhagaBala} from "../src/dig-kala-bala.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const weak={Sun:4,Moon:10,Mars:4,Mercury:7,Jupiter:7,Venus:10,Saturn:1};
const norm=x=>((x%360)+360)%360;
const chart={method:"sripati-madhya-sandhi",houses:[350,15,40,65,100,135,170,195,220,245,280,315].map((madhya,i)=>({house:i+1,madhya}))};
test("Digbala: exact weakest/opposite positions and circular quarter arcs, unequal quadrants",()=>{
 for(const id of ids){
  const h=weak[id],zero=chart.houses[h-1].madhya;
  assert.deepEqual(digBala(id,zero,chart),{weakestHouse:h,weakestLongitude:zero,virupas:0});
  assert.equal(digBala(id,norm(zero+180),chart).virupas,60);
  for(let d=0;d<=180;d++){
   for(const sign of [-1,1])assert.ok(Math.abs(digBala(id,norm(zero+sign*d),chart).virupas-d/3)<1e-10);
  }
 }
});
test("Digbala: rejects unsupported or malformed inputs",()=>{
 assert.throws(()=>digBala("Rahu",0,chart));
 for(const x of [-1,360,NaN,Infinity,"0",null])assert.throws(()=>digBala("Sun",x,chart));
 assert.throws(()=>digBala("Sun",0,{...chart,method:"whole-sign"}));
 const houses=chart.houses.map(h=>({...h}));houses[6].madhya++;
 assert.throws(()=>digBala("Sun",0,{...chart,houses}));
 houses[6]={...houses[0]};
 assert.throws(()=>digBala("Sun",0,{...chart,houses}));
});
test("Tribhaga: all grahas and both unequal-length periods; exact interval boundaries",()=>{
 for(const [period,start,end,lords] of [["day",100,1300,["Mercury","Sun","Saturn"]],["night",1300,1900,["Moon","Venus","Mars"]]]){
  const width=(end-start)/3;
  for(let i=0;i<3;i++)for(const id of ids)for(const t of [start+i*width,start+(i+0.5)*width,start+(i+1)*width-1]){
   assert.deepEqual(tribhagaBala(id,t,{period,start,end}),{period,third:i+1,lord:lords[i],virupas:id==="Jupiter"||id===lords[i]?60:0});
  }
  assert.throws(()=>tribhagaBala("Sun",end,{period,start,end}));
  assert.throws(()=>tribhagaBala("Sun",start-1,{period,start,end}));
 }
});
test("Tribhaga: rejects missing interval, wrong period, nodes, invalid times",()=>{
 assert.throws(()=>tribhagaBala("Sun",0));
 for(const opt of [{period:"dawn",start:0,end:10},{period:"day",start:0,end:0},{period:"day",start:10,end:0},{period:"night",start:0,end:Infinity}])
  assert.throws(()=>tribhagaBala("Sun",0,opt));
 assert.throws(()=>tribhagaBala("Rahu",0,{period:"day",start:0,end:1}));
});
