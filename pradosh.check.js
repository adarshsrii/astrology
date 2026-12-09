#!/usr/bin/env node
/**
 * Self-check for Pradosh Vrat.  node pradosh.check.js
 *
 * Runs against **dist**, not src — index.rn.js loads dist, so a fix that has
 * not been rebuilt has not shipped. That is the trap from 14 Sep, where a
 * sunrise repair sat in src for five months and never reached a phone.
 */
'use strict';
const assert = require('node:assert/strict');
const { calculateFullPanchang } = require('./dist/panchang/src/panchang-v2');

// Varanasi — where Pradosh Vrat is most observed, and a real timezone.
const LOC = { latitude: 25.3176, longitude: 82.9739, timezone: 'Asia/Kolkata' };
const run = (d) => calculateFullPanchang(new Date(d + 'T12:00:00+05:30'),
  LOC.latitude, LOC.longitude, LOC.timezone);
const find = (p, n) => (p.auspiciousMuhurats || []).find((m) => m.name === n);
const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

// Walk a whole lunar month so both pakshas are covered whatever today is.
let days = 0, pradoshDays = [];
for (let i = 0; i < 31; i++) {
  const d = new Date(Date.UTC(2026, 8, 20) + i * 86400000).toISOString().slice(0, 10);
  const p = run(d);
  days++;
  const pk = find(p, 'Pradosh Vrat');
  // tithi is an ARRAY — a civil day can carry two; the last runs at sunset.
  const t = Array.isArray(p.tithi) ? p.tithi[p.tithi.length - 1] : p.tithi;
  if (pk) pradoshDays.push({ d, tithi: t && t.name, pk });
}

// 1 ── It appears, and it appears TWICE a month — Pradosh is observed in both
//      pakshas. One hit in 31 days means the paksha-relative numbering was
//      misread as 1–30 and Krishna Pradosh is silently missing.
assert.ok(pradoshDays.length >= 2,
  `expected Pradosh on ~2 days in a lunar month, got ${pradoshDays.length} in ${days} days`);
assert.ok(pradoshDays.length <= 3, `too many Pradosh days: ${pradoshDays.length}`);

// 2 ── THE ASSERTION WITH TEETH: Drik's own days and windows. Drik fixes the day
//      when Trayodashi falls in Pradosh Kaal (the first fifth of the night) and
//      prints the overlap, so the day can be a Dwadashi evening (Trayodashi from
//      17:36, Lucknow 21 Dec 2026), the larger of two evenings (2025-02-09,
//      2027-10-12), or a Chaturdashi evening after a Trayodashi that touched no
//      Kaal (Sydney 22 Dec 2026, New York 10 Aug 2026). Source: drikpanchang.com
//      /vrats/pradoshdates.html?geoname-id=<id>&year=<y>, fetched 2026-12-09
//      (the /vrats/pradosham-dates.html address returns 404). Each date must be
//      Pradosh with Drik's window ±2 min, and the day either side must not be.
const DRIK_TOLERANCE_MIN = 2;
const DRIK = [
  { place: [26.8467, 80.9462, 'Asia/Kolkata'], days: `
    2024-09-29 17:55-20:19 2025-02-09 19:25-20:29 2026-01-01 17:25-20:07 2026-01-16 17:36-20:16
    2026-01-30 17:47-20:24 2026-02-14 17:58-20:31 2026-03-01 18:07-19:09 2026-03-16 18:15-20:39
    2026-03-30 18:22-20:42 2026-04-15 18:30-20:45 2026-04-28 18:51-20:48 2026-05-14 18:46-20:53
    2026-05-28 18:54-20:58 2026-06-12 19:36-21:03 2026-06-27 19:04-21:06 2026-07-12 19:03-21:07
    2026-07-26 18:58-21:04 2026-08-10 18:48-20:57 2026-08-25 18:34-20:48 2026-09-08 18:19-20:37
    2026-09-24 18:01-20:24 2026-10-08 17:45-20:13 2026-10-23 17:31-20:03 2026-11-06 17:20-19:56
    2026-11-22 17:14-19:53 2026-12-06 17:13-19:55 2026-12-21 17:36-20:01 2027-10-12 17:41-20:10
    2028-10-15 19:16-20:07` },
  { place: [-33.8688, 151.2093, 'Australia/Sydney'], days: '2026-12-22 20:06-22:01' },
  { place: [40.7128, -74.006, 'America/New_York'], days: '2026-08-10 20:01-22:01' },
];
const shiftDay = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
let drikChecked = 0;
for (const { place, days: table } of DRIK) {
  const at = (d) => find(calculateFullPanchang(d, ...place), 'Pradosh Vrat');
  const cells = table.trim().split(/\s+/); // date, window, date, window, ...
  for (let i = 0; i < cells.length; i += 2) {
    const [d, span] = [cells[i], cells[i + 1]];
    const [start, end] = span.split('-');
    const pk = at(d);
    assert.ok(pk, `${place[2]} ${d}: Drik lists Pradosh ${span}, the engine has none`);
    for (const [label, got, want] of [['start', pk.startTime, start], ['end', pk.endTime, end]]) {
      assert.ok(Math.abs(mins(got) - mins(want)) <= DRIK_TOLERANCE_MIN, `${place[2]} ${d}: Pradosh ${label} ${got}, Drik ${want}`);
    }
    for (const n of [-1, 1]) assert.ok(!at(shiftDay(d, n)), `${place[2]} ${shiftDay(d, n)}: Pradosh beside Drik's ${d}`);
    drikChecked++;
  }
}

