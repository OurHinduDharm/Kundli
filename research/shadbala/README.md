# Shadbala: first independently testable components

This is a calculation-only development module, not a complete Shadbala calculator.
Classical reference: Brihat Parashara Hora Shastra, R. Santhanam English translation,
vol. 1, ch. 27, pp. 264–265 (Uchcha), p. 276 (Naisargika).
[Digitized edition, Uchcha](https://storage.yandexcloud.net/j108/library/hr6fkynz/Maharishi_Parashara_-_Brihat_Parasara_Hora_Sastra_%28Vol._1%29.pdf#page=263)
and [Naisargika](https://storage.yandexcloud.net/j108/library/hr6fkynz/Maharishi_Parashara_-_Brihat_Parasara_Hora_Sastra_%28Vol._1%29.pdf#page=275).
Text extraction was available; page-image inspection was unavailable, so Sanskrit
edition/verse collation and independent software comparisons remain follow-up gates.

- Uchcha (part of Sthana): shortest circular arc from deep debilitation / 3.
  Range 0–60 virupas. Reuse graha-classical.mjs deep points. Worked example:
  Sun 342.25 degrees, debilitation 190 degrees, result 50.75 virupas.
- Naisargika: 60/7 multiplied by rank 1–7, Saturn, Mars, Mercury, Jupiter,
  Venus, Moon, Sun. No rounding in the computation. One rupa = 60 virupas.
- Seven classical grahas only; nodes excluded. No arbitrary node strengths.
- Explicitly partial output. No full Sthana, Dig, Kala, Cheshta, Drik,
  total, threshold ratio, or inference. No UI, public bundle or provider changes.
- Tests: explicit reference points for every graha, worked example, circular
  symmetry/continuity and dense grid, natural order and malformed input.
  These establish arithmetic invariants, not independent software agreement.

Next: reviewed remaining Sthana components and independent reference tests;
Digbala needs audited house midpoints; Kala/Cheshta/Drik require their own
source and convention review. Do not publish partial results as full strength.
