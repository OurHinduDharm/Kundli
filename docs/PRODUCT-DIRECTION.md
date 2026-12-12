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

### Balanced traditional yoga interpretation — owner confirmed

- Show both favorable and unfavorable classical combinations when their source-defined conditions are met; do not selectively display only pleasing results or hide supported adverse interpretations.
- Prioritize usefulness, verifiable primary sources and clear reasoning, not the number of yoga cards. A classical combination has a definition, evidence from the calculated chart, context, relevant strength/conditions, and documented bhanga/mitigating rules. Keep each tradition separate.
- Use explicit states: present, present with mitigating conditions, absent (when explicitly queried), or indeterminate if required data/rules are not validated. Do not equate a partially mitigated combination with an unconditional cancellation, or classify missing evidence as absence.
- Explain traditional favorable or challenging indications plainly, with scope and uncertainty; distinguish an objectively calculated placement from a traditional interpretation that is not scientifically established. Never infer a guaranteed future event, disease, death, fertility, relationship failure, or financial outcome. No fear, upsell, fabricated remedy, or arbitrary "luck" score. Do not claim one combination overrides the entire chart without a source.
- Default view shows only applicable, reviewed combinations with concise Hindi explanations; detailed source, reasoning and exceptions expand on request. Test favorable, adverse, mixed, canceled, boundary and insufficient-data cases before releasing a rule. Omit disputed popular doshas unless justified by separately documented sources.
- User-approved scope rule: add a feature only if its practical purpose, validation, simplicity, mobile performance and maintenance cost justify it. No gratuitous features or duplicated data.

## Milestone 3 — separate marriage matching page and reports

- Ashtakoota 36-point calculation, explicit regional/traditional convention, eight components and explanations; full source-backed tables and exception tests. Check directional scoring and same/different nakshatra/pada cases. Distinguish raw scores from separately documented cancellation considerations.
- Two independently calculated birth charts, Manglik analysis and exceptions, D9 and seventh-house traditional considerations. No automatic verdict on whether to marry, no compatibility or outcome guarantee.
- Clean print/PDF export with readable Devanagari, source/settings summary, privacy-preserving browser export. Free basic chart, dasha table, core yogas and basic matching. PDF is a convenience, not assumed revenue driver.
- Explore unobtrusive ads first; only consider optional premium/pro tools or API after actual demand, maintenance costs and licensing/privacy review. No assumed income.

## Deferred until core is stable

Sukshma and deeper dashas, D60 and other sensitive vargas, Yogini, Tajika/Varshaphala, Prashna, full long-form Phalit, saved client profiles, multi-chart comparison, transit alerts, API and Android app. Not release blockers.

## Current evidence (not production status) — 2026-12-12

- PR #1 merged; PR #2 draft integrates PR #3 design, historical time model and new calculation modules. PR #3 remains open; no merge or publication authorized.
- Historical IANA fixtures cover 1906, 1941–1945 transitions, ambiguous/skipped times. Real historical local clock practice remains uncertain; 1900–2026 preview uses reconstructed Delta T before 1962, observed C04 after 1962 with historical drift/leaps, bounded recent approximation. Future date extension remains separate.
- Historical frame/lagna audit: 2,985 charts; near-boundary modern D9 disagreements remain; no guarantee for every instant. See run 48954070745.
- JPL DE440s numerical audit: 570 epochs, 3,990 comparisons, max sidereal discrepancy 15.3593 arcsec (Venus), zero sampled sign/nakshatra/pada differences for seven bodies; outer planet and Mars system barycentres, shared TT, not exhaustive or Swiss numerical-file certification. See run 48958963880. Separate node and station/transition audits still needed.
- Dasha crossing audit: 40 epochs, max start/end discrepancy 8.143/6.829 s, balance difference up to 0.608 day at illustrative 365.25-day year; arc vs elapsed-time difference up to 14.229 days. All three period levels tested; year convention, source edition and independent calendar-date comparison remain open. Runs 48955827536 and 48959767427.
- Sripati audit: 2,985 charts; 35,820 centres and 35,820 sandhis; independent max 0.915824 arcsec; 32,835 placements with shared graha longitudes and zero mismatches. UI passed. Runs 48960490198, 48960609455.
- Birth Panchang: 570 epochs, zero differences for tithi, karana, nakshatra, pada, yoga vs JPL. Sunrise vara independent verification pending. Run 48961017108.
- North/South D1/D9 styles, optional enlarged chart and mobile typography 320/360/412px passed; all five workflows successful at 52a2ab03a1c68f34f55e8a2751a8bddff88f5c64. Run 48962407466. New clear birth details control and lagna longitude pending latest CI.
- Keep every benchmark tied to its commit/run and distinguish numerical agreement from physical uncertainty.

## Immediate next implementation order

