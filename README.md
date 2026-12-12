# OurHinduDharm Kundli V1.0

Independent Drik Ganita based Vedic Kundli, planetary positions, divisional charts, Vimshottari Dasha and Kundli Matching by OurHinduDharm.

## वर्तमान स्थिति — प्रारम्भिक विकास

Version 0.1.0-draft.1. This is a pure domain layer, not a published or certified birth-chart calculator.

- Shared astronomy: [Panchang Issue #933](https://github.com/OurHinduDharm/Panchang/issues/933) and [draft PR #934](https://github.com/OurHinduDharm/Panchang/pull/934). Pin an immutable audited version before production. Do not duplicate the ephemeris.
- `buildKundli` accepts a resolved UTC Date, explicit TT–UTC offset, shared core, and explicit Mean/True node choice. It derives nine grahas, rashi, nakshatra, pada, D9, and optional signed speed.
- A separately calculated lagna can provide D1/D9 whole-sign houses; no lagna or houses are invented. Bhava Chalit and Sripati are separate future features.
- `npm test` runs synthetic structural tests without external dependencies on Node 22+. These are not physical ephemeris or lagna validation.

## Development gates

1. Independently validate historical birth epochs (initial target 1900–2040, actual supported bounds subject to evidence), UTC/TT/UT1, Lahiri, planetary errors, mean/true nodes and retrograde stations. Use shared Panchang core at a verified immutable revision.
2. Local birth date/time, coordinates and historical timezone conversion; ambiguous or nonexistent local times require resolution. Independently validate observer-based lagna, including longitude wrap and high latitudes.
3. Hindi mobile-first birth form and North Indian D1/D9 charts. No birth details persisted or sent to servers by default. Distinguish whole-sign houses from calculated cusps.
4. Vimshottari Dasha and Antardasha with documented year-length convention, then Ashtakoota matching with separately sourced rules.
5. CI, CodeQL, independent comparison, mobile browser and Blogger/Pages release; Android integration reuses same engine.

## API

```js
import {buildKundli} from './src/kundli.mjs';
// core and the time-scale offset are supplied by a reviewed host.
const chart = buildKundli({core, utc, ttMinusUtcSeconds, nodeModel:'Mean', lagna:null, speed:true});
```

No public deployment, stable release, external birth data or duplicated astronomical engine in this initial PR.

## Birth-time resolution (draft)

`resolveBirthTime({date:'2000-01-01',time:'00:15:42',timeZone:'Asia/Kolkata'})` returns possible UTC instants and historical UTC offsets in seconds. `selectBirthInstant(result)` accepts a unique time; an ambiguous time requires an explicit candidate index, and a nonexistent clock time is rejected. Input years 1900–2040 are accepted for this civil-time module only, not certified ephemeris coverage. The proleptic Gregorian calendar and IANA/host ICU rules are explicit conventions. Historical locality-specific clocks and future timezone changes need independent verification. Offset discovery samples a bounded 96-hour window and validates every candidate by exact round-trip; unusual transitions and cross-browser tzdata differences still need audit. Minute-only birth input is interpreted with seconds zero, not an assertion of recorded second precision. Leap seconds are not accepted by the civil input parser.

`validateBirthObserver` checks latitude, longitude and optional elevation; unknown elevation remains null. These functions do not derive TT–UTC, UT1, an IANA zone from coordinates, or the ascendant. Birth information is processed in memory; this module performs no network requests or persistence.

Regression fixtures cover India 1900 (second-level offset), wartime India 1942, modern IST across a UTC date boundary, New York repeated/skipped times, a half-hour Lord Howe fold, Apia's skipped date, invalid input and unknown elevation. Historical fixtures test host tzdata behavior, not documentary proof of the clock used for an individual birth.

## Product direction and birth-time sensitivity

See [PRODUCT-DIRECTION.md](docs/PRODUCT-DIRECTION.md) for the approved product priorities and privacy/release policy.

`analyzeBirthSensitivity({utc,radiusMinutes:10,stepMinutes:1,calculateChart})` samples the requested UTC interval including endpoints and the central instant. The supplied synchronous calculator must return a chart for each exact instant. It reports observed variation, missing evidence or no observed variation for lagna, lagna navamsha, Moon rashi, nakshatra, pada and navamsha. It does not prove continuous stability, calculate an exact crossing or rectify birth time. Real-provider integration and UI are pending.

## Lagna geometry (draft)

`calculateLagna({greenwichApparentSiderealDegrees,longitude,latitude,trueObliquityDegrees,ayanamsaDegrees})` returns tropical and sidereal ascendant, rashi, nakshatra and pada. It accepts explicit frame angles, east-positive longitude and geographic latitude. The returned object can be supplied as `lagna` to `buildKundli`. The horizon is geometric; elevation and refraction are not used. Polar-circle latitudes are rejected pending separate convention review.

See [lagna research](research/lagna/README.md) for same-frame Swiss geometry comparison and limitations. UT1/GAST, TT/obliquity, historical time-scale provider, shared-core integration and complete birth-epoch validation remain pending; geometry agreement is not end-to-end accuracy.

## Joint chart calculation (draft)

`createChartEngine({astronomy,core})` joins the shared geocentric core, explicit TT/UT1 offsets, local geometric lagna and D1/D9 house mapping. The host supplies the time source; no historical offset is fabricated. The GAST correction holds TT constant and applies the IAU Earth rotation rate to the difference between supplied UT1 and the astronomy provider's modeled UT. This convention needs independent numerical verification. See [Astronomy Engine documentation](https://github.com/cosinekitty/astronomy/tree/v2.1.19/source/js). The actual-provider CI fetches the immutable Panchang draft commit `0b51c9a8802a6cad1847e7e128959aba201496e0` and uses pinned npm packages; it is a smoke test, not a production dependency release or end-to-end accuracy certification. Historical civil labels before UTC require separately verified time-scale conversion. No public Blogger integration yet.

## Mobile preview (development only)

The Hindi preview in `preview/` renders North Indian fixed-house D1/D9 diagrams and the nine-graha table using the pinned draft engine. CI bundles the providers and uploads the preview only as a workflow artifact; no Blogger/Pages deployment. The preview accepts UTC instants from 2017-01-01 through 2026-12-12 with TT–UTC 69.184 seconds and explicitly approximates UT1 by UTC. This narrow test range is not a certified accuracy claim; historical and future birth time sources need a separate audit. Coordinate entry and an explicit Pithoragarh example are provided; city search is pending. No runtime network calls or storage of birth fields in this code. Browser CI exercises mobile layout, both charts, nine grahas, node choice, DST ambiguity, invalid polar input and stale-result clearing. Build with the commands in [browser-preview.yml](.github/workflows/browser-preview.yml).

## Vimshottari period arithmetic (draft)

`buildVimshottari({utc,moonLongitude,yearDays,balanceMethod})` computes a 120-model-year timeline of mahadasha and antardasha periods. Explicit `balanceMethod: "lunar-arc"` uses the Moon's unrounded sidereal longitude; `balanceMethod: "nakshatra-time"` additionally requires an independently resolved `elapsedFraction`. `activeDasha(timeline,instant)` returns the running pair. No default year length or balance method is silently selected. See [research notes](research/vimshottari/README.md). Actual nakshatra crossings, source edition review and independent calculator date comparison remain pending; the preview does not yet display a dasha result.

City selection next: reuse the Panchang location index and canonical observers (`annual-tara-place-search.mjs`, `panchang-city-observer.mjs`), rather than duplicate city data. Birthplace search must resolve historical timezone separately, distinguish GPS/city center and unknown elevation, and avoid logging/storing birth inputs. The existing Panchang resolver alone is not a certified historical timezone provider.

## Offline birthplace search

The preview now bundles the shared Panchang GeoNames index (7,233 Indian city records at the immutable draft revision), using its existing normalized Hindi/Latin alias matcher and capped result list. Results show district/state, and the selected Pithoragarh ID reuses the canonical project coordinates. Editing a selected city clears its previous coordinates and time zone; manual coordinates remain available, including for non-Indian locations. The bundled source is attributed to GeoNames CC BY 4.0. Index and providers are fetched in CI, not when users type a birthplace. The city center is not a hospital/home coordinate, and a modern IANA zone is not evidence of a particular historical local clock. City search currently covers India only. Browser regression adds selection and stale-coordinate cases; no release until tested.

## Sensitivity and Vimshottari in the development preview

After calculating a birth chart, the user can explicitly run a ±5/10/15-minute sensitivity scan at one-minute intervals (six factors, observed changes and local-time brackets). Sampling is not proof of stability; the entire sampled interval must fall within the preview's supported UTC window. The Vimshottari preview uses only the explicitly labelled lunar-longitude fraction model and requires choosing the model year length; expandable mahadasha rows contain antardashas with UTC dates. The independently derived nakshatra elapsed-time balance and source/date comparisons are still pending. These controls are on demand and clear old results when birth input or their options change. No personal data is persisted, and the preview remains unpublished.

## Blogger integration (preview only)

The [Blogger HTML](integration/blogger-preview.html) targets the intended Pages project URL, not a currently verified live site. The child sends only height to the exact Blogger origin; the parent checks both origin and source. The browser test simulates the two origins locally. The manual Pages workflow requires explicit preview confirmation on main and runs tests before deployment. GitHub Pages settings must first be set to GitHub Actions by the owner. This is a public, noindex development preview, not a private site or certified release. Do not replace the Blogger placeholder until Pages is live and verified; retain visible testing limitations. Historical birth-time accuracy and release gates remain pending.

## Historical preview extension (PR #2)

The development form now accepts 1972–2026. Each build audits the official IERS C04 snapshot, encodes observed DUT1 losslessly and embeds it with source fingerprints into the local browser bundle. Historical UTC epochs use the reviewed leap-second table and observed/interpolated UT1; the latest unobserved tail uses an explicitly labelled UTC approximation for at most 45 days, capped at 12 December 2026 UTC. No extrapolation across missing historical observations, no runtime IERS calls, and no birth data is uploaded. Dates before 1972 and beyond the reviewed range remain rejected. The actual UTC instant, not the local date alone, controls coverage. Browser and synthetic tests have been added; release remains gated. The earlier 2017-only description above describes the original main-branch preview, not this draft extension.
