// Run: npm run build && node amavasya.check.js
// Amavasya is the vrat day, Drik's Darsha Amavasya: the Chaturdashi day when
// Amavasya begins by its Aparahna, else the next. Up to 2.3.10 it was Amavasya
// at sunrise, a day late on 18 Mar, 14 Jun, 10 Sep and 8 Nov. Source: Drik
// Panchang, New Delhi 2026, the "Darsha Amavasya" rows of
// drikpanchang.com/vrats/amavasyadates.html?year=2026 (geoname-id=1261481).
const assert = require('node:assert/strict');
const { yearDays, tagged, list } = require('./special-days.check-util');

const DRIK_DARSHA_AMAVASYA_2026 = list('01-18 02-17 03-18 04-17 05-16 06-14 07-14 08-12 09-10 10-10 11-08 12-08');

const days = yearDays(2026, 'NEW_DELHI');
const amavasya = tagged(days, 'Amavasya');
assert.deepEqual(amavasya, DRIK_DARSHA_AMAVASYA_2026, 'New Delhi 2026 Darsha Amavasya vs Drik');
for (const d of days) assert.equal(d.isAmavasya, d.specialDays.includes('Amavasya'), `${d.date}: isAmavasya vs specialDays`);

console.log(`amavasya.check.js: all ${amavasya.length} New Delhi 2026 Darsha Amavasya days match Drik ✓`);
