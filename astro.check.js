// Run: npm run build && node astro.check.js
// astro.ts (astronomia, MIT) against the positions recorded from 2.3.13:
// apparent tropical longitude per body, within arcseconds, and the same
// direction of motion. fixtures/v2-baseline.json comes from
// scripts/record-baseline.js run on 2.3.13.
const assert = require('node:assert/strict');
const { tropicalPosition, julianDayUT } = require('./dist/panchang/src/calculations/astro');
const { positions, bodies } = require('./fixtures/v2-baseline.json');
const fs = require('node:fs');
const path = require('node:path');

// Metro (the mobile bundler) rejects a require whose path is not a plain
// string; the panchang then fails on the phone. Every compiled file, every call.
function* jsFiles(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* jsFiles(p); else if (p.endsWith('.js')) yield p;
  }
}
for (const file of jsFiles(path.join(__dirname, 'dist', 'panchang', 'src'))) {
  for (const call of fs.readFileSync(file, 'utf8').match(/\brequire\([^)]*\)/g) ?? []) {
    assert.match(call, /^require\((['"])[^'"]+\1\)$/, `${path.relative(__dirname, file)}: ${call} cannot be bundled`);
  }
}

const ARCSEC_PER_DEG = 3600;
const STILL_DEG_PER_DAY = 1e-4;
const ASTRO_BODY = { Rahu: 'MeanNode' };
// Arcseconds, 1900-2100. One band for every year: ΔT follows the same
// Stephenson-Morrison-Hohenkerk 2016 prediction as 2.3.13 after 2025.
const TOLERANCE = {
  Sun: 1, Moon: 18, Mercury: 12, Venus: 8, Mars: 5, Jupiter: 3, Saturn: 3, Rahu: 0.5,
};

const wrapArcsec = (a, b) => ((((a - b) % 360) + 540) % 360 - 180) * ARCSEC_PER_DEG;

function checkRow(row, worst) {
  const date = new Date(row[0]);
  bodies.forEach((body, i) => {
    const [lon, speed] = [row[1 + 2 * i], row[2 + 2 * i]];
    const got = tropicalPosition(julianDayUT(date), ASTRO_BODY[body] ?? body);
    const d = Math.abs(wrapArcsec(got.longitude, lon));
    const key = body;
    if (!worst[key] || d > worst[key].d) worst[key] = { d, at: date.toISOString().slice(0, 10) };
    assert.ok(d <= TOLERANCE[body], `${body} ${date.toISOString()}: ${d.toFixed(2)}" off`);
    if (Math.abs(speed) > STILL_DEG_PER_DAY) {
      assert.equal(Math.sign(got.speed), Math.sign(speed), `${body} ${date.toISOString()}: direction of motion`);
    }
  });
}

// Birth charts use the ELP/MPP02 Moon: Vimshottari dates move ~3.5 h per
// arcsecond of Moon, so the chart Moon must be the precise one.
// Measured worst 0.74″ (1900-2100), with light-time.
const MOON_PRECISE_TOLERANCE = 1;
function checkPreciseMoon(row, worst) {
  const i = bodies.indexOf('Moon');
  const got = tropicalPosition(julianDayUT(new Date(row[0])), 'MoonPrecise');
  const d = Math.abs(wrapArcsec(got.longitude, row[1 + 2 * i]));
  const key = 'MoonPrecise';
  if (!worst[key] || d > worst[key].d) worst[key] = { d, at: new Date(row[0]).toISOString().slice(0, 10) };
  assert.ok(d <= MOON_PRECISE_TOLERANCE, `MoonPrecise ${new Date(row[0]).toISOString()}: ${d.toFixed(2)}" off`);
  assert.equal(Math.sign(got.speed), Math.sign(row[2 + 2 * i]), 'MoonPrecise direction');
}

const worst = {};
for (const row of positions) checkRow(row, worst);
for (const row of positions) checkPreciseMoon(row, worst);
for (const [key, w] of Object.entries(worst).sort()) console.log(`${key.padEnd(20)} worst ${w.d.toFixed(2)}" (${w.at})`);
console.log(`astro.check.js: ${positions.length} instants × ${bodies.length} bodies match 2.3.13 ✓`);
