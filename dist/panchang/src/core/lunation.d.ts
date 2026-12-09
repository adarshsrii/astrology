/** Elongation in degrees at an instant. */
export type Elongation = (dt: Date) => number;
export declare const DEGREES_PER_TITHI = 12;
/** When the elongation reaches `target` degrees, starting from a guess `near` (within about a day). */
export declare function elongationTime(elong: Elongation, target: number, near: Date): Date;
/**
 * The new moon that opens the amanta month a civil day belongs to. The day is
 * named by the tithi at its sunrise, except that a Pratipada which begins after
 * sunrise and is over before the next one (kshaya) gives its day to the new
 * month: Lucknow 19 Mar 2026 has Amavasya at sunrise and is still Drik's
 * Chaitra Shukla Pratipada.
 */
export declare function monthNewMoon(elong: Elongation, sunrise: Date, nextSunrise: Date): Date;
