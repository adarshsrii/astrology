// Run: npm run build && node month.check.js
// hinduMonth (purnimanta, Drik's default for North India) and hinduMonthAmanta
// come from the lunar month: amanta is named by the Sun's sign at the new moon
// that opens it, purnimanta names the next month in Krishna paksha, and an
// Adhik month (no sankranti) reads "X (Adhik)" in both. 2.3.8 and earlier named
// both by today's Sun sign, a fortnight early after every sankranti (Lucknow
// 21 Dec 2026 read Pausha; Drik: Margashirsha).
// DRIK below is Drik's day panchang for Lucknow (drikpanchang.com/panchang/
// day-panchang.html?geoname-id=1264733&date=DD/MM/YYYY, fetched 2026-12-09): every
// Purnima and Amavasya day of 2026-2027 by the engine's sunrise tithi, the day
// after, and a few more, as date, purnimanta, amanta, Vikram Samvat (+A = Adhik).
const assert = require('node:assert/strict');
const { calculateFullPanchang } = require('./dist/panchang/src/panchang-v2');

const LUCKNOW = [26.8467, 80.9462, 'Asia/Kolkata'];
const DAY_MS = 86400000;
const DRIK = `
  2026-01-03 Pausha Pausha 2082  2026-01-04 Magha Pausha 2082  2026-01-18 Magha Pausha 2082
  2026-01-19 Magha Magha 2082  2026-02-01 Magha Magha 2082  2026-02-02 Phalguna Magha 2082
  2026-02-17 Phalguna Magha 2082  2026-02-18 Phalguna Phalguna 2082  2026-03-03 Phalguna Phalguna 2082
  2026-03-04 Chaitra Phalguna 2082  2026-03-19 Chaitra Phalguna 2083  2026-03-20 Chaitra Chaitra 2083
  2026-04-02 Chaitra Chaitra 2083  2026-04-03 Vaisakha Chaitra 2083  2026-04-06 Vaisakha Chaitra 2083
  2026-04-17 Vaisakha Chaitra 2083  2026-04-18 Vaisakha Vaisakha 2083  2026-05-01 Vaisakha Vaisakha 2083
  2026-05-02 Jyeshtha Vaisakha 2083  2026-05-10 Jyeshtha Vaisakha 2083  2026-05-16 Jyeshtha Vaisakha 2083
  2026-05-17 Jyeshtha+A Jyeshtha+A 2083  2026-05-31 Jyeshtha+A Jyeshtha+A 2083  2026-06-01 Jyeshtha+A Jyeshtha+A 2083
  2026-06-15 Jyeshtha+A Jyeshtha+A 2083  2026-06-16 Jyeshtha Jyeshtha 2083  2026-06-20 Jyeshtha Jyeshtha 2083
  2026-06-29 Jyeshtha Jyeshtha 2083  2026-06-30 Jyeshtha Jyeshtha 2083  2026-07-01 Ashadha Jyeshtha 2083
  2026-07-05 Ashadha Jyeshtha 2083  2026-07-14 Ashadha Jyeshtha 2083  2026-07-15 Ashadha Ashadha 2083
  2026-07-29 Ashadha Ashadha 2083  2026-07-30 Shravana Ashadha 2083  2026-08-12 Shravana Ashadha 2083
  2026-08-13 Shravana Shravana 2083  2026-08-28 Shravana Shravana 2083  2026-08-29 Bhadrapada Shravana 2083
  2026-09-11 Bhadrapada Shravana 2083  2026-09-12 Bhadrapada Bhadrapada 2083  2026-09-26 Bhadrapada Bhadrapada 2083
  2026-09-27 Ashvina Bhadrapada 2083  2026-10-10 Ashvina Bhadrapada 2083  2026-10-11 Ashvina Ashvina 2083
  2026-10-26 Ashvina Ashvina 2083  2026-10-27 Kartika Ashvina 2083  2026-11-09 Kartika Ashvina 2083
  2026-11-10 Kartika Kartika 2083  2026-11-24 Kartika Kartika 2083  2026-11-25 Margashirsha Kartika 2083
  2026-12-08 Margashirsha Kartika 2083  2026-12-09 Margashirsha Margashirsha 2083  2026-12-21 Margashirsha Margashirsha 2083
  2026-12-24 Margashirsha Margashirsha 2083  2026-12-25 Pausha Margashirsha 2083  2027-01-07 Pausha Margashirsha 2083
  2027-01-08 Pausha Pausha 2083  2027-01-22 Pausha Pausha 2083  2027-01-23 Magha Pausha 2083
  2027-02-06 Magha Pausha 2083  2027-02-07 Magha Magha 2083  2027-02-20 Magha Magha 2083
  2027-02-21 Phalguna Magha 2083  2027-03-08 Phalguna Magha 2083  2027-03-09 Phalguna Phalguna 2083
  2027-03-20 Phalguna Phalguna 2083  2027-03-22 Phalguna Phalguna 2083  2027-03-23 Chaitra Phalguna 2083
  2027-04-06 Chaitra Phalguna 2083  2027-04-07 Chaitra Chaitra 2084  2027-04-20 Chaitra Chaitra 2084
  2027-04-21 Vaisakha Chaitra 2084  2027-05-06 Vaisakha Chaitra 2084  2027-05-07 Vaisakha Vaisakha 2084
  2027-05-20 Vaisakha Vaisakha 2084  2027-05-21 Jyeshtha Vaisakha 2084  2027-06-04 Jyeshtha Vaisakha 2084
  2027-06-05 Jyeshtha Jyeshtha 2084  2027-06-18 Jyeshtha Jyeshtha 2084  2027-06-19 Jyeshtha Jyeshtha 2084
  2027-06-20 Ashadha Jyeshtha 2084  2027-07-04 Ashadha Jyeshtha 2084  2027-07-05 Ashadha Ashadha 2084
  2027-07-18 Ashadha Ashadha 2084  2027-07-19 Shravana Ashadha 2084  2027-08-02 Shravana Ashadha 2084
  2027-08-03 Shravana Shravana 2084  2027-08-17 Shravana Shravana 2084  2027-08-18 Bhadrapada Shravana 2084
  2027-08-31 Bhadrapada Shravana 2084  2027-09-01 Bhadrapada Bhadrapada 2084  2027-09-15 Bhadrapada Bhadrapada 2084
  2027-09-16 Ashvina Bhadrapada 2084  2027-09-30 Ashvina Bhadrapada 2084  2027-10-01 Ashvina Ashvina 2084
  2027-10-15 Ashvina Ashvina 2084  2027-10-16 Kartika Ashvina 2084  2027-10-29 Kartika Ashvina 2084
  2027-10-30 Kartika Kartika 2084  2027-11-14 Kartika Kartika 2084  2027-11-15 Margashirsha Kartika 2084
  2027-11-28 Margashirsha Kartika 2084  2027-11-29 Margashirsha Margashirsha 2084  2027-12-13 Margashirsha Margashirsha 2084
  2027-12-14 Pausha Margashirsha 2084  2027-12-27 Pausha Margashirsha 2084  2027-12-28 Pausha Pausha 2084`;