1. Complete basic preview release review: privacy, real phone, browser/iframe regression, documented bounds and provenance, stable shared engine coordination. Update stale README and PR description. No publication without owner approval.
2. Golden boundary/station/node suite, historical sunrise vara policy, and birth-time boundary brackets. Review year-length convention with classical sources; avoid invented defaults. First release may omit independently unverified optional features rather than delaying indefinitely.
3. Then add useful source-backed graha dignity/aspects and a small balanced catalog of favorable and unfavorable classical yogas with cancellation/context tests. No speculative long-form phalit. Matching and Android reuse the same verified engine.

## Cost and distribution constraint — owner confirmed

Blogger and Android are the two target channels. Keep one versioned calculation core, free basic features, and no required paid API, commercial ephemeris licence, always-on server or AI inference service. Build/test with free tooling and within available GitHub quotas; use static hosting and browser-local calculations. The Android client should eventually bundle the same audited JavaScript modules/data for offline calculation, not scrape Blogger pages or maintain a second formula implementation. Assess PWA versus native wrapper after the core release; verify store fees, policies, dependencies and advertising consent before spending. Blogger AdSense and potential app AdMob revenue are separate channels, not guaranteed income. No paid subscriptions or purchases without the owner's explicit decision. Browser print/PDF is the first export option; advanced reports and paid infrastructure are not launch prerequisites.

## Free-first release and premium approval — owner confirmed

Develop the useful free Blogger and Android features as far as feasible with free/open resources. No payment gateway, subscription system, paywall, paid API or premium-only development at this stage. When real demand and maintenance economics justify considering premium services, bring a concrete proposal to the owner before implementing any payment or access restriction. Preserve free basic charts, Panchang, core yoga explanations (including adverse conditions and bhanga), basic matching and ordinary export. Never charge to reveal frightening interpretations or their relevant exceptions. No automatic purchase or spending. Prioritise launch readiness and actual user benefit over feature count.

## Midnight birth notation — owner-approved usability rule

One local 12-hour clock field with mandatory explicit AM/PM (no default selection on an empty form) and ordinary Gregorian calendar date is the default input. A single optional checkbox for a birth recorded as the previous date's night after midnight is enabled only with AM; PM clears and disables it. With that checkbox 12:55 AM or 1:30 AM normalizes to the following civil date at 00:55 or 01:30. Without it, AM retains the given date and 12:55 PM is noon, not midnight. Optional seconds remain supported. The shared pure normalizer also rejects a programmatically supplied PM/next-day combination. Show the resolved local date/time before calculation and retain the entered notation in the result while the form is open. Never infer rollover from an AM time alone, a fixed 6 AM cutoff, the device timezone, or sunrise. The alternative means explicit next-day clock notation, not a Panchang sunrise-based day. Normalize calendar date first, then resolve IANA time-zone gaps/folds and enforce the actual supported instant bounds. Panchang vara remains independently determined by local sunrise. Month/year/leap-day edges, gap/fold and identical output for equivalent instants are covered by regression tests. Do not persist or transmit birth details; regression fixtures use synthetic data.

## Ishta-devata and accessible worship — proposed free feature (owner request)

Purpose: connect a user's chart-based traditional devotional indications to the site's existing accessible stotra and simple worship articles. Research before implementation: Jaimini Upadesha Sutra 1.2.72–79, Sitaram Sharma Tattvadarsha commentary, https://www.sanskrit.nic.in/DigitalBook/J/Jaiminisutram.pdf (search-extracted text available; page-image retrieval failed); compare BPHS chapter 34.68–72 Sanskrit https://indike.org/pramana/in.astro.hora.yavana.brhatparasara.34 . Distinguish single-planet versus conjunction readings, seven/eight chara-karaka systems, Rahu degree convention, tied/boundary Atmakaraka, D9 Karakamsha, twelfth occupancy, empty/multiple occupants and aspect/lord fallback. Do not mix unverified fallback rules or fabricate a unique deity when evidence is ambiguous. Explain the selected source and calculation, keep alternatives distinct. This is a traditional indication, not a religious obligation or proof of divine preference. Existing family deity, guru-given practice and personal devotion remain respected; never suggest abandonment. Curate only source-verified public stotras, nama-smarana, simple puja and articles accessible without mandatory initiation; no restricted tantric mantras, compulsory ritual, paid remedy or promised worldly outcome. Verify real article URLs and suitability before linking. On-demand concise Hindi card, no new external API or paid service. Free-first policy applies. No implementation or publication implied by this research entry.

### Expanded devotional guidance — owner-approved scope

Allow multiple deity indications, including different named classical texts/commentarial traditions, rather than forcing a unique ishta-devata. Clearly distinguish each source, its conditions and alternatives; merge identical deity links without hiding the individual reasons. User freely chooses according to devotion, family deity and existing guru guidance.

