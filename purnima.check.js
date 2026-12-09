// Run: npm run build && node purnima.check.js
// Purnima is the vrat day: the Chaturdashi day when Purnima begins by its
// Madhyahna, else the next. Up to 2.3.10 it was Purnima at sunrise, which
// missed 23 Dec and put four fasts a day late. Source: Drik Panchang, New Delhi
// 2026, the "Purnima Vrat" rows of drikpanchang.com/vrats/purnimasidates.html?year=2026
// (geoname-id=1261481); its plain "Purnima" rows (2 Apr, 31 May, 28 Aug, 26 Oct)
// are the tithi's own day, not the fast.
const assert = require('node:assert/strict');
const { yearDays, tagged, list } = require('./special-days.check-util');

const DRIK_PURNIMA_VRAT_2026 = list('01-03 02-01 03-03 04-01 05-01 05-30 06-29 07-29 08-27 09-26 10-25 11-24 12-23');

const days = yearDays(2026, 'NEW_DELHI');
const purnima = tagged(days, 'Purnima');
assert.deepEqual(purnima, DRIK_PURNIMA_VRAT_2026, 'New Delhi 2026 Purnima vrat vs Drik');
for (const d of days) assert.equal(d.isPurnima, d.specialDays.includes('Purnima'), `${d.date}: isPurnima vs specialDays`);

console.log(`purnima.check.js: all ${purnima.length} New Delhi 2026 Purnima vrat days match Drik ✓`);
