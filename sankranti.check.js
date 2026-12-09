// Run: npm run build && node sankranti.check.js
// Sankranti is the Hindu day the Sun enters a sidereal sign: a night entry
// before the midpoint of sunset and sunrise is the day before, after it the
// next day (New Delhi Karka at 11:45 PM on 16 Jul is the 16th; New York Mesha
// at 12:09 AM on 14 Apr is 13 Apr, Dhanu at 11:59 PM on 15 Dec is 16 Dec),
// except Makara after sunset, kept the next day (Drik: 15 Jan 2027, entry
// 9:14 PM on the 14th), and Karka before sunrise, kept the day before (Sydney
// 16 Jul 2026, entry 4:15 AM on the 17th; London 16 Jul 2027, entry 1:22 AM on
// the 17th). Up to 2.3.10 it compared sunrise signs; 2.3.11 used the
// civil day and an entry 8-9.5 min early, so New York read 14 Apr and 15 Dec.
// Source: Drik Panchang, drikpanchang.com/sankranti/sankranti.html?year=2026
// and ?year=2027, New Delhi (geoname-id=1261481); 2.3.12 adds Kathmandu
// (1283240) and New York (5128581), fetched 2026-12-09, and Sydney 2026
// (2147714) and London 2027 (2643743), fetched 2026-12-10.
const assert = require('node:assert/strict');
const { yearDays, tagged, list, assertDrikLists } = require('./special-days.check-util');

const DRIK_SANKRANTI_2026 = list('01-14 02-13 03-15 04-14 05-15 06-15 07-16 08-17 09-17 10-17 11-16 12-16');
const DRIK_SANKRANTI_ELSEWHERE_2026 = {
  KATHMANDU: DRIK_SANKRANTI_2026,
  NEW_YORK: list('01-14 02-12 03-14 04-13 05-14 06-15 07-16 08-16 09-16 10-17 11-16 12-16'),
  SYDNEY: list('01-15 02-13 03-15 04-14 05-15 06-15 07-16 08-17 09-17 10-18 11-17 12-16'),
};
const DRIK_SANKRANTI_2027 = {
  LONDON: list('01-14 02-13 03-15 04-14 05-15 06-15 07-16 08-17 09-17 10-17 11-16 12-16'),
};
const DRIK_MAKARA_2027 = ['01-15'];

const sankranti = tagged(yearDays(2026, 'NEW_DELHI'), 'Sankranti');
assert.deepEqual(sankranti, DRIK_SANKRANTI_2026, 'New Delhi 2026 Sankranti vs Drik');
assert.deepEqual(tagged(yearDays(2027, 'NEW_DELHI', 1), 'Sankranti'), DRIK_MAKARA_2027, 'Makara after sunset: the next day');
const elsewhere = assertDrikLists({ year: 2026, tag: 'Sankranti', lists: DRIK_SANKRANTI_ELSEWHERE_2026 });
const next = assertDrikLists({ year: 2027, tag: 'Sankranti', lists: DRIK_SANKRANTI_2027 });

console.log(`sankranti.check.js: all ${sankranti.length} New Delhi and ${elsewhere} Kathmandu/New York/Sydney 2026 Sankranti days, ${next} London 2027 and Makara 2027 match Drik ✓`);
