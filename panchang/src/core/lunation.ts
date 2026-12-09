// Moments on the moon-sun elongation (moon minus sun, 0-360°; the ayanamsa
// cancels, so sidereal or tropical gives the same answer). A tithi is 12° of it.

/** Elongation in degrees at an instant. */
export type Elongation = (dt: Date) => number;

export const DEGREES_PER_TITHI = 12;
const DAY_MS = 86400000;
// The moon gains 10-15°/day on the sun; stepping by the mean rate shrinks the
// error at least fourfold per step, so 8 steps take a two-day miss to about a second.
const MEAN_DEGREES_PER_DAY = 12.19;
const STEPS = 8;

/** When the elongation reaches `target` degrees, starting from a guess `near` (within about a day). */
export function elongationTime(elong: Elongation, target: number, near: Date): Date {
  let t = near.getTime();
  for (let i = 0; i < STEPS; i++) {
    const miss = ((elong(new Date(t)) - target) % 360 + 540) % 360 - 180;
    t -= (miss / MEAN_DEGREES_PER_DAY) * DAY_MS;
  }
  return new Date(t);
}

/** The new moon (elongation 0°) most recently before `t`. */
function lastNewMoon(elong: Elongation, t: Date): Date {
  const guess = new Date(t.getTime() - (elong(t) / MEAN_DEGREES_PER_DAY) * DAY_MS);
  return elongationTime(elong, 0, guess);
}

/**
 * The new moon that opens the amanta month a civil day belongs to. The day is
 * named by the tithi at its sunrise, except that a Pratipada which begins after
 * sunrise and is over before the next one (kshaya) gives its day to the new
 * month: Lucknow 19 Mar 2026 has Amavasya at sunrise and is still Drik's
 * Chaitra Shukla Pratipada.
 */
export function monthNewMoon(elong: Elongation, sunrise: Date, nextSunrise: Date): Date {
  const newMoon = lastNewMoon(elong, nextSunrise);
  if (newMoon < sunrise || elong(nextSunrise) >= DEGREES_PER_TITHI) return newMoon;
  return lastNewMoon(elong, new Date(newMoon.getTime() - DAY_MS));
}

const SYNODIC_DAYS = 29.53;
const KRISHNA_START = 180; // Krishna Pratipada begins

/** The amanta month a civil day belongs to. */
export interface LunarMonth {
  /** The Sun's sidereal sign (1 = Mesha) at the opening new moon: Meena opens Chaitra, Mesha Vaisakha, ... */
  sign: number;
  /** No sankranti before the next new moon: Adhik, named after the month that follows (same sign). */
  adhik: boolean;
  /** The day is in the month's Krishna half (purnimanta then names the next month). */
  krishna: boolean;
}

/**
 * By the tithi at sunrise, with no kshaya exception: Drik's day panchang puts
 * Lucknow 19 Mar 2026 (Amavasya at sunrise, Pratipada wholly inside the day)
 * in Phalguna amanta / Chaitra purnimanta, Krishna paksha, though the samvat
 * turns that day (monthNewMoon); and 24 Dec 2026 (Purnima at sunrise, Krishna
 * Pratipada inside the day) in Margashirsha purnimanta.
 * ponytail: Kshaya masa (two sankrantis in one month) is not detected; the
 * month takes the first sign's name. None is due before 2124.
 */
export function lunarMonth(elong: Elongation, sunSignAt: (dt: Date) => number, sunrise: Date): LunarMonth {
  const opener = lastNewMoon(elong, sunrise);
  const sign = sunSignAt(opener);
  const nextNewMoon = elongationTime(elong, 0, new Date(opener.getTime() + SYNODIC_DAYS * DAY_MS));
  return { sign, adhik: sunSignAt(nextNewMoon) === sign, krishna: elong(sunrise) >= KRISHNA_START };
}
