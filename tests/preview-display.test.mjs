import test from "node:test";
import assert from "node:assert/strict";
import {formatLongitude,formatDashaTime,freeDashaPeriods,formatRashiDms} from "../preview/display.mjs";

test("rounding never moves a displayed longitude into the next sign",()=>{
 for(let edge=30;edge<=360;edge+=30){
  assert.equal(formatLongitude(edge-0.00001),"< "+edge.toFixed(4));
  assert.equal(formatLongitude(edge%360),(edge%360).toFixed(4));
 }
 assert.equal(formatLongitude(12.34567),"12.3457");
});

test("two UTC dasha boundaries on the same date remain distinguishable",()=>{
 assert.equal(formatDashaTime(Date.UTC(2026,0,1,0,30)),"01-01-2026 00:30:00");
 assert.equal(formatDashaTime(Date.UTC(2026,0,1,18,45,2)),"01-01-2026 18:45:02");
});

test("IST and historical civil offsets project the same dasha instant",()=>{
 assert.equal(formatDashaTime(Date.UTC(2001,3,10,19,25),"Asia/Kolkata"),"11-04-2001 00:55:00");
 assert.equal(formatDashaTime(Date.UTC(2026,11,12,22,8,57),"Asia/Kolkata"),"13-12-2026 03:38:57");
 assert.equal(formatDashaTime(Date.UTC(1942,9,1),"Asia/Kolkata"),"01-10-1942 06:30:00");
});

import {buildVimshottari} from "../src/vimshottari.mjs";
test("free dasha window retains exact endpoints and excludes distant periods",()=>{
 const timeline=buildVimshottari({utc:new Date("2000-01-01T00:00:00Z"),moonLongitude:0,yearDays:365.25,balanceMethod:"lunar-arc"});
 const before=JSON.stringify(timeline);
 for(const at of [timeline.birthMs,timeline.birthMs+5000*86400000,timeline.periods[1].startMs-1,timeline.horizonMs-1,timeline.horizonMs]){
  const end=at+365*86400000,overlaps=p=>p.endMs>at&&p.startMs<end;
  const shown=freeDashaPeriods(timeline,new Date(at));
  assert.deepEqual(shown.map(p=>p.lord),timeline.periods.filter(overlaps).map(p=>p.lord));
  for(const p of shown){
   const original=timeline.periods.find(v=>v.startMs===p.startMs);
   assert.equal(p.endMs,original.endMs);
   assert.deepEqual(p.antardashas.map(a=>a.startMs),original.antardashas.filter(overlaps).map(a=>a.startMs));
   for(const a of p.antardashas){const source=original.antardashas.find(v=>v.startMs===a.startMs);assert.deepEqual(a.pratyantardashas,source.pratyantardashas.filter(overlaps));}
  }
 }
 assert.equal(JSON.stringify(timeline),before);
 assert.deepEqual(freeDashaPeriods(timeline,new Date(timeline.horizonMs)),[]);
});

test("rashi DMS is readable and never crosses a sign boundary",()=>{
 assert.equal(formatRashiDms(0),"0°00′00″");
 assert.equal(formatRashiDms(42.1849),"12°11′06″");
 for(let edge=30;edge<=360;edge+=30){assert.equal(formatRashiDms(edge-0.00001),"29°59′59″");assert.equal(formatRashiDms(edge%360),"0°00′00″");}
 assert.throws(()=>formatRashiDms(360));
});
