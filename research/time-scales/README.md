# Historical birth times: staged validation

The post-1972 UTC offset table is transcribed from USNO leap-second history and checked against IERS Bulletin C 72, which announces no leap second at the end of December 2026. The official IERS Leap_Second.dat (https://hpiers.obspm.fr/iers/bul/bulc/Leap_Second.dat), updated through Bulletin 72, expires on 28 June 2027. The reviewed exclusive cutoff now follows that date. Weekly public rebuilds refresh C04 observations, with the same 45-day bounded UT1 approximation and a seven-day coverage gate. A new bulletin must still be reviewed before the cutoff is extended; no future leap changes are guessed. TT = UTC + (TAI−UTC) + 32.184 seconds; ΔT = TT−UT1. A historical UTC label is not automatically UT1.

Sources:
- https://maia.usno.navy.mil/products/leap-second.htm
- https://www.nist.gov/pml/time-and-frequency-division/time-services/leap-second-and-ut1-utc-information
- https://datacenter.iers.org/versionMetadata.php?filename=mt%2Fbulletinc-072.txt

The module accepts explicit source-labelled DUT1 or opt-in UTC approximation, never silently extrapolates. JavaScript Date cannot represent the leap second itself; the existing civil parser rejects second 60. The effective midnight transition is covered in tests. This is a first step, not certification of historical births or a change to the deployed preview.

Next release gates:
1. Independently compare the leap history with a machine-readable official reference, implement and validate IERS observed Earth-orientation history (interpolate UT1−TAI rather than across a UTC leap discontinuity); determine source coverage, uncertainty and data size.
2. Treat 1961–1971 variable UTC rate and pre-UTC historical civil clocks separately. Do not extend a constant offset backwards. Document ΔT and observer-time uncertainty; separate future predictions from measured values.
3. Audit actual shared-engine longitudes and lagna against independent Swiss/JPL references over historical epochs, including near-boundaries, stations, Indian and international locations, historical timezone transitions. Compare GAST/obliquity in matched frames. Report maxima, percentiles and mismatch cases rather than universal precision claims.
4. Only after validation expand the UI's date range and deploy. Current live preview remains 2017–2026 with disclosed approximate UT1.
