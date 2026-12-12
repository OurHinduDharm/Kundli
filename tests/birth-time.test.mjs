import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveBirthTime,selectBirthInstant,validateBirthObserver,normalizeBirthEntry,normalizeBirthClock} from '../src/birth-time.mjs';
const birth=(date,time,timeZone='Asia/Kolkata')=>resolveBirthTime({date,time,timeZone});
test('IST birth time crossing UTC date boundary',()=>{
 const r=birth('2000-01-01','00:15:42');
 assert.equal(r.status,'unique');assert.deepEqual(r.candidates,[{utc:'1999-12-31T18:45:42.000Z',offsetSeconds:19800}]);
 assert.equal(selectBirthInstant(r).toISOString(),r.candidates[0].utc);
});
test('wartime India offset is not modern IST',()=>{
 assert.deepEqual(birth('1942-10-01','06:30').candidates,[{utc:'1942-10-01T00:00:00.000Z',offsetSeconds:23400}]);
});
test('historical Kolkata offset retains seconds',()=>{
 assert.deepEqual(birth('1900-01-02','05:21:10').candidates,[{utc:'1900-01-02T00:00:00.000Z',offsetSeconds:19270}]);
});
test('DST fold preserves both instants and requires explicit choice',()=>{
 const r=birth('2024-11-03','01:30','America/New_York');assert.equal(r.status,'ambiguous');
 assert.deepEqual(r.candidates,[{utc:'2024-11-03T05:30:00.000Z',offsetSeconds:-14400},{utc:'2024-11-03T06:30:00.000Z',offsetSeconds:-18000}]);
 assert.throws(()=>selectBirthInstant(r));assert.equal(selectBirthInstant(r,1).toISOString(),r.candidates[1].utc);
});
test('DST gap and skipped civil date cannot be invented',()=>{
 for(const r of [birth('2024-03-10','02:30','America/New_York'),birth('2011-12-30','12:00','Pacific/Apia')]){
 assert.equal(r.status,'nonexistent');assert.deepEqual(r.candidates,[]);assert.throws(()=>selectBirthInstant(r));}
});
test('half-hour DST fold retained',()=>{
 const r=birth('2024-04-07','01:45','Australia/Lord_Howe');assert.equal(r.status,'ambiguous');
 assert.equal(r.candidates[0].offsetSeconds-r.candidates[1].offsetSeconds,1800);
});
test('invalid input is not silently normalized',()=>{
 for(const [d,t,z] of [['2023-02-29','12:00'],['2000-01-01','24:00'],['2016-12-31','23:59:60','UTC'],['1899-12-30','12:00'],['2041-01-01','12:00'],['2000-01-01','12:00','Not/AZone']])assert.throws(()=>birth(d,t,z));
});
test('observer validates coordinates and keeps unknown elevation distinct from zero',()=>{
 assert.deepEqual(validateBirthObserver({latitude:29.5828,longitude:80.2182}),{latitude:29.5828,longitude:80.2182,elevationMeters:null});
 assert.equal(validateBirthObserver({latitude:0,longitude:0,elevationMeters:0}).elevationMeters,0);
 for(const x of [{latitude:91,longitude:0},{latitude:0,longitude:181},{latitude:'29',longitude:80},{latitude:29,longitude:80,elevationMeters:NaN}])assert.throws(()=>validateBirthObserver(x));
});

test('IANA Kolkata historical offset transitions preserve gaps and folds',()=>{
 // IANA tzdb Asia/Kolkata, asia file. These fixtures verify the model,
 // not actual historical clock use at every location.
 assert.deepEqual(birth('1905-12-31','23:59:59').candidates,[{utc:'1905-12-31T18:38:49.000Z',offsetSeconds:19270}]);
 assert.equal(birth('1906-01-01','00:05:00').status,'nonexistent');
 assert.deepEqual(birth('1906-01-01','00:08:50').candidates,[{utc:'1905-12-31T18:38:50.000Z',offsetSeconds:19800}]);
 for(const date of ['1941-10-01','1942-09-01']){
  assert.equal(birth(date,'00:30:00').status,'nonexistent');
  assert.equal(birth(date,'01:00:00').candidates[0].offsetSeconds,23400);
 }
 for(const date of ['1942-05-14','1945-10-14']){
  const r=birth(date,'23:30:00');
  assert.equal(r.status,'ambiguous');
  assert.deepEqual(r.candidates.map(x=>x.offsetSeconds),[23400,19800]);
  assert.equal(+selectBirthInstant(r,1)-+selectBirthInstant(r,0),3600000);
  assert.throws(()=>selectBirthInstant(r));
 }
 assert.equal(birth('1945-10-15','00:00:00').candidates[0].offsetSeconds,19800);
});

