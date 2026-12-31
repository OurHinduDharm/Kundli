# Observed UT1: development-stage provider

The IERS EOP 20u24 C04 0h UTC series metadata dated 2026-12-11 lists daily combined EOP from 1962-01-01 to 2026-11-11. Source: https://datacenter.iers.org/versionMetadata.php?filename=latestVersionMeta/254_EOP_C04_20u24.62-NOW254.txt . The ASCII field list identifies UT1−UTC in seconds (column 8). The entire original file could not be retrieved in this review; no observed data are bundled or independently validated yet.

`parseC04Daily(text)` reads the documented 21-column ASCII format and checks the civil date against MJD, midnight and increasing order. It extracts the supported 1972–2026 records only. `createObservedUt1Provider(rows,{source})` snapshots the samples and rejects unknown epochs, missing adjacent days and unlabelled sources. Callers must identify and verify the source edition, checksum, and observed-only status. The parser cannot itself authenticate provenance.

At each sample let u = UT1−UTC and a = TAI−UTC. Interpolate u−a linearly on elapsed TAI seconds between adjacent samples, then add the target epoch's a to obtain UT1−UTC. This avoids smearing a UTC leap jump over a day. A positive leap day has 86401 elapsed atomic seconds. JS Date cannot express the inserted second itself. Exact midnight samples are returned directly. No prediction or extrapolation is performed. Linear daily interpolation does not include subdaily Earth orientation terms or guarantee a particular precision.

Six synthetic regression tests cover normal and leap days, missing coverage, input validation, snapshotting and parsing. Before production: obtain and checksum the actual IERS source, inspect real rows including historical leap boundaries, verify all daily records and uncertainty, compare against independent SOFA/Swiss lagna references, determine data distribution and size, and integrate a verified provider into the preview. Pre-1972 and post-reviewed epochs remain separate work. No live preview or Panchang changes in this step.

## First successful real-data audit — 2026-12-12

