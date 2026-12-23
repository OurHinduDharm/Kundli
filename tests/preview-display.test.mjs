import test from "node:test";
import assert from "node:assert/strict";
import {formatLongitude,formatDashaTime,freeDashaPeriods,formatRashiDms,formatCivilDate,formatBirthTime,formatBirthEntry,formatGrahaDignity,formatPitriCheck} from "../preview/display.mjs";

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

import {grahaDignity} from "../src/graha-classical.mjs";
import {normalizeBirthClock} from "../src/birth-time.mjs";
test("birth civil time and dates have explicit AM/PM without changing normalized instant",()=>{
 assert.equal(formatCivilDate("2026-12-18"),"18-12-2026");
 assert.equal(formatBirthTime("00:00:00"),"12:00 AM");
 assert.equal(formatBirthTime("12:00:00"),"12:00 PM");
 assert.equal(formatBirthTime("23:59:59"),"11:59:59 PM");
 assert.equal(formatBirthTime("01:05:00"),"01:05 AM");
 const entry=normalizeBirthClock({date:"2026-12-18",time:"12:01:03",period:"AM",nextDay:true});
 assert.equal(entry.date,"2026-12-19");
 assert.equal(entry.time,"00:01:03");
 assert.equal(formatBirthEntry(entry),"19-12-2026 · 12:01:03 AM");
});
test("degree-based dignity display supersedes overlapping exalted sign label",()=>{
 const display=(id,degree,vargottama=false)=>formatGrahaDignity({dignity:grahaDignity(id,degree),vargottama});
 assert.equal(display("Moon",33),"उच्च राशि");
 assert.equal(display("Moon",33+1e-8),"मूलत्रिकोण (उच्च राशि)");
 assert.equal(display("Moon",30+16+33/60+29/3600,true),"मूलत्रिकोण (उच्च राशि) · वर्गोत्तम");
 assert.equal(display("Moon",59.999),"मूलत्रिकोण (उच्च राशि)");
 assert.equal(display("Mercury",165),"उच्च राशि · स्वराशि");
 assert.equal(display("Mercury",165+1e-8),"मूलत्रिकोण (उच्च राशि) · स्वराशि");
 assert.equal(display("Moon",45+180),"नीच राशि");
 assert.equal(display("MeanRahu",45),"—");
});
test("partial pitri conditions do not read like a positive overall diagnosis",()=>{
 assert.equal(formatPitriCheck({status:"yes"},"no-match"),"शर्त उपस्थित (अकेले पर्याप्त नहीं)");
 assert.equal(formatPitriCheck({status:"yes"},"conditions-match"),"शर्त उपस्थित");
 assert.equal(formatPitriCheck({status:"no"},"no-match"),"शर्त अनुपस्थित");
 assert.equal(formatPitriCheck({status:"uncertain"},"indeterminate"),"स्थिति स्पष्ट नहीं");
});

import {localBirthFormatter} from "../preview/display.mjs";
test("local sensitivity samples cross midnight and preserve birth seconds",()=>{
 const fmt=localBirthFormatter("Asia/Kolkata");
 assert.match(fmt(new Date("2026-12-31T18:29:45Z")),/^31-12-2026 · 11:59:45 PM /);
 assert.match(fmt(new Date("2026-12-31T18:30:45Z")),/^01-01-2027 · 12:00:45 AM /);
});
test("the repeated local hour remains distinguishable by offset",()=>{
 const fmt=localBirthFormatter("America/New_York");
 const a=fmt(new Date("2026-11-01T05:30:00Z")),b=fmt(new Date("2026-11-01T06:30:00Z"));
 for(const value of [a,b])assert.match(value,/^01-11-2026 · 01:30 AM /);
 assert.notEqual(a,b);
});