test("explicit previous-night entry matches civil next day, including midnight and Gregorian edges",()=>{
 const fixtures=[
 ["1996-07-28","12:55","1996-07-29","00:55:00"],
 ["1999-12-31","12:00","2000-01-01","00:00:00"],
 ["2000-02-28","1:30:42","2000-02-29","01:30:42"],
 ["2000-02-29","5:45","2000-03-01","05:45:00"],
 ["1900-02-28","11:59","1900-03-01","11:59:00"]
 ];
 for(const [date,time,next,clock] of fixtures){
  const entry=normalizeBirthEntry({date,time,notation:"next-morning"});
  assert.equal(entry.date,next);assert.equal(entry.time,clock);
  assert.equal(entry.enteredDate,date);assert.equal(entry.enteredTime,time);
  assert.deepEqual(birth(entry.date,entry.time).candidates,birth(next,clock).candidates);
 }
 assert.equal(normalizeBirthEntry({date:"1996-07-28",time:"00:55"}).date,"1996-07-28");
 for(const [date,time] of [["2023-02-29","1:30"],["2000-01-01","0:55"],["2000-01-01","13:55"],["2000-01-01","12:60"],["2040-12-31","12:00"]]){
  assert.throws(()=>normalizeBirthEntry({date,time,notation:"next-morning"}));
 }
});
test("rollover precedes timezone gap/fold resolution",()=>{
 const gap=normalizeBirthEntry({date:"2024-03-09",time:"2:30",notation:"next-morning"});
 assert.equal(birth(gap.date,gap.time,"America/New_York").status,"nonexistent");
 const fold=normalizeBirthEntry({date:"2024-11-02",time:"1:30",notation:"next-morning"});
 assert.equal(birth(fold.date,fold.time,"America/New_York").status,"ambiguous");
});

test("12-hour birth clock distinguishes noon, midnight and explicit next date",()=>{
 const date="1996-07-28";
 for(const [time,period,nextDay,expectedDate,expectedTime] of [
  ["12:55","PM",false,date,"12:55:00"],
  ["12:55","AM",false,date,"00:55:00"],
  ["12:55","AM",true,"1996-07-29","00:55:00"],
  ["10:55","PM",false,date,"22:55:00"],
  ["1:30:42","AM",true,"1996-07-29","01:30:42"],
  ["8:55","AM",false,date,"08:55:00"],
  ["12:00","AM",true,"1996-07-29","00:00:00"],
  ["12:00","PM",false,date,"12:00:00"]
 ]){
  const r=normalizeBirthClock({date,time,period,nextDay});
  assert.equal(r.date,expectedDate);assert.equal(r.time,expectedTime);
  assert.equal(r.enteredTime,time);assert.equal(r.period,period);
  assert.deepEqual(birth(r.date,r.time).candidates,birth(expectedDate,expectedTime).candidates);
 }
 for(const [time,period,nextDay] of [["12:55","PM",true],["12:55","",false],["00:55","AM",false],["13:55","PM",false],["12:60","PM",false],["12:55:60","AM",false],["12:55","AM","true"]]){
  assert.throws(()=>normalizeBirthClock({date,time,period,nextDay}));
 }
});
test("all 24 civil hours and both AM date choices map without device timezone",()=>{
 for(let h=0;h<24;h++){
  const time=(h%12||12)+":59:59",period=h<12?"AM":"PM";
  const r=normalizeBirthClock({date:"1999-12-31",time,period});
  assert.equal(r.date,"1999-12-31");assert.equal(r.time,String(h).padStart(2,"0")+":59:59");
  if(period==="AM"){
   const n=normalizeBirthClock({date:"1999-12-31",time,period,nextDay:true});
   assert.equal(n.date,"2000-01-01");assert.equal(n.time,r.time);
  }
 }
});

test('adjacent local civil date can resolve to the first supported universal year',()=>{
 assert.equal(selectBirthInstant(birth('1899-12-31','19:00','America/New_York')).toISOString(),'1900-01-01T00:00:00.000Z');
});

test("dot and colon birth clock formats resolve identically, including next day",()=>{
 const date="1996-07-28";
 for(const [a,b] of [["12.55","12:55"],["1.30.42","1:30:42"],["12.00","12:00"],["8.05","8:05"]]){
  for(const [period,nextDay] of [["AM",false],["AM",true],["PM",false]]){
   const x=normalizeBirthClock({date,time:a,period,nextDay});
   const y=normalizeBirthClock({date,time:b,period,nextDay});
   assert.equal(x.date,y.date);assert.equal(x.time,y.time);
   assert.equal(x.enteredTime,a);
   assert.deepEqual(birth(x.date,x.time).candidates,birth(y.date,y.time).candidates);
  }
 }
 for(const time of ["12.5","12.60","12..55","13.00","0.30","12.55.60","1255","12,55",null]){
  assert.throws(()=>normalizeBirthClock({date,time,period:"AM"}));
 }
});
