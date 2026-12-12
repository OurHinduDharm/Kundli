# Pre-1972 time scales — research, not released

USNO's machine-readable TAI−UTC history (https://maia.usno.navy.mil/ser7/tai-utc.dat) begins 1961-01-01 and includes 13 pre-1972 drift segments. The implementation evaluates their fractional-day MJD formula, with the existing 1972+ leap history untouched. TT = TAI + 32.184 seconds. ERFA dat is an independent implementation check, not an independent historical observation. ERFA also includes a 1960 convention not present in this USNO file; do not silently extrapolate it.

IERS C04 starts 1962-01-01; the research provider interpolates UT1−TAI over elapsed atomic seconds across drift changes and small clock steps. Audit includes every daily row through the 1972 boundary, midpoints and all USNO segment transitions. Source continuity checks are sanity checks, not subdaily uncertainty bounds. Ordinary civil-time labels only: JavaScript Date cannot represent inserted/deleted fractional labels. Historical timezone/clock practice needs separate review.

Release gates: inspect CI results, independently benchmark actual lagna and graha at 1962–1971 epochs, compact source data, verify mobile integration and coverage. For 1900–1961 research published historical Delta T observations/reconstructions and explicit UT1-like civil labels; no retrospective modern UTC assertion. Do not use current offsets for old dates. No preview range change in this step.

## Measured results and draft integration

Run 48943327271: 3,653 observed rows, 13 USNO drift segments, 7,346 ERFA checks, maximum atomic offset implementation difference 7.11e-15 s. This is numerical agreement, not clock accuracy.

Run 48953656478: 640 actual charts from 1962–1971, independent sidereal lagna max difference 0.673520 arcsec, zero sampled D1/D9 lagna mismatches. 80 geocentric epochs, no sampled sign/nakshatra/pada disagreements for the tested bodies. True node maximum sidereal difference 41.126 arcsec. Planetary reference explicitly Moshier, not JPL. For 1900–1961, 126 source knots and 744 monthly samples checked; median absolute Swiss Delta T model difference 0.200545 s, max 1.134955 s, historical model minus observed 1962 seam -0.0052242 s. Source endpoint error is not total historical uncertainty.

Draft preview now joins 1900–1961 reconstructed time, 1962–1971 observed historical C04 and 1972–2026 reviewed modern data, with the bounded recent UT1 approximation. Extra historical C04 binary is 14,624 bytes (3653 rows plus 12-byte header); 126 Delta T source knots packaged separately. Build audits source data and lossless compact round-trip. New browser checks at 1900, 1950, 1961, 1962, 1971 and the prior 1985 fixture; 896 additional real chart comparisons for 1900–1961. Latest results pending. Pre-1961 civil time is a UT1-like label, not actual UTC; historical local clock evidence remains an independent release gate. No public deployment or merge.
