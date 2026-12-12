import test from "node:test";
import assert from "node:assert/strict";
import {LEAP_HISTORY, atomicTimeOffset} from "../src/time-scales.mjs";

// Independent reference: IERS Leap_Second.dat, updated through Bulletin C 72
// (July 2026); retrieved 2026-12-12. Columns: effective MJD, TAI−UTC seconds.
// https://hpiers.obspm.fr/iers/bul/bulc/Leap_Second.dat
// Also checked against https://maia.usno.navy.mil/ser7/tai-utc.dat
// Keep in MJD form to independently verify the ISO date conversion.
const official = [[41317,10],[41499,11],[41683,12],[42048,13],[42413,14],[42778,15],[43144,16],[43509,17],[43874,18],[44239,19],[44786,20],[45151,21],[45516,22],[46247,23],[47161,24],[47892,25],[48257,26],[48804,27],[49169,28],[49534,29],[50083,30],[50630,31],[51179,32],[53736,33],[54832,34],[56109,35],[57204,36],[57754,37]];
test("all IERS effective epochs and atomic offsets agree with independent MJD reference", () => {
  assert.equal(LEAP_HISTORY.length, official.length);
  for (const [i, [mjd, offset]] of official.entries()) {
    const ms = (mjd - 40587) * 86400000;
    assert.equal(LEAP_HISTORY[i].ms, ms);
    assert.equal(LEAP_HISTORY[i].taiMinusUtcSeconds, offset);
    assert.equal(atomicTimeOffset(new Date(ms)).taiMinusUtcSeconds, offset);
    if (i + 1 < official.length) {
      const nextMs = (official[i+1][0] - 40587) * 86400000;
      assert.equal(atomicTimeOffset(new Date(nextMs-1)).taiMinusUtcSeconds, offset);
    }
  }
});
