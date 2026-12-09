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
