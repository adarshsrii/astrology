// Amrit Kalam + Varjyam vs Drik Panchang, Kathmandu (geoname 1283240), fetched 11 Nov 2026.
// Run after `npm run build`: node amrit-varjyam.check.js
const assert = require('node:assert');
const { calculateFullPanchang } = require('./dist/panchang/src/panchang-v2');

// date → [Amrit starts, Varjyam starts] as Drik prints them (HH:MM, 24h); [] = none that day.
const DRIK = {
  '2026-11-11': [['04:47'], ['18:06']],
  '2026-11-12': [[], ['23:33']],
  '2026-11-13': [['10:20'], ['15:44', '04:23']],
  '2026-11-14': [['15:13'], ['05:40']],
  '2026-11-15': [['16:30'], ['04:11']],
  '2026-11-18': [['22:44'], ['12:30']],
  '2026-11-21': [['03:51'], ['18:37']],
  '2026-11-24': [['21:31'], ['12:58']],
  '2026-11-27': [[], ['02:14']],
  '2026-11-30': [['08:26'], ['21:36']],
  '2026-12-03': [['04:23'], ['18:23']],
  '2026-12-06': [['06:27'], ['19:59']],
};
const min = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const close = (a, b) => Math.min(Math.abs(min(a) - min(b)), 1440 - Math.abs(min(a) - min(b))) <= 2;

for (const [date, [amrit, varj]] of Object.entries(DRIK)) {
  const p = calculateFullPanchang(date, 27.7172, 85.324, 'Asia/Kathmandu', 'en');
  const got = (list, name) => list.filter((k) => k.name === name).map((k) => k.startTime);
  for (const [want, have, label] of [[amrit, got(p.auspiciousMuhurats, 'Amrit Kalam'), 'Amrit'], [varj, got(p.inauspiciousKalams, 'Varjyam'), 'Varjyam']]) {
    assert.equal(have.length, want.length, `${date} ${label}: want ${want} got ${have}`);
    want.forEach((w) => assert.ok(have.some((h) => close(h, w)), `${date} ${label}: want ${w} got ${have}`));
  }
}
console.log('amrit-varjyam.check: 12 days match Drik within 2 min');
