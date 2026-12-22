// Run: npm run build && node panchang-windows-tz.check.js
// Abhijit, Yamaganda and Dur Muhurtam must not depend on the machine's timezone
// (lib/abhijeetMuhurt.js read sunrise in it, so a UTC server put Lucknow's Abhijit
// at 17:08), Yamaganda is an eighth of the day (not 90 min) and a muhurta is a
// fifteenth of it (not 48 min). Expected times are Drik Panchang's, ±1 min.
// The whole panchang must not depend on it either: noon was the machine's, so a
// phone in Los Angeles gave Lucknow the next day's nakshatra, yoga and karana.
// Each child prints a fingerprint of a month of full results (and the next
// Pradosh); the parent asserts every zone printed the same one.
// With no argument it re-runs itself under each machine timezone below; TZ has
// to be set before node starts, so it is passed to a child, not assigned here.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');

const MACHINE_ZONES = ['UTC', 'Asia/Kolkata', 'Australia/Sydney', 'Pacific/Auckland', 'America/Los_Angeles'];
const THIS_TZ = '--this-tz';
const FINGERPRINT = 'fingerprint ';
// December 2026, and 25 Mar to 7 Apr 2027: Lucknow's noon on 1 Apr is still
// 31 Mar in Los Angeles, and the samvat turns on 7 Apr (Chaitra Shukla
// Pratipada), so a samvat or month read in the machine's zone shows up here.
const FINGERPRINT_RANGES = [['2026-12-01', 31], ['2027-03-25', 14]];
const FINGERPRINT_DAYS = FINGERPRINT_RANGES.reduce((n, [, days]) => n + days, 0);

if (process.argv[2] !== THIS_TZ) {
  const prints = MACHINE_ZONES.map((tz) => {
    const out = execFileSync(process.execPath, [__filename, THIS_TZ], { env: { ...process.env, TZ: tz }, encoding: 'utf8' });
    process.stdout.write(out.split('\n').filter((l) => !l.startsWith(FINGERPRINT)).join('\n'));
    return out.split('\n').find((l) => l.startsWith(FINGERPRINT));
  });
  MACHINE_ZONES.forEach((tz, i) => assert.equal(prints[i], prints[0], `TZ=${tz} panchang differs from TZ=${MACHINE_ZONES[0]}`));
  console.log(`${MACHINE_ZONES.length} machine zones: Lucknow ${FINGERPRINT_DAYS} days of full panchang and the next Pradosh are identical ✓`);
  process.exit(0);
}

const { calculateFullPanchang } = require('./index.rn.js');
const { findNextPradosh } = require('./dist/panchang/src/panchang-v2');
const calculateAbhijeetMuhurt = require('./lib/abhijeetMuhurt');
const calculateYamaganda = require('./lib/yamghantKalam');
const calculateDurMuhurtam = require('./lib/durMuhurtam');

const TOLERANCE_MIN = 1;
const MINUTES_PER_DAY = 1440;
// A Wednesday, so the lib's Abhijit (the 8th muhurta) equals Drik's Wednesday
// Dur Muhurtam, and the v2 panchang, like Drik, shows no Abhijit at all.
const DATE = '2026-12-09';
const PLACES = {
  Lucknow: { lat: 26.8467, lon: 80.9462, tz: 'Asia/Kolkata', abhijit: ['11:38', '12:20'] },
  Kathmandu: { lat: 27.7172, lon: 85.324, tz: 'Asia/Kathmandu', abhijit: ['11:36', '12:18'] },
  Sydney: { lat: -33.8688, lon: 151.2093, tz: 'Australia/Sydney', abhijit: ['12:19', '13:17'], yamaganda: ['07:25', '09:13'] },
};
// Drik Panchang, Lucknow, Sunday 6 to Saturday 12 Dec 2026
const DRIK_DUR_LUCKNOW = {
  '2026-12-06': [['15:49', '16:31']],
  '2026-12-07': [['12:19', '13:01'], ['14:25', '15:07']],
  '2026-12-08': [['08:49', '09:31'], ['22:37', '23:31']],
  '2026-12-09': [['11:38', '12:20']],
  '2026-12-10': [['10:14', '10:56'], ['14:26', '15:08']],
  '2026-12-11': [['08:51', '09:33'], ['12:20', '13:02']],
  '2026-12-12': [['06:46', '07:27'], ['07:27', '08:09']],
};

// "HH:mm" or the lib's "HH:mm:ss", at the nearest minute as the panchang shows it.
const minutes = (hhmm) => {
  const [h, m, sec = 0] = hhmm.split(':').map(Number);
  return Math.round(h * 60 + m + sec / 60);
};
const near = (label, got, want) => {
  const off = Math.abs(minutes(got) - minutes(want));
  assert.ok(off <= TOLERANCE_MIN, `[TZ=${process.env.TZ}] ${label}: got ${got}, expected ${want} ±${TOLERANCE_MIN}`);
};
const nearSpan = (label, span, [start, end]) => {
  assert.ok(span, `[TZ=${process.env.TZ}] ${label} is missing`);
  near(`${label} start`, span.start, start);
  near(`${label} end`, span.end, end);
};
const fromV2 = (list, re) => (list || []).filter((k) => re.test(k.name)).map((k) => ({ start: k.startTime, end: k.endTime }));

