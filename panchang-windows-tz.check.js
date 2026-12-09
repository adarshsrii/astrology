// Run: npm run build && node panchang-windows-tz.check.js
// Abhijit, Yamaganda and Dur Muhurtam must not depend on the machine's timezone
// (lib/abhijeetMuhurt.js read sunrise in it, so a UTC server put Lucknow's Abhijit
// at 17:08), Yamaganda is an eighth of the day (not 90 min) and a muhurta is a
// fifteenth of it (not 48 min). Expected times are Drik Panchang's, ±1 min.
// With no argument it re-runs itself under each machine timezone below; TZ has
// to be set before node starts, so it is passed to a child, not assigned here.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

const MACHINE_ZONES = ['UTC', 'Asia/Kolkata', 'Australia/Sydney'];
const THIS_TZ = '--this-tz';

if (process.argv[2] !== THIS_TZ) {
  for (const tz of MACHINE_ZONES) {
    process.stdout.write(execFileSync(process.execPath, [__filename, THIS_TZ], { env: { ...process.env, TZ: tz } }));
  }
  process.exit(0);
}

const { calculateFullPanchang } = require('./index.rn.js');
const calculateAbhijeetMuhurt = require('./lib/abhijeetMuhurt');
const calculateYamaganda = require('./lib/yamghantKalam');
const calculateDurMuhurtam = require('./lib/durMuhurtam');

const TOLERANCE_MIN = 1;
const MINUTES_PER_DAY = 1440;
const DATE = '2026-12-09'; // a Wednesday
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

const minutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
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
  nearSpan(`${name} Abhijit (v2)`, fromV2(p.auspiciousMuhurats, /abhijit/i)[0], place.abhijit);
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

console.log(`TZ=${process.env.TZ}: Abhijit (Lucknow, Kathmandu, Sydney), Sydney Yamaganda and seven weekdays of Dur Muhurtam match Drik ✓`);
