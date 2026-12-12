# OurHinduDharm Kundli — Master Feature Roadmap

**शुद्ध गणना। शास्त्रीय आधार। सरल प्रस्तुति।**
Updated 2026-12-12 after owner-supplied GPT/Gemini proposals. This is a working product plan, not a claim that proposed features are implemented or a fixed release schedule.

## Architecture and non-negotiable policies

- Versioned shared Panchang astronomy core → pure Kundli calculation modules → versioned classical rule modules → Hindi UI. Matching, export and interpretation consume the same core. Do not modify the Panchang repository from Kundli work without coordination with its maintainer.
- Keep independently calculated geocentric apparent nirayana planetary positions and locally calculated ascendant distinct. Document TT/UT1, historical civil time, Lahiri/Chitrapaksha effective convention, node choice, whole-sign versus house-system conventions. Mean nodes are the initial preview default; true nodes remain selectable with documented limitations. No new ayanamsa modes until independently validated.
- Retain lightweight browser runtime, independent Swiss and JPL DE440/441 comparisons in research/CI where lawful and feasible; no forced Swiss dependency or paid service. Swiss licensing (AGPL/professional) must be reviewed before any runtime distribution: https://www.astro.com/swisseph/swephinfo_e.htm . Do not treat Moshier-only results as numerical Swiss/JPL certification.
- Latitude, longitude and historical time zone for charts; no elevation field for geocentric grahas or ordinary geometric houses. Elevation only when relevant to local horizon events, with documented observer assumptions; do not silently invent it.
- Civil birth date is not the sunrise-based vara. Preserve recorded local time, test 1906 changes, wartime offsets and local clock ambiguity; historical IANA zone coverage is not proof of actual clock practice at every Indian birthplace. Reference: https://lists.iana.org/hyperkitty/list/tz%40iana.org/2017/4/ .
- No birth data uploaded, persisted, included in URLs/logs or used for analytics by default. Optional saving/export requires explicit user choice. Reuse pure engine for future Android app.
- Separate astronomical calculations from traditional interpretations. Each published classical rule needs verifiable edition/chapter/verse, applicability, exceptions and source review; no invented verses or certainty about outcomes. No fear-based dosha marketing, predictions of death/disease, fertility or marriage success guarantees. Where appropriate link accessible stotra/prarthana without compulsory initiation or paid remedies.
- Mobile-first: short essentials, clear Hindi, readable charts, accessible collapsed explanations, no wall of text, no duplicate data or internal research diagnostics on public pages. Honest essential limitations remain accessible.

## Milestone 1 — reliable birth chart and first public release

| Feature | Calculation / validation gate | Priority |
|---|---|---|
| Birth form, time conversion, place | Historical IANA cases, ambiguous/nonexistent local times; real-device/mobile regression; explain old clock uncertainty | Release gate |
| D1, D9, graha table, lagna degree, Moon sign and nakshatra/pada | Independent JPL/Swiss numerical ephemeris and frame benchmark; mean/true nodes separately; station and transition stress checks | Release gate |
| 1900–2026 birth years | Observed UT1 and historical reconstruction already integrated in draft; verify civil-clock policy, actual coverage, historical model limitations and boundary cases | Release gate |
| Golden reference suite | 25–50 diverse cases initially; independent numerical reference plus manually checked JHora/Drik where available, recording identical settings, provenance, epoch and tolerances. Include retrograde/station, sign/pada/D9 boundaries, pre-sunrise births, historical Indian clock changes, northern/southern sites. No copying reference outputs into production; no fabricated fixtures; report genuine disagreements. Angular tolerance is body/method-specific, not blanket 1 arcmin certification. Exact period dates only compared under identical dasha conventions | Release gate |
| Birth-time sensitivity | Verified crossing search for lagna/Moon D1 and D9/pada where supported; show actual time margin or bracket, not arbitrary 1-degree trigger; no automated rectification | High |
| Vimshottari | Mahadasha/antardasha with active card; verify year-length and lunar-arc versus bhayat/bhabhog conventions; source and independently compared dates; pratyantardasha next, with half-open boundaries and clipping tests | High; release only validated levels |
| Bhava Chalit | Investigate Sripati first, verify actual bhava-madhya vs sandhi definition and independent geometric references, explain distinction from D1 whole sign; not Placidus/KP by default | High, independently gated |
| Birth Panchang | Geocentric tithi/nakshatra/yoga/karana at birth; local sunrise-defined vara using agreed Panchang interface, no duplication of Panchang rules | High, separately gated |
| Presentation | Merge/integrate PR #2 and #3 safely; concise Hindi summary, North Indian default with optional South Indian chart, tested privacy and real mobile readability | Release gate for basic UI; alternate chart may follow |

First public release must be useful and reliable; do not delay it solely for Bhava Chalit, pratyantardasha, a second chart style or later advanced features if the validated core and basic UI are ready. Omit unfinished modules instead of claiming precision. Maintain noindex development preview until owner-approved publication. Future 2027–2040 model is a separate extension with explicit TT/UT1 uncertainty and no fabricated observations.

