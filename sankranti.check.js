// Run: npm run build && node sankranti.check.js
// Sankranti is the local day the Sun enters a sidereal sign (Karka at 11:45 PM
// on 16 Jul is the 16th), except Makara after sunset, kept the next day (Drik:
// 15 Jan 2027, entry 9:14 PM on the 14th). Up to 2.3.10 it compared sunrise
// signs, a day late for any entry after sunrise and never on the 1st. Source:
// Drik Panchang, New Delhi, drikpanchang.com/sankranti/sankranti.html?year=2026
// and ?year=2027 (geoname-id=1261481).
const assert = require('node:assert/strict');
const { yearDays, tagged, list } = require('./special-days.check-util');

const DRIK_SANKRANTI_2026 = list('01-14 02-13 03-15 04-14 05-15 06-15 07-16 08-17 09-17 10-17 11-16 12-16');
const DRIK_MAKARA_2027 = ['01-15'];

const sankranti = tagged(yearDays(2026, 'NEW_DELHI'), 'Sankranti');
assert.deepEqual(sankranti, DRIK_SANKRANTI_2026, 'New Delhi 2026 Sankranti vs Drik');
assert.deepEqual(tagged(yearDays(2027, 'NEW_DELHI', 1), 'Sankranti'), DRIK_MAKARA_2027, 'Makara after sunset: the next day');

console.log(`sankranti.check.js: all ${sankranti.length} New Delhi 2026 Sankranti days and Makara 2027 match Drik ✓`);
