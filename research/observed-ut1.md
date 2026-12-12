# Observed UT1: development-stage provider

The IERS EOP 20u24 C04 0h UTC series metadata dated 2026-12-11 lists daily combined EOP from 1962-01-01 to 2026-11-11. Source: https://datacenter.iers.org/versionMetadata.php?filename=latestVersionMeta/254_EOP_C04_20u24.62-NOW254.txt . The ASCII field list identifies UT1−UTC in seconds (column 8). The entire original file could not be retrieved in this review; no observed data are bundled or independently validated yet.

`parseC04Daily(text)` reads the documented 21-column ASCII format and checks the civil date against MJD, midnight and increasing order. It extracts the supported 1972–2026 records only. `createObservedUt1Provider(rows,{source})` snapshots the samples and rejects unknown epochs, missing adjacent days and unlabelled sources. Callers must identify and verify the source edition, checksum, and observed-only status. The parser cannot itself authenticate provenance.

At each sample let u = UT1−UTC and a = TAI−UTC. Interpolate u−a linearly on elapsed TAI seconds between adjacent samples, then add the target epoch's a to obtain UT1−UTC. This avoids smearing a UTC leap jump over a day. A positive leap day has 86401 elapsed atomic seconds. JS Date cannot express the inserted second itself. Exact midnight samples are returned directly. No prediction or extrapolation is performed. Linear daily interpolation does not include subdaily Earth orientation terms or guarantee a particular precision.

Six synthetic regression tests cover normal and leap days, missing coverage, input validation, snapshotting and parsing. Before production: obtain and checksum the actual IERS source, inspect real rows including historical leap boundaries, verify all daily records and uncertainty, compare against independent SOFA/Swiss lagna references, determine data distribution and size, and integrate a verified provider into the preview. Pre-1972 and post-reviewed epochs remain separate work. No live preview or Panchang changes in this step.

## First successful real-data audit — 2026-12-12

[GitHub Actions run 48928436535](https://github.com/OurHinduDharm/Kundli/actions/runs/48928436535) downloaded 5,189,058 bytes from the official C04 endpoint. SHA-256: `44dee0df63baac35f1e50dca2a9755289389ce1fe908b5962b437b3f2a464b1f`. All 20,039 consecutive daily observations in the supported range 1972-01-01 to 2026-11-11 and all 27 leap transitions passed. Maximum absolute daily DUT1 0.8105944 s; maximum daily Delta T change 0.0043309 s. These measure source coverage and continuity, not astrological chart accuracy.

## Compact candidate format

OHD1 stores a 12-byte header and one little-endian signed int32 per day in units of 0.0000001 s. The encoder refuses values that require rounding; the audit requires exact decoded equality for every source row. For 20,039 rows the expected uncompressed size is 80,168 bytes (78.29 KiB), compared with 5,189,058 source bytes. Both source and compact payload SHA-256 are recorded in the audit manifest. The compact artifact is development-only, not a runtime dependency or a published dataset. Real-data round-trip CI, independently checked lagna, source distribution terms and immutable version selection remain gates before integration. No claim about observational uncertainty at the storage resolution.
