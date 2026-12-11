import test from "node:test";
import assert from "node:assert/strict";
import {calculateLagna} from "../src/lagna.mjs";
const base={greenwichApparentSiderealDegrees:0,longitude:0,latitude:0,trueObliquityDegrees:23.44,ayanamsaDegrees:0};
const lagna=x=>calculateLagna({...base,...x});
const diff=(a,b)=>Math.abs(((a-b+540)%360)-180)*3600;
// Swiss Ephemeris 2.10.03 houses_armc(theta, latitude, obliquity, 'W').
// Geometry witnesses only, not an end-to-end birth-time audit.
test("Swiss ARMC reference witnesses agree within 0.00001 arcsecond",()=>{
 for(const [theta,latitude,expected] of [[0,29.5828,102.72495247711443],[123.456,29.5828,209.0805184382818],[234.567,28.6139,312.462632875756],[315.123,-33.8688,37.77580143985417],[89.999,66,179.99944779594156],[270.001,66,0.04161546445868374],[0,0,90],[180,0,270]])
  assert.ok(diff(lagna({greenwichApparentSiderealDegrees:theta,latitude}).tropical,expected)<0.00001);
});
test("east longitude is added to Greenwich and wrap is preserved",()=>{
 const a=lagna({greenwichApparentSiderealDegrees:350,longitude:80,latitude:29});
 const b=lagna({greenwichApparentSiderealDegrees:70,latitude:29});
 assert.equal(a.localSiderealDegrees,70);assert.equal(a.tropical,b.tropical);
 assert.equal(lagna({greenwichApparentSiderealDegrees:10,longitude:-20}).localSiderealDegrees,350);
});
test("sidereal conversion retains precise subdivisions",()=>{
 const a=lagna({ayanamsaDegrees:24});
 assert.equal(a.tropical,90);assert.equal(a.sidereal,66);assert.equal(a.rashi,3);
 assert.equal(a.nakshatra,5);assert.equal(a.pada,4);
});
test("polar cases and missing or invalid inputs are rejected",()=>{
 for(const x of [{latitude:67},{latitude:-67},{latitude:90},{longitude:181},{trueObliquityDegrees:0},{ayanamsaDegrees:NaN},{greenwichApparentSiderealDegrees:undefined}])
  assert.throws(()=>lagna(x));
});
test("ascendant lies on the mathematical horizon and eastern half at ordinary latitudes",()=>{
 const rad=Math.PI/180;
 for(const latitude of [-66,-30,0,30,66])for(let theta=0;theta<360;theta+=7){
  const {tropical}=lagna({latitude,greenwichApparentSiderealDegrees:theta});
  const l=tropical*rad,e=23.44*rad,p=latitude*rad,t=theta*rad;
  const x=Math.cos(l),y=Math.sin(l)*Math.cos(e),z=Math.sin(l)*Math.sin(e);
  assert.ok(Math.abs(x*Math.cos(p)*Math.cos(t)+y*Math.cos(p)*Math.sin(t)+z*Math.sin(p))<1e-12);
  assert.ok(-x*Math.sin(t)+y*Math.cos(t)>0);
 }
});
