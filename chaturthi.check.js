// Run: npm run build && node chaturthi.check.js
// 'Chaturthi' is both Chaturthis, as the web labels it: Vinayaka (Shukla) on the
// day Chaturthi holds Madhyahna, Sankashti (Krishna) on the day it holds
// moonrise; in two windows the longer overlap, the first on a tie (3 Jun, both
// moonrises). Up to 2.3.10 it was Chaturthi at sunrise: 5 and 6 May both, and
// 22 days for the year's 25. Source: Drik Panchang, New Delhi 2026,
// drikpanchang.com/vrats/sankashti-chaturthi-dates.html?year=2026 and
// drikpanchang.com/vrats/vinayaka-chaturthi-dates.html?year=2026 (geoname-id=1261481).
// 2.3.12: Kathmandu and New York 2026 from the same Drik page with geoname-id=1283240
// (Kathmandu) and 5128581 (New York), fetched 2026-12-09.
// A Chaturthi between two Madhyahnas is the day before (New York Vinayaka 21 Mar,
// 2.3.11 said 22); between two moonrises the day after (Kathmandu Sankashti 27 Dec).
// London (geoname-id=2643743) 2026 and 2027, same pages and date: a moonrise after
// midnight is the Hindu day before's, so Sankashti is 5 Apr, 5 May and 3 Jun 2026
// and 23 May 2027, each a day late by the civil day, which also tagged 23 and 25 Apr 2027.
const assert = require('node:assert/strict');
const { yearDays, tagged, list, assertDrikLists } = require('./special-days.check-util');

const DRIK_SANKASHTI_2026 = list('01-06 02-05 03-06 04-05 05-05 06-03 07-03 08-02 08-31 09-29 10-29 11-27 12-26');
const DRIK_VINAYAKA_2026 = list('01-22 02-21 03-22 04-20 05-20 06-18 07-17 08-16 09-14 10-14 11-13 12-13');
const both = (sankashti, vinayaka) => [...list(sankashti), ...list(vinayaka)].sort();
const DRIK_CHATURTHI_ELSEWHERE_2026 = {
  KATHMANDU: both(
    '01-06 02-05 03-06 04-05 05-05 06-03 07-03 08-02 08-31 09-29 10-29 11-27 12-27',
    '01-22 02-21 03-22 04-20 05-20 06-18 07-17 08-16 09-14 10-14 11-13 12-13'),
  NEW_YORK: both(
    '01-06 02-04 03-06 04-05 05-04 06-03 07-03 08-01 08-31 09-29 10-28 11-27 12-26',
    '01-22 02-20 03-21 04-20 05-19 06-17 07-17 08-15 09-14 10-14 11-12 12-12'),
  LONDON: both(
    '01-06 02-04 03-06 04-05 05-05 06-03 07-03 08-01 08-31 09-29 10-29 11-27 12-26',
    '01-22 02-20 03-22 04-20 05-19 06-18 07-17 08-15 09-14 10-14 11-13 12-12'),
};
const DRIK_CHATURTHI_2027 = {
  LONDON: both(
    '01-25 02-23 03-25 04-23 05-23 06-22 07-22 08-20 09-19 10-18 11-17 12-16',
    '01-11 02-10 03-11 04-10 05-09 06-07 07-07 08-05 09-03 10-03 11-02 12-01 12-31'),
};

const chaturthi = tagged(yearDays(2026, 'NEW_DELHI'), 'Chaturthi');
assert.deepEqual(chaturthi, [...DRIK_SANKASHTI_2026, ...DRIK_VINAYAKA_2026].sort(), 'New Delhi 2026 Chaturthi vs Drik');

const elsewhere = assertDrikLists({ year: 2026, tag: 'Chaturthi', lists: DRIK_CHATURTHI_ELSEWHERE_2026 });
const next = assertDrikLists({ year: 2027, tag: 'Chaturthi', lists: DRIK_CHATURTHI_2027 });

console.log(`chaturthi.check.js: all ${chaturthi.length} New Delhi 2026 Chaturthi days (13 Sankashti, 12 Vinayaka) and ${elsewhere} Kathmandu/New York/London, and ${next} London 2027, match Drik ✓`);