Three separate on-demand sections:
1. Ishta-devata indications from the independently reviewed Atmakaraka/Karakamsha method and named source variants.
2. Current Vimshottari mahadasha/antardasha devotional suggestions, using the same explicitly selected balance and year-length convention, the current date and the calculated active periods. Do not invent dates or imply the dasha lord alone mandates worship; distinguish general deity/planet associations from an actual source-prescribed dasha remedy.
3. Graha-condition devotional guidance: only after verifying relevant classical rules, dignity, strength, functional role, bhanga and mitigating context. A debilitated sign, retrogression, enemy sign or adverse yoga alone does not establish weakness, harm or a need to strengthen a planet. Never automatically prescribe gemstones, fasting, costly rituals or remedies on that basis. Distinguish propitiation from strengthening and spiritual practice from promised material results.

All three use the existing audited calculation modules and a curated, source-verified catalog of public stotras, namasmarana and simple worship requiring no mandatory initiation. Verify suitability and actual OurHinduDharm article URLs; no invented links or restricted mantra instructions. Display concise reasons, source/edition, relevant chart or period and alternative choices. Deduplicate overlapping recommendations, keep source differences accessible, omit unverified conclusions. No compulsory devotion, fear-based messaging, health/financial guarantees, paid remedies, or paywall. Traditional religious guidance is not scientifically established prediction. Feature remains free; research and rule validation precede implementation.


## Future free/premium architecture — planning only

Owner wants to develop the full useful feature set first with free resources, then discuss which distinctive additions could be premium. Do not create billing, login requirements, paywalls, or paid infrastructure now. Preserve the free-first approval gate. Keep calculations independent of account/entitlement state; separate presentation/report modules from the versioned pure calculation engine. Use stable feature identifiers and a single access policy when access tiers are actually introduced, rather than scattering price checks through astronomical formulas. Today all implemented features remain available.

Blogger and public GitHub Pages are static client-side hosting. A JavaScript flag, localStorage, URL parameter, hidden button, or secret embedded in a public bundle cannot securely enforce paid access. Later, if owner approves a paid service, use authenticated accounts, server-side purchase verification and entitlement records, authorized premium report delivery, and appropriate payment/restore/refund controls. Do not send birth data to a server without a clear need, disclosure and user consent. Share entitlements across web and Android where store policies allow; verify applicable payment rules, fees, privacy and tax obligations before choosing providers. Android should use the same core. No assumption of free backend forever, no guarantee of monetization, no final pricing or feature classification yet. Basic calculation and essential explanations stay useful for everyone; never monetize fear or hide relevant cancellation/mitigation.


## Manual report delivery first — owner-approved

Before considering an automated paid account system, prefer a small manual report service only after the report quality is ready and owner separately approves launch, scope and price. Public calculators remain free during development. The customer supplies only the minimum birth details and chosen delivery contact with consent; the owner verifies payment in their own bank/UPI account (not from a screenshot alone), generates the report locally, reviews it, and delivers it privately by the agreed channel. No public birth-data spreadsheets, GitHub records, or shared public links; do not store personal birth data in repository fixtures. Provide clear price, delivery, correction/refund and privacy terms before taking orders; delete unnecessary copies after the stated retention period. No payment collection, customer contact form, or premium gate implemented now. Any merchant/payment charges or applicable obligations must be checked before launch.

First build a free basic print/PDF layout in the existing standalone preview, using browser print/save as PDF without an external API, dependency or server. Keep report-generation and chart calculations separate. A future detailed owner-operated report tool must not rely on hidden URLs or JavaScript flags as authorization; keep any paid report template/workflow genuinely private. Do not imply that the basic print view is already a premium report. No new paid infrastructure, accounts or monthly commitments authorized.


## Owner-only local report tool — security requirement

The owner prefers personally delivering paid reports via WhatsApp. No customer login, public premium endpoint, payment automation, or subscription service is required for this initial model. The detailed report-generation application must be separate from all public Blogger/GitHub Pages builds. Prefer an offline Android/local application on the owner's own protected device, with the same audited calculation core, a privately distributed report template and local PDF creation. Evaluate device credential/biometric authentication via platform APIs, protected local app storage, disabled debug/exported components and unnecessary network access, signed builds, safe updates and minimal retention. Keep private implementation and release artifacts in a separate access-controlled workspace/repository; never upload them to public Pages, public releases, a public JS bundle or an unlisted URL. Never store credentials, signing keys or actual customer birth data in source control. Keep account security (unique credentials and 2FA) and device lock/update practices explicit. Do not treat a local PIN in public JavaScript or obfuscation as authentication.

No system can guarantee zero compromise; local/offline design reduces remote attack surface, not device theft, malware, unlocked-device access or customer redistribution of delivered PDFs. Verify the actual access controls and data flows before private distribution, and obtain the owner's approval for launch and prices. This is a requirement/architecture decision only; no private app, authentication system, payment collection or private repo has been created here. Basic public print/PDF remains distinct and free. For manual WhatsApp delivery verify recipient, payment and report before sending, avoid unnecessary backups and delete retained customer details per the disclosed policy.
