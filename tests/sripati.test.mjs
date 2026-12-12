import test from "node:test";
import assert from "node:assert/strict";
import {calculateSripati,sripatiPlacement} from "../src/sripati.mjs";
const frame={greenwichApparentSiderealDegrees:0,longitude:0,latitude:0,trueObliquityDegrees:23.44,ayanamsaDegrees:0};
const norm=x=>((x%360)+360)%360;
const diff=(a,b)=>Math.abs(norm(a-b+180)-180);
test("cardinal equatorial frame gives expected equal houses",()=>{
 const s=calculateSripati(frame);
 assert.ok(diff(s.ascendant,90)<1e-10);
 assert.ok(diff(s.midheaven,0)<1e-10);
 assert.deepEqual(s.houses.map(h=>h.madhya),[90,120,150,180,210,240,270,300,330,0,30,60]);
 assert.ok(s.houses.every(h=>h.width===30));
 assert.equal(sripatiPlacement(s,75).house,1);
 assert.equal(sripatiPlacement(s,75).onSandhi,true);
 assert.equal(sripatiPlacement(s,74.99999).house,12);
});
test("all twelve houses cover the circle, preserve angular centres and opposite axes",()=>{
 for(const latitude of [-64,-33,0,19,29.58,51,64])for(let theta=0;theta<360;theta+=7){
  const s=calculateSripati({...frame,latitude,greenwichApparentSiderealDegrees:theta,longitude:80.2182,ayanamsaDegrees:24.1});
  assert.ok(Math.abs(s.houses.reduce((a,h)=>a+h.width,0)-360)<1e-9);
  assert.ok(diff(s.houses[0].madhya,s.ascendant)<1e-9);
  assert.ok(diff(s.houses[9].madhya,s.midheaven)<1e-9);
  for(const h of s.houses){
   const next=s.houses[h.house%12];
   assert.equal(h.end,next.start);
   assert.ok(h.width>0);
   assert.equal(sripatiPlacement(s,h.madhya).house,h.house);
   assert.equal(sripatiPlacement(s,h.start).house,h.house);
   assert.equal(sripatiPlacement(s,h.end).house,next.house);
   assert.equal(sripatiPlacement(s,norm(h.start-1e-7)).house,(h.house+10)%12+1);
   assert.ok(diff(h.madhya,s.houses[(h.house+5)%12].madhya+180)<1e-9);
  }
 }
});
test("ayanamsa rotates all house positions without changing their widths",()=>{
 const f={...frame,latitude:29.58,longitude:80.21,greenwichApparentSiderealDegrees:130};
 const a=calculateSripati(f),b=calculateSripati({...f,ayanamsaDegrees:24});
 for(let i=0;i<12;i++){
  assert.ok(diff(a.houses[i].madhya-24,b.houses[i].madhya)<1e-9);
  assert.ok(Math.abs(a.houses[i].width-b.houses[i].width)<1e-9);
 }
});
test("invalid frame and unsupported polar geometry fail closed",()=>{
 assert.throws(()=>calculateSripati({...frame,latitude:70}));
 assert.throws(()=>calculateSripati({...frame,ayanamsaDegrees:NaN}));
 assert.throws(()=>sripatiPlacement(calculateSripati(frame),360));
});