const name = (s) => s.replace('+A', ' (Adhik)');
const cells = DRIK.trim().split(/\s+/);
const CELLS_PER_DAY = 4;
for (let i = 0; i < cells.length; i += CELLS_PER_DAY) {
  const [d, pur, ama, vs] = cells.slice(i, i + CELLS_PER_DAY);
  const p = calculateFullPanchang(d, ...LUCKNOW);
  assert.deepEqual([p.hinduMonth, p.hinduMonthAmanta, p.vikramSamvat], [name(pur), name(ama), Number(vs)], `Lucknow ${d}: purnimanta, amanta, Vikram Samvat`);
}

// Every day of 2026-2027: amanta turns only into Shukla paksha, purnimanta only
// into Krishna, except at the edges of an Adhik month, which both bound by Amavasya
const shift = (d, n) => new Date(Date.parse(d) + n * DAY_MS).toISOString().slice(0, 10);
const isKrishna = (p) => /^(Krishna|Amavasya)/.test(p.tithi[0].name);
let prev = calculateFullPanchang('2025-12-31', ...LUCKNOW);
let turns = 0;
for (let d = '2026-01-01'; d <= '2027-12-31'; d = shift(d, 1)) {
  const p = calculateFullPanchang(d, ...LUCKNOW);
  if (p.hinduMonthAmanta !== prev.hinduMonthAmanta) { assert.ok(isKrishna(prev) && !isKrishna(p), `${d}: amanta turned ${prev.hinduMonthAmanta} -> ${p.hinduMonthAmanta} outside Amavasya`); turns++; }
  const adhikEdge = /Adhik/.test(prev.hinduMonth + p.hinduMonth);
  if (p.hinduMonth !== prev.hinduMonth && !adhikEdge) assert.ok(!isKrishna(prev) && isKrishna(p), `${d}: purnimanta turned ${prev.hinduMonth} -> ${p.hinduMonth} outside Purnima`);
  prev = p;
}
assert.ok(turns >= 24 && turns <= 26, `${turns} amanta months in 2026-2027`);

console.log(`month.check.js: ${cells.length / CELLS_PER_DAY} Drik days (purnimanta, amanta incl. Adhik Jyeshtha 2026, Vikram Samvat) match; ${turns} amanta turns in 2026-2027, each at Amavasya ✓`);
