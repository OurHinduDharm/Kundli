# OurHinduDharm Kundli V1.0

**शुद्ध गणना। शास्त्रीय आधार। सरल प्रस्तुति।**

Hindi-first birth chart and traditional Jyotish tools for Blogger and future Android, using a shared independent Drik Ganita calculation core. Current branch is a **development preview**, not a certified production release.

## Implemented in draft PR #2

- Historical birth years from 1900 through the audited rolling coverage, explicit TT/UT1, IANA historical time zones, repeated/nonexistent local clock handling. Supported instant range is enforced by the reviewed provider; coverage cannot exceed the reviewed leap-second horizon (currently 28 June 2027 exclusive). Weekly public refreshes update observed time data; the latest unobserved tail remains explicitly approximate.
- Shared Panchang sphuta core pinned at `0b51c9a8802a6cad1847e7e128959aba201496e0`, Astronomy Engine 2.1.19 and panchangam-js 3.0.0. Lahiri/Chitrapaksha convention; mean or true nodes explicitly selected.
- D1/D9 whole-sign charts, north/south display, nine grahas, local geometric lagna, Moon sign/nakshatra/pada, Sripati bhava madhya and sandhi. Chart enlargement and mobile typography; calculation does not depend on the chart style.
- Birth Panchang at the instant of birth; sunrise-based vara in a separately labelled model.
- Vimshottari mahadasha, antardasha, pratyantardasha and current periods; explicit year-length choice and nakshatra elapsed-time or lunar-arc balance. No silent default year convention.
- On-demand birth-time sensitivity scans, not exact continuous stability or rectification.
- Offline India city search (7,233 records; GeoNames CC BY 4.0 attribution), manual coordinates and IANA zone. No required server, paid API, external AI service or birth-field persistence.
- Blogger iframe integration sends only layout height to the exact Blogger origin. No birth data in messages or URLs. Owner-approved automatic Pages preview deployment from main after unit, pinned-provider, historical-time input, browser and public-build checks; manual confirmed publication remains available. Pull requests never deploy.

## Independent evidence and limits

| Audit | Result | Evidence |
|---|---|---|
| Historical frame/lagna | 2,985 charts; sampled historical lagna signs/D9 match; deliberate modern D9 boundary disagreements remain | [CI](https://github.com/OurHinduDharm/Kundli/actions/runs/48954070745) |
| JPL DE440s | 570 epochs, 3,990 seven-body comparisons; max sampled sidereal discrepancy 15.3593 arcsec; no sampled rashi/nakshatra/pada mismatches | [CI](https://github.com/OurHinduDharm/Kundli/actions/runs/48958963880) |
| Nakshatra elapsed balance | 40 epochs; max start/end difference 8.143/6.829 s at shared TT; illustrative balance difference up to 0.608 day | [CI](https://github.com/OurHinduDharm/Kundli/actions/runs/48955827536) |
| Sripati | 35,820 centres and 35,820 sandhis; independent max 0.915824 arcsec; no mismatch in 32,835 placements at shared graha longitudes | [CI](https://github.com/OurHinduDharm/Kundli/actions/runs/48960490198) |
| Birth Panchang | 570 epochs; no sampled tithi/karana/nakshatra/pada/yoga discrepancies vs JPL; vara excluded | [CI](https://github.com/OurHinduDharm/Kundli/actions/runs/48961017108) |
| Mobile | North/south styles and enlarged chart, 320/360/412px viewport; five checks passed at 52a2ab03a1c68f34f55e8a2751a8bddff88f5c64 | [CI](https://github.com/OurHinduDharm/Kundli/actions/runs/48962407466) |

JPL uses Mars/Jupiter/Saturn system barycentres and shared TT; Moshier comparisons are not Swiss numerical-file certification. These are sampled comparisons, not guarantees at every birth instant. Historical clocks before standardisation and reconstructed timescales remain uncertain. Exact planetary transitions, stations, node models, local sunrise, year convention and independent dasha-date comparisons require further validation. Polar ascendant cases are unsupported. Astronomical accuracy does not establish astrological predictive validity.

## Product policy

See [Master Feature Roadmap](docs/PRODUCT-DIRECTION.md). Prioritise useful, tested features and legibility; no scope creep or mandatory paid dependency. Both favorable and unfavorable traditional yogas will be considered with sourced rules, bhanga and context, without fabricated verses or guaranteed predictions. Basic chart, dasha and later matching remain free. No fear-based monetisation.

## Developer entry points

- `src/birth-time.mjs`: resolve Gregorian civil birth details and reject unresolved clock ambiguity.
- `src/chart-engine.mjs`: join explicit time model and pinned shared astronomical core with local lagna.
- `src/kundli.mjs`: pure graha and divisional chart layer.
- `src/sripati.mjs`, `src/birth-panchang.mjs`, `src/vimshottari.mjs`, `src/nakshatra-time-balance.mjs`: separate pure feature modules.
- `preview/`: browser UI; `integration/blogger-preview.html`: preview embed.
- `npm test`: structural/unit tests; [browser CI](.github/workflows/browser-preview.yml) builds pinned providers and tests the actual preview. [Independent audit CI](.github/workflows/historical-lagna.yml) includes official time sources, ERFA, Swiss/Moshier and JPL in research only.

See [research notes](research/) for provenance and limitations. The public site remains a labelled development preview. A successful main-branch Pages workflow publishes only the allowlisted preview files; a failed build leaves the previous deployment intact. Private report code and data are excluded.
