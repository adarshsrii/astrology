// Run: npm run build && node samvat.check.js
// Vikram Samvat (and Shaka, and the samvatsar name) turn on Chaitra Shukla
// Pratipada: the first Shukla Pratipada after the new moon that falls with the
// Sun in Meena. 2.3.7 used today's Sun and paksha in March and called all of
// April the new year, so Lucknow 2027 read 2084 on 15-22 Mar, 2083 on 23-31 Mar
// and 2084 again on 1-6 Apr. Dates are Drik's Gudi Padwa for Lucknow
// (drikpanchang.com/festivals/gudi-padwa/gudi-padwa-date-time.html?geoname-id=1264733&year=YYYY).
// 19 Mar 2026 has Amavasya at sunrise; its Pratipada (06:52) is over before the
// next sunrise, so the day still opens Chaitra.
const assert = require('node:assert/strict');
const { calculateFullPanchang } = require('./dist/panchang/src/panchang-v2');

const LUCKNOW = [26.8467, 80.9462, 'Asia/Kolkata'];
const DAY_MS = 86400000;
const NEW_YEAR = { 2024: '2024-04-09', 2025: '2025-03-30', 2026: '2026-03-19', 2027: '2027-04-07', 2028: '2028-03-27' };
const SCAN_FROM = '-03-01';
const SCAN_TO = '-04-30';

const shift = (d, n) => new Date(Date.parse(d) + n * DAY_MS).toISOString().slice(0, 10);
const samvat = (d) => {
  const p = calculateFullPanchang(d, ...LUCKNOW);
  return { vs: p.vikramSamvat, shaka: p.shakaSamvat, name: p.samvatsar };
};

// Absolute values the coordinator and Drik give
const ABSOLUTE = {
  '2026-03-18': 2082, '2026-03-19': 2083, '2026-06-15': 2083, '2026-12-31': 2083, '2027-01-01': 2083,
  '2027-03-20': 2083, '2027-03-31': 2083, '2027-04-06': 2083, '2027-04-07': 2084,
};
for (const [d, vs] of Object.entries(ABSOLUTE)) {
  const s = samvat(d);
  assert.equal(s.vs, vs, `${d}: Vikram Samvat ${s.vs}, expected ${vs}`);
  assert.equal(s.shaka, vs - 135, `${d}: Shaka ${s.shaka}, expected ${vs - 135}`);
}

// Every day of March-April: the year turns exactly once, on Drik's day, and never back
for (const [year, newYear] of Object.entries(NEW_YEAR)) {
  const steps = [];
  let prev = samvat(year + SCAN_FROM);
  for (let d = shift(year + SCAN_FROM, 1); d <= year + SCAN_TO; d = shift(d, 1)) {
    const cur = samvat(d);
    if (cur.vs !== prev.vs) steps.push({ d, from: prev, to: cur });
    prev = cur;
  }
  assert.equal(steps.length, 1, `${year}: samvat changed ${steps.length} times in March-April: ${steps.map((s) => s.d).join(', ')}`);
  const [step] = steps;
  assert.equal(step.d, newYear, `${year}: samvat turns on ${step.d}, Drik's Gudi Padwa is ${newYear}`);
  assert.equal(step.to.vs, step.from.vs + 1, `${year}: samvat went ${step.from.vs} -> ${step.to.vs}`);
  assert.notEqual(step.to.name, step.from.name, `${year}: samvatsar name did not change with the year`);
}

console.log(`samvat.check.js: Vikram/Shaka Samvat turn once a year, on Drik's Gudi Padwa (${Object.values(NEW_YEAR).join(', ')}) ✓`);
