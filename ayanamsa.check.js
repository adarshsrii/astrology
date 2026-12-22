// Run: npm run build && node ayanamsa.check.js
// Lahiri and KP ayanamsa against the values recorded from 2.3.13
// (the mean ayanamsa), 1900-2100, every 5 days.
const assert = require('node:assert/strict');
const { ayanamsaDeg } = require('./dist/panchang/src/calculations/ayanamsa');
const { julianDayUT } = require('./dist/panchang/src/calculations/astro');
const { ayanamsa } = require('./fixtures/v2-baseline.json');

const ARCSEC_PER_DEG = 3600;
const TOLERANCE_ARCSEC = 0.5;
const SYSTEMS = { lahiri: 1, kp: 2 };

for (const [system, col] of Object.entries(SYSTEMS)) {
  let worst = 0;
  for (const row of ayanamsa) {
    const d = Math.abs(ayanamsaDeg(julianDayUT(new Date(row[0])), system) - row[col]) * ARCSEC_PER_DEG;
    worst = Math.max(worst, d);
    assert.ok(d <= TOLERANCE_ARCSEC, `${system} ${new Date(row[0]).toISOString()}: ${d.toFixed(3)}" off`);
  }
  console.log(`${system.padEnd(7)} worst ${worst.toFixed(4)}"`);
}
assert.throws(() => ayanamsaDeg(2451545, 'raman'), RangeError);
console.log(`ayanamsa.check.js: ${ayanamsa.length} dates × 2 systems match 2.3.13 ✓`);
