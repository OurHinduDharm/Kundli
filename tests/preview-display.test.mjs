import test from "node:test";
import assert from "node:assert/strict";
import {formatLongitude,formatDashaTime} from "../preview/display.mjs";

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
 assert.equal(formatDashaTime(Date.UTC(1992,6,28,19,25),"Asia/Kolkata"),"29-07-1992 00:55:00");
 assert.equal(formatDashaTime(Date.UTC(2026,11,12,22,8,57),"Asia/Kolkata"),"13-12-2026 03:38:57");
 assert.equal(formatDashaTime(Date.UTC(1942,9,1),"Asia/Kolkata"),"01-10-1942 06:30:00");
});
