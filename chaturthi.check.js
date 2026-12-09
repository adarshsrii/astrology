// Run: npm run build && node chaturthi.check.js
// 'Chaturthi' is both Chaturthis, as the web labels it: Vinayaka (Shukla) on the
// day Chaturthi holds Madhyahna, Sankashti (Krishna) on the day it holds
// moonrise; in two windows the longer overlap, the first on a tie (3 Jun, both
// moonrises). Up to 2.3.10 it was Chaturthi at sunrise: 5 and 6 May both, and
// 22 days for the year's 25. Source: Drik Panchang, New Delhi 2026,
// drikpanchang.com/vrats/sankashti-chaturthi-dates.html?year=2026 and
// drikpanchang.com/vrats/vinayaka-chaturthi-dates.html?year=2026 (geoname-id=1261481).
const assert = require('node:assert/strict');
const { yearDays, tagged, list } = require('./special-days.check-util');

const DRIK_SANKASHTI_2026 = list('01-06 02-05 03-06 04-05 05-05 06-03 07-03 08-02 08-31 09-29 10-29 11-27 12-26');
const DRIK_VINAYAKA_2026 = list('01-22 02-21 03-22 04-20 05-20 06-18 07-17 08-16 09-14 10-14 11-13 12-13');

const chaturthi = tagged(yearDays(2026, 'NEW_DELHI'), 'Chaturthi');
assert.deepEqual(chaturthi, [...DRIK_SANKASHTI_2026, ...DRIK_VINAYAKA_2026].sort(), 'New Delhi 2026 Chaturthi vs Drik');

console.log(`chaturthi.check.js: all ${chaturthi.length} New Delhi 2026 Chaturthi days (13 Sankashti, 12 Vinayaka) match Drik ✓`);