[GitHub Actions run 48928436535](https://github.com/OurHinduDharm/Kundli/actions/runs/48928436535) downloaded 5,189,058 bytes from the official C04 endpoint. SHA-256: `44dee0df63baac35f1e50dca2a9755289389ce1fe908b5962b437b3f2a464b1f`. All 20,039 consecutive daily observations in the supported range 1972-01-01 to 2026-11-11 and all 27 leap transitions passed. Maximum absolute daily DUT1 0.8105944 s; maximum daily Delta T change 0.0043309 s. These measure source coverage and continuity, not astrological chart accuracy.

## Compact candidate format

OHD1 stores a 12-byte header and one little-endian signed int32 per day in units of 0.0000001 s. The encoder refuses values that require rounding; the audit requires exact decoded equality for every source row. For 20,039 rows the expected uncompressed size is 80,168 bytes (78.29 KiB), compared with 5,189,058 source bytes. Both source and compact payload SHA-256 are recorded in the audit manifest. The compact artifact is development-only, not a runtime dependency or a published dataset. Real-data round-trip CI, independently checked lagna, source distribution terms and immutable version selection remain gates before integration. No claim about observational uncertainty at the storage resolution.

### Recent birth date coverage
Removed stale 2026-12-13 cap. The exclusive UTC endpoint is the earlier of the reviewed atomic-time horizon (currently 2027-01-01) and last audited C04 sample plus 45 days. The input permits the adjacent civil date but validates the resolved UTC instant, including next-day notation. The existing UTC approximation remains explicitly labelled and bounded; no 2027 leap-second assumption or fabricated observation is introduced. Browser regression covers December 16, 2026 at noon IST and dynamic final-minute sensitivity. The preview still has finite coverage and may stop before year-end if the source snapshot is stale. The next IERS Bulletin C review is a separate task.


## Free official source failover — 2026-12-23

The observed-data audit workflow now tries the IERS data-centre C04 20u24 file first:
`https://datacenter.iers.org/data/254/eopc04_20u24.1962-now.txt`
If that endpoint cannot be fetched, it tries the IERS Earth Orientation Centre's Paris Observatory mirror:
`https://hpiers.obspm.fr/iers/eop/eopc04/eopc04.1962-now`
Both are official C04 distribution endpoints. The selected URL is passed into the existing parser/audit and saved with the artifact; the raw-source SHA-256 remains in the audit JSON. The fallback is not accepted merely because HTTP succeeds: the existing parser, coverage, continuity, leap-boundary and lossless compact round-trip checks must all pass before the workflow succeeds.

IERS also identifies USNO Bulletin A / `finals2000A.all` as its rapid-and-predicted EOP source. NASA CDDIS provides a backup mirror of those USNO rapid products. These are useful free secondary sources, but they are **not C04-format interchangeable files**: `finals2000A.all` has its own fixed-width format and contains rapid values plus predictions (up to one year). Do not feed it to `parseC04Daily`, do not label predicted rows as observations, and do not silently mix it into the C04 final series. A separate parser with explicit observed/rapid/predicted classification and independent regression fixtures is required before using USNO/CDDIS as an automated third fallback.

Official references:
- IERS service disruption notice and alternative endpoints: https://www.iers.org/iers/en/newsmeetings/news/news-2
- IERS C04 20u24 product metadata (format, fields and Paris source): https://datacenter.iers.org/versionMetadata.php?filename=latestVersionMeta/254_EOP_C04_20u24.62-NOW254.txt
- Paris C04 directory: https://hpiers.obspm.fr/iers/eop/eopc04/
- USNO Bulletin A product definitions: https://maia.usno.navy.mil/products/bulletin-a
- NASA CDDIS backup-mirror description: https://data.nasa.gov/dataset/earth-orientation-parameters-eop-products-from-the-international-earth-rotation-and-reference

No paid API or private Actions runner is required for this source failover. This workflow only downloads and audits public source data; it does not publish an embedded dataset or change preview calculations.


## USNO finals2000A parser and source audit — 2026-12-23

A separate fixed-width parser is added at `src/finals2000a.mjs`. It reads the official 187-character `finals2000A` record layout by documented byte positions, not whitespace splitting. It explicitly distinguishes:
- `bulletin-b-final`: populated Bulletin B UT1−UTC field;
- `rapid`: Bulletin A UT1−UTC with the `I` flag;
- `predicted`: Bulletin A UT1−UTC with the `P` flag.

Empty calendar placeholders beyond the published solution horizon are skipped; malformed dates, MJD mismatches, unknown flags with missing values, non-monotonic epochs, implausible DUT1 and negative uncertainties fail closed. The two-digit year pivot follows the documented MJD boundary (51543/51544). The parser does not convert any of these classes into C04 observations or feed them to the Kundli time-scale provider.

The live audit workflow downloads USNO first and uses the IERS Rapid EOP distribution endpoint as a secondary mirror only if the primary fetch fails or returns content that is too small / does not begin with a data-record digit. It records the exact selected URL, SHA-256, byte count, date coverage and class counts in a short-lived artifact. A successful HTTP status alone is not accepted as proof of a valid download.

The first live run exposed an unclassified empty trailing date row (2027-12-25). That was not an EOP observation or prediction; the parser was corrected to ignore only fully blank UT1 rows, while retaining strict failure for malformed/nonblank records. The corrected live audit passed on 2026-12-23. Deterministic parser tests also pass.

NASA CDDIS is a documented mirror of USNO rapid products, but its official archive requires Earthdata Login. Therefore it is not a no-credential fallback for a public GitHub Actions workflow and is intentionally not configured as an unattended download source. Do not use HEAD response size as proof of access; CDDIS can redirect a GET to the login flow. If authenticated private credentials are ever considered, keep them out of the public repository and do not make this a requirement for ordinary users.

Official references:
- USNO/IERS Rapid Service product definitions and weekly publication: https://www.iers.org/iers/en/organization/productcentres/rapidservicepredictioncentre/rapid
- USNO Bulletin A product page and fixed-width readme: https://maia.usno.navy.mil/products/bulletin-a and https://maia.usno.navy.mil/ser7/readme.finals2000A
- IERS rapid products metadata: https://datacenter.iers.org/versionMetadata.php?filename=latestVersionMeta/9_FINALS.ALL_IAU2000_V2013_019.txt
- NASA CDDIS mirror description: https://data.nasa.gov/dataset/earth-orientation-parameters-eop-products-from-the-international-earth-rotation-and-reference
- NASA CDDIS archive authentication requirement: https://cddis.nasa.gov/Web_Unification.html and https://cddis.nasa.gov/About/CDDIS_File_Download_FAQ.html

The audit proves parser compatibility with the current live USNO file and records its provenance. It does not prove equivalence to C04, subdaily accuracy, or suitability for production chart calculations. A separately reviewed provider integration remains out of scope.


## Independent SOFA-compatible sidereal-frame audit — 2026-12-23

A separate CI job compared the chart engine's GAST and true obliquity against the IAU SOFA-compatible ERFA implementation, using 64 deterministic epochs sampled across the audited IERS C04 daily series. Both implementations received the same C04-derived UT1 and leap-table-derived TT instants. ERFA used two-part Julian Dates and the routines `gst06a`, `obl06`, and `nut06a`. The audit also independently recomputed the geometric tropical ascendant from the ERFA GAST and true obliquity.

Source snapshot SHA-256: `439c7f7ebbbd7278a4a4f74eb81574f7c1019b290cfc064855585340c288fdd1`; 20,050 daily rows, 1972-01-01 through 2026-11-22. ERFA version: `2.0.1.5`. Reproducible CI run: https://github.com/OurHinduDharm/Kundli/actions/runs/51316355775 . Artifact `independent-sofa-erfa-reference-audit`, retained for 14 days.

| Quantity | Median absolute difference | 95th percentile | Maximum absolute difference |
|---|---:|---:|---:|
| GAST | 0.05627 arcsec | 0.12762 arcsec | 0.16342 arcsec |
| True obliquity | 0.02058 arcsec | 0.04948 arcsec | 0.06540 arcsec |
| Tropical ascendant | 0.05752 arcsec | 0.15085 arcsec | 0.19323 arcsec |

These are measured differences for this fixed source snapshot and these 64 sample epochs, not universal error bounds. No arbitrary pass/fail tolerance was set. The results show close numerical agreement for the sampled epochs, but do not certify all historical dates, subdaily Earth-orientation corrections, observer height, polar motion, refraction, or the complete planetary/ayanamsa pipeline. No runtime chart calculation was changed.

### Swiss Ephemeris validation scope and licensing

The existing `tests/lagna.test.mjs` includes eight tropical ascendant geometry witnesses labelled Swiss Ephemeris 2.10.03 `houses_armc`, with supplied ARMC, latitude and obliquity. They test the geometric ascendant calculation independently; they do **not** validate the C04-to-UT1, TT, or end-to-end GAST chain. The SOFA-compatible ERFA audit above addresses that time/frame chain.

No Swiss Ephemeris runtime or CI dependency was added. Astrodienst documents Swiss Ephemeris under a dual AGPL/professional licensing model, including its language bindings. Before adding a live Swiss Ephemeris package to public CI or distributing a dependent tool, review the applicable license and choose the intended compliance path. Official documentation: https://www.astro.com/swisseph/swephprg.htm and https://www.astro.com/swisseph/secont_e_2609.pdf .

Next gate: review the recorded ERFA differences, then decide whether a licensed Swiss end-to-end reference run is necessary. Do not tune formulas to force the two implementations to zero difference, and do not change production calculations based only on these sampled diagnostics.


## Expanded 1,024-epoch SOFA audit — 2026-12-23

The independent ERFA audit was expanded from 64 to 1,024 deterministic stratified epochs over the complete downloaded C04 daily series, with UTC clock times varied across the day. The corrected exporter now invokes the actual `createChartEngine` implementation using a neutral sphuta fixture and zero ayanamsa. This isolates the real chart-engine GAST, true-obliquity and tropical-ascendant path without claiming to validate planetary ephemerides or sidereal ayanamsa.

For source snapshot SHA-256 `439c7f7ebbbd7278a4a4f74eb81574f7c1019b290cfc064855585340c288fdd1` and 1,024 epochs, ERFA 2.0.1.5 reported:
- GAST: median absolute difference 0.04904 arcsec; p95 0.13589 arcsec; maximum 0.21006 arcsec.
- True obliquity: median 0.01696 arcsec; p95 0.04844 arcsec; maximum 0.06913 arcsec.
- Tropical ascendant: median 0.04733 arcsec; p95 0.14348 arcsec; maximum 1.26040 arcsec.

The largest ascendant difference is larger than the GAST and obliquity differences because the horizon/ecliptic intersection can amplify small angular input differences at particular geometries. It is not a universal error bound and must not be used as a pass/fail tolerance. All values are diagnostic results for this source snapshot and deterministic sample only. Successful 1,024-epoch artifact: https://github.com/OurHinduDharm/Kundli/actions/runs/51317986214/artifacts/17655597812 .

### Astronomy Engine 2.1.19 sidereal-time implementation audit

The pinned upstream source is MIT-licensed and available at https://github.com/cosinekitty/astronomy/blob/v2.1.19/source/js/astronomy.js . In that version, `sidereal_time(time)` calculates GAST as the Earth Rotation Angle from `era(time)`, plus a polynomial in TT and the equation-of-equinoxes term from `e_tilt(time)`. The `era(time)` function uses `time.ut` and its coefficient is (360(1+0.00273781191135448)) degrees per UT day. The polynomial and equation-of-equinoxes terms depend on TT. Therefore, holding TT fixed while replacing the provider's modeled UT with externally supplied UT1 requires the exact additive correction
`360 × 1.00273781191135448 × (UT1 − modeled UT)` degrees, modulo 360. This independently documents the assumption used in `src/chart-engine.mjs`; it does not certify the separate time-scale provider, pre-1972 ΔT model, polar motion, subdaily EOP, or any other planetary/ayanamsa calculation.

The audit exporter now calls `createChartEngine` rather than duplicating its sidereal-frame and lagna calculation. It still does not change runtime output or mark the frame certified. Keep `frameStatus` as draft until the remaining historical-timescale and production-data gates are independently reviewed.


## Pre-1972 observed C04 frame validation — complete, 2026-12-23

PR #69 added 256 stratified epochs from the observed 1962–1971 C04 interval using the historical UTC-drift table and historical observed-UT1 provider, while retaining 1,024 stratified post-1972 epochs. All 1,280 cases exercised the actual createChartEngine path with the neutral sphuta fixture. The downloaded C04 snapshot contained 23,702 daily rows from 1962-01-01 through 2026-11-22; its SHA-256 remained `439c7f7ebbbd7278a4a4f74eb81574f7c1019b290cfc064855585340c288fdd1`.

Combined 1,280-epoch ERFA 2.0.1.5 diagnostics:
- GAST: median absolute difference 0.04819 arcsec; p95 0.13492 arcsec; maximum 0.21676 arcsec.
- True obliquity: median 0.01807 arcsec; p95 0.04985 arcsec; maximum 0.07780 arcsec.
- Tropical ascendant: median 0.04713 arcsec; p95 0.14759 arcsec; maximum 3.76491 arcsec.

These are combined statistics across both eras; they are not a separate error bound for either era. The larger ascendant maximum is geometry-sensitive and is not a universal tolerance. The independent comparison uses the same C04-derived TT/UT1 inputs on both sides; it tests the chart-engine frame implementation against SOFA-compatible routines, not the independent correctness of C04, the historical UTC table, the pre-1962 ΔT model, planetary ephemerides, ayanamsa or Jyotish rules.

PR #69 passed the exact-head CodeQL, unit, integration, preview and independent ERFA checks and was squash-merged as `a0f6bd9347e5345f81ccf9f283eae6caf07eff5c`. This closes the 1962+ frame-path sample audit only. No production calculation, supported birth-date range or certification status was changed. The audit artifact is retained in the successful PR workflow for its normal retention period.

