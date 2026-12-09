// Run: npm run build && node shivaratri.check.js
// Masik Shivaratri is the day Krishna Chaturdashi holds Nishita, the eighth of
// the night's fifteen muhurtas, round midnight. Up to 2.3.10 it was Krishna
// Chaturdashi at sunrise: a day late most months and none in May. Source: Drik
// Panchang, New Delhi 2026, drikpanchang.com/vrats/masik-shivaratri-dates.html?year=2026
// (geoname-id=1261481), Maha Shivaratri 15 Feb included.
// 2.3.12: Kathmandu and New York 2026 from the same Drik page with geoname-id=1283240
// (Kathmandu) and 5128581 (New York), fetched 2026-12-09.
const assert = require('node:assert/strict');
const { yearDays, tagged, list, assertDrikLists } = require('./special-days.check-util');

const DRIK_MASIK_SHIVARATRI_2026 = list('01-16 02-15 03-17 04-15 05-15 06-13 07-12 08-11 09-09 10-08 11-07 12-07');
const DRIK_MASIK_SHIVARATRI_ELSEWHERE_2026 = {
  KATHMANDU: list('01-16 02-15 03-17 04-15 05-15 06-13 07-12 08-11 09-09 10-08 11-07 12-07'),
  NEW_YORK: list('01-16 02-15 03-16 04-15 05-14 06-13 07-12 08-10 09-09 10-08 11-07 12-06'),
};

const shivaratri = tagged(yearDays(2026, 'NEW_DELHI'), 'Shivaratri');
assert.deepEqual(shivaratri, DRIK_MASIK_SHIVARATRI_2026, 'New Delhi 2026 Masik Shivaratri vs Drik');

const elsewhere = assertDrikLists({ year: 2026, tag: 'Shivaratri', lists: DRIK_MASIK_SHIVARATRI_ELSEWHERE_2026 });

console.log(`shivaratri.check.js: all ${shivaratri.length} New Delhi and ${elsewhere} Kathmandu/New York 2026 Masik Shivaratri days match Drik ✓`);
