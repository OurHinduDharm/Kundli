# OurHinduDharm Kundli — उत्पाद दिशा

स्वामी द्वारा स्वीकृत दिशा: शुद्ध गणना। शास्त्रीय आधार। सनातन जीवनदृष्टि।

## V1 priorities

- One shared Panchang ephemeris; reproducible version, time-scale, ayanamsa, node and reference-accuracy metadata. Distinguish angular accuracy from numerical rounding and time sensitivity.
- Hindi mobile-first birth form; North Indian D1/D9, graha table, optional transparent calculation details. Basic chart and report free; PDF after verified model.
- Birth-time sensitivity (±5/10/15 minutes): explicitly sampled values, change brackets and unavailable results; no assertion of exact stability without independently verified continuous crossing search. Show D1/D9 lagna, Moon sign, nakshatra/pada; extend to Dasha once verified. Not an automated rectification or prediction service.
- Traditional Vimshottari Dasha/Antardasha and Ashtakoota based on documented conventions, then other divisional charts.
- Personal religious Panchang: birth tithi/nakshatra observance, Tarabala/Chandrabala and festival links, subject to independent calendar rules and chosen location.
- Source-based traditional yoga explanations with original Sanskrit, edition/chapter/verse, Hindi explanation, and explicit applicability. No invented shlokas, fear-inducing claims, deterministic predictions or health/wealth guarantees. Astronomical calculation and traditional interpretations remain distinct.
- Link freely accessible stotra/prarthana and non-initiation-dependent worship from OurHinduDharm, not paid remedies or compulsory initiatory practices.
- Client-side birth calculations; no account, phone, email, persistent birth data or analytics of birth fields by default. If export or saving is introduced, require explicit choice; do not place birth data in shareable URLs or logs.
- Revenue may use unobtrusive ads and optional additional reports only after core utility is reliable. No fear-based monetization.

## Release gates

Verified shared core + historical time model + lagna; synthetic tests are not physical accuracy evidence. Actual mobile browser performance and privacy review, CI/CodeQL and documented limitations before publishing. Prioritize useful first release rather than waiting for all advanced features. No AI astrologer in V1.

## Current implementation

This is a roadmap, not an assertion that the features have been released. The initial sensitivity helper samples explicitly supplied charts; verified lagna, real provider integration, crossing verification, UI, Dasha, personal Panchang, source catalogue and PDF remain pending.

## Progress snapshot — 2026-12-12

PR #1 is merged; PR #2 remains draft. The first-release goal is a verified Hindi birth chart, D1/D9 and graha table, not all advanced features at once.

| Workstream | Implemented | Remaining gate |
|---|---|---|
| Birth form and location | Hindi mobile preview, 7,233 Indian city entries, manual coordinates, civil-time ambiguity handling | Historical local clock audit and actual-device testing |
| Historical timescales | 1972–2026 leap table; 20,039 observed daily UT1 records audited; 80,168-byte exact compact representation | Verified immutable data distribution and runtime integration; pre-1972 and future model |
| Lagna and D1/D9 | 1,449 actual samples; all lagna signs matched; independent Lahiri + ERFA comparison max 0.915824 arcsec | Six near-boundary D9 disagreements; sensitivity policy, supported epoch range and release |
| Lahiri | 378 independent epochs, mean max 0.083908 arcsec; effective max 0.319530 arcsec | Review shared core version with Panchang maintainer; no fitting |
| Graha | Nine-graha UI and shared-core model | Historical independent planetary audit now added, results pending; JPL/Swiss numerical ephemeris, stations and transitions still required |
| Vimshottari | Draft arithmetic and interactive preview | Source conventions, real nakshatra elapsed-time and independent date comparison |
| Deployment | Blogger embed and manually gated Pages workflow | Verified preview, CodeQL/privacy, final owner approval |
| Later modules | Product specification | Ashtakoota, further vargas, PDF, personal Panchang and source-based interpretation |

Reference: https://github.com/OurHinduDharm/Kundli/actions/runs/48930639335 . Historical planetary exploratory benchmark uses explicit Moshier analytical reference via Swiss API, not JPL or Swiss numerical ephemeris files. It separately reports mean and true nodes and does not claim certified accuracy. No Panchang changes in this PR. 