## Milestone 2 — classical analysis and personal Panchang

- Graha dignity (own/exaltation/debilitation, moolatrikona, friendship as defined by source), conjunctions, retrogression, classical aspects; distinguish descriptive dignity from quantitative Shadbala. Combustion: separate the chosen natal jyotish rule from the existing heliacal visibility/asta-udaya Panchang methodology.
- Begin with a small verified set of classical yogas (e.g. Pancha Mahapurusha, Gajakesari, Neechabhanga). Confirm definition, prerequisites, cancellations and competing versions before implementing. Each result can expand to concise reason, Sanskrit quote and source. Test positive, negative, exception and boundary cases; avoid contradictory conclusions.
- Do not classify Kalsarpa or generic Pitra Dosha as established classical rules absent adequate direct sources. Omit rather than create a fear-based feature; consider explicitly labelled popular conventions only after source review.
- Natal-relative Gochar, Navatara/Tarabala, Chandrabala and birth observances using shared Panchang rules. Ashtakavarga then Shadbala only after independent rule/table audits.
- No bulk life-area prediction generator in early releases. A verified rule catalogue and click-to-explain cards are preferred; results are traditional readings, not scientifically established forecasts.

## Milestone 3 — separate marriage matching page and reports

- Ashtakoota 36-point calculation, explicit regional/traditional convention, eight components and explanations; full source-backed tables and exception tests. Check directional scoring and same/different nakshatra/pada cases. Distinguish raw scores from separately documented cancellation considerations.
- Two independently calculated birth charts, Manglik analysis and exceptions, D9 and seventh-house traditional considerations. No automatic verdict on whether to marry, no compatibility or outcome guarantee.
- Clean print/PDF export with readable Devanagari, source/settings summary, privacy-preserving browser export. Free basic chart, dasha table, core yogas and basic matching. PDF is a convenience, not assumed revenue driver.
- Explore unobtrusive ads first; only consider optional premium/pro tools or API after actual demand, maintenance costs and licensing/privacy review. No assumed income.

## Deferred until core is stable

Sukshma and deeper dashas, D60 and other sensitive vargas, Yogini, Tajika/Varshaphala, Prashna, full long-form Phalit, saved client profiles, multi-chart comparison, transit alerts, API and Android app. Not release blockers.

## Current evidence (not production status)

- PR #1 merged. PR #2 (historical time + preview + dasha) and PR #3 (mobile design) draft.
- 1900–2026 time model integrated in PR #2: pre-1962 reconstructed Delta T, 1962–1971 observed C04 and historical atomic drift, 1972 onward reviewed atomic offsets and observed C04 with bounded recent approximation. Historical civil-time validation still open.
- Independent historical frame/lagna/planet audit run 48954070745: 2,985 chart samples, including 896 reconstructed historical and 640 observed pre-1972 samples. Historical sampled D1/D9 lagna agree; near-boundary cases in the original modern grid disagree and require treatment. Moshier analytical baseline, not numerical Swiss/JPL certification.
- Dasha crossing audit run 48955827536: 40 epochs, max start/end difference 8.143/6.829 seconds at shared TT; maximum balance difference 0.608 day against reference for chosen 365.25-day illustration, arc vs elapsed-time maximum 14.229 days. Year length and source edition not finalized.
- PR #2 head 9f5b38c157418fff28015f96dead6b0454e6ae9b had all five workflow checks pass, including current-dasha card. PR #3 previously passed mobile checks. No merge or public deployment authorized by this planning update.
- Keep each future benchmark/release claim tied to exact commit and run, distinguish numerical agreement from physical uncertainty, and do not advertise unverified precision.

## Immediate next implementation order

1. Review current-dasha UI and merge readiness; reconcile PR #2 and #3 without losing the historical provider or the concise design.
2. Historical Indian civil-time regressions and immutable provenance; golden benchmark corpus and actual Swiss numerical/JPL audit, documenting model differences and boundary risks.
3. Dasha year-convention review and validated third level; independently benchmark Sripati and implement birth-time boundary brackets.
4. Owner-approved basic public release after applicable checks, then remaining high-priority features and milestones. Keep public page light; no additional research clutter.


## Cost and distribution constraint — owner confirmed

Blogger and Android are the two target channels. Keep one versioned calculation core, free basic features, and no required paid API, commercial ephemeris licence, always-on server or AI inference service. Build/test with free tooling and within available GitHub quotas; use static hosting and browser-local calculations. The Android client should eventually bundle the same audited JavaScript modules/data for offline calculation, not scrape Blogger pages or maintain a second formula implementation. Assess PWA versus native wrapper after the core release; verify store fees, policies, dependencies and advertising consent before spending. Blogger AdSense and potential app AdMob revenue are separate channels, not guaranteed income. No paid subscriptions or purchases without the owner's explicit decision. Browser print/PDF is the first export option; advanced reports and paid infrastructure are not launch prerequisites.
