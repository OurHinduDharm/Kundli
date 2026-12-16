import test from "node:test";
import assert from "node:assert/strict";
import {createObservedUt1Provider, parseC04Daily} from "../src/observed-ut1.mjs";
const row=(mjd,dut1Seconds)=>({mjd,dut1Seconds});
const date=x=>new Date(x);
const source="synthetic regression witness (not IERS observation)";
const provider=rows=>createObservedUt1Provider(rows,{source});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test("normal day interpolation and exact midnight samples",()=>{
 const p=provider([row(57754,0.6),row(57755,0.598)]);
 near(p.at(date("2017-01-01T12:00:00Z")).ut1MinusUtcSeconds,0.599);
 const end=p.at(date("2017-01-02T00:00:00Z"));
 assert.equal(end.ut1MinusUtcSeconds,0.598);
 assert.equal(end.eopMethod,"observed midnight");
 assert.equal(end.ut1Approximation,false);
 near(end.deltaTSeconds,69.184-0.598);
 assert.equal(p.sampleCount,2);
});

test("positive leap second does not smear a one second jump into DUT1",()=>{
 const p=provider([row(57753,-0.4),row(57754,0.598)]);
 const noon=p.at(date("2016-12-31T12:00:00Z"));
 near(noon.ut1MinusUtcSeconds,-0.4-0.002*43200/86401);
 const before=p.at(date("2016-12-31T23:59:59.999Z"));
 const after=p.at(date("2017-01-01T00:00:00Z"));
 assert.ok(Math.abs(before.deltaTSeconds-after.deltaTSeconds)<1e-7);
 near(after.ut1MinusUtcSeconds,0.598);
 assert.match(noon.timeSource,/synthetic regression witness/);
 assert.equal(noon.eopMethod,"daily linear UT1−TAI interpolation");
});

test("missing days and extrapolation are rejected but exact observations work",()=>{
 const p=provider([row(57754,0.6),row(57756,0.598)]);
 assert.equal(p.at(date("2017-01-03")).ut1MinusUtcSeconds,0.598);
 for(const utc of ["2016-12-31","2017-01-01T12:00:00Z","2017-01-02","2017-01-04","invalid"])
  assert.throws(()=>p.at(date(utc)));
});

test("malformed rows, missing source, duplicate or reversed epochs fail",()=>{
 for(const rows of [[],[row(57754,0.6)], [row(57754,0.6),row(57754,0.5)],
 [row(57755,0.6),row(57754,0.5)], [row(57754.5,0.6),row(57755,0.5)],
 [row(57754,NaN),row(57755,0.5)], [row(57754,1),row(57755,0.5)],
 [row(41316,0.1),row(41317,0.2)], [row(61583,0.1),row(61584,0.2)]])
  assert.throws(()=>provider(rows));
 assert.throws(()=>createObservedUt1Provider([row(57754,0.6),row(57755,0.5)]));
});

test("provider snapshots input instead of retaining mutable references",()=>{
 const rows=[row(57754,0.6),row(57755,0.598)],p=provider(rows);
 rows[0].dut1Seconds=0;
 assert.equal(p.at(date("2017-01-01")).ut1MinusUtcSeconds,0.6);
});

test("C04 parser selects seconds column, validates MJD and excludes unsupported epochs",()=>{
 const line=(ymdh,mjd,dut1)=>[...ymdh,mjd,0.1,0.2,dut1,...Array(13).fill(0)].join(" ");
 const a=line([2016,12,31,0],57753,-0.4),b=line([2017,1,1,0],57754,0.598);
 const old=line([1971,12,31,0],41316,0.1);
 const future=line([2027,6,28,0],61584,0.1);
 const rows=parseC04Daily(["# synthetic C04 layout",old,a,b,future].join("\n"));
 assert.deepEqual(rows,[row(57753,-0.4),row(57754,0.598)]);
 near(provider(rows).at(date("2016-12-31T12:00:00Z")).ut1MinusUtcSeconds,-0.4-0.002*43200/86401);
 for(const text of [a,a+"\n"+a,b+"\n"+a,a+"\n"+b+" extra",
 a+"\n"+line([2017,1,2,0],57754,0.598),a+"\n"+line([2017,1,1,12],57754,0.598)])
  assert.throws(()=>parseC04Daily(text));
});

test("C04 ingests reviewed 2027 samples but excludes the expiry date",()=>{
 const line=(year,month,day,mjd)=>[year,month,day,0,mjd,0,0,0.1,...Array(13).fill(0)].join(" ");
 const text=[line(2026,12,31,61405),line(2027,1,1,61406),line(2027,6,28,61584)].join("\n");
 assert.deepEqual(parseC04Daily(text).map(x=>x.mjd),[61405,61406]);
});
