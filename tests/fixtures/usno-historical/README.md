# USNO historical CI fixture (normalized factual subset)

Retrieved 2027-01-02 from the official US Naval Observatory Earth Orientation service:
- https://maia.usno.navy.mil/ser7/tai-utc.dat — original numeric rows dated 1961–1968 (13 rows, independently published atomic UTC drift coefficients).
- https://maia.usno.navy.mil/ser7/historic_deltat.data — original five numeric columns (year, TDT-UT1, error, LOD, error) from 1899.5 to 1962 inclusive (126 consecutive half-year rows). USNO describes the historical product as McCarthy & Babcock (1986); https://maia.usno.navy.mil/products/deltaT states approved for public release.

The rows were extracted from the official text responses, not generated from the Kundli engine. Whitespace/line endings were normalized; the fixtures are **not byte-for-byte copies of the entire live files**. The SHA-256 digests in `scripts/ci-usno-historical-sources.mjs` are for these exact local normalized subsets, not the remote file digests.

PR-only historical audits retain all existing independent comparisons and freshly downloaded IERS C04 input. The two serial USNO historical downloads are replaced by these immutable, checksum-verified subsets in PR jobs. Manual and main-push workflow checks still fetch the complete official USNO files, compare the included historical values (all Delta T and LOD columns), and fail closed on differences or network errors. The publication workflow is unchanged. A successful PR fixture is not a claim of a successful live USNO refresh.
