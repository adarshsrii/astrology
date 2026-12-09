// Run: npm run build && node ekadashi.check.js
// The month view tags exactly one Ekadashi per vrat, on Drik's Smarta day: two
// sunrises in Ekadashi give one day (27 May, not 26 and 27), and a kshaya
// Ekadashi that touches no sunrise still gets its day (10 Jul, 20 Nov). Up to
// 2.3.9 every day with Ekadashi at sunrise was tagged. Same rule and list as
// Pocket Pandit's mobile/services/vrat.check.ts. Source: Drik Panchang Ekadashi
// list 2026, New Delhi, Smarta primary dates (drikpanchang.com/vrats/
// ekadashidates.html?year=2026); the Vaishnava/Gauna second days (11 Jul,
// 24 Aug, 21 Nov) are not the Smarta day.
// 2.3.11: an Ekadashi at one sunrise that began the day before, with no Dwadashi
// at the next sunrise, is kept the day it begins; the sunrise day is Drik's
// Gauna. Drik-verified (coordinator, 2026-12-09) for Kathmandu and New York.
// 2.3.12: Kathmandu and New York 2026 from the same Drik page with geoname-id=1283240
// (Kathmandu) and 5128581 (New York), fetched 2026-12-09.
// New York's Smarta days, not Gauna/Vaishnava: 6 Sep (Gauna 7 Sep), 19 Dec (Gauna 20 Dec).
const assert = require('node:assert/strict');
const { yearDays, tagged, list, assertDrikLists } = require('./special-days.check-util');

const DRIK_SMARTA_EKADASHI_2026 = list(`
  01-14 01-29 02-13 02-27 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25
  07-10 07-25 08-09 08-23 09-07 09-22 10-06 10-22 11-05 11-20 12-04 12-20`);
const DRIK_SMARTA_ELSEWHERE_2026 = {
  KATHMANDU: DRIK_SMARTA_EKADASHI_2026,
  NEW_YORK: list(`
    01-14 01-28 02-12 02-27 03-14 03-28 04-13 04-27 05-12 05-26 06-11 06-25
    07-10 07-24 08-08 08-23 09-06 09-22 10-06 10-21 11-04 11-20 12-04 12-19`),
};
// [place, year, Drik's Smarta day, the Gauna day the engine tagged up to 2.3.10]
const GAUNA_CASES = [
  ['KATHMANDU', 2026, '07-10', '07-11'], ['KATHMANDU', 2026, '11-20', '11-21'],
  ['KATHMANDU', 2027, '01-18', '01-19'], ['KATHMANDU', 2027, '07-29', '07-30'],
  ['NEW_YORK', 2026, '09-06', '09-07'], ['NEW_YORK', 2026, '12-19', '12-20'],
  ['NEW_YORK', 2027, '02-16', '02-17'],
];

const days = yearDays(2026, 'NEW_DELHI');
const ekadashi = tagged(days, 'Ekadashi');
assert.deepEqual(ekadashi, DRIK_SMARTA_EKADASHI_2026, 'New Delhi 2026 Ekadashi vs Drik Smarta');
for (const d of days) assert.equal(d.isEkadashi, d.specialDays.includes('Ekadashi'), `${d.date}: isEkadashi vs specialDays`);

const elsewhere = assertDrikLists({ year: 2026, tag: 'Ekadashi', lists: DRIK_SMARTA_ELSEWHERE_2026 });

const years = new Map();
for (const [place, year, smarta, gauna] of GAUNA_CASES) {
  const key = `${place} ${year}`;
  if (!years.has(key)) years.set(key, tagged(yearDays(year, place), 'Ekadashi'));
  assert.ok(years.get(key).includes(smarta), `${key}: Smarta ${smarta}`);
  assert.ok(!years.get(key).includes(gauna), `${key}: not Gauna ${gauna}`);
}

console.log(`ekadashi.check.js: all ${ekadashi.length} New Delhi and ${elsewhere} Kathmandu/New York 2026 Ekadashi days and ${GAUNA_CASES.length} Kathmandu/New York Gauna cases match Drik's Smarta list ✓`);
