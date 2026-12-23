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
