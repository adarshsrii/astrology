// Run: npm run build && node ekadashi.check.js
// The month view tags exactly one Ekadashi per vrat, on Drik's Smarta day: two
// sunrises in Ekadashi give one day (27 May, not 26 and 27), and a kshaya
// Ekadashi that touches no sunrise still gets its day (10 Jul, 20 Nov). Up to
// 2.3.9 every day with Ekadashi at sunrise was tagged. Same rule and list as
// Pocket Pandit's mobile/services/vrat.check.ts. Source: Drik Panchang Ekadashi
// list 2026, New Delhi, Smarta primary dates (drikpanchang.com/vrats/
// ekadashidates.html?year=2026); the Vaishnava/Gauna second days (11 Jul,
// 24 Aug, 21 Nov) are not the Smarta day.
const assert = require('node:assert/strict');
const { calculateMonthlyPanchang } = require('./dist/panchang/src/monthly');

const DELHI = [28.6139, 77.2090, 'Asia/Kolkata'];
const MONTHS = 12;
const DRIK_SMARTA_EKADASHI_2026 = `
  01-14 01-29 02-13 02-27 03-15 03-29 04-13 04-27 05-13 05-27 06-11 06-25
  07-10 07-25 08-09 08-23 09-07 09-22 10-06 10-22 11-05 11-20 12-04 12-20`.trim().split(/\s+/);

const days = [];
for (let m = 1; m <= MONTHS; m++) days.push(...calculateMonthlyPanchang(2026, m, ...DELHI).days);
const ekadashi = days.filter((d) => d.specialDays.includes('Ekadashi')).map((d) => d.date.slice(5));
assert.deepEqual(ekadashi, DRIK_SMARTA_EKADASHI_2026, 'New Delhi 2026 Ekadashi vs Drik Smarta');
for (const d of days) assert.equal(d.isEkadashi, d.specialDays.includes('Ekadashi'), `${d.date}: isEkadashi vs specialDays`);

console.log(`ekadashi.check.js: all ${ekadashi.length} New Delhi 2026 Ekadashi days match Drik's Smarta list ✓`);
