import test from "node:test";
import assert from "node:assert/strict";
import {chartHouses,HOUSE_CENTERS} from "../src/chart-layout.mjs";
const chart={lagna:{rashi:12,navamshaRashi:5},graha:[{id:"Sun",name:"सूर्य",rashi:1,navamshaRashi:5},{id:"Moon",name:"चन्द्र",rashi:12,navamshaRashi:4}]};
test("D1 fixed houses rotate signs from lagna and wrap",()=>{
 const h=chartHouses(chart);
 assert.equal(h.length,12);assert.equal(h[0].rashi,12);assert.equal(h[1].rashi,1);
 assert.equal(h[0].grahas[0].id,"Moon");assert.equal(h[1].grahas[0].id,"Sun");
 assert.equal(new Set(HOUSE_CENTERS.map(p=>p.join(","))).size,12);
});
test("D9 independently uses navamsha lagna and sign",()=>{
 const h=chartHouses(chart,"D9");assert.equal(h[0].rashi,5);
 assert.equal(h[0].grahas[0].id,"Sun");assert.equal(h[11].grahas[0].id,"Moon");
});
test("no invented lagna or duplicate graha",()=>{
 assert.throws(()=>chartHouses({...chart,lagna:null}));
 assert.throws(()=>chartHouses({...chart,graha:[...chart.graha,chart.graha[0]]}));
 assert.throws(()=>chartHouses(chart,"D10"));
});
