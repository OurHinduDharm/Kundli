# C04 and USNO Bulletin B comparison

## Scope and method

A read-only comparison was run on 2026-12-23 using the live official source snapshots recorded below. The IERS C04 20u24 daily series was parsed with `parseC04Daily`; USNO `finals2000A.all` was parsed with `parseFinals2000A`.

Rows were joined only when their integer MJD matched exactly. The comparison used only the `bulletin-b-final` class (the populated Bulletin B UT1−UTC field). Bulletin A rapid and predicted rows were explicitly excluded. The compared quantities are both UT1−UTC seconds at the corresponding daily epoch; the comparison does not combine or replace either series.

## Immutable source snapshots

| Product | Source | SHA-256 | Bytes |
|---|---|---|---:|
| IERS EOP C04 20u24 | https://datacenter.iers.org/data/254/eopc04_20u24.1962-now.txt | `439c7f7ebbbd7278a4a4f74eb81574f7c1019b290cfc064855585340c288fdd1` | 5,191,467 |
| USNO finals2000A | https://maia.usno.navy.mil/ser7/finals2000A.all | `d5d82c50f00c07768116e124da0863c663d2eaaad82661a6950be1f19396d92c` | 3,784,440 |

These hashes identify the exact downloaded files used for this run. A future live run may produce different hashes as the sources are updated.

## Coverage

- C04 parsed daily rows: 20,050; 1972-01-01 through 2026-11-22.
- finals2000A parsed rows: 20,080; 1973-01-02 through 2027-12-24.
- Bulletin B final rows: 19,662.
- Rapid rows excluded: 46.
- Predicted rows excluded: 372.
- Exact-MJD overlap: 19,662 rows; 1973-01-02 through 2026-11-01.
- C04 rows without a Bulletin B match: 388 (outside Bulletin B final coverage in this snapshot).
- Bulletin B final rows without a C04 match: 0.

## Difference statistics

Definition: `Bulletin B UT1−UTC − C04 UT1−UTC`, in seconds.

| Statistic | Difference |
|---|---:|
| Signed mean | −0.0000096662 s |
| Signed minimum | −0.0048916 s |
| Signed maximum | +0.0041373 s |
| Absolute median | 0.0000339 s |
| Absolute 90th percentile | 0.0011870 s |
| Absolute 95th percentile | 0.0018653 s |
| Absolute 99th percentile | 0.0031646 s |
| Maximum absolute difference | 0.0048916 s |

Largest absolute difference in this snapshot:
- Date / MJD: 1980-02-15 / 44284
- C04: 0.5372916 s
- Bulletin B: 0.5324000 s
- Bulletin B minus C04: −0.0048916 s

## Interpretation and restrictions

The overlapping values are numerically close in this snapshot, with an absolute maximum difference of about 4.9 milliseconds. They are **not identical**. This descriptive result is not a formal equivalence determination, does not establish that the products have interchangeable provenance or uncertainty, and does not justify replacing C04 with Bulletin B.

No tolerance was invented and no automatic acceptance threshold was applied. The comparison does not include rapid or predicted Bulletin A values. It does not change the Kundli time-scale provider, preview bundle, or chart calculations. Continue to use the separately reviewed C04 path as the observed-data source; keep Bulletin B as an independently audited comparison source unless a separate scientific review establishes a specific, justified use.

The reproducible workflow is `.github/workflows/c04-bulletin-b-compare.yml`; its 14-day artifact is attached to [run 51315217844](https://github.com/OurHinduDharm/Kundli/actions/runs/51315217844). The report should be regenerated from new source snapshots rather than treated as a permanent statement about future editions.
