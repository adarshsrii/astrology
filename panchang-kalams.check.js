// Run: npm run build && node panchang-kalams.check.js
// The compiled panchang (what the app loads via index.rn.js) must carry Rahu,
// Gulika, Yamaganda and Dur Muhurtam. They are computed by lib/*.js, which the
// TS loads by a relative path; compiled into dist/ that path was one level
// short, the require threw inside a try, and the kalams silently vanished.
const assert = require('assert');
const { calculateFullPanchang } = require('./index.rn.js');

const p = calculateFullPanchang(new Date('2026-10-27T12:00:00'), 28.6139, 77.209, 'Asia/Kolkata');
const names = (p.inauspiciousKalams || []).map((k) => k.name.toLowerCase());
for (const want of ['rahu', 'gulika', 'yama', 'dur']) {
  assert.ok(names.some((n) => n.includes(want)), `compiled panchang is missing ${want}: got ${JSON.stringify(names)}`);
}
const rahu = p.inauspiciousKalams.find((k) => /rahu/i.test(k.name));
assert.match(String(rahu.startTime), /^\d{2}:\d{2}/, 'Rahu Kaal has a start time');
assert.match(String(rahu.endTime), /^\d{2}:\d{2}/, 'Rahu Kaal has an end time');
assert.ok((p.auspiciousMuhurats || []).some((m) => /abhijit/i.test(m.name)), 'Abhijit muhurat present');

console.log('panchang-kalams.check.js — compiled panchang carries Rahu, Gulika, Yamaganda, Dur Muhurtam ✓');
