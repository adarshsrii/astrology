/**
 * Amrit Kalam and Varjyam: nakshatra-based windows.
 *
 * Each nakshatra holds one Varjyam (tyajya) and one Amrit window of 4 ghatis,
 * starting a fixed number of ghatis into the nakshatra. The ghatis assume a
 * 60-ghati nakshatra, so both scale to the nakshatra's real length:
 *   start = nakStart + (G / 60) * nakLength,  length = (4 / 60) * nakLength.
 * Tables as used by Drik Panchang (Muhurta Chintamani tradition), index 0 = Ashwini.
 */

// Mula has two Varjyam windows, at 20 and 56 ghatis (Drik lists both: 12 Nov 2026 23:33, 13 Nov 15:44).
const VARJYAM_GHATI: (number | number[])[] = [50, 24, 30, 40, 14, 21, 30, 20, 32, 30, 20, 18, 21, 20, 14, 14, 10, 14, [20, 56], 24, 20, 10, 10, 18, 16, 24, 30];
const AMRIT_GHATI: (number | number[])[] = [42, 48, 54, 52, 38, 35, 54, 44, 56, 54, 44, 42, 45, 44, 38, 38, 34, 38, 44, 48, 44, 34, 34, 42, 40, 48, 54];

const SPAN = 360 / 27;
const HOUR = 3_600_000;

export interface NakWindow { name: 'Amrit Kalam' | 'Varjyam'; start: Date; end: Date; nakshatra: number }

/** Signed degrees from b to a, in (-180, 180]. */
function diff(a: number, b: number): number {
  let d = (((a - b) % 360) + 360) % 360;
  return d > 180 ? d - 360 : d;
}

/** Moment the Moon crosses `deg`, searched in [lo, hi] (Moon longitude only grows). */
function crossing(moonLon: (t: Date) => number, deg: number, lo: number, hi: number): Date {
  for (let i = 0; i < 30; i++) { // 30 halvings of ~30h → well under a second
    const mid = (lo + hi) / 2;
    if (diff(moonLon(new Date(mid)), deg) < 0) lo = mid; else hi = mid;
  }
  return new Date(hi);
}

/**
 * Amrit Kalam and Varjyam windows that start between `sunrise` and the next
 * sunrise (taken as sunrise + 24h), the way Drik lists them per day.
 * ponytail: next sunrise approximated as +24h (true value drifts ~1–2 min a day).
 */
export function nakshatraWindows(moonLon: (t: Date) => number, sunrise: Date): NakWindow[] {
  const t0 = sunrise.getTime();
  const dayEnd = t0 + 24 * HOUR;
  const out: NakWindow[] = [];
  let idx = Math.floor((((moonLon(sunrise) % 360) + 360) % 360) / SPAN);
  // A nakshatra lasts ~20–27h, so its start is under 30h back and its end under 30h ahead.
  let start = crossing(moonLon, idx * SPAN, t0 - 30 * HOUR, t0).getTime();
  // The nakshatra running at sunrise plus up to two that follow cover any 24h day.
  for (let k = 0; k < 3 && start < dayEnd; k++) {
    const end = crossing(moonLon, ((idx + 1) % 27) * SPAN, start + HOUR, start + 30 * HOUR).getTime();
    const len = end - start;
    for (const [name, table] of [['Varjyam', VARJYAM_GHATI], ['Amrit Kalam', AMRIT_GHATI]] as const) {
      for (const g of ([] as number[]).concat(table[idx])) {
        const s = start + (g / 60) * len;
        if (s >= t0 && s < dayEnd) out.push({ name, start: new Date(s), end: new Date(s + (4 / 60) * len), nakshatra: idx + 1 });
      }
    }
    start = end;
    idx = (idx + 1) % 27;
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}