// The month view (web calendar) tags the same days, not Trayodashi at sunrise
const { calculateMonthlyPanchang } = require('./dist/panchang/src/monthly');
const monthTags = calculateMonthlyPanchang(2026, 12, ...DRIK[0].place).days
  .filter((d) => d.specialDays.includes('Pradosh')).map((d) => d.date);
assert.deepEqual(monthTags, ['2026-12-06', '2026-12-21'], `Lucknow Dec 2026 month view tags Pradosh on ${monthTags}`);

// 3 ── the window: inside the evening, never before sunset.
for (const { d, pk } of pradoshDays) {
  const p = run(d);
  assert.ok(mins(pk.startTime) >= mins(p.sunset), `${d}: Pradosh starts ${pk.startTime}, before sunset ${p.sunset}`);
  assert.ok(mins(pk.endTime) > mins(pk.startTime), `${d}: Pradosh ${pk.startTime}-${pk.endTime} is empty`);
}

// 4 ── it must not have displaced or duplicated the windows already on screen.
//      Godhuli and Sayahna Sandhya are different observances that also key off
//      sunset, and a user seeing three identical rows would read it as a bug.
const sample = run(pradoshDays[0].d);
for (const n of ['Godhuli Muhurat', 'Sayahna Sandhya', 'Abhijit Muhurat', 'Brahma Muhurta']) {
  assert.ok(find(sample, n), `${n} disappeared when Pradosh Vrat was added`);
}
assert.notEqual(find(sample, 'Pradosh Vrat').endTime, find(sample, 'Sayahna Sandhya').endTime,
  'Pradosh Vrat and Sayahna Sandhya ended up identical — one of them is then pointless');

// 5 ── every other day is untouched: same muhurats as before, no stray row.
const plain = run(new Date(Date.UTC(2026, 8, 20) + 2 * 86400000).toISOString().slice(0, 10));
if (!find(plain, 'Pradosh Vrat')) {
  assert.ok(find(plain, 'Sayahna Sandhya'), 'a non-Pradosh day lost its evening muhurat');
}

// ── findNextPradosh ─────────────────────────────────────────────────────────
// It does NOT scan day by day: it guesses from the tithi number and probes a
// small window, because a blind scan is up to 14 full panchang computations and
// this runs on the home screen of a budget Android.
//
// THE ASSERTION WITH TEETH: the shortcut must agree with the brute-force answer
// on EVERY start date. A guess that is off by a day silently shows the wrong
// date on screen, and nothing else in the app would ever catch it.
const { findNextPradosh } = require('./dist/panchang/src/panchang-v2');
// findNextPradosh works in the caller's LOCAL calendar days (mobile passes its
// local noon and reads the answer with getDate()), so the scan does too; UTC
// days broke this check on a machine in Auckland or Los Angeles.
const localDay = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const blind = (from) => {
  for (let i = 0; i <= 32; i++) {
    const iso = localDay(new Date(from.getTime() + i * 86400000));
    const p = calculateFullPanchang(iso, LOC.latitude, LOC.longitude, LOC.timezone);
    const m = (p.auspiciousMuhurats || []).find((x) => x.name === 'Pradosh Vrat');
    if (m) return { iso, startTime: m.startTime, endTime: m.endTime };
  }
  return null;
};

let checked = 0;
for (let i = 0; i < 31; i++) {
  const from = new Date(2026, 8, 20 + i, 12);
  const fast = findNextPradosh(from, LOC.latitude, LOC.longitude, LOC.timezone);
  const slow = blind(from);
  assert.ok(fast, `findNextPradosh returned nothing for ${localDay(from)}`);
  assert.equal(localDay(fast.date), slow.iso,
    `from ${localDay(from)}: the tithi guess landed on ${localDay(fast.date)}, a day-by-day scan says ${slow.iso}`);
  // And the times must be READ BACK from the day's own muhurat list, not
  // recomputed — one definition of the window, not two.
  assert.equal(fast.startTime, slow.startTime);
  assert.equal(fast.endTime, slow.endTime);
  checked++;
}

// On a Pradosh day it must answer "today", not skip to the next one — the card
// would otherwise advertise a window two weeks away while one is running.
const onDay = findNextPradosh(new Date(pradoshDays[0].d + 'T12:00:00'),
  LOC.latitude, LOC.longitude, LOC.timezone);
assert.equal(onDay.daysAhead, 0, 'on a Pradosh day, the next Pradosh is today');
// Also when the Pradosh day is a Dwadashi evening, which the tithi guess aims past
const LUCKNOW = [26.8467, 80.9462, 'Asia/Kolkata'];
const dwadashiEvening = findNextPradosh(new Date('2026-12-21T12:00:00'), ...LUCKNOW);
assert.equal(dwadashiEvening.daysAhead, 0, 'Lucknow 21 Dec 2026 (Trayodashi from 17:36) is itself the Pradosh day');

console.log(`  ${drikChecked} Drik Pradosh days (Lucknow, Sydney, New York) and their windows match`);
console.log(`  findNextPradosh matched a day-by-day scan on all ${checked} start dates`);
console.log(`  ${days} days scanned · Pradosh on ${pradoshDays.length}:`);
for (const { d, tithi, pk } of pradoshDays)
  console.log(`    ${d}  ${tithi}  ${pk.startTime}–${pk.endTime}`);
console.log('\npradosh self-check: all assertions passed');
