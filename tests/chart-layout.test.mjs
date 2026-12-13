import test from "node:test";
import assert from "node:assert/strict";
import {chartHouses,HOUSE_CENTERS,southChartSigns,SOUTH_SIGN_CELLS,southBhavaHouses,PUBLIC_CHART_NAMES} from "../src/chart-layout.mjs";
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
 assert.throws(()=>chartHouses(chart,"D60"));
});

test("South Indian fixed signs preserve every D1/D9 house and graha for every ascendant",()=>{
 const expected=[[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1],[0,0]];
 assert.deepEqual(SOUTH_SIGN_CELLS,expected);
 assert.equal(new Set(expected.map(x=>x.join(","))).size,12);
 for(let asc=1;asc<=12;asc++)for(const kind of ["D1","D9"]){
  const data={...chart,lagna:{rashi:asc,navamshaRashi:asc}};
  const south=southChartSigns(data,kind),north=chartHouses(data,kind);
  assert.equal(south[asc-1].house,1);
  for(let i=0;i<12;i++){
   const h=south[i];assert.equal(h.rashi,i+1);assert.deepEqual(h.cell,expected[i]);
   const {cell,...rest}=h;assert.deepEqual(rest,north.find(n=>n.rashi===h.rashi));
  }
 }
});

test("southern Sripati layout preserves calculated houses for all ascendants",()=>{
 const houses=Array.from({length:12},(_,i)=>({house:i+1,grahas:i===3?[{id:"Sun",short:"सू"}]:[]}));
 for(let asc=1;asc<=12;asc++){
  const mapped=southBhavaHouses(houses,asc);
  assert.equal(new Set(mapped.map(h=>h.cell.join(","))).size,12);
  for(const h of mapped){assert.deepEqual(h.cell,SOUTH_SIGN_CELLS[(asc+h.house-2)%12]);assert.deepEqual(h.grahas,houses[h.house-1].grahas);assert.equal("rashi" in h,false);}
 }
 assert.throws(()=>southBhavaHouses(houses,0));
 assert.throws(()=>southBhavaHouses([...houses.slice(0,11),houses[0]],1));
});

import {vargaRashi} from "../src/shodashavarga.mjs";
test("public extra vargas use exact lagna and planet longitudes; Moon chart starts at natal Moon",()=>{
 const data={lagna:{longitude:351.5,rashi:12,navamshaRashi:vargaRashi(351.5,9)},graha:[{id:"Sun",name:"सूर्य",longitude:12.4,rashi:1},{id:"Moon",name:"चन्द्र",longitude:100.1,rashi:4},{id:"MeanRahu",name:"राहु",longitude:245,rashi:9}]};
 const original=JSON.stringify(data);
 for(const kind of ["D2","D3","D4","D7","D10","D12","Chandra"]){
  const division=kind==="Chandra"?1:Number(kind.slice(1));
  const asc=kind==="Chandra"?4:vargaRashi(data.lagna.longitude,division);
  const h=chartHouses(data,kind),s=southChartSigns(data,kind);
  assert.ok(PUBLIC_CHART_NAMES[kind]);assert.equal(h[0].rashi,asc);
  for(const g of data.graha){const sign=vargaRashi(g.longitude,division);assert.ok(h.find(x=>x.rashi===sign).grahas.some(p=>p.id===g.id));}
  for(const v of s){const {cell,...rest}=v;assert.deepEqual(cell,SOUTH_SIGN_CELLS[v.rashi-1]);assert.deepEqual(rest,h.find(x=>x.rashi===v.rashi));}
 }
 assert.equal(JSON.stringify(data),original);
 assert.throws(()=>chartHouses(data,"D60"));
});