for (const [name, place] of Object.entries(PLACES)) {
  const p = calculateFullPanchang(DATE, place.lat, place.lon, place.tz);
  // lib directly: the v2 path would hide a throwing lib behind its own fallback
  nearSpan(`${name} Abhijit (lib)`, calculateAbhijeetMuhurt(DATE, p.sunrise, p.sunset, place.lat, place.lon, place.tz), place.abhijit);
  assert.equal(fromV2(p.auspiciousMuhurats, /abhijit/i).length, 0, `[TZ=${process.env.TZ}] ${name}: v2 shows Abhijit on a Wednesday`);
  if (place.yamaganda) {
    nearSpan(`${name} Yamaganda (lib)`, calculateYamaganda(DATE, `${p.sunrise}:00`, `${p.sunset}:00`, place.tz), place.yamaganda);
    nearSpan(`${name} Yamaganda (v2)`, fromV2(p.inauspiciousKalams, /yama/i)[0], place.yamaganda);
  }
}

const lucknow = PLACES.Lucknow;
for (const [date, want] of Object.entries(DRIK_DUR_LUCKNOW)) {
  const p = calculateFullPanchang(date, lucknow.lat, lucknow.lon, lucknow.tz);
  const day = minutes(p.sunset) - minutes(p.sunrise);
  const lib = calculateDurMuhurtam(date, p.sunrise, p.sunset, lucknow.tz);
  const v2 = fromV2(p.inauspiciousKalams, /dur muhurt/i);
  assert.equal(lib.length, want.length, `[TZ=${process.env.TZ}] ${date}: ${lib.length} Dur Muhurtam(s), Drik has ${want.length}`);
  assert.equal(v2.length, want.length, `[TZ=${process.env.TZ}] ${date}: v2 carries ${v2.length} Dur Muhurtam(s), Drik has ${want.length}`);
  want.forEach((span, i) => {
    nearSpan(`${date} Dur Muhurtam ${i + 1} (lib)`, lib[i], span);
    nearSpan(`${date} Dur Muhurtam ${i + 1} (v2)`, v2[i], span);
    // every one is a fifteenth of the day, bar Tuesday's night one (a fifteenth of the night)
    const isNight = minutes(lib[i].start) >= minutes(p.sunset);
    const muhurta = (isNight ? MINUTES_PER_DAY - day : day) / 15;
    const length = minutes(lib[i].end) - minutes(lib[i].start);
    assert.ok(Math.abs(length - muhurta) <= TOLERANCE_MIN, `[TZ=${process.env.TZ}] ${date} Dur Muhurtam ${i + 1} lasts ${length} min, a muhurta is ${muhurta.toFixed(1)}`);
  });
}

// Lucknow on DATE, as Drik and TZ=Asia/Kolkata give it (the first limb is the one at sunrise)
const day = calculateFullPanchang(DATE, lucknow.lat, lucknow.lon, lucknow.tz);
// Drik printed 06:44; the engine's sunrise is 06:43:18 (USNO-checked, sunrise.check.js), so within a minute.
const atSunrise = { nakshatra: day.nakshatra[0].name, yoga: day.yoga[0].name, karana: day.karana[0].name };
assert.deepEqual(atSunrise, { nakshatra: 'Jyeshtha', yoga: 'Dhriti', karana: 'Kimstughna' }, `[TZ=${process.env.TZ}] Lucknow ${DATE} at sunrise`);
near(`Lucknow ${DATE} sunrise`, day.sunrise, '06:44');

// Everything else (vara, samvat, moonrise, Varjyam, Amrit Kalam, ...) is compared
// across zones by the parent, through this fingerprint.
const DAY_MS = 86400000;
const results = FINGERPRINT_RANGES.flatMap(([first, days]) => Array.from({ length: days }, (_, i) => {
  const d = new Date(Date.parse(first) + i * DAY_MS).toISOString().slice(0, 10);
  return calculateFullPanchang(d, lucknow.lat, lucknow.lon, lucknow.tz);
}));
// Mobile passes its local noon and reads the answer's local date back
const pradosh = findNextPradosh(new Date(`${DATE}T12:00:00`), lucknow.lat, lucknow.lon, lucknow.tz);
const pradoshDay = [pradosh.date.getFullYear(), pradosh.date.getMonth() + 1, pradosh.date.getDate()].join('-');
// Drik (pradoshdates.html, Lucknow 2026): Soma Pradosh, Mon 21 Dec, 17:36-20:01;
// Trayodashi begins 17:36, after sunset, which 2.3.7 missed for 5 Jan 2027.
assert.equal(pradoshDay, '2026-12-21', `[TZ=${process.env.TZ}] next Pradosh in Lucknow from ${DATE}`);
nearSpan('Lucknow Pradosh 2026-12-21', { start: pradosh.startTime, end: pradosh.endTime }, ['17:36', '20:01']);
const fingerprint = createHash('sha256').update(JSON.stringify({ results, pradosh: { ...pradosh, date: pradoshDay } })).digest('hex');
console.log(FINGERPRINT + fingerprint);

console.log(`TZ=${process.env.TZ}: Lucknow ${DATE} sunrise, nakshatra, yoga and karana; next Pradosh 21 Dec; Abhijit (Lucknow, Kathmandu, Sydney), Sydney Yamaganda and seven weekdays of Dur Muhurtam match Drik ✓`);
