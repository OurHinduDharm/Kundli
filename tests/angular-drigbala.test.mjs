import test from "node:test";
import assert from "node:assert/strict";
import {sripatiAngularAspect,sripatiDrigBala} from "../src/angular-drigbala.mjs";
const ids=["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn"];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
const deg=(s,d,m,sec)=>30*s+d+m/60+sec/3600;
test("Sripati II.2–6, printed pp16–19: source Sun to Moon and Jupiter to Sun",()=>{
 const sun=deg(0,17,43,30),moon=deg(9,14,29,39),jupiter=deg(8,1,25,1);
 const a=sripatiAngularAspect("Sun",sun,moon);
 close(a.arcDegrees,266+46/60+9/3600);
 close(a.virupas,(33+13/60+51/3600)/2);
 const j=sripatiAngularAspect("Jupiter",jupiter,sun);
 close(j.arcDegrees,136+18/60+29/3600);
 close(j.virupas,2*(13+41/60+31/3600));
});
test("all classical aspect knots including directed special aspects",()=>{
 const base=[0,0,15,45,30,0,60,45,30,15,0,0];
 const special={Mars:[3,7],Jupiter:[4,8],Saturn:[2,9]};
 for(const id of ids)for(let i=0;i<12;i++){
  const expected=special[id]?.includes(i)?60:base[i];
  assert.equal(sripatiAngularAspect(id,0,i*30).virupas,expected);
  const next=(i+1)%12,nextValue=special[id]?.includes(next)?60:base[next];
  close(sripatiAngularAspect(id,350,(350+i*30+15)%360).virupas,(expected+nextValue)/2);
 }
 assert.equal(sripatiAngularAspect("Mars",0,90).virupas,60);
 assert.equal(sripatiAngularAspect("Mars",90,0).virupas,15);
});
test("signed Drigbala: quarter of received aspects, no self contribution",()=>{
 const positions=ids.map((id,i)=>({id,longitude:[180,0,90,30,60,150,270][i]}));
 const classification={Moon:"benefic",Mars:"malefic",Mercury:"benefic",Jupiter:"benefic",Venus:"benefic",Saturn:"malefic"};
 // Moon 60, Mars 60, Mercury 0, Jupiter 60, Venus 0, Saturn 60.
 // Saturn -> Sun: directed 270 degrees; Mars -> Sun: directed 90 degrees.
 const r=sripatiDrigBala("Sun",positions,classification);
 assert.equal(r.contributions.length,6);
 assert.ok(!r.contributions.some(c=>c.id==="Sun"));
 assert.deepEqual(r.contributions.map(c=>c.aspectVirupas),[60,60,0,60,0,60]);
 close(r.virupas,0);
 const negative=Object.fromEntries(ids.map(id=>[id,"malefic"]));
 close(sripatiDrigBala("Sun",positions,negative).virupas,-60);
});
test("invalid coordinates, nodes, missing classifications and duplicate positions rejected",()=>{
 for(const x of [-1,360,NaN,Infinity,null,"0"])assert.throws(()=>sripatiAngularAspect("Sun",0,x));
 assert.throws(()=>sripatiAngularAspect("Rahu",0,180));
 const positions=ids.map(id=>({id,longitude:0}));
 const all=Object.fromEntries(ids.map(id=>[id,"benefic"]));
 assert.throws(()=>sripatiDrigBala("Sun",positions,{}));
 assert.throws(()=>sripatiDrigBala("Sun",positions.slice(1),all));
 assert.throws(()=>sripatiDrigBala("Sun",[...positions.slice(1),positions[1]],all));
 assert.throws(()=>sripatiDrigBala("Sun",positions,{...all,Moon:"neutral"}));
});
