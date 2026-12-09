// Run: npm run build && node amavasya.check.js
// Amavasya is the vrat day, Drik's Darsha Amavasya: the day Amavasya holds the
// larger share of Aparahna, the first if it holds all of both (New York 6 Jan
// 2027), the day before if it falls between two Aparahnas (New York 30 Aug
// 2027). Up to 2.3.10 it was Amavasya at sunrise, a day late on 18 Mar, 14 Jun,
// 10 Sep and 8 Nov; 2.3.11 took the Chaturdashi day whenever Amavasya began by
// its Aparahna, so New York 17 Jan 2026 (Drik 18 Jan) and Kathmandu 7 Mar 2027
// (Drik 8 Mar). Source: Drik Panchang, the "Darsha Amavasya" rows of
// drikpanchang.com/vrats/amavasyadates.html?year=2026 and ?year=2027, New Delhi
// (geoname-id=1261481); 2.3.12 adds Kathmandu (1283240) and New York (5128581),
// fetched 2026-12-09.
const assert = require('node:assert/strict');
const { yearDays, tagged, list, assertDrikLists } = require('./special-days.check-util');

const DRIK_DARSHA_AMAVASYA_2026 = list('01-18 02-17 03-18 04-17 05-16 06-14 07-14 08-12 09-10 10-10 11-08 12-08');
const DRIK_DARSHA_ELSEWHERE_2026 = {
  KATHMANDU: DRIK_DARSHA_AMAVASYA_2026,
  NEW_YORK: list('01-18 02-16 03-18 04-16 05-16 06-14 07-13 08-11 09-10 10-09 11-08 12-08'),
};
const DRIK_DARSHA_2027 = {
  NEW_DELHI: list('01-07 02-06 03-07 04-06 05-06 06-04 07-03 08-02 08-31 09-29 10-29 11-27 12-27'),
  KATHMANDU: list('01-07 02-06 03-08 04-06 05-06 06-04 07-03 08-02 08-31 09-29 10-29 11-27 12-27'),
  NEW_YORK: list('01-06 02-05 03-07 04-06 05-05 06-04 07-03 08-01 08-30 09-29 10-28 11-27 12-27'),
};

const days = yearDays(2026, 'NEW_DELHI');
const amavasya = tagged(days, 'Amavasya');
assert.deepEqual(amavasya, DRIK_DARSHA_AMAVASYA_2026, 'New Delhi 2026 Darsha Amavasya vs Drik');
for (const d of days) assert.equal(d.isAmavasya, d.specialDays.includes('Amavasya'), `${d.date}: isAmavasya vs specialDays`);
const elsewhere = assertDrikLists({ year: 2026, tag: 'Amavasya', lists: DRIK_DARSHA_ELSEWHERE_2026 });
const next = assertDrikLists({ year: 2027, tag: 'Amavasya', lists: DRIK_DARSHA_2027 });

console.log(`amavasya.check.js: all ${amavasya.length + elsewhere} New Delhi/Kathmandu/New York 2026 and ${next} 2027 Darsha Amavasya days match Drik ✓`);
