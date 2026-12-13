# Avakahada: initial selected profile

27 nakshatras, 108 padas, geocentric sidereal Moon from the existing chart. No external service at runtime.

- Muhurta Chintamani Vivaha 6.25–26 (yoni), 6.29 (gana), 6.34 (nadi): https://vedicpupil.in/hi/library/books/muhurta-chintamani/chapter-6 ; checked the Sanskrit/translation grouping against https://joshiastro.com/learn/articles/nakshatra-gana-classes/ . Abhijit excluded in the 27-sector convention; Uttara Ashadha remains the sole mongoose entry. Gana and nadi each have 9 stars per class.
- Naming syllables: explicit selected North Indian table as presented at https://sanatanbodh.in/en/panchang/nakshatra/ (cites Brihad Avakahada Chakram, Shatapada Chakra vv9–15 and Ati Brihat Avakahada Chakram 1932 pp22–24); comparative modern table https://www.bhaktilok.in/pages/dictionary . Primary printed name table not directly collated yet; variants such as vowels and consonants should be documented, not silently normalized. This is a selected naming convention, not mandatory name choice.
- No actual caste/varna inference, health judgement, personality judgement, marriage scores, paya, or inferred family/gotra. Vashya and paya deferred pending explicit source profile. No personal examples stored.
- This PR adds the pure lookup and validation, not the public UI. Test every exact pada start, interior sample and classification counts. Source validation is not empirical predictive validation.
